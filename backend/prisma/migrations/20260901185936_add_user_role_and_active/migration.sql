-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'EDITOR', 'VIEWER');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'VIEWER';

-- Backfill: users created before RBAC already had full access, so keep them as ADMIN
-- instead of silently downgrading them to VIEWER.
UPDATE "User" SET "role" = 'ADMIN';
