import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import type { MailService } from '../mail/mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AccountTokensService } from './account-tokens.service.js';

const CONFIG: Record<string, string> = {
  PASSWORD_RESET_TOKEN_TTL_HOURS: '2',
  INVITATION_TOKEN_TTL_HOURS: '168',
  PASSWORD_RESET_MIN_INTERVAL_SECONDS: '60',
  PASSWORD_RESET_MAX_PER_HOUR: '3',
};

const USER = {
  id: 'user-1',
  email: 'ayse@example.org',
  firstName: 'Ayşe',
  lastName: 'Demir',
  passwordHash: 'hash',
  passwordChangedAt: null,
  role: 'VIEWER' as const,
  isActive: true,
  createdAt: new Date(),
};

function setup() {
  const created: Record<string, unknown>[] = [];

  const userToken = {
    create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
      created.push(data);
      return { id: 'token-1', ...data };
    }),
    updateMany: vi.fn(async () => ({ count: 1 })),
    findUnique: vi.fn(async () => null),
    findFirst: vi.fn(async () => null),
    count: vi.fn(async () => 0),
    delete: vi.fn(async () => ({})),
    deleteMany: vi.fn(async () => ({ count: 0 })),
  };

  const prisma = {
    userToken,
    user: { findUnique: vi.fn(async () => USER), update: vi.fn(async () => USER) },
    // Interaktive Transaktion: Callback direkt mit demselben Fake ausfuehren.
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(prisma)),
  } as unknown as PrismaService & { userToken: typeof userToken };

  const mail = { send: vi.fn(async () => undefined) } as unknown as MailService & { send: ReturnType<typeof vi.fn> };
  const config = new ConfigService();
  vi.spyOn(config, 'get').mockImplementation((key: string) => CONFIG[key] as never);

  return { service: new AccountTokensService(prisma, mail, config), prisma, mail, created };
}

describe('AccountTokensService', () => {
  it('speichert nur den SHA-256-Hash, nie den Rohtoken', async () => {
    const { service, mail, created } = setup();
    await service.issueForUser(USER, 'PASSWORD_RESET', 'de');

    const rawToken = (mail.send as ReturnType<typeof vi.fn>).mock.calls[0][0].params.token as string;
    expect(created).toHaveLength(1);
    expect(created[0].tokenHash).toBe(createHash('sha256').update(rawToken).digest('hex'));
    // Der Rohtoken darf in keinem gespeicherten Feld auftauchen.
    expect(JSON.stringify(created[0])).not.toContain(rawToken);
  });

  it('entwertet vorher offene Tokens desselben Zwecks', async () => {
    const { service, prisma } = setup();
    await service.issueForUser(USER, 'PASSWORD_RESET', 'de');
    expect(prisma.userToken.updateMany).toHaveBeenCalledWith({
      where: { userId: USER.id, purpose: 'PASSWORD_RESET', usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
  });

  it('waehlt das Template nach dem Zweck', async () => {
    const { service, mail } = setup();
    await service.issueForUser(USER, 'INVITATION', 'tr');
    expect(mail.send).toHaveBeenCalledWith(expect.objectContaining({ template: 'invitation', locale: 'tr' }));
  });

  it('nutzt fuer Einladungen die laengere Laufzeit', async () => {
    const { service, created } = setup();
    await service.issueForUser(USER, 'PASSWORD_RESET', 'de');
    const resetExpiry = (created[0].expiresAt as Date).getTime();

    const second = setup();
    await second.service.issueForUser(USER, 'INVITATION', 'de');
    const inviteExpiry = (second.created[0].expiresAt as Date).getTime();

    expect(inviteExpiry).toBeGreaterThan(resetExpiry);
  });

  it('loescht den Token wieder, wenn der Mailversand scheitert', async () => {
    // Sonst sperrt der Cooldown die Nutzerin 60 Sekunden fuer einen Fehler
    // aus, den sie nicht verursacht hat.
    const { service, prisma, mail } = setup();
    (mail.send as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('SMTP weg'));

    const sent = await service.issueForUser(USER, 'PASSWORD_RESET', 'de');

    expect(sent).toBe(false);
    expect(prisma.userToken.delete).toHaveBeenCalledWith({ where: { id: 'token-1' } });
  });

  it('meldet Erfolg, wenn die Mail rausging', async () => {
    const { service } = setup();
    await expect(service.issueForUser(USER, 'PASSWORD_RESET', 'de')).resolves.toBe(true);
  });

  describe('isCoolingDown', () => {
    it('greift, wenn der letzte Token juenger als das Mindestintervall ist', async () => {
      const { service, prisma } = setup();
      prisma.userToken.findFirst.mockResolvedValueOnce({ createdAt: new Date(Date.now() - 5_000) } as never);
      await expect(service.isCoolingDown(USER.id)).resolves.toBe(true);
    });

    it('greift nicht, wenn der letzte Token alt genug ist', async () => {
      const { service, prisma } = setup();
      prisma.userToken.findFirst.mockResolvedValueOnce({ createdAt: new Date(Date.now() - 120_000) } as never);
      await expect(service.isCoolingDown(USER.id)).resolves.toBe(false);
    });

    it('greift bei zu vielen Anforderungen pro Stunde', async () => {
      const { service, prisma } = setup();
      prisma.userToken.findFirst.mockResolvedValueOnce({ createdAt: new Date(Date.now() - 120_000) } as never);
      prisma.userToken.count.mockResolvedValueOnce(3 as never);
      await expect(service.isCoolingDown(USER.id)).resolves.toBe(true);
    });
  });

  describe('consume', () => {
    const cases = [
      ['unbekannter Token', null, 'RESET_TOKEN_INVALID'],
      ['bereits benutzt', { usedAt: new Date(), expiresAt: new Date(Date.now() + 1000), user: USER }, 'RESET_TOKEN_USED'],
      ['abgelaufen', { usedAt: null, expiresAt: new Date(Date.now() - 1000), user: USER }, 'RESET_TOKEN_EXPIRED'],
    ] as const;

    for (const [name, row, code] of cases) {
      it(`wirft ${code} bei: ${name}`, async () => {
        const { service, prisma } = setup();
        prisma.userToken.findUnique.mockResolvedValueOnce(row as never);
        await expect(service.consume('roh', 'neuesPasswort1')).rejects.toMatchObject({
          response: { codes: [code] },
        });
      });
    }

    it('wirft ACCOUNT_DISABLED fuer deaktivierte Konten', async () => {
      const { service, prisma } = setup();
      prisma.userToken.findUnique.mockResolvedValueOnce({
        usedAt: null,
        expiresAt: new Date(Date.now() + 1000),
        user: { ...USER, isActive: false },
      } as never);
      await expect(service.consume('roh', 'neuesPasswort1')).rejects.toMatchObject({
        response: { codes: ['ACCOUNT_DISABLED'] },
      });
    });

    it('setzt Passwort und passwordChangedAt und entwertet den Token', async () => {
      const { service, prisma } = setup();
      prisma.userToken.findUnique.mockResolvedValueOnce({
        id: 'token-1',
        userId: USER.id,
        usedAt: null,
        expiresAt: new Date(Date.now() + 1000),
        user: USER,
      } as never);

      await service.consume('roh', 'neuesPasswort1');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: USER.id },
        data: { passwordHash: expect.any(String), passwordChangedAt: expect.any(Date) },
      });
    });

    it('wirft RESET_TOKEN_USED, wenn zwei Anfragen gleichzeitig einloesen', async () => {
      // Der bedingte Claim trifft keine Zeile mehr -> count 0.
      const { service, prisma } = setup();
      prisma.userToken.findUnique.mockResolvedValueOnce({
        id: 'token-1',
        userId: USER.id,
        usedAt: null,
        expiresAt: new Date(Date.now() + 1000),
        user: USER,
      } as never);
      prisma.userToken.updateMany.mockResolvedValueOnce({ count: 0 } as never);

      await expect(service.consume('roh', 'neuesPasswort1')).rejects.toMatchObject({
        response: { codes: ['RESET_TOKEN_USED'] },
      });
    });
  });
});
