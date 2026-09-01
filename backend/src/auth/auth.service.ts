import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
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
}
