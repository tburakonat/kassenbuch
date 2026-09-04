import {
  BadGatewayException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { AccountTokensService } from '../account-tokens/account-tokens.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountTokens: AccountTokensService,
  ) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async list() {
    const users = await this.prisma.user.findMany({
      select: { ...PUBLIC_USER_SELECT, passwordHash: true },
      orderBy: { createdAt: 'asc' },
    });

    // Der Hash selbst darf die Schicht nicht verlassen — nach aussen geht nur
    // die Information, ob die Einladung schon angenommen wurde.
    return users.map(({ passwordHash, ...user }) => ({ ...user, hasPassword: passwordHash !== null }));
  }

  countActiveAdmins() {
    return this.prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
  }

  /**
   * Legt eine Nutzerin ohne Passwort an und verschickt eine Einladungsmail.
   * Sie setzt ihr Passwort selbst — der Admin sieht es nie.
   */
  async create(dto: CreateUserDto, locale = 'de') {
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException({ statusCode: 409, error: 'EMAIL_TAKEN', codes: ['EMAIL_TAKEN'] });
    }

    const user = await this.prisma.user.create({
      data: { email: dto.email, firstName: dto.firstName, lastName: dto.lastName, passwordHash: null, role: dto.role },
    });

    // Scheitert der Versand, bleibt die Nutzerin bestehen — sie existiert nur
    // noch ohne Einladung. Der Admin bekommt einen Fehler und kann die
    // Einladung ueber "Passwort zuruecksetzen" erneut anstossen.
    const sent = await this.accountTokens.issueForUser(user, 'INVITATION', locale);
    if (!sent) {
      throw new BadGatewayException({ statusCode: 502, error: 'MAIL_SEND_FAILED', codes: ['MAIL_SEND_FAILED'] });
    }

    const { passwordHash: _passwordHash, passwordChangedAt: _passwordChangedAt, ...publicUser } = user;
    return { ...publicUser, hasPassword: false };
  }

  async update(id: string, dto: UpdateUserDto, currentUserId: string) {
    const target = await this.findById(id);
    if (!target) {
      throw new NotFoundException({ statusCode: 404, error: 'USER_NOT_FOUND', codes: ['USER_NOT_FOUND'] });
    }

    const isSelf = id === currentUserId;
    const demotesSelf = isSelf && dto.role !== undefined && dto.role !== 'ADMIN';
    const deactivatesSelf = isSelf && dto.isActive === false;
    if (demotesSelf || deactivatesSelf) {
      throw new ForbiddenException({ statusCode: 403, error: 'CANNOT_MODIFY_SELF', codes: ['CANNOT_MODIFY_SELF'] });
    }

    const removesAdminRights = target.role === 'ADMIN' && ((dto.role !== undefined && dto.role !== 'ADMIN') || dto.isActive === false);
    if (removesAdminRights) {
      const activeAdmins = await this.countActiveAdmins();
      if (activeAdmins <= 1) {
        throw new ForbiddenException({ statusCode: 403, error: 'LAST_ADMIN_REQUIRED', codes: ['LAST_ADMIN_REQUIRED'] });
      }
    }

    if (dto.email && dto.email !== target.email) {
      const existing = await this.findByEmail(dto.email);
      if (existing) {
        throw new ConflictException({ statusCode: 409, error: 'EMAIL_TAKEN', codes: ['EMAIL_TAKEN'] });
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: { email: dto.email, firstName: dto.firstName, lastName: dto.lastName, role: dto.role, isActive: dto.isActive },
      select: PUBLIC_USER_SELECT,
    });
  }

  async updateOwnProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { firstName: dto.firstName, lastName: dto.lastName },
      select: PUBLIC_USER_SELECT,
    });
  }

  async deactivate(id: string, currentUserId: string) {
    return this.update(id, { isActive: false }, currentUserId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException({ statusCode: 404, error: 'USER_NOT_FOUND', codes: ['USER_NOT_FOUND'] });
    }

    // Ohne Passwort gibt es nichts zu bestaetigen — dieser Weg steht nur
    // aktivierten Konten offen.
    const currentValid = user.passwordHash ? await argon2.verify(user.passwordHash, dto.currentPassword) : false;
    if (!currentValid) {
      throw new UnauthorizedException({ statusCode: 401, error: 'PASSWORD_INCORRECT', codes: ['PASSWORD_INCORRECT'] });
    }

    const passwordHash = await argon2.hash(dto.newPassword);
    // passwordChangedAt entwertet alle bestehenden Sessions, auch die eigene.
    // Das Frontend meldet die Nutzerin danach bewusst ab.
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, passwordChangedAt: new Date() },
    });
    return { success: true };
  }

  /**
   * Admin-Aktion: verschickt der Nutzerin einen Link, mit dem sie selbst ein
   * neues Passwort setzt.
   *
   * Das aktuelle Passwort bleibt dabei gueltig. Frueher wurde es sofort durch
   * ein temporaeres ersetzt — wer die Mail uebersieht, waere damit dauerhaft
   * ausgesperrt. Zugriff entzieht man ueber "Deaktivieren".
   */
  async resetPassword(id: string, locale = 'de') {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException({ statusCode: 404, error: 'USER_NOT_FOUND', codes: ['USER_NOT_FOUND'] });
    }
    if (!user.isActive) {
      throw new ConflictException({ statusCode: 409, error: 'USER_INACTIVE', codes: ['USER_INACTIVE'] });
    }

    // Eine noch nicht aktivierte Nutzerin bekommt erneut eine Einladung, keine
    // Reset-Mail — der Text waere sonst irritierend.
    const purpose = user.passwordHash ? 'PASSWORD_RESET' : 'INVITATION';
    const sent = await this.accountTokens.issueForUser(user, purpose, locale);
    if (!sent) {
      throw new BadGatewayException({ statusCode: 502, error: 'MAIL_SEND_FAILED', codes: ['MAIL_SEND_FAILED'] });
    }

    return { success: true };
  }
}
