-- Bestehende Konten gelten als freigeschaltet, datiert auf ihre Anlage.
-- Ohne diesen Backfill sperrt der Deploy jede bestehende Nutzerin aus,
-- inklusive des einzigen Admins.
ALTER TABLE "User" ADD COLUMN     "approvedAt" TIMESTAMP(3);
UPDATE "User" SET "approvedAt" = "createdAt";

-- Der Einladungs-Flow ist weg: jede setzt ihr Passwort bei der Registrierung
-- selbst, passwordHash ist also nie mehr NULL. Konten ohne Hash sind nie
-- angenommene Einladungen; sie koennen sich neu registrieren. Ohne dieses
-- DELETE scheitert das folgende SET NOT NULL.
-- Gefahrlos: wer sich nie angemeldet hat, hat keine Transaktionen erzeugt
-- (Transaction.createdById ist ON DELETE RESTRICT und wuerde sonst blocken),
-- und die UserToken-Zeilen raeumt ON DELETE CASCADE ab.
DELETE FROM "User" WHERE "passwordHash" IS NULL;
ALTER TABLE "User" ALTER COLUMN "passwordHash" SET NOT NULL;
