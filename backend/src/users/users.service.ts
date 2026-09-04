import {
  BadGatewayException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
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
  approvedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  list() {
    // Wartende zuerst: das sind die Zeilen, an denen der Admin etwas tun muss.
    return this.prisma.user.findMany({
      select: PUBLIC_USER_SELECT,
      orderBy: [{ approvedAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'asc' }],
    });
  }

  /**
   * Zaehlt Admins, die sich tatsaechlich anmelden koennen. Ein wartender Admin
   * zaehlt NICHT mit — sonst koennte sich der letzte echte Admin degradieren,
   * weil die Zaehlung ein Konto mitzaehlt, das gar nicht reinkommt.
   */
  countActiveAdmins() {
    return this.prisma.user.count({ where: { role: 'ADMIN', isActive: true, approvedAt: { not: null } } });
  }

  /**
   * Anlage aus der oeffentlichen Registrierung. Setzt bewusst weder `role`
   * (Schema-Default VIEWER) noch `approvedAt` (bleibt null, bis ein Admin
   * freischaltet) noch `isActive` (Default true — das Login-Tor ist
   * `approvedAt`, nicht `isActive`).
   *
   * Die Kollisionspruefung liegt beim Aufrufer (AuthService.register), damit
   * dieser die Fehlermeldung waehlen kann.
   */
  registerSelf(input: { email: string; firstName: string; lastName: string; passwordHash: string }) {
    return this.prisma.user.create({ data: input, select: PUBLIC_USER_SELECT });
  }

  /**
   * Admin-Aktion: schaltet ein registriertes Konto frei und sagt der Nutzerin
   * per Mail, dass sie sich jetzt anmelden kann.
   *
   * Idempotent: ein zweiter Klick ist harmlos und soll nicht als Fehler
   * aussehen — darf aber auch keine zweite Mail schicken.
   */
  async approve(id: string, locale = 'de') {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException({ statusCode: 404, error: 'USER_NOT_FOUND', codes: ['USER_NOT_FOUND'] });
    }
    if (user.approvedAt) {
      const { passwordHash: _hash, passwordChangedAt: _changed, ...alreadyApproved } = user;
      return alreadyApproved;
    }

    const approved = await this.prisma.user.update({
      where: { id },
      data: { approvedAt: new Date() },
      select: PUBLIC_USER_SELECT,
    });

    try {
      await this.mail.send({
        to: approved.email,
        template: 'account-approved',
        locale,
        params: { firstName: approved.firstName },
        // Kein Token vorhanden — die User-id reicht, um einen Doppelversand
        // innerhalb des Resend-Idempotenzfensters zu verhindern.
        idempotencyKey: `approved:${approved.id}`,
      });
    } catch {
      // Die Freischaltung bleibt bestehen; nur die Mail fehlt. Der Admin
      // erfaehrt es und kann der Person selbst Bescheid geben.
      throw new BadGatewayException({ statusCode: 502, error: 'MAIL_SEND_FAILED', codes: ['MAIL_SEND_FAILED'] });
    }

    return approved;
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

    // Nur ein handlungsfaehiger Admin ist schuetzenswert: wer noch auf die
    // Freischaltung wartet oder deaktiviert ist, wird von countActiveAdmins
    // ohnehin nicht gezaehlt. Ohne diese Einschraenkung liesse sich ein
    // wartendes Admin-Konto nicht mehr ablehnen, weil die Zaehlung dann bei 1
    // steht und der Guard blockiert.
    const targetCountsAsAdmin = target.role === 'ADMIN' && target.isActive && target.approvedAt !== null;
    const removesAdminRights =
      targetCountsAsAdmin && ((dto.role !== undefined && dto.role !== 'ADMIN') || dto.isActive === false);
    if (removesAdminRights) {
      const activeAdmins = await this.countActiveAdmins();
      if (activeAdmins <= 1) {
        throw new ForbiddenException({ statusCode: 403, error: 'LAST_ADMIN_REQUIRED', codes: ['LAST_ADMIN_REQUIRED'] });
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: { firstName: dto.firstName, lastName: dto.lastName, role: dto.role, isActive: dto.isActive },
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

    const currentValid = await argon2.verify(user.passwordHash, dto.currentPassword);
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
}
