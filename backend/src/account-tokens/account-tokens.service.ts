import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import type { User } from '../generated/prisma/client.js';
import type { UserTokenPurpose } from '../generated/prisma/enums.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** 32 Byte = 256 Bit Entropie, base64url ergibt 43 Zeichen. */
const TOKEN_BYTES = 32;
/** Abgelaufene Tokens werden nach dieser Frist weggeraeumt. */
const PURGE_AFTER_DAYS = 7;

const hashToken = (raw: string): string => createHash('sha256').update(raw).digest('hex');

const tokenError = (code: 'RESET_TOKEN_INVALID' | 'RESET_TOKEN_EXPIRED' | 'RESET_TOKEN_USED') =>
  new BadRequestException({ statusCode: 400, error: code, codes: [code] });

@Injectable()
export class AccountTokensService {
  private readonly logger = new Logger(AccountTokensService.name);

  private readonly resetTtlHours: number;
  private readonly invitationTtlHours: number;
  private readonly minIntervalSeconds: number;
  private readonly maxPerHour: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    configService: ConfigService,
  ) {
    this.resetTtlHours = Number(configService.get<string>('PASSWORD_RESET_TOKEN_TTL_HOURS') ?? 2);
    this.invitationTtlHours = Number(configService.get<string>('INVITATION_TOKEN_TTL_HOURS') ?? 168);
    this.minIntervalSeconds = Number(configService.get<string>('PASSWORD_RESET_MIN_INTERVAL_SECONDS') ?? 60);
    this.maxPerHour = Number(configService.get<string>('PASSWORD_RESET_MAX_PER_HOUR') ?? 3);
  }

  /**
   * Stiller Missbrauchsschutz pro Konto. Der Aufrufer darf daraufhin NICHT mit
   * einem Fehler antworten — ein 429, das an der E-Mail-Adresse haengt, waere
   * ein Orakel darueber, welche Adressen existieren.
   */
  async isCoolingDown(userId: string): Promise<boolean> {
    const [last, recentCount] = await Promise.all([
      this.prisma.userToken.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.userToken.count({
        where: { userId, createdAt: { gte: new Date(Date.now() - 3_600_000) } },
      }),
    ]);

    if (last && Date.now() - last.createdAt.getTime() < this.minIntervalSeconds * 1000) {
      return true;
    }
    return recentCount >= this.maxPerHour;
  }

  /**
   * Erzeugt einen Token fuer eine bereits geladene Nutzerin und verschickt die
   * zugehoerige Mail.
   *
   * @returns true, wenn die Mail rausging. Der Self-Service-Pfad ignoriert das
   *   Ergebnis (neutrale Antwort), der Admin-Pfad meldet einen Fehlschlag.
   */
  async issueForUser(user: User, purpose: UserTokenPurpose, locale: string): Promise<boolean> {
    const raw = randomBytes(TOKEN_BYTES).toString('base64url');
    const ttlHours = purpose === 'INVITATION' ? this.invitationTtlHours : this.resetTtlHours;
    const expiresAt = new Date(Date.now() + ttlHours * 3_600_000);

    const token = await this.prisma.$transaction(async (tx) => {
      // Nur der neueste Link bleibt gueltig.
      await tx.userToken.updateMany({
        where: { userId: user.id, purpose, usedAt: null },
        data: { usedAt: new Date() },
      });
      return tx.userToken.create({
        data: { userId: user.id, purpose, tokenHash: hashToken(raw), expiresAt },
      });
    });

    try {
      // Bewusst NACH dem Commit: ein HTTP-Call an Resend darf keine
      // Postgres-Transaktion offen halten.
      await this.mail.send({
        to: user.email,
        template: purpose === 'INVITATION' ? 'invitation' : 'password-reset',
        locale,
        params: { firstName: user.firstName, token: raw, expiresAt },
        idempotencyKey: token.id,
      });
    } catch (err) {
      // Es gibt keine Outbox und damit keinen Wiederholungsversuch. Den gerade
      // erzeugten Token wieder entfernen, sonst sperrt der Cooldown die
      // Nutzerin fuer einen Fehler aus, den sie nicht verursacht hat.
      await this.prisma.userToken.delete({ where: { id: token.id } }).catch(() => undefined);
      this.logger.error(`Mailversand fehlgeschlagen (user=${user.id}, purpose=${purpose})`, err as Error);
      return false;
    }

    await this.purgeStaleTokens();
    return true;
  }

  /** Wie issueForUser, nur mit eigenem Lookup. Unbekannte id ist ein stiller No-op. */
  async issue(userId: string, purpose: UserTokenPurpose, locale: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return false;
    }
    return this.issueForUser(user, purpose, locale);
  }

  /**
   * Prueft einen Rohtoken, ohne ihn einzuloesen — das Frontend kann damit
   * "Link abgelaufen" zeigen, bevor die Nutzerin ein Passwort eintippt.
   * Muss idempotent bleiben: React StrictMode ruft das im Dev doppelt auf.
   */
  async verify(raw: string): Promise<{ purpose: UserTokenPurpose; firstName: string }> {
    const token = await this.load(raw);
    return { purpose: token.purpose, firstName: token.user.firstName };
  }

  /** Loest den Token ein und setzt das Passwort. Einmalig. */
  async consume(raw: string, newPassword: string): Promise<void> {
    const token = await this.load(raw);

    // argon2 VOR der Transaktion: ~100ms CPU duerfen keine offene Transaktion
    // blockieren.
    const passwordHash = await argon2.hash(newPassword);

    await this.prisma.$transaction(async (tx) => {
      // Bedingter Claim — schliesst das Rennen bei doppeltem Absenden.
      const claim = await tx.userToken.updateMany({
        where: { id: token.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      if (claim.count !== 1) {
        throw tokenError('RESET_TOKEN_USED');
      }

      // Alle uebrigen offenen Tokens derselben Nutzerin ebenfalls entwerten.
      await tx.userToken.updateMany({
        where: { userId: token.userId, usedAt: null },
        data: { usedAt: new Date() },
      });

      await tx.user.update({
        where: { id: token.userId },
        data: { passwordHash, passwordChangedAt: new Date() },
      });
    });
  }

  private async load(raw: string) {
    const token = await this.prisma.userToken.findUnique({
      where: { tokenHash: hashToken(raw) },
      include: { user: true },
    });

    if (!token) {
      throw tokenError('RESET_TOKEN_INVALID');
    }
    if (token.usedAt) {
      throw tokenError('RESET_TOKEN_USED');
    }
    if (token.expiresAt <= new Date()) {
      throw tokenError('RESET_TOKEN_EXPIRED');
    }
    if (!token.user.isActive) {
      throw new UnauthorizedException({ statusCode: 401, error: 'ACCOUNT_DISABLED', codes: ['ACCOUNT_DISABLED'] });
    }

    return token;
  }

  /** Opportunistische Aufraeumung — kein Scheduler noetig, der Pfad ist selten. */
  private async purgeStaleTokens(): Promise<void> {
    const cutoff = new Date(Date.now() - PURGE_AFTER_DAYS * 86_400_000);
    await this.prisma.userToken.deleteMany({ where: { expiresAt: { lt: cutoff } } }).catch(() => undefined);
  }
}
