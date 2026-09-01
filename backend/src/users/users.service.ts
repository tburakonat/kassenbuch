import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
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

function generateTempPassword(): string {
  return randomBytes(9).toString('base64url');
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  list() {
    return this.prisma.user.findMany({ select: PUBLIC_USER_SELECT, orderBy: { createdAt: 'asc' } });
  }

  countActiveAdmins() {
    return this.prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
  }

  async create(dto: CreateUserDto) {
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException({ statusCode: 409, error: 'EMAIL_TAKEN', codes: ['EMAIL_TAKEN'] });
    }

    const passwordHash = await argon2.hash(dto.password);
    return this.prisma.user.create({
      data: { email: dto.email, firstName: dto.firstName, lastName: dto.lastName, passwordHash, role: dto.role },
      select: PUBLIC_USER_SELECT,
    });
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

    const currentValid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!currentValid) {
      throw new UnauthorizedException({ statusCode: 401, error: 'PASSWORD_INCORRECT', codes: ['PASSWORD_INCORRECT'] });
    }

    const passwordHash = await argon2.hash(dto.newPassword);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    return { success: true };
  }

  async resetPassword(id: string) {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException({ statusCode: 404, error: 'USER_NOT_FOUND', codes: ['USER_NOT_FOUND'] });
    }

    const password = generateTempPassword();
    const passwordHash = await argon2.hash(password);
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
    return { password };
  }
}
