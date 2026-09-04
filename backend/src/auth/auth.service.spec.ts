import * as argon2 from 'argon2';
import type { AccountTokensService } from '../account-tokens/account-tokens.service.js';
import type { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

const PASSWORD = 'richtigesPasswort1';

async function baseUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    email: 'ayse@example.org',
    firstName: 'Ayşe',
    lastName: 'Demir',
    passwordHash: await argon2.hash(PASSWORD),
    passwordChangedAt: null,
    approvedAt: new Date('2026-01-01'),
    role: 'VIEWER' as const,
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  };
}

function setup(user: Awaited<ReturnType<typeof baseUser>> | null) {
  const usersService = {
    findByEmail: vi.fn(async () => user),
    registerSelf: vi.fn(async () => ({})),
  } as unknown as UsersService & { registerSelf: ReturnType<typeof vi.fn> };

  const accountTokens = {
    isCoolingDown: vi.fn(async () => false),
    issueForUser: vi.fn(async () => true),
  } as unknown as AccountTokensService & { issueForUser: ReturnType<typeof vi.fn> };

  const jwtService = { signAsync: vi.fn(async () => 'jwt') } as never;

  return { service: new AuthService(usersService, jwtService, accountTokens), usersService, accountTokens };
}

const codesOf = (err: unknown) => (err as { response: { codes: string[] } }).response.codes;

describe('AuthService.validateUser', () => {
  it('wirft INVALID_CREDENTIALS fuer eine unbekannte Adresse', async () => {
    const { service } = setup(null);
    await expect(service.validateUser('niemand@example.org', PASSWORD)).rejects.toMatchObject({
      response: { codes: ['INVALID_CREDENTIALS'] },
    });
  });

  it('wirft INVALID_CREDENTIALS bei falschem Passwort', async () => {
    const { service } = setup(await baseUser());
    await expect(service.validateUser('ayse@example.org', 'falsch123')).rejects.toMatchObject({
      response: { codes: ['INVALID_CREDENTIALS'] },
    });
  });

  it('gibt die Nutzerin bei korrektem Passwort zurueck', async () => {
    const { service } = setup(await baseUser());
    await expect(service.validateUser('ayse@example.org', PASSWORD)).resolves.toMatchObject({ id: 'user-1' });
  });

  // Der wichtigste Test dieser Datei: der Kontostatus darf sich erst nach
  // erfolgreicher Passwortpruefung zeigen. Sonst wird der Login zu einem
  // Orakel darueber, welche Adressen registriert sind.
  it('verraet den Kontostatus NICHT bei falschem Passwort', async () => {
    for (const overrides of [{ approvedAt: null }, { isActive: false }]) {
      const { service } = setup(await baseUser(overrides));
      const err = await service.validateUser('ayse@example.org', 'falsch123').catch((e: unknown) => e);
      expect(codesOf(err)).toEqual(['INVALID_CREDENTIALS']);
    }
  });

  it('wirft ACCOUNT_PENDING_APPROVAL fuer ein nicht freigeschaltetes Konto', async () => {
    const { service } = setup(await baseUser({ approvedAt: null }));
    await expect(service.validateUser('ayse@example.org', PASSWORD)).rejects.toMatchObject({
      response: { codes: ['ACCOUNT_PENDING_APPROVAL'] },
    });
  });

  it('wirft ACCOUNT_DISABLED fuer ein deaktiviertes Konto', async () => {
    const { service } = setup(await baseUser({ isActive: false }));
    await expect(service.validateUser('ayse@example.org', PASSWORD)).rejects.toMatchObject({
      response: { codes: ['ACCOUNT_DISABLED'] },
    });
  });

  it('deaktiviert schlaegt wartend: eine abgelehnte Registrierung hoert ACCOUNT_DISABLED', async () => {
    const { service } = setup(await baseUser({ isActive: false, approvedAt: null }));
    await expect(service.validateUser('ayse@example.org', PASSWORD)).rejects.toMatchObject({
      response: { codes: ['ACCOUNT_DISABLED'] },
    });
  });
});

describe('AuthService.register', () => {
  const dto = {
    email: 'neu@example.org',
    firstName: 'Neu',
    lastName: 'Nutzerin',
    password: 'neuesPasswort1',
  };

  it('legt ohne role und ohne approvedAt an', async () => {
    const { service, usersService } = setup(null);
    await service.register(dto);

    const arg = (usersService.registerSelf as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(arg).not.toHaveProperty('role');
    expect(arg).not.toHaveProperty('approvedAt');
    expect(arg.email).toBe(dto.email);
  });

  it('speichert das Passwort nur gehasht', async () => {
    const { service, usersService } = setup(null);
    await service.register(dto);

    const arg = (usersService.registerSelf as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(arg.passwordHash).not.toBe(dto.password);
    await expect(argon2.verify(arg.passwordHash, dto.password)).resolves.toBe(true);
  });

  it('wirft EMAIL_TAKEN, wenn die Adresse schon registriert ist', async () => {
    const { service, usersService } = setup(await baseUser());
    await expect(service.register(dto)).rejects.toMatchObject({ response: { codes: ['EMAIL_TAKEN'] } });
    expect(usersService.registerSelf).not.toHaveBeenCalled();
  });
});

describe('AuthService.forgotPassword', () => {
  it('schickt nichts fuer unbekannte, wartende und deaktivierte Konten', async () => {
    for (const user of [null, await baseUser({ approvedAt: null }), await baseUser({ isActive: false })]) {
      const { service, accountTokens } = setup(user);
      await expect(service.forgotPassword('ayse@example.org', 'de')).resolves.toBeUndefined();
      expect(accountTokens.issueForUser).not.toHaveBeenCalled();
    }
  });

  it('schickt fuer ein freigeschaltetes, aktives Konto', async () => {
    const { service, accountTokens } = setup(await baseUser());
    await service.forgotPassword('ayse@example.org', 'de');
    expect(accountTokens.issueForUser).toHaveBeenCalledWith(expect.objectContaining({ id: 'user-1' }), 'de');
  });
});
