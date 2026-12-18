-- AlterTable
ALTER TABLE "EventRegistration" ADD COLUMN     "isCoHost" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "withdrawReason" TEXT;
