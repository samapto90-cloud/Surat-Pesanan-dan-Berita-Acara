import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { z } from "zod";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Prisma, PrismaClient, Role, User } from "@prisma/client";
import { prisma } from "./db.js";
import { allowedOrigins, type Env } from "./env.js";
import { decryptField, digitsOnly, encryptField, hmacHex, maskLast4, randomToken, sha256Hex } from "./security/crypto.js";
import {
  clearSessionCookie,
  createRotatedSession,
  hasSubKegiatanScope,
  hashPassword,
  sessionCookieName,
  setSessionCookie,
  verifyMutationOrigin,
  verifyPassword,
  type AuthUser
} from "./security/auth.js";
import { assertSafeUpload } from "./security/upload.js";
import { sanitizeFilename, sanitizeFolderSegment, sanitizeSpreadsheetCell } from "./security/sanitize.js";
import { writeAuditLog, verifyAuditChain } from "./services/audit.js";
import {
  blockersOf,
  evaluateGuards,
  findingsOf,
  mapMetodePengadaan,
  validateNipAgainstProfile,
  type EvaluateGuardsInput,
  type OfficialCheckInput
} from "./services/smartAudit.js";
import { readUpload, storeUpload } from "./services/drive.js";
import { isImmutablePaid, isLockedStatus, nextStatus } from "./services/workflow.js";
import { clientIp, httpError, sendError } from "./http.js";
import { buildWorkbook } from "./xlsx.js";
import { zipBuffers } from "./zip.js";

const uuid = z.string().uuid();

type Authed = { user: User; sessionId: string; actorMode: string };
type PrismaTx = Prisma.TransactionClient | PrismaClient;

function actorMode(user: User): string {
  return user.role === "ADMIN" ? "ADMIN_OVERRIDE" : "OPERATOR";
}

function inScope(user: User, subKegiatan: string): boolean {
  return hasSubKegiatanScope({
    id: user.id,
    email: user.email,
    nama: user.nama,
    role: user.role,
    subKegiatanScopes: user.subKegiatanScopes,
    mfaEnabled: user.mfaEnabled,
    mfaRequired: user.mfaRequired || user.role === "ADMIN",
    sessionId: "",
    mfaVerifiedAt: null
  }, subKegiatan);
}

export async function buildApp(env: Env) {
  const app = Fastify({ logger: false, trustProxy: env.TRUST_PROXY });
  const origins = allowedOrigins(env);
  const drive = env.drive;
  const cookieSecure = env.COOKIE_SECURE;
  const idleMs = env.SESSION_IDLE_MINUTES * 60 * 1000;
  const absMs = env.SESSION_MAX_HOURS * 60 * 60 * 1000;

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https://maps.gstatic.com", "https://maps.google.com", "https://www.google.com"],
        frameSrc: ["'self'", "https://www.google.com", "https://maps.google.com"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: env.COOKIE_SECURE ? [] : null
      }
    },
    hsts: { maxAge: 31536000, includeSubDomains: true }
  });
  await app.register(cors, { origin: origins, credentials: true });
  await app.register(cookie);
  await app.register(multipart, { limits: { fileSize: env.MAX_UPLOAD_BYTES } });
  await app.register(rateLimit, { global: false });

  app.setErrorHandler((err, _req, reply) => sendError(reply, err));

  app.get("/api/health", async () => {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true };
  });

  app.addHook("onRequest", async (req, reply) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !req.url.startsWith("/api/public/")) {
      if (!verifyMutationOrigin(req, reply, env)) return;
      if (req.url !== "/api/auth/login" && req.url !== "/api/auth/mfa/verify" && req.url !== "/api/auth/mfa/enroll") {
        const csrfCookie = req.cookies.spba_csrf;
        const csrfHeader = String(req.headers["x-csrf-token"] || "");
        if (!csrfCookie || csrfCookie !== csrfHeader) throw httpError(403, "Token CSRF tidak valid");
      }
    }
    reply.header("X-Content-Type-Options", "nosniff");
  });

  async function current(req: FastifyRequest, opts?: { allowPendingMfa?: boolean }): Promise<Authed> {
    const token = req.cookies[sessionCookieName(env)];
    if (!token) throw httpError(401, "Belum masuk");
    const session = await prisma.session.findUnique({ where: { tokenHash: sha256Hex(token) }, include: { user: true } });
    if (!session || session.revokedAt || session.expiresAt < new Date()) throw httpError(401, "Sesi berakhir");
    if (Date.now() - session.lastActivityAt.getTime() > idleMs) {
      await prisma.session.deleteMany({ where: { id: session.id } });
      throw httpError(401, "Sesi menganggur berakhir");
    }
    if (!session.user.isActive) throw httpError(403, "Akun nonaktif");
    if (!opts?.allowPendingMfa && (session.user.role === "ADMIN" || session.user.mfaRequired) && !session.mfaVerifiedAt) {
      throw httpError(401, "MFA diperlukan");
    }
    await prisma.session.update({ where: { id: session.id }, data: { lastActivityAt: new Date() } });
    req.authUser = {
      id: session.user.id,
      email: session.user.email,
      nama: session.user.nama,
      role: session.user.role,
      subKegiatanScopes: session.user.subKegiatanScopes,
      mfaEnabled: session.user.mfaEnabled,
      mfaRequired: session.user.mfaRequired || session.user.role === "ADMIN",
      sessionId: session.id,
      mfaVerifiedAt: session.mfaVerifiedAt
    } satisfies AuthUser;
    return { user: session.user, sessionId: session.id, actorMode: actorMode(session.user) };
  }

  function requireRole(user: User, role: Role) {
    if (user.role !== role && !(role === "OPERATOR" && user.role === "ADMIN")) throw httpError(403, "Tidak berwenang");
  }

  async function audit(req: FastifyRequest, user: User | null, action: string, entityType: string, entityId?: string, reason?: string, diff?: unknown) {
    await prisma.$transaction(async (tx) => {
      await writeAuditLog(tx, {
        actorId: user?.id,
        actorRole: user?.role,
        actorMode: user ? actorMode(user) : "SYSTEM",
        ipAddress: clientIp(req),
        userAgent: String(req.headers["user-agent"] || ""),
        action,
        entityType,
        entityId,
        reason,
        diffJson: diff as never
      });
    });
  }

  async function issueSession(reply: FastifyReply, user: User, req: FastifyRequest, mfaVerified: boolean) {
    await prisma.session.deleteMany({ where: { userId: user.id } });
    const csrf = randomToken(16);
    const token = await createRotatedSession(prisma, env, {
      userId: user.id,
      ipAddress: clientIp(req),
      userAgent: String(req.headers["user-agent"] || ""),
      mfaVerifiedAt: mfaVerified ? new Date() : null,
      csrfToken: csrf
    });
    setSessionCookie(reply, env, token);
    reply.setCookie("spba_csrf", csrf, { httpOnly: false, secure: cookieSecure, sameSite: "lax", path: "/" });
    return csrf;
  }

  app.post("/api/auth/login", { config: { rateLimit: { max: 20, timeWindow: "15 minutes" } } }, async (req, reply) => {
    const body = z.object({ login: z.string().min(1), password: z.string().min(1), year: z.string().optional() }).strict().parse(req.body);
    const login = body.login.trim().toLowerCase();
    const user = await prisma.user.findFirst({ where: { OR: [{ email: login }, { email: `${login}@disdik.local` }] } });
    const fail = async (message: string, code = 401) => {
      if (user) {
        const failed = user.failedLoginCount + 1;
        const lockedUntil = failed >= 5 ? new Date(Date.now() + Math.min(60, 15 * 2 ** Math.max(0, failed - 5)) * 60 * 1000) : user.lockedUntil;
        await prisma.user.update({ where: { id: user.id }, data: { failedLoginCount: failed, lockedUntil } });
      }
      throw httpError(code, message);
    };
    if (!user || !user.isActive) await fail("Nama pengguna atau kata sandi salah");
    if (user!.lockedUntil && user!.lockedUntil > new Date()) throw httpError(423, "Akun terkunci sementara");
    const ok = await verifyPassword(user!.passwordHash, body.password);
    if (!ok) await fail("Nama pengguna atau kata sandi salah");
    await prisma.user.update({ where: { id: user!.id }, data: { failedLoginCount: 0, lockedUntil: null } });
    const needsMfa = user!.role === "ADMIN" || user!.mfaRequired;
    const csrf = await issueSession(reply, user!, req, !needsMfa);
    await audit(req, user!, "LOGIN", "User", user!.id);
    return {
      csrf,
      year: body.year || "2026",
      mfaRequired: needsMfa,
      mfaEnroll: needsMfa && !user!.mfaEnabled,
      user: { id: user!.id, email: user!.email, nama: user!.nama, role: user!.role, subKegiatanScopes: user!.subKegiatanScopes }
    };
  });

  app.post("/api/auth/mfa/enroll", async (req, reply) => {
    const auth = await current(req, { allowPendingMfa: true });
    const session = await prisma.session.findUnique({ where: { id: auth.sessionId }, include: { user: true } });
    if (!session) throw httpError(401, "Sesi tidak valid");
    const secret = authenticator.generateSecret();
    const packed = encryptField(env.FIELD_ENCRYPTION_KEY, secret);
    await prisma.mfaSecret.upsert({ where: { userId: session.userId }, update: { secretEnc: packed }, create: { userId: session.userId, secretEnc: packed } });
    const otpauth = authenticator.keyuri(session.user.email, env.MFA_ISSUER, secret);
    return { secret, otpauth, qr: await QRCode.toDataURL(otpauth) };
  });

  app.post("/api/auth/mfa/verify", async (req, reply) => {
    const body = z.object({ code: z.string().min(6) }).strict().parse(req.body);
    const auth = await current(req, { allowPendingMfa: true });
    const session = await prisma.session.findUnique({ where: { id: auth.sessionId }, include: { user: { include: { mfaSecret: true } } } });
    if (!session?.user.mfaSecret) throw httpError(400, "MFA belum didaftarkan");
    const secret = decryptField(env.FIELD_ENCRYPTION_KEY, session.user.mfaSecret.secretEnc);
    if (!authenticator.check(body.code, secret)) throw httpError(401, "Kode MFA salah");
    await prisma.user.update({ where: { id: session.userId }, data: { mfaEnabled: true } });
    await prisma.session.update({ where: { id: session.id }, data: { mfaVerifiedAt: new Date() } });
    await audit(req, session.user, "MFA_VERIFY", "User", session.userId);
    return { ok: true, csrf: session.csrfToken };
  });

  app.post("/api/auth/logout", async (req, reply) => {
    const auth = await current(req, { allowPendingMfa: true }).catch(() => null);
    if (auth) await prisma.session.deleteMany({ where: { id: auth.sessionId } });
    clearSessionCookie(reply, env);
    reply.clearCookie("spba_csrf", { path: "/" });
    return { ok: true };
  });

  app.get("/api/auth/me", async (req) => {
    const auth = await current(req);
    return { user: { id: auth.user.id, email: auth.user.email, nama: auth.user.nama, role: auth.user.role, subKegiatanScopes: auth.user.subKegiatanScopes }, csrf: req.cookies.spba_csrf };
  });

  app.get("/api/workspace/:year", async (req) => {
    await current(req);
    const year = Number((req.params as { year: string }).year);
    const row = await prisma.workspace.findUnique({ where: { tahunAnggaran: year } });
    return { state: row?.stateJson || null };
  });

  app.put("/api/workspace/:year", async (req) => {
    const auth = await current(req);
    const year = Number((req.params as { year: string }).year);
    const body = z.object({ state: z.record(z.string(), z.unknown()) }).strict().parse(req.body);
    const paid = await prisma.disbursement.findFirst({ where: { status: { in: ["SUDAH_DIBAYAR", "DIARSIPKAN"] }, contract: { tahunAnggaran: year } } });
    if (paid && auth.user.role === "OPERATOR") {
      // workspace save remains allowed for unlocked drafts; paid rows are protected on dedicated routes
    }
    await prisma.workspace.upsert({
      where: { tahunAnggaran: year },
      update: { stateJson: body.state as never },
      create: { tahunAnggaran: year, stateJson: body.state as never }
    });
    await audit(req, auth.user, "WORKSPACE_SAVE", "Workspace", String(year));
    return { ok: true };
  });

  app.get("/api/penyedia", async (req) => {
    await current(req);
    const rows = await prisma.penyedia.findMany({ orderBy: { nama: "asc" } });
    return rows.map((r) => ({
      id: r.id, nama: r.nama, direktur: r.direktur, alamat: r.alamat, bankNama: r.bankNama,
      npwpMasked: maskLast4(r.npwpLast4), rekeningMasked: maskLast4(r.rekeningLast4)
    }));
  });

  app.post("/api/penyedia", async (req) => {
    const auth = await current(req);
    const body = z.object({
      nama: z.string().min(1), direktur: z.string().min(1), alamat: z.string().min(1),
      npwp: z.string().min(8), bankNama: z.string().min(1), rekening: z.string().min(4)
    }).strict().parse(req.body);
    const npwp = digitsOnly(body.npwp);
    const rekening = digitsOnly(body.rekening);
    const row = await prisma.penyedia.create({
      data: {
        nama: body.nama, direktur: body.direktur, alamat: body.alamat, bankNama: body.bankNama,
        npwpEncrypted: encryptField(env.FIELD_ENCRYPTION_KEY, npwp),
        npwpHash: hmacHex(env.NPWP_HMAC_KEY, npwp),
        npwpLast4: npwp.slice(-4),
        rekeningEncrypted: encryptField(env.FIELD_ENCRYPTION_KEY, rekening),
        rekeningLast4: rekening.slice(-4)
      }
    });
    await audit(req, auth.user, "PENYEDIA_CREATE", "Penyedia", row.id);
    return { id: row.id, npwpMasked: maskLast4(row.npwpLast4), rekeningMasked: maskLast4(row.rekeningLast4) };
  });

  app.post("/api/penyedia/:id/reveal-sensitive", async (req) => {
    const auth = await current(req);
    const id = uuid.parse((req.params as { id: string }).id);
    const body = z.object({ reason: z.string().min(8) }).strict().parse(req.body);
    const row = await prisma.penyedia.findUnique({ where: { id } });
    if (!row) throw httpError(404, "Penyedia tidak ditemukan");
    if (auth.user.role === "OPERATOR") {
      const contract = await prisma.contract.findFirst({ where: { penyediaId: id } });
      if (contract && !inScope(auth.user, contract.subKegiatan)) throw httpError(403, "Di luar lingkup subkegiatan");
    }
    await audit(req, auth.user, "REVEAL_SENSITIVE", "Penyedia", id, body.reason);
    return {
      npwp: decryptField(env.FIELD_ENCRYPTION_KEY, row.npwpEncrypted),
      rekening: decryptField(env.FIELD_ENCRYPTION_KEY, row.rekeningEncrypted)
    };
  });

  app.post("/api/contracts", async (req) => {
    const auth = await current(req);
    const body = z.object({
      tahunAnggaran: z.number().int(),
      sumber: z.enum(["INTERNAL", "INAPROC", "SPSE"]),
      subKegiatan: z.string().min(1),
      kodeRekening: z.string().min(1),
      nomorKontrak: z.string().min(1),
      namaPaket: z.string().min(1),
      nilaiKontrak: z.number().positive(),
      metode: z.string().min(1),
      penyediaId: uuid.optional(),
      payload: z.record(z.string(), z.unknown()).default({})
    }).strict().parse(req.body);
    if (!inScope(auth.user, body.subKegiatan)) throw httpError(403, "Di luar lingkup subkegiatan");
    const created = await prisma.$transaction(async (tx) => {
      const penyedia = body.penyediaId ? await tx.penyedia.findUnique({ where: { id: body.penyediaId } }) : null;
      const guards = await evaluateGuards(tx, await buildGuardInput(tx, {
        tahunAnggaran: body.tahunAnggaran,
        kodeRekening: body.kodeRekening,
        metode: body.metode,
        namaPaket: body.namaPaket,
        nilaiKontrak: body.nilaiKontrak,
        nilaiBrutoPengajuan: 0,
        npwpHash: penyedia?.npwpHash || "",
        nomorKontrak: body.nomorKontrak,
        payload: body.payload
      }));
      if (guards.blockers.some((issue) => issue.code === "PAGU_NOT_FOUND")) throw httpError(400, guards.blockers.find((issue) => issue.code === "PAGU_NOT_FOUND")!.message);
      if (guards.blockers.some((issue) => issue.code === "OVER_BUDGET")) throw httpError(409, guards.blockers.find((issue) => issue.code === "OVER_BUDGET")!.message);
      if (guards.blockers.length) throw httpError(422, guards.blockers[0].message);
      return tx.contract.create({
        data: {
          tahunAnggaran: body.tahunAnggaran,
          sumber: body.sumber,
          subKegiatan: body.subKegiatan,
          kodeRekening: body.kodeRekening,
          nomorKontrak: body.nomorKontrak,
          namaPaket: body.namaPaket,
          nilaiKontrak: body.nilaiKontrak,
          metode: body.metode,
          penyediaId: body.penyediaId,
          payload: body.payload as never,
          createdById: auth.user.id,
          updatedById: auth.user.id
        }
      });
    });
    await audit(req, auth.user, "CONTRACT_CREATE", "Contract", created.id, undefined, { nilaiKontrak: body.nilaiKontrak });
    return created;
  });

  app.get("/api/contracts", async (req) => {
    const auth = await current(req);
    const rows = await prisma.contract.findMany({ include: { disbursements: true, penyedia: true }, orderBy: { createdAt: "desc" } });
    return rows.filter((r) => inScope(auth.user, r.subKegiatan)).map((r) => ({
      ...r,
      penyedia: r.penyedia ? { id: r.penyedia.id, nama: r.penyedia.nama, npwpMasked: maskLast4(r.penyedia.npwpLast4) } : null
    }));
  });

  app.patch("/api/contracts/:id", async (req) => {
    const auth = await current(req);
    const id = uuid.parse((req.params as { id: string }).id);
    const contract = await prisma.contract.findUnique({ where: { id }, include: { disbursements: true } });
    if (!contract) throw httpError(404, "Kontrak tidak ditemukan");
    if (!inScope(auth.user, contract.subKegiatan)) throw httpError(403, "Di luar lingkup subkegiatan");
    if (contract.locked || contract.disbursements.some((d) => isImmutablePaid(d.status) || isLockedStatus(d.status))) {
      throw httpError(auth.user.role === "OPERATOR" ? 403 : 409, "Paket terkunci. Ajukan koreksi.");
    }
    const body = z.object({ namaPaket: z.string().optional(), payload: z.record(z.string(), z.unknown()).optional() }).strict().parse(req.body);
    const updated = await prisma.contract.update({
      where: { id },
      data: { namaPaket: body.namaPaket ?? contract.namaPaket, payload: (body.payload ?? contract.payload) as never, updatedById: auth.user.id }
    });
    await audit(req, auth.user, "CONTRACT_UPDATE", "Contract", id);
    return updated;
  });

  app.delete("/api/contracts/:id", async () => {
    throw httpError(403, "Penghapusan permanen kontrak tidak diizinkan");
  });

  app.post("/api/disbursements", async (req) => {
    const auth = await current(req);
    const body = z.object({
      contractId: uuid,
      nilaiBruto: z.number().nonnegative(),
      nilaiPajak: z.number().nonnegative().default(0),
      payload: z.record(z.string(), z.unknown()).default({})
    }).strict().parse(req.body);
    const contract = await prisma.contract.findUnique({ where: { id: body.contractId } });
    if (!contract) throw httpError(404, "Kontrak tidak ditemukan");
    if (!inScope(auth.user, contract.subKegiatan)) throw httpError(403, "Di luar lingkup subkegiatan");
    const row = await prisma.disbursement.create({
      data: {
        contractId: contract.id,
        nilaiBruto: body.nilaiBruto,
        nilaiPajak: body.nilaiPajak,
        nilaiBersih: body.nilaiBruto - body.nilaiPajak,
        payload: body.payload as never,
        createdById: auth.user.id,
        updatedById: auth.user.id
      }
    });
    await audit(req, auth.user, "DISBURSEMENT_CREATE", "Disbursement", row.id);
    return row;
  });

  app.get("/api/disbursements/:id", async (req) => {
    const auth = await current(req);
    const id = uuid.parse((req.params as { id: string }).id);
    const row = await prisma.disbursement.findUnique({ where: { id }, include: { contract: true } });
    if (!row) throw httpError(404, "Pencairan tidak ditemukan");
    if (!inScope(auth.user, row.contract.subKegiatan)) throw httpError(403, "Di luar lingkup subkegiatan");
    const attachments = await prisma.attachment.findMany({ where: { entityId: id } });
    return { ...row, attachments };
  });

  app.patch("/api/disbursements/:id", async (req) => {
    const auth = await current(req);
    const id = uuid.parse((req.params as { id: string }).id);
    const row = await prisma.disbursement.findUnique({ where: { id }, include: { contract: true } });
    if (!row) throw httpError(404, "Pencairan tidak ditemukan");
    if (!inScope(auth.user, row.contract.subKegiatan)) throw httpError(403, "Di luar lingkup subkegiatan");
    if (isLockedStatus(row.status) || isImmutablePaid(row.status)) throw httpError(409, "Paket terkunci. Ajukan koreksi.");
    const body = z.object({
      sipdRiRef: z.string().optional(),
      sipdRiTanggal: z.string().optional(),
      sp2dRef: z.string().optional(),
      tanggalBayar: z.string().optional(),
      payload: z.record(z.string(), z.unknown()).optional()
    }).strict().parse(req.body);
    const updated = await prisma.disbursement.update({
      where: { id },
      data: {
        sipdRiRef: body.sipdRiRef ?? row.sipdRiRef,
        sipdRiTanggal: body.sipdRiTanggal ? new Date(body.sipdRiTanggal) : row.sipdRiTanggal,
        sp2dRef: body.sp2dRef ?? row.sp2dRef,
        tanggalBayar: body.tanggalBayar ? new Date(body.tanggalBayar) : row.tanggalBayar,
        payload: (body.payload ?? row.payload) as never,
        updatedById: auth.user.id
      }
    });
    await audit(req, auth.user, "DISBURSEMENT_UPDATE", "Disbursement", id);
    return updated;
  });

  function asDate(value: unknown): Date | null {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function timelineFromPayload(payload: Record<string, unknown>, tanggalBayar?: Date | null): EvaluateGuardsInput["timeline"] {
    const kontrak = (payload.kontrak || {}) as Record<string, unknown>;
    const tanggal = (kontrak.tanggal || {}) as Record<string, unknown>;
    const pencairan = Array.isArray(payload.pencairan) ? payload.pencairan as Array<Record<string, unknown>> : [];
    const term = pencairan[0] || payload;
    return {
      undangan: asDate(tanggal.undangan),
      penawaran: asDate(tanggal.penawaran),
      evaluasi: asDate(tanggal.evaluasi),
      nego: asDate(tanggal.negosiasi || tanggal.nego),
      sppbj: asDate(tanggal.sppbj),
      spk: asDate(tanggal.spk),
      spmk: asDate(tanggal.spmk),
      ppbj: asDate(term.tglPpbj),
      bapp: asDate(term.tglBapp),
      bast: asDate(term.tglBast),
      baPeny: asDate(term.tglBaPeny),
      baPemAdm: asDate(term.tglBaPemAdm),
      baPemb: asDate(term.tglBaPemb),
      tanggalBayar: tanggalBayar || asDate(term.tanggalBayar)
    };
  }

  function docNumbersFrom(payload: Record<string, unknown>, nomorKontrak?: string): EvaluateGuardsInput["docNumbers"] {
    const kontrak = (payload.kontrak || {}) as Record<string, unknown>;
    return [
      { jenis: "SPK", nomor: String(nomorKontrak || kontrak.nomor || payload.noSPK || "") },
      { jenis: "SPMK", nomor: String(payload.noSpmk || kontrak.noSpmk || "") },
      { jenis: "SPPBJ", nomor: String(payload.noSppbj || kontrak.noSppbj || "") },
      { jenis: "BAST", nomor: String(payload.noBast || "") },
      { jenis: "BAPEMB", nomor: String(payload.noBaPemb || "") }
    ];
  }

  async function officialsFrom(tx: PrismaTx): Promise<OfficialCheckInput[]> {
    const pejabat = await tx.masterPejabat.findMany();
    return pejabat.map((p) => ({
      label: p.jabatan || p.skTipe,
      nama: p.nama,
      nip: p.nip,
      jenisKelamin: p.jenisKelamin,
      skTipe: p.skTipe,
      berlakuDari: p.berlakuDari,
      berlakuSampai: p.berlakuSampai
    }));
  }

  async function buildGuardInput(tx: PrismaTx, input: {
    contractId?: string;
    tahunAnggaran: number;
    kodeRekening: string;
    metode: string;
    namaPaket: string;
    nilaiKontrak: number;
    nilaiBrutoPengajuan: number;
    npwpHash: string;
    nomorKontrak?: string;
    payload: Record<string, unknown>;
    tanggalBayar?: Date | null;
  }): Promise<EvaluateGuardsInput> {
    const thresholdRow = await tx.appSetting.findUnique({ where: { key: "auditThreshold" } });
    const timeline = timelineFromPayload(input.payload, input.tanggalBayar);
    return {
      contractId: input.contractId,
      tahunAnggaran: input.tahunAnggaran,
      kodeRekening: input.kodeRekening,
      metodePengadaan: mapMetodePengadaan(input.metode),
      namaPaket: input.namaPaket,
      teksDokumenGabungan: JSON.stringify(input.payload),
      nilaiKontrak: input.nilaiKontrak,
      nilaiBrutoPengajuan: input.nilaiBrutoPengajuan,
      npwpHash: input.npwpHash,
      officials: await officialsFrom(tx),
      tanggalDokumenAcuan: timeline.spk || timeline.baPemb || new Date(),
      timeline,
      docNumbers: docNumbersFrom(input.payload, input.nomorKontrak),
      auditThreshold: Number(thresholdRow?.value || env.AUDIT_THRESHOLD)
    };
  }

  async function loadGuards(contractId: string, disbursementId?: string, tx: PrismaTx = prisma) {
    const contract = await tx.contract.findUnique({ where: { id: contractId }, include: { penyedia: true } });
    if (!contract) throw httpError(404, "Kontrak tidak ditemukan");
    const disbursement = disbursementId ? await tx.disbursement.findUnique({ where: { id: disbursementId } }) : null;
    const payload = { ...(contract.payload as object), ...(disbursement?.payload as object || {}) } as Record<string, unknown>;
    const guards = await evaluateGuards(tx, await buildGuardInput(tx, {
      contractId: contract.id,
      tahunAnggaran: contract.tahunAnggaran,
      kodeRekening: contract.kodeRekening,
      metode: contract.metode,
      namaPaket: contract.namaPaket,
      nilaiKontrak: Number(contract.nilaiKontrak),
      nilaiBrutoPengajuan: Number(disbursement?.nilaiBruto || 0),
      npwpHash: contract.penyedia?.npwpHash || "",
      nomorKontrak: contract.nomorKontrak,
      payload,
      tanggalBayar: disbursement?.tanggalBayar
    }));
    return { contract, disbursement, findings: findingsOf(guards), guards };
  }

  app.post("/api/disbursements/:id/print", async (req) => {
    const auth = await current(req);
    const id = uuid.parse((req.params as { id: string }).id);
    const body = z.object({ mode: z.enum(["DRAFT_WATERMARK", "FINAL_PRINT"]) }).strict().parse(req.body);
    const row = await prisma.disbursement.findUnique({ where: { id }, include: { contract: true } });
    if (!row) throw httpError(404, "Pencairan tidak ditemukan");
    if (!inScope(auth.user, row.contract.subKegiatan)) throw httpError(403, "Di luar lingkup");
    const { findings } = await prisma.$transaction((tx) => loadGuards(row.contractId, row.id, tx));
    if (body.mode === "FINAL_PRINT" && blockersOf(findings).length) throw httpError(422, blockersOf(findings)[0].message);
    const updated = await prisma.disbursement.update({
      where: { id },
      data: { printModeLast: body.mode, printedAt: new Date(), printVersion: { increment: 1 } }
    });
    await audit(req, auth.user, body.mode === "FINAL_PRINT" ? "PRINT_FINAL" : "PRINT_DRAFT", "Disbursement", id);
    return { disbursement: updated, findings, watermark: body.mode === "DRAFT_WATERMARK" ? "DRAF - BELUM FINAL" : null };
  });

  app.post("/api/disbursements/:id/transition", async (req) => {
    const auth = await current(req);
    const id = uuid.parse((req.params as { id: string }).id);
    const body = z.object({
      to: z.enum(["MENUNGGU_TTD_HARDCOPY", "TTD_TERUPLOAD", "INPUT_SIPD_RI", "SUDAH_DIBAYAR", "DIARSIPKAN"]),
      sipdRiRef: z.string().optional(),
      sipdRiTanggal: z.string().optional(),
      sp2dRef: z.string().optional(),
      tanggalBayar: z.string().optional()
    }).strict().parse(req.body);
    const row = await prisma.disbursement.findUnique({ where: { id }, include: { contract: { include: { penyedia: true } } } });
    if (!row) throw httpError(404, "Pencairan tidak ditemukan");
    if (!inScope(auth.user, row.contract.subKegiatan)) throw httpError(403, "Di luar lingkup");
    if (nextStatus(row.status) !== body.to) throw httpError(400, `Transisi ${row.status} ke ${body.to} tidak diizinkan`);
    if (body.to === "TTD_TERUPLOAD") {
      const scans = await prisma.attachment.findMany({
        where: { OR: [{ entityId: row.id, kategoriBukti: "SCAN_BA_TTD" }, { entityId: row.contractId, kategoriBukti: "SCAN_SPK_TTD" }] }
      });
      if (!scans.length) throw httpError(422, "Unggah scan BA atau SPK bertanda tangan sebelum menandai TTD terunggah");
    }
    if (body.to === "INPUT_SIPD_RI") {
      if (!body.sipdRiRef || !body.sipdRiTanggal) throw httpError(422, "Referensi dan tanggal SIPD-RI wajib diisi");
    }
    if (body.to === "SUDAH_DIBAYAR") {
      const tanggalBayar = body.tanggalBayar || row.tanggalBayar?.toISOString().slice(0, 10);
      const sp2d = body.sp2dRef || row.sp2dRef;
      if (!tanggalBayar || !sp2d) throw httpError(422, "Tanggal bayar dan referensi SP2D wajib diisi");
      const bukti = await prisma.attachment.findMany({
        where: { entityId: row.id, kategoriBukti: { in: ["SCAN_BUKTI_KAS_TTD", "BUKTI_TRANSFER_SP2D"] } }
      });
      if (!bukti.length) throw httpError(422, "Unggah bukti kas bertanda tangan atau bukti transfer SP2D");
      const payload = row.payload as { tglBast?: string; tglBaPemb?: string; pajak?: number };
      const batas = payload.tglBaPemb || payload.tglBast;
      if (batas && tanggalBayar < batas) throw httpError(422, "Tanggal bayar tidak boleh mendahului BAST atau BA pembayaran");
      const bruto = Number(row.nilaiBruto);
      const pajak = Number(payload.pajak ?? row.nilaiPajak);
      await prisma.disbursement.update({ where: { id }, data: { nilaiPajak: pajak, nilaiBersih: bruto - pajak } });
    }

    const result = await prisma.$transaction(async (tx) => {
      const { findings, guards } = await loadGuards(row.contractId, row.id, tx);
      if (!guards.canTransition) throw httpError(422, guards.blockers[0].message);
      let nomorAgenda = row.nomorAgenda;
      if (body.to === "MENUNGGU_TTD_HARDCOPY" && !nomorAgenda) {
        const now = new Date();
        const seq = await tx.documentSequence.upsert({
          where: { opdKode_tahun_bulan_jenisDokumen: { opdKode: "DISDIK", tahun: now.getUTCFullYear(), bulan: now.getUTCMonth() + 1, jenisDokumen: "AGENDA" } },
          update: { lastNumber: { increment: 1 } },
          create: { opdKode: "DISDIK", tahun: now.getUTCFullYear(), bulan: now.getUTCMonth() + 1, jenisDokumen: "AGENDA", lastNumber: 1 }
        });
        nomorAgenda = `AGD/${now.getUTCFullYear()}/${String(seq.lastNumber).padStart(4, "0")}`;
        const snapJson = { contract: row.contract.payload, disbursement: row.payload, nilaiBruto: row.nilaiBruto };
        const hash = sha256Hex(JSON.stringify(snapJson));
        await tx.contractSnapshot.create({
          data: { contractId: row.contractId, disbursementId: row.id, version: row.contract.version, snapshotJson: snapJson as never, sha256Hash: hash, statusSnapshot: "AKTIF" }
        });
        await tx.documentVerification.create({
          data: {
            docCode: randomUUID(),
            contractId: row.contractId,
            disbursementId: row.id,
            version: row.contract.version,
            jenisDokumen: "PAKET_PENCAIRAN",
            nomorDokumen: nomorAgenda,
            tanggalDokumen: now,
            statusDokumen: "SAH",
            sha256Hash: hash
          }
        });
      }
      if (body.to === "SUDAH_DIBAYAR") {
        await tx.contract.update({ where: { id: row.contractId }, data: { locked: true } });
        await tx.contractSnapshot.updateMany({ where: { disbursementId: row.id, statusSnapshot: "AKTIF" }, data: { statusSnapshot: "AKTIF" } });
      }
      const updated = await tx.disbursement.update({
        where: { id },
        data: {
          status: body.to,
          nomorAgenda,
          sipdRiRef: body.sipdRiRef ?? row.sipdRiRef,
          sipdRiTanggal: body.sipdRiTanggal ? new Date(body.sipdRiTanggal) : row.sipdRiTanggal,
          sp2dRef: body.sp2dRef ?? row.sp2dRef,
          tanggalBayar: body.tanggalBayar ? new Date(body.tanggalBayar) : row.tanggalBayar,
          updatedById: auth.user.id
        }
      });
      await writeAuditLog(tx, {
        actorId: auth.user.id, actorRole: auth.user.role, actorMode: auth.actorMode,
        ipAddress: clientIp(req), userAgent: String(req.headers["user-agent"] || ""),
        action: "TRANSITION", entityType: "Disbursement", entityId: id, diffJson: { from: row.status, to: body.to }
      });
      return { updated, findings };
    });
    const verify = await prisma.documentVerification.findFirst({ where: { disbursementId: id }, orderBy: { createdAt: "desc" } });
    return { disbursement: result.updated, verification: verify, findings: result.findings };
  });

  app.post("/api/attachments", async (req) => {
    const auth = await current(req);
    const file = await req.file();
    if (!file) throw httpError(400, "Berkas wajib diunggah");
    const buf = await file.toBuffer();
    const fields = file.fields as Record<string, { value?: string }>;
    const entityType = String(fields.entityType?.value || "");
    const entityId = String(fields.entityId?.value || "");
    const kategori = z.enum(["SCAN_SPK_TTD", "SCAN_BA_TTD", "SCAN_BUKTI_KAS_TTD", "FOTO_DOKUMENTASI", "BUKTI_INAPROC", "BUKTI_SIPD_RI", "BUKTI_TRANSFER_SP2D", "SK_PEJABAT"]).parse(fields.kategoriBukti?.value);
    const detected = assertSafeUpload(file.filename, buf, env.MAX_UPLOAD_BYTES);
    const folder = [
      `TA_${sanitizeFolderSegment(fields.tahun?.value || "2026")}`,
      sanitizeFolderSegment(fields.kodeRekening?.value || "umum"),
      sanitizeFolderSegment(fields.noSPK?.value || "tanpa-spk")
    ].join("/");
    const stored = await storeUpload(drive, folder, buf, detected.ext);
    const row = await prisma.attachment.create({
      data: {
        entityType, entityId, kategoriBukti: kategori, driveFileId: stored,
        originalNameSanitized: sanitizeFilename(file.filename),
        mimeDetected: detected.mime, sizeBytes: buf.length, sha256Checksum: sha256Hex(buf), uploadedById: auth.user.id
      }
    });
    await audit(req, auth.user, "UPLOAD", "Attachment", row.id);
    return row;
  });

  app.get("/api/attachments/:id/download", async (req, reply) => {
    await current(req);
    const id = uuid.parse((req.params as { id: string }).id);
    const row = await prisma.attachment.findUnique({ where: { id } });
    if (!row) throw httpError(404, "Lampiran tidak ditemukan");
    const buf = await readUpload(drive, row.driveFileId);
    reply.header("Content-Type", row.mimeDetected);
    reply.header("Content-Disposition", `attachment; filename="${row.originalNameSanitized}"`);
    return reply.send(buf);
  });

  app.post("/api/unlock-requests", async (req) => {
    const auth = await current(req);
    const body = z.object({ contractId: uuid, disbursementId: uuid.optional(), reason: z.string().min(8) }).strict().parse(req.body);
    const row = await prisma.unlockRequest.create({
      data: { contractId: body.contractId, disbursementId: body.disbursementId, requestedById: auth.user.id, reason: body.reason }
    });
    await audit(req, auth.user, "UNLOCK_REQUEST", "UnlockRequest", row.id, body.reason);
    return row;
  });

  app.get("/api/unlock-requests", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    return prisma.unlockRequest.findMany({ orderBy: { createdAt: "desc" } });
  });

  app.post("/api/unlock-requests/:id/review", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const id = uuid.parse((req.params as { id: string }).id);
    const body = z.object({ status: z.enum(["APPROVED", "REJECTED"]), reviewNote: z.string().min(4) }).strict().parse(req.body);
    const reqRow = await prisma.unlockRequest.findUnique({ where: { id } });
    if (!reqRow || reqRow.status !== "PENDING") throw httpError(404, "Permintaan tidak ditemukan");
    const updated = await prisma.$transaction(async (tx) => {
      const reviewed = await tx.unlockRequest.update({
        where: { id },
        data: { status: body.status, reviewNote: body.reviewNote, reviewedById: auth.user.id, reviewedAt: new Date() }
      });
      if (body.status === "APPROVED") {
        const contract = await tx.contract.update({ where: { id: reqRow.contractId }, data: { version: { increment: 1 }, locked: false } });
        await tx.contractSnapshot.updateMany({ where: { contractId: reqRow.contractId, statusSnapshot: "AKTIF" }, data: { statusSnapshot: "DIREVISI" } });
        await tx.documentVerification.updateMany({ where: { contractId: reqRow.contractId, statusDokumen: "SAH" }, data: { statusDokumen: "DIREVISI" } });
        if (reqRow.disbursementId) {
          await tx.disbursement.update({ where: { id: reqRow.disbursementId }, data: { status: "DRAFT", printVersion: contract.version } });
        }
      }
      await writeAuditLog(tx, {
        actorId: auth.user.id, actorRole: auth.user.role, actorMode: "ADMIN_OVERRIDE",
        action: "UNLOCK_REVIEW", entityType: "UnlockRequest", entityId: id, reason: body.reviewNote, diffJson: { status: body.status }
      });
      return reviewed;
    });
    return updated;
  });

  app.get("/api/admin/users", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const users = await prisma.user.findMany({ orderBy: { nama: "asc" } });
    return users.map((u) => ({ id: u.id, email: u.email, nama: u.nama, role: u.role, subKegiatanScopes: u.subKegiatanScopes, mfaEnabled: u.mfaEnabled, mfaRequired: u.mfaRequired, isActive: u.isActive }));
  });

  app.post("/api/admin/users", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const body = z.object({
      email: z.string().email(), nama: z.string().min(1), password: z.string().min(8),
      role: z.enum(["ADMIN", "OPERATOR"]), subKegiatanScopes: z.array(z.string()).default(["*"]), mfaRequired: z.boolean().default(false)
    }).strict().parse(req.body);
    const user = await prisma.user.create({
      data: { email: body.email.toLowerCase(), nama: body.nama, passwordHash: await hashPassword(body.password), role: body.role, subKegiatanScopes: body.subKegiatanScopes, mfaRequired: body.role === "ADMIN" ? true : body.mfaRequired }
    });
    await audit(req, auth.user, "USER_CREATE", "User", user.id);
    return { id: user.id };
  });

  app.patch("/api/admin/users/:id", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const id = uuid.parse((req.params as { id: string }).id);
    const body = z.object({
      isActive: z.boolean().optional(),
      subKegiatanScopes: z.array(z.string()).optional(),
      mfaRequired: z.boolean().optional(),
      password: z.string().min(8).optional(),
      resetMfa: z.boolean().optional()
    }).strict().parse(req.body);
    const data: Record<string, unknown> = {};
    if (body.isActive != null) data.isActive = body.isActive;
    if (body.subKegiatanScopes) data.subKegiatanScopes = body.subKegiatanScopes;
    if (body.mfaRequired != null) data.mfaRequired = body.mfaRequired;
    if (body.password) data.passwordHash = await hashPassword(body.password);
    if (body.resetMfa) {
      data.mfaEnabled = false;
    }
    await prisma.user.update({ where: { id }, data });
    if (body.isActive === false || body.password || body.resetMfa) {
      await prisma.session.deleteMany({ where: { userId: id } });
    }
    await audit(req, auth.user, "USER_UPDATE", "User", id);
    return { ok: true };
  });

  app.get("/api/admin/sessions", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    return prisma.session.findMany({ where: { revokedAt: null }, include: { user: { select: { email: true, nama: true, role: true } } }, orderBy: { lastActivityAt: "desc" } });
  });

  app.post("/api/admin/sessions/:id/revoke", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const id = uuid.parse((req.params as { id: string }).id);
    await prisma.session.update({ where: { id }, data: { revokedAt: new Date() } });
    await audit(req, auth.user, "SESSION_REVOKE", "Session", id);
    return { ok: true };
  });

  app.get("/api/admin/pejabat", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    return prisma.masterPejabat.findMany({ orderBy: { nama: "asc" } });
  });

  app.post("/api/admin/pejabat", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const body = z.object({
      nama: z.string().min(1), nip: z.string().min(8), jenisKelamin: z.enum(["L", "P"]), jabatan: z.string().min(1),
      skNomor: z.string().min(1), skTanggal: z.string(), skTipe: z.enum(["SK_WALIKOTA_PA", "SK_PPK", "SK_PPTK", "SK_BPP", "SK_PENGURUS_BARANG"]),
      berlakuDari: z.string(), berlakuSampai: z.string(), driveSkFileId: z.string().optional()
    }).strict().parse(req.body);
    const nipIssues = validateNipAgainstProfile({
      label: body.jabatan,
      nama: body.nama,
      nip: body.nip,
      jenisKelamin: body.jenisKelamin,
      skTipe: body.skTipe,
      berlakuDari: new Date(body.berlakuDari),
      berlakuSampai: new Date(body.berlakuSampai)
    });
    if (nipIssues[0]) throw httpError(422, nipIssues[0].message);
    const row = await prisma.masterPejabat.create({
      data: { ...body, nip: digitsOnly(body.nip), skTanggal: new Date(body.skTanggal), berlakuDari: new Date(body.berlakuDari), berlakuSampai: new Date(body.berlakuSampai) }
    });
    await audit(req, auth.user, "PEJABAT_CREATE", "MasterPejabat", row.id);
    return row;
  });

  app.get("/api/admin/pagu", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    return prisma.masterPaguRekening.findMany({ orderBy: [{ tahunAnggaran: "desc" }, { versi: "desc" }] });
  });

  app.post("/api/admin/pagu", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const body = z.object({
      tahunAnggaran: z.number().int(), kodeRekening: z.string(), kegiatan: z.string(), subKegiatan: z.string(),
      paguMurni: z.number(), paguAktif: z.number(), jenisDpa: z.enum(["MURNI", "PERGESERAN", "APBD_P"]), versi: z.number().int()
    }).strict().parse(req.body);
    const row = await prisma.masterPaguRekening.create({ data: body });
    await audit(req, auth.user, "PAGU_CREATE", "MasterPaguRekening", row.id);
    return row;
  });

  app.get("/api/admin/audit-log", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const rows = await prisma.auditLog.findMany({ orderBy: { seq: "desc" }, take: 500 });
    return rows.map((row) => ({ ...row, seq: row.seq.toString() }));
  });

  app.get("/api/admin/audit-integrity", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    return verifyAuditChain(prisma);
  });

  app.get("/api/admin/smart-audit", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const contracts = await prisma.contract.findMany({ take: 50 });
    const out = [];
    for (const c of contracts) {
      const findings = await prisma.$transaction((tx) => loadGuards(c.id, undefined, tx).then((row) => row.findings));
      out.push({ contractId: c.id, findings });
    }
    return out;
  });

  app.post("/api/admin/settings", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const body = z.object({ auditThreshold: z.number().positive() }).strict().parse(req.body);
    await prisma.appSetting.upsert({ where: { key: "auditThreshold" }, update: { value: String(body.auditThreshold) }, create: { key: "auditThreshold", value: String(body.auditThreshold) } });
    await audit(req, auth.user, "SETTING_UPDATE", "AppSetting", "auditThreshold");
    return { ok: true };
  });

  app.get("/api/admin/audit-pack", async (req, reply) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const integrity = await verifyAuditChain(prisma);
    const contracts = await prisma.contract.findMany();
    const disbursements = await prisma.disbursement.findMany();
    const attachments = await prisma.attachment.findMany();
    const logs = await prisma.auditLog.findMany({ orderBy: { seq: "asc" } });
    const pejabat = await prisma.masterPejabat.findMany();
    const wb = await buildWorkbook([
      { name: "Kontrak", rows: [["id", "nomor", "nilai"], ...contracts.map((c) => [c.id, sanitizeSpreadsheetCell(c.nomorKontrak), String(c.nilaiKontrak)])] },
      { name: "Pencairan", rows: [["id", "status", "bruto"], ...disbursements.map((d) => [d.id, d.status, String(d.nilaiBruto)])] },
      { name: "Pejabat", rows: [["nama", "jabatan", "nip"], ...pejabat.map((p) => [sanitizeSpreadsheetCell(p.nama), p.jabatan, p.nip])] },
      { name: "AuditLog", rows: [["seq", "waktu", "aksi", "hash"], ...logs.map((l) => [l.seq.toString(), l.createdAt.toISOString(), l.action, l.currentHash])] },
      { name: "Lampiran", rows: [["nama", "kategori", "sha256"], ...attachments.map((a) => [sanitizeSpreadsheetCell(a.originalNameSanitized), a.kategoriBukti, a.sha256Checksum])] }
    ]);
    const zip = await zipBuffers([
      { name: "audit-pack.xlsx", data: wb },
      { name: "integritas.json", data: Buffer.from(JSON.stringify(integrity, null, 2)) },
      { name: "indeks-scan.json", data: Buffer.from(JSON.stringify(attachments.map((a) => ({ id: a.id, nama: a.originalNameSanitized, sha256: a.sha256Checksum })), null, 2)) }
    ]);
    await audit(req, auth.user, "AUDIT_PACK", "AuditLog");
    reply.header("Content-Type", "application/zip");
    reply.header("Content-Disposition", "attachment; filename=audit-pack.zip");
    return reply.send(zip);
  });

  app.post("/api/admin/migrate-backup", async (req) => {
    const auth = await current(req);
    if (auth.user.role !== "ADMIN") throw httpError(403, "Hanya admin");
    const body = z.object({ year: z.number().int(), backup: z.record(z.string(), z.unknown()) }).strict().parse(req.body);
    const report: Array<{ row: string; ok: boolean; message: string }> = [];
    const paketList = Array.isArray((body.backup as { paketList?: unknown }).paketList) ? (body.backup as { paketList: Array<Record<string, unknown>> }).paketList : [];
    if (!paketList.length) report.push({ row: "paketList", ok: false, message: "Tidak ada paket pada backup" });
    for (const [i, paket] of paketList.entries()) {
      const kontrak = (paket.kontrak || {}) as { nomor?: { spk?: string }; namaPaket?: string };
      if (!kontrak.nomor?.spk) report.push({ row: `paket[${i}]`, ok: false, message: "Nomor kontrak kosong" });
      else report.push({ row: `paket[${i}]`, ok: true, message: kontrak.nomor.spk });
    }
    await prisma.workspace.upsert({
      where: { tahunAnggaran: body.year },
      update: { stateJson: body.backup as never },
      create: { tahunAnggaran: body.year, stateJson: body.backup as never }
    });
    await audit(req, auth.user, "MIGRATE_BACKUP", "Workspace", String(body.year), undefined, { report });
    return { report };
  });

  app.get("/api/public/verify/:docCode", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (req) => {
    const docCode = z.string().min(8).parse((req.params as { docCode: string }).docCode);
    const row = await prisma.documentVerification.findUnique({ where: { docCode } });
    if (!row) throw httpError(404, "Dokumen tidak ditemukan");
    return {
      docCode: row.docCode,
      version: row.version,
      jenisDokumen: row.jenisDokumen,
      nomorDokumen: row.nomorDokumen,
      tanggalDokumen: row.tanggalDokumen.toISOString().slice(0, 10),
      statusDokumen: row.statusDokumen,
      sha256Short: row.sha256Hash.slice(0, 12)
    };
  });

  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const { existsSync } = await import("node:fs");
  if (existsSync(path.join(root, "index.html"))) {
    await app.register(fastifyStatic, { root, prefix: "/" });
  }
  return app;
}
