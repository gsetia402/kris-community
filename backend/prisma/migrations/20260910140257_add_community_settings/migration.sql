-- AlterTable
ALTER TABLE "Community" ADD COLUMN     "guidelines" TEXT,
ADD COLUMN     "joinType" TEXT NOT NULL DEFAULT 'OPEN',
ADD COLUMN     "membershipFee" DOUBLE PRECISION,
ADD COLUMN     "membershipType" TEXT NOT NULL DEFAULT 'FREE';
