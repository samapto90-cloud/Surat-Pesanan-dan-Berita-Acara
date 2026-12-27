-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN "seq" BIGSERIAL NOT NULL;
CREATE UNIQUE INDEX "AuditLog_seq_key" ON "AuditLog"("seq");
