-- AlterTable
ALTER TABLE "Session" ADD COLUMN "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE "Session" SET "lastActivityAt" = "lastSeenAt";
ALTER TABLE "Session" DROP COLUMN "lastSeenAt";

ALTER TABLE "Session" ADD COLUMN "mfaVerifiedAt" TIMESTAMP(3);
UPDATE "Session" SET "mfaVerifiedAt" = CASE WHEN "mfaSatisfied" THEN CURRENT_TIMESTAMP ELSE NULL END;
ALTER TABLE "Session" DROP COLUMN "mfaSatisfied";
