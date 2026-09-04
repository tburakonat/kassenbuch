import type { MailService } from '../mail/mail.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

const USER = {
  id: 'user-1',
  email: 'ayse@example.org',
  firstName: 'Ayşe',
  lastName: 'Demir',
  passwordHash: 'hash',
  passwordChangedAt: null,
  approvedAt: null as Date | null,
  role: 'VIEWER' as const,
  isActive: true,
  createdAt: new Date(),
};

function setup(user: typeof USER | null = USER) {
  const prisma = {
    user: {
      findUnique: vi.fn(async () => user),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...USER, ...data })),
      count: vi.fn(async () => 1),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...USER, ...data })),
      findMany: vi.fn(async () => []),
    },
  } as unknown as PrismaService & { user: Record<string, ReturnType<typeof vi.fn>> };

  const mail = { send: vi.fn(async () => undefined) } as unknown as MailService & {
    send: ReturnType<typeof vi.fn>;
  };

  return { service: new UsersService(prisma, mail), prisma, mail };
}

describe('UsersService.approve', () => {
  it('setzt approvedAt und verschickt die Freischaltungs-Mail', async () => {
    const { service, prisma, mail } = setup();
    await service.approve(USER.id, 'tr');

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { approvedAt: expect.any(Date) } }),
    );
    expect(mail.send).toHaveBeenCalledWith(
      expect.objectContaining({ template: 'account-approved', locale: 'tr', idempotencyKey: `approved:${USER.id}` }),
    );
  });

  it('ist idempotent und schickt beim zweiten Mal KEINE zweite Mail', async () => {
    const { service, prisma, mail } = setup({ ...USER, approvedAt: new Date('2026-01-01') });
    await service.approve(USER.id);

    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('wirft USER_NOT_FOUND fuer eine unbekannte id', async () => {
    const { service } = setup(null);
    await expect(service.approve('weg')).rejects.toMatchObject({ response: { codes: ['USER_NOT_FOUND'] } });
  });

  it('meldet MAIL_SEND_FAILED, wenn die Mail scheitert — die Freischaltung bleibt', async () => {
    const { service, prisma, mail } = setup();
    mail.send.mockRejectedValueOnce(new Error('SMTP weg'));

    await expect(service.approve(USER.id)).rejects.toMatchObject({ response: { codes: ['MAIL_SEND_FAILED'] } });
    // Wichtig: das Konto ist trotzdem freigeschaltet, der Admin kann der
    // Person selbst Bescheid geben.
    expect(prisma.user.update).toHaveBeenCalled();
  });
});

describe('UsersService.countActiveAdmins', () => {
  it('zaehlt wartende Admins nicht mit', async () => {
    // Sonst koennte sich der letzte echte Admin degradieren, weil ein Konto
    // mitgezaehlt wird, das sich gar nicht anmelden kann.
    const { service, prisma } = setup();
    await service.countActiveAdmins();

    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { role: 'ADMIN', isActive: true, approvedAt: { not: null } },
    });
  });
});

describe('UsersService.update — Schutz des letzten Admins', () => {
  it('blockiert nicht, wenn das Ziel ein WARTENDER Admin ist', async () => {
    // Regression: countActiveAdmins zaehlt wartende Admins nicht mit. Ohne die
    // targetCountsAsAdmin-Einschraenkung stand die Zaehlung bei 1 und der
    // Guard verhinderte, ein wartendes Admin-Konto abzulehnen.
    const { service, prisma } = setup({ ...USER, role: 'ADMIN' as never, approvedAt: null });
    prisma.user.count.mockResolvedValue(1 as never);

    await expect(service.update(USER.id, { isActive: false }, 'anderer-admin')).resolves.toBeDefined();
    expect(prisma.user.count).not.toHaveBeenCalled();
  });

  it('blockiert, wenn das Ziel der letzte handlungsfaehige Admin ist', async () => {
    const { service, prisma } = setup({
      ...USER,
      role: 'ADMIN' as never,
      approvedAt: new Date('2026-01-01'),
      isActive: true,
    });
    prisma.user.count.mockResolvedValue(1 as never);

    await expect(service.update(USER.id, { isActive: false }, 'anderer-admin')).rejects.toMatchObject({
      response: { codes: ['LAST_ADMIN_REQUIRED'] },
    });
  });
});

describe('UsersService.registerSelf', () => {
  it('setzt weder role noch approvedAt noch isActive', async () => {
    const { service, prisma } = setup();
    await service.registerSelf({
      email: 'neu@example.org',
      firstName: 'Neu',
      lastName: 'Nutzerin',
      passwordHash: 'hash',
    });

    const data = prisma.user.create.mock.calls[0][0].data;
    expect(Object.keys(data).sort()).toEqual(['email', 'firstName', 'lastName', 'passwordHash']);
  });
});

describe('UsersService.list', () => {
  it('sortiert Wartende nach oben', async () => {
    const { service, prisma } = setup();
    await service.list();

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ approvedAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'asc' }],
      }),
    );
  });
});
