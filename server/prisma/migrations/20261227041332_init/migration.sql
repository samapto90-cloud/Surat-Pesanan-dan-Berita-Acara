-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'OPERATOR');

-- CreateEnum
CREATE TYPE "JenisKelamin" AS ENUM ('L', 'P');

-- CreateEnum
CREATE TYPE "SkTipe" AS ENUM ('SK_WALIKOTA_PA', 'SK_PPK', 'SK_PPTK', 'SK_BPP', 'SK_PENGURUS_BARANG');

-- CreateEnum
CREATE TYPE "JenisDpa" AS ENUM ('MURNI', 'PERGESERAN', 'APBD_P');

-- CreateEnum
CREATE TYPE "SumberKontrak" AS ENUM ('INTERNAL', 'INAPROC', 'SPSE');

-- CreateEnum
CREATE TYPE "StatusSnapshot" AS ENUM ('AKTIF', 'DIREVISI', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "DisbursementStatus" AS ENUM ('DRAFT', 'MENUNGGU_TTD_HARDCOPY', 'TTD_TERUPLOAD', 'INPUT_SIPD_RI', 'SUDAH_DIBAYAR', 'DIARSIPKAN', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "PrintMode" AS ENUM ('DRAFT_WATERMARK', 'FINAL_PRINT');

-- CreateEnum
CREATE TYPE "UnlockStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "KategoriBukti" AS ENUM ('SCAN_SPK_TTD', 'SCAN_BA_TTD', 'SCAN_BUKTI_KAS_TTD', 'FOTO_DOKUMENTASI', 'BUKTI_INAPROC', 'BUKTI_SIPD_RI', 'BUKTI_TRANSFER_SP2D', 'SK_PEJABAT');

-- CreateEnum
CREATE TYPE "StatusDokumen" AS ENUM ('SAH', 'DIREVISI', 'DIBATALKAN');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "subKegiatanScopes" TEXT[],
    "mfaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "mfaRequired" BOOLEAN NOT NULL DEFAULT false,
    "failedLoginCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "csrfToken" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "mfaSatisfied" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MfaSecret" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "secretEnc" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MfaSecret_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasterPejabat" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "nip" TEXT NOT NULL,
    "jenisKelamin" "JenisKelamin" NOT NULL,
    "jabatan" TEXT NOT NULL,
    "skNomor" TEXT NOT NULL,
    "skTanggal" TIMESTAMP(3) NOT NULL,
    "skTipe" "SkTipe" NOT NULL,
    "berlakuDari" TIMESTAMP(3) NOT NULL,
    "berlakuSampai" TIMESTAMP(3) NOT NULL,
    "driveSkFileId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterPejabat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasterPaguRekening" (
    "id" UUID NOT NULL,
    "tahunAnggaran" INTEGER NOT NULL,
    "kodeRekening" TEXT NOT NULL,
    "kegiatan" TEXT NOT NULL,
    "subKegiatan" TEXT NOT NULL,
    "paguMurni" DECIMAL(18,2) NOT NULL,
    "paguAktif" DECIMAL(18,2) NOT NULL,
    "jenisDpa" "JenisDpa" NOT NULL,
    "versi" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterPaguRekening_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penyedia" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "direktur" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "npwpEncrypted" TEXT NOT NULL,
    "npwpHash" TEXT NOT NULL,
    "npwpLast4" TEXT NOT NULL,
    "bankNama" TEXT NOT NULL,
    "rekeningEncrypted" TEXT NOT NULL,
    "rekeningLast4" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Penyedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentSequence" (
    "id" UUID NOT NULL,
    "opdKode" TEXT NOT NULL,
    "tahun" INTEGER NOT NULL,
    "bulan" INTEGER NOT NULL,
    "jenisDokumen" TEXT NOT NULL,
    "lastNumber" INTEGER NOT NULL,

    CONSTRAINT "DocumentSequence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" UUID NOT NULL,
    "tahunAnggaran" INTEGER NOT NULL,
    "sumber" "SumberKontrak" NOT NULL,
    "subKegiatan" TEXT NOT NULL,
    "kodeRekening" TEXT NOT NULL,
    "nomorKontrak" TEXT NOT NULL,
    "namaPaket" TEXT NOT NULL,
    "nilaiKontrak" DECIMAL(18,2) NOT NULL,
    "metode" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "payload" JSONB NOT NULL,
    "penyediaId" UUID,
    "createdById" UUID NOT NULL,
    "updatedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContractItem" (
    "id" UUID NOT NULL,
    "contractId" UUID NOT NULL,
    "uraian" TEXT NOT NULL,
    "satuan" TEXT NOT NULL,
    "volume" DECIMAL(18,4) NOT NULL,
    "harga" DECIMAL(18,2) NOT NULL,

    CONSTRAINT "ContractItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContractSnapshot" (
    "id" UUID NOT NULL,
    "contractId" UUID NOT NULL,
    "disbursementId" UUID,
    "version" INTEGER NOT NULL,
    "snapshotJson" JSONB NOT NULL,
    "sha256Hash" TEXT NOT NULL,
    "statusSnapshot" "StatusSnapshot" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContractSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Disbursement" (
    "id" UUID NOT NULL,
    "contractId" UUID NOT NULL,
    "status" "DisbursementStatus" NOT NULL DEFAULT 'DRAFT',
    "printModeLast" "PrintMode",
    "printedAt" TIMESTAMP(3),
    "printVersion" INTEGER NOT NULL DEFAULT 1,
    "nomorAgenda" TEXT,
    "sipdRiRef" TEXT,
    "sipdRiTanggal" TIMESTAMP(3),
    "sp2dRef" TEXT,
    "tanggalBayar" TIMESTAMP(3),
    "nilaiBruto" DECIMAL(18,2) NOT NULL,
    "nilaiPajak" DECIMAL(18,2) NOT NULL,
    "nilaiBersih" DECIMAL(18,2) NOT NULL,
    "payload" JSONB NOT NULL,
    "createdById" UUID NOT NULL,
    "updatedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Disbursement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnlockRequest" (
    "id" UUID NOT NULL,
    "contractId" UUID NOT NULL,
    "disbursementId" UUID,
    "requestedById" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "UnlockStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" UUID,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UnlockRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attachment" (
    "id" UUID NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "kategoriBukti" "KategoriBukti" NOT NULL,
    "driveFileId" TEXT NOT NULL,
    "originalNameSanitized" TEXT NOT NULL,
    "mimeDetected" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256Checksum" TEXT NOT NULL,
    "uploadedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentVerification" (
    "id" UUID NOT NULL,
    "docCode" TEXT NOT NULL,
    "contractId" UUID NOT NULL,
    "disbursementId" UUID,
    "version" INTEGER NOT NULL,
    "jenisDokumen" TEXT NOT NULL,
    "nomorDokumen" TEXT NOT NULL,
    "tanggalDokumen" TIMESTAMP(3) NOT NULL,
    "statusDokumen" "StatusDokumen" NOT NULL,
    "sha256Hash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "prevHash" TEXT NOT NULL,
    "currentHash" TEXT NOT NULL,
    "actorId" UUID,
    "actorRole" TEXT,
    "actorMode" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "reason" TEXT,
    "diffJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Workspace" (
    "id" UUID NOT NULL,
    "tahunAnggaran" INTEGER NOT NULL,
    "stateJson" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "MfaSecret_userId_key" ON "MfaSecret"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "MasterPaguRekening_tahunAnggaran_kodeRekening_versi_key" ON "MasterPaguRekening"("tahunAnggaran", "kodeRekening", "versi");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentSequence_opdKode_tahun_bulan_jenisDokumen_key" ON "DocumentSequence"("opdKode", "tahun", "bulan", "jenisDokumen");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVerification_docCode_key" ON "DocumentVerification"("docCode");

-- CreateIndex
CREATE UNIQUE INDEX "Workspace_tahunAnggaran_key" ON "Workspace"("tahunAnggaran");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MfaSecret" ADD CONSTRAINT "MfaSecret_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_penyediaId_fkey" FOREIGN KEY ("penyediaId") REFERENCES "Penyedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContractItem" ADD CONSTRAINT "ContractItem_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContractSnapshot" ADD CONSTRAINT "ContractSnapshot_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Disbursement" ADD CONSTRAINT "Disbursement_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnlockRequest" ADD CONSTRAINT "UnlockRequest_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnlockRequest" ADD CONSTRAINT "UnlockRequest_disbursementId_fkey" FOREIGN KEY ("disbursementId") REFERENCES "Disbursement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVerification" ADD CONSTRAINT "DocumentVerification_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVerification" ADD CONSTRAINT "DocumentVerification_disbursementId_fkey" FOREIGN KEY ("disbursementId") REFERENCES "Disbursement"("id") ON DELETE SET NULL ON UPDATE CASCADE;
