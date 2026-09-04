import type { ConfigService } from '@nestjs/config';
import type { CookieOptions } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';

/**
 * Optionen des Anmelde-Cookies an einer Stelle. Vorher standen sie inline im
 * Controller, wo `maxAge` schon von `JWT_EXPIRES_IN` weggedriftet war.
 */
export function accessTokenCookieOptions(configService: ConfigService): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: configService.get('NODE_ENV') === 'production',
    maxAge: 1000 * 60 * 60 * 24,
    path: '/',
  };
}
