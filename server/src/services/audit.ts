import type { Prisma, PrismaClient } from "@prisma/client";
import { sha256Hex } from "../security/crypto.js";

type Tx = Prisma.TransactionClient | PrismaClient;

export type AuditInput = {
  actorId?: string | null;
  actorRole?: string | null;
  actorMode: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  reason?: string | null;
  diffJson?: Prisma.InputJsonValue | null;
};

function canonical(row: {
  prevHash: string;
  actorId?: string | null;
  actorRole?: string | null;
  actorMode: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  reason?: string | null;
  diffJson?: unknown;
  createdAt: Date;
}): string {
  return JSON.stringify({
    prevHash: row.prevHash,
    actorId: row.actorId || null,
    actorRole: row.actorRole || null,
    actorMode: row.actorMode,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId || null,
    reason: row.reason || null,
    diffJson: row.diffJson ?? null,
    createdAt: row.createdAt.toISOString()
  });
}

export async function writeAuditLog(tx: Tx, input: AuditInput) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(872341)`;
  const last = await tx.auditLog.findFirst({ orderBy: { createdAt: "desc" } });
  const prevHash = last?.currentHash || "GENESIS";
  const createdAt = new Date();
  const currentHash = sha256Hex(canonical({ ...input, prevHash, createdAt }));
  return tx.auditLog.create({
    data: {
      prevHash,
      currentHash,
      actorId: input.actorId || null,
      actorRole: input.actorRole || null,
      actorMode: input.actorMode,
      ipAddress: input.ipAddress || null,
      userAgent: input.userAgent || null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId || null,
      reason: input.reason || null,
      diffJson: input.diffJson ?? undefined,
      createdAt
    }
  });
}

export async function verifyAuditChain(tx: Tx): Promise<{ status: "VALID" | "TAMPERED"; checked: number; brokenAt?: string }> {
  const rows = await tx.auditLog.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
  let prev = "GENESIS";
  for (const row of rows) {
    const expected = sha256Hex(canonical({ ...row, prevHash: prev }));
    if (row.prevHash !== prev || row.currentHash !== expected) {
      return { status: "TAMPERED", checked: rows.length, brokenAt: row.id };
    }
    prev = row.currentHash;
  }
  return { status: "VALID", checked: rows.length };
}
