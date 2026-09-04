import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { PrismaClient } from '../src/generated/prisma/client.js';

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

/**
 * Prueft, ob das konfigurierte Passwort dem bereits gespeicherten entspricht.
 * Ein unlesbarer Hash gilt als "anders", damit der Seed ihn ersetzen kann.
 */
const isSamePassword = async (hash: string, password: string): Promise<boolean> => {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
};

async function main() {
  const adapter = new PrismaPg({ connectionString: requireEnv('DATABASE_URL') });
  const prisma = new PrismaClient({ adapter });

  const email = requireEnv('SEED_ADMIN_EMAIL');
  const password = requireEnv('SEED_ADMIN_PASSWORD');
  const firstName = requireEnv('SEED_ADMIN_FIRST_NAME');
  const lastName = process.env.SEED_ADMIN_LAST_NAME ?? '';

  const existing = await prisma.user.findUnique({ where: { email } });

  // Der Admin ist immer freigeschaltet — er ist der Notzugang, und nur
  // Admins koennen freischalten. Ohne das waere der erste Deploy ein
  // Deadlock. Ein bestehendes approvedAt bleibt erhalten.
  //
  // Der Seed laeuft bei JEDEM Container-Start (siehe docker-entrypoint.sh).
  // Ist das Passwort unveraendert, darf er den Hash deshalb nicht neu
  // schreiben: mit passwordChangedAt wuerde sonst jeder Deploy den Admin
  // abmelden. Ein argon2-Hash ist bei gleichem Passwort nie identisch
  // (eigenes Salt), ein Hash-Vergleich reicht also nicht — es braucht verify.
  if (existing && (await isSamePassword(existing.passwordHash, password))) {
    const user = await prisma.user.update({
      where: { email },
      data: { firstName, lastName, role: 'ADMIN', isActive: true, approvedAt: existing.approvedAt ?? new Date() },
    });
    console.log(`Admin user unchanged: ${user.email}`);
  } else {
    const passwordHash = await argon2.hash(password);
    const user = await prisma.user.upsert({
      where: { email },
      // Ein tatsaechlich geaendertes Passwort entwertet bestehende Sessions —
      // genau wie ein Reset ueber die App. Beim Neuanlegen bleibt
      // passwordChangedAt null: es gibt noch keine Sessions zu entwerten.
      update: {
        passwordHash,
        passwordChangedAt: new Date(),
        firstName,
        lastName,
        role: 'ADMIN',
        isActive: true,
        approvedAt: existing?.approvedAt ?? new Date(),
      },
      create: { email, passwordHash, firstName, lastName, role: 'ADMIN', isActive: true, approvedAt: new Date() },
    });
    console.log(`Seeded admin user: ${user.email}`);
  }

  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});
