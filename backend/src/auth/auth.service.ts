import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AccountTokensService } from '../account-tokens/account-tokens.service.js';
import { UsersService } from '../users/users.service.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly accountTokens: AccountTokensService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException({ statusCode: 401, error: 'INVALID_CREDENTIALS', codes: ['INVALID_CREDENTIALS'] });
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);
    if (!passwordValid) {
      throw new UnauthorizedException({ statusCode: 401, error: 'INVALID_CREDENTIALS', codes: ['INVALID_CREDENTIALS'] });
    }

    // Beide Status-Zweige stehen bewusst NACH argon2.verify: nur wer das
    // richtige Passwort kennt, erfaehrt den Kontostatus. Vorgezogen waeren sie
    // ein Orakel darueber, welche Adressen registriert sind.
    //
    // Reihenfolge wie in der Anzeige: deaktiviert schlaegt "wartet noch". Eine
    // abgelehnte Registrierung (deaktiviert UND nicht freigeschaltet) soll
    // "deaktiviert" hoeren, nicht "warte noch ein bisschen".
    if (!user.isActive) {
      throw new UnauthorizedException({ statusCode: 401, error: 'ACCOUNT_DISABLED', codes: ['ACCOUNT_DISABLED'] });
    }

    if (!user.approvedAt) {
      throw new UnauthorizedException({
        statusCode: 401,
        error: 'ACCOUNT_PENDING_APPROVAL',
        codes: ['ACCOUNT_PENDING_APPROVAL'],
      });
    }

    return user;
  }

  async login(user: { id: string; email: string; firstName: string; lastName: string; role: string }) {
    const token = await this.jwtService.signAsync({ sub: user.id, email: user.email, role: user.role });
    return {
      token,
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role },
    };
  }

  /**
   * Verschickt einen Reset-Link, wenn es zu der Adresse ein aktives Konto gibt.
   *
   * Gibt bewusst nichts zurueck und wirft nie: der Aufrufer antwortet immer
   * neutral. Auch ein fehlgeschlagener Mailversand bleibt unsichtbar — ein
   * Fehler nur fuer existierende Konten waere ein Existenz-Orakel, sobald der
   * Mail-Dienst wackelt.
   */
  async forgotPassword(email: string, locale: string): Promise<void> {
    const user = await this.usersService.findByEmail(email);
    // Wartende Konten wie inaktive still ueberspringen: ein Reset-Link liesse
    // sie ihr Passwort aendern, anmelden koennten sie sich danach trotzdem
    // nicht — verwirrend ohne Nutzen.
    if (!user || !user.isActive || !user.approvedAt) {
      return;
    }
    if (await this.accountTokens.isCoolingDown(user.id)) {
      return;
    }

    await this.accountTokens.issueForUser(user, locale);
  }

  /**
   * Legt ein Konto an, das sich noch nicht anmelden kann: `approvedAt` bleibt
   * null, bis ein Admin freischaltet. Die Rolle kommt aus dem Schema-Default
   * (VIEWER) und wird hier bewusst nicht gesetzt.
   */
  async register(dto: RegisterDto): Promise<void> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      // Verraet, dass die Adresse registriert ist — bewusst in Kauf genommen:
      // die neutrale Alternative wuerde eine Frau, die sich versehentlich
      // zweimal registriert, ewig auf eine Freischaltung warten lassen, die
      // nie kommt. Gegenmaßnahme ist das Rate-Limit am Endpunkt.
      throw new ConflictException({ statusCode: 409, error: 'EMAIL_TAKEN', codes: ['EMAIL_TAKEN'] });
    }

    const passwordHash = await argon2.hash(dto.password);
    await this.usersService.registerSelf({
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      passwordHash,
    });
  }

  verifyToken(token: string) {
    return this.accountTokens.verify(token);
  }

  setPassword(token: string, password: string) {
    return this.accountTokens.consume(token, password);
  }
}
