import { ConfigService } from '@nestjs/config';
import type { UsersService } from '../users/users.service.js';
import { JwtStrategy } from './jwt.strategy.js';

const BASE_USER = {
  id: 'user-1',
  email: 'ayse@example.org',
  firstName: 'Ayşe',
  lastName: 'Demir',
  passwordHash: 'hash',
  passwordChangedAt: null as Date | null,
  approvedAt: new Date('2026-01-01') as Date | null,
  role: 'VIEWER' as const,
  isActive: true,
  createdAt: new Date(),
};

function strategyFor(user: typeof BASE_USER | null) {
  const config = new ConfigService();
  vi.spyOn(config, 'getOrThrow').mockReturnValue('test-secret' as never);
  const usersService = { findById: vi.fn(async () => user) } as unknown as UsersService;
  return new JwtStrategy(config, usersService);
}

/** Sekunden-Zeitstempel, wie ein JWT sie in `iat` traegt. */
const secondsAgo = (s: number) => Math.floor((Date.now() - s * 1000) / 1000);

describe('JwtStrategy.validate', () => {
  it('lehnt unbekannte Nutzerinnen ab', async () => {
    await expect(strategyFor(null).validate({ sub: 'weg', iat: secondsAgo(10) })).rejects.toThrow();
  });

  it('lehnt deaktivierte Konten ab', async () => {
    const strategy = strategyFor({ ...BASE_USER, isActive: false });
    await expect(strategy.validate({ sub: BASE_USER.id, iat: secondsAgo(10) })).rejects.toThrow();
  });

  it('laesst ein Token durch, wenn es nach dem Passwortwechsel ausgestellt wurde', async () => {
    const strategy = strategyFor({ ...BASE_USER, passwordChangedAt: new Date(Date.now() - 60_000) });
    await expect(strategy.validate({ sub: BASE_USER.id, iat: secondsAgo(10) })).resolves.toMatchObject({
      id: BASE_USER.id,
    });
  });

  it('lehnt ein Token ab, das vor dem Passwortwechsel ausgestellt wurde', async () => {
    // Genau der Fall, fuer den man zuruecksetzt: die fremde Session endet
    // sofort und nicht erst nach JWT_EXPIRES_IN.
    const strategy = strategyFor({ ...BASE_USER, passwordChangedAt: new Date() });
    await expect(strategy.validate({ sub: BASE_USER.id, iat: secondsAgo(120) })).rejects.toThrow();
  });

  it('lehnt nicht freigeschaltete Konten ab', async () => {
    // Ueber den Login bekommt ein wartendes Konto gar kein JWT — die Pruefung
    // haelt die Invariante am zweiten Tor trotzdem gleich.
    const strategy = strategyFor({ ...BASE_USER, approvedAt: null });
    await expect(strategy.validate({ sub: BASE_USER.id, iat: secondsAgo(10) })).rejects.toThrow();
  });

  it('laesst bei passwordChangedAt = null jedes Token durch', async () => {
    // Altbestand von vor der Migration — sonst haette sie alle laufenden
    // Sessions gekappt.
    const strategy = strategyFor({ ...BASE_USER, passwordChangedAt: null });
    await expect(strategy.validate({ sub: BASE_USER.id, iat: secondsAgo(99_999) })).resolves.toMatchObject({
      id: BASE_USER.id,
    });
  });
});
