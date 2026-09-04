import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { UsersService } from '../users/users.service.js';

const cookieExtractor = (req: Request): string | null => {
  return req?.cookies?.access_token ?? null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: cookieExtractor,
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: { sub: string; iat?: number }) {
    const user = await this.usersService.findById(payload.sub);
    // Defense-in-depth: ein wartendes Konto bekommt ueber den Login gar kein
    // JWT, aber beide Tore pruefen dieselbe Invariante.
    if (!user || !user.isActive || !user.approvedAt) {
      throw new UnauthorizedException();
    }

    // Ein Passwortwechsel entwertet alle vorher ausgestellten Tokens. Genau
    // der Fall, fuer den man zuruecksetzt: war das Konto fremdbenutzt, endet
    // die fremde Session sofort und nicht erst nach JWT_EXPIRES_IN.
    // `passwordChangedAt === null` (Konten von vor dieser Aenderung) laesst
    // jedes Token durch — sonst haette die Migration alle Sessions gekappt.
    // `iat` hat Sekundenaufloesung, deshalb wird auf Sekunden abgeschnitten.
    if (user.passwordChangedAt && payload.iat) {
      const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (payload.iat < changedAtSeconds) {
        throw new UnauthorizedException();
      }
    }

    return { id: user.id, email: user.email, role: user.role };
  }
}
