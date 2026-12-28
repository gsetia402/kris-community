-- DropIndex
DROP INDEX "TournamentEntry_tournamentId_captainId_key";

-- AlterTable
ALTER TABLE "Tournament" ADD COLUMN     "categories" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "TournamentEntry" ADD COLUMN     "category" TEXT,
ADD COLUMN     "guestPhone" TEXT,
ADD COLUMN     "isGuestEntry" BOOLEAN NOT NULL DEFAULT false;
