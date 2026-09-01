-- AlterTable: split "name" into "firstName"/"lastName"
ALTER TABLE "User" ADD COLUMN "firstName" TEXT;
ALTER TABLE "User" ADD COLUMN "lastName" TEXT NOT NULL DEFAULT '';

-- Backfill: existing display name moves entirely into firstName, lastName stays
-- empty until corrected by the user/admin (per product decision).
UPDATE "User" SET "firstName" = "name";

ALTER TABLE "User" ALTER COLUMN "firstName" SET NOT NULL;
ALTER TABLE "User" DROP COLUMN "name";
