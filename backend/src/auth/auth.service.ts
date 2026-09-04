import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AccountTokensService } from '../account-tokens/account-tokens.service.js';
import { UsersService } from '../users/users.service.js';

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

    // Eingeladen, aber noch nicht aktiviert: es gibt kein Passwort zu pruefen.
    // Bewusst derselbe neutrale Code — ein eigener wuerde verraten, dass die
    // Adresse existiert (anders als ACCOUNT_DISABLED, das erst nach
    // erfolgreicher Passwortpruefung greift).
    if (!user.passwordHash) {
      throw new UnauthorizedException({ statusCode: 401, error: 'INVALID_CREDENTIALS', codes: ['INVALID_CREDENTIALS'] });
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);
    if (!passwordValid) {
      throw new UnauthorizedException({ statusCode: 401, error: 'INVALID_CREDENTIALS', codes: ['INVALID_CREDENTIALS'] });
    }

    if (!user.isActive) {
      throw new UnauthorizedException({ statusCode: 401, error: 'ACCOUNT_DISABLED', codes: ['ACCOUNT_DISABLED'] });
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
    if (!user || !user.isActive) {
      return;
    }
    if (await this.accountTokens.isCoolingDown(user.id)) {
      return;
    }

    // Wer noch kein Passwort hat, wurde eingeladen und braucht keine
    // Reset-, sondern erneut eine Einladungsmail.
    const purpose = user.passwordHash ? 'PASSWORD_RESET' : 'INVITATION';
    await this.accountTokens.issueForUser(user, purpose, locale);
  }

  verifyToken(token: string) {
    return this.accountTokens.verify(token);
  }

  setPassword(token: string, password: string) {
    return this.accountTokens.consume(token, password);
  }
}
