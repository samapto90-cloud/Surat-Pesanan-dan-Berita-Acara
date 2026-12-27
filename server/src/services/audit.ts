import type { AuditLog, Prisma, PrismaClient } from "@prisma/client";
import { canonicalJson, sha256Hex } from "../security/crypto.js";

const GENESIS_HASH = "GENESIS";
const AUDIT_LOCK_ID = 742026001;

export interface AuditEntryInput {
  actorId?: string | null;
  actorRole?: string | null;
  actorMode?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  reason?: string | null;
  diffJson?: Record<string, unknown> | Prisma.InputJsonValue | null;
}

function computeAuditHash(params: {
  prevHash: string;
  createdAtIso: string;
  actorId: string;
  actorRole: string;
  actorMode: string;
  action: string;
  entityType: string;
  entityId: string;
  reason: string | null;
  diffJson: Record<string, unknown> | null;
}): string {
  const payload = [
    params.prevHash,
    params.createdAtIso,
    params.actorId,
    params.actorRole,
    params.actorMode,
    params.action,
    params.entityType,
    params.entityId,
    params.reason ?? "",
    canonicalJson(params.diffJson ?? null)
  ].join("|");

  return sha256Hex(payload);
}

/**
 * WAJIB dipanggil di dalam transaksi Prisma (tx) yang sama dengan mutasi data.
 */
export async function writeAuditLog(tx: Prisma.TransactionClient, input: AuditEntryInput) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${AUDIT_LOCK_ID})`;

  const last = await tx.auditLog.findFirst({
    orderBy: { seq: "desc" },
    select: { currentHash: true }
  });

  const prevHash = last?.currentHash ?? GENESIS_HASH;
  const createdAt = new Date();
  const actorMode = input.actorMode ?? "NORMAL";
  const actorId = input.actorId ?? "";
  const actorRole = input.actorRole ?? "";
  const entityId = input.entityId ?? "";
  const diffJson = (input.diffJson ?? null) as Record<string, unknown> | null;

  const currentHash = computeAuditHash({
    prevHash,
    createdAtIso: createdAt.toISOString(),
    actorId,
    actorRole,
    actorMode,
    action: input.action,
    entityType: input.entityType,
    entityId,
    reason: input.reason ?? null,
    diffJson
  });

  return tx.auditLog.create({
    data: {
      prevHash,
      currentHash,
      actorId: input.actorId || null,
      actorRole: input.actorRole || null,
      actorMode,
      ipAddress: (input.ipAddress || "").slice(0, 64) || null,
      userAgent: (input.userAgent || "").slice(0, 300) || null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId || null,
      reason: input.reason ?? null,
      diffJson: (input.diffJson ?? undefined) as Prisma.InputJsonValue | undefined,
      createdAt
    }
  });
}

export interface AuditIntegrityResult {
  status: "VALID" | "TAMPERED";
  checkedCount: number;
  checked: number;
  headHash: string;
  brokenAtSeq?: string;
  brokenAtId?: string;
  brokenAt?: string;
  reason?: string;
}

/**
 * Verifikasi seluruh rantai SHA-256 dari baris pertama hingga terakhir.
 */
export async function verifyAuditChain(prisma: PrismaClient): Promise<AuditIntegrityResult> {
  const batchSize = 500;
  let lastSeq: bigint | null = null;
  let expectedPrev = GENESIS_HASH;
  let checkedCount = 0;

  while (true) {
    const rows: AuditLog[] = await prisma.auditLog.findMany({
      where: lastSeq !== null ? { seq: { gt: lastSeq } } : undefined,
      orderBy: { seq: "asc" },
      take: batchSize
    });
    if (rows.length === 0) break;

    for (const row of rows) {
      if (row.prevHash !== expectedPrev) {
        return {
          status: "TAMPERED",
          checkedCount,
          checked: checkedCount,
          headHash: expectedPrev,
          brokenAtSeq: row.seq.toString(),
          brokenAtId: row.id,
          brokenAt: row.id,
          reason: "prevHash tidak cocok dengan currentHash baris sebelumnya"
        };
      }

      const recomputed = computeAuditHash({
        prevHash: row.prevHash,
        createdAtIso: row.createdAt.toISOString(),
        actorId: row.actorId ?? "",
        actorRole: row.actorRole ?? "",
        actorMode: row.actorMode,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId ?? "",
        reason: row.reason ?? null,
        diffJson: (row.diffJson as Record<string, unknown> | null) ?? null
      });

      if (recomputed !== row.currentHash) {
        return {
          status: "TAMPERED",
          checkedCount,
          checked: checkedCount,
          headHash: expectedPrev,
          brokenAtSeq: row.seq.toString(),
          brokenAtId: row.id,
          brokenAt: row.id,
          reason: "Isi log telah dimodifikasi (SHA-256 tidak sesuai)"
        };
      }

      expectedPrev = row.currentHash;
      lastSeq = row.seq;
      checkedCount += 1;
    }
  }

  return {
    status: "VALID",
    checkedCount,
    checked: checkedCount,
    headHash: expectedPrev
  };
}
