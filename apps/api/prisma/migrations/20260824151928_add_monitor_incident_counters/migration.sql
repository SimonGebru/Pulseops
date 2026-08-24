-- AlterTable
ALTER TABLE "Monitor" ADD COLUMN     "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "consecutiveSuccesses" INTEGER NOT NULL DEFAULT 0;
