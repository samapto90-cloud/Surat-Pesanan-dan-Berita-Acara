import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authenticator } from "otplib";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { buildApp } from "../src/app.js";
import { loadEnv } from "../src/env.js";
import { hashPassword } from "../src/security/password.js";
import { encryptField, hmacHex } from "../src/security/crypto.js";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "postgresql://spba:spba_local_dev@127.0.0.1:5432/spba_test";
process.env.SESSION_SECRET = "test-session-secret-change-me-32ch";
process.env.FIELD_ENCRYPTION_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
process.env.NPWP_HMAC_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
process.env.GOOGLE_DRIVE_CREDENTIALS = JSON.stringify({ mode: "local", root: "/tmp/spba-test-uploads" });
process.env.MFA_ISSUER = "DisdikBatam-PBJ";
process.env.ALLOWED_ORIGINS = "http://127.0.0.1:8787";
process.env.COOKIE_SECURE = "false";

const env = loadEnv();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });

async function setAuditTriggers(enabled: boolean) {
  const action = enabled ? "ENABLE" : "DISABLE";
  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_audit_log_no_update_delete') THEN
        EXECUTE 'ALTER TABLE "AuditLog" ${action} TRIGGER trg_audit_log_no_update_delete';
        EXECUTE 'ALTER TABLE "AuditLog" ${action} TRIGGER trg_audit_log_no_truncate';
      END IF;
    END
    $$;
  `);
}

type Jar = { cookie: string; csrf: string };

function cookieHeader(res: { headers: Record<string, unknown> }, prev = ""): string {
  const rawHeader = res.headers["set-cookie"];
  const raw = Array.isArray(rawHeader) ? rawHeader : rawHeader ? [String(rawHeader)] : [];
  const map = new Map<string, string>();
  prev.split(";").map((p) => p.trim()).filter(Boolean).forEach((pair) => {
    const i = pair.indexOf("=");
    map.set(pair.slice(0, i), pair.slice(i + 1));
  });
  raw.forEach((line) => {
    const pair = String(line).split(";")[0];
    const i = pair.indexOf("=");
    map.set(pair.slice(0, i), pair.slice(i + 1));
  });
  return [...map.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function login(app: Awaited<ReturnType<typeof buildApp>>, loginName: string, password: string, mfaSecret?: string): Promise<Jar> {
  const origin = { origin: "http://127.0.0.1:8787" };
  const res = await app.inject({ method: "POST", url: "/api/auth/login", headers: origin, payload: { login: loginName, password, year: "2026" } });
  expect(res.statusCode).toBe(200);
  let cookie = cookieHeader(res);
  let csrf = res.json().csrf as string;
  if (res.json().mfaRequired) {
    if (res.json().mfaEnroll) {
      const enroll = await app.inject({ method: "POST", url: "/api/auth/mfa/enroll", headers: { cookie, ...origin } });
      expect(enroll.statusCode).toBe(200);
      mfaSecret = enroll.json().secret;
    }
    const code = authenticator.generate(mfaSecret!);
    const verify = await app.inject({ method: "POST", url: "/api/auth/mfa/verify", headers: { cookie, ...origin }, payload: { code } });
    expect(verify.statusCode).toBe(200);
    cookie = cookieHeader(verify, cookie);
    csrf = verify.json().csrf || csrf;
  }
  return { cookie, csrf };
}

function authHeaders(jar: Jar) {
  return { cookie: jar.cookie, "x-csrf-token": jar.csrf, origin: "http://127.0.0.1:8787" };
}

describe("Tahap 4 keamanan dan alur hard copy", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let admin: Jar;
  let operator: Jar;
  let penyediaId = "";
  let contractId = "";
  let disbursementId = "";

  beforeAll(async () => {
    await setAuditTriggers(false);
    await prisma.$executeRawUnsafe(`
      TRUNCATE "AuditLog","DocumentVerification","Attachment","UnlockRequest","Disbursement","ContractSnapshot","ContractItem","Contract","DocumentSequence","Penyedia","MasterPaguRekening","MasterPejabat","MfaSecret","Session","User","Workspace","AppSetting" CASCADE
    `);
    await setAuditTriggers(true);
    await prisma.user.create({ data: { email: "admin@disdik.local", nama: "Admin", passwordHash: await hashPassword("Admin#2026"), role: "ADMIN", subKegiatanScopes: ["*"], mfaRequired: true } });
    await prisma.user.create({ data: { email: "operator@disdik.local", nama: "Operator", passwordHash: await hashPassword("Susun#2026"), role: "OPERATOR", subKegiatanScopes: ["*"] } });
    await prisma.masterPaguRekening.create({
      data: { tahunAnggaran: 2026, kodeRekening: "5.1.02.03.002.00035", kegiatan: "Pemeliharaan", subKegiatan: "Kendaraan Dinas", paguMurni: 225100000, paguAktif: 225100000, jenisDpa: "MURNI", versi: 1 }
    });
    await prisma.masterPejabat.create({
      data: {
        nama: "Pejabat Contoh", nip: "197708092009031002", jenisKelamin: "L", jabatan: "PPK",
        skNomor: "SK-1", skTanggal: new Date("2026-01-01"), skTipe: "SK_PPK",
        berlakuDari: new Date("2026-01-01"), berlakuSampai: new Date("2026-12-31")
      }
    });
    app = await buildApp(env);
    admin = await login(app, "admin", "Admin#2026");
    operator = await login(app, "operator", "Susun#2026");
    const penyedia = await app.inject({
      method: "POST", url: "/api/penyedia", headers: authHeaders(operator),
      payload: { nama: "CV Contoh", direktur: "Direktur", alamat: "Batam", npwp: "1091031211008916", bankNama: "Bank Contoh", rekening: "1234567890" }
    });
    penyediaId = penyedia.json().id;
  });

  afterAll(async () => {
    if (app) await app.close();
    await prisma.$disconnect();
  });

  it("menyediakan health check tanpa data sensitif", async () => {
    const health = await app.inject({ method: "GET", url: "/api/health" });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ ok: true });
  });

  it("menolak OPERATOR pada master write, admin API, dan hapus kontrak", async () => {
    const pejabat = await app.inject({
      method: "POST", url: "/api/admin/pejabat", headers: authHeaders(operator),
      payload: { nama: "X", nip: "197708092009031002", jenisKelamin: "L", jabatan: "PPK", skNomor: "1", skTanggal: "2026-01-01", skTipe: "SK_PPK", berlakuDari: "2026-01-01", berlakuSampai: "2026-12-31" }
    });
    expect(pejabat.statusCode).toBe(403);
    const pagu = await app.inject({
      method: "POST", url: "/api/admin/pagu", headers: authHeaders(operator),
      payload: { tahunAnggaran: 2026, kodeRekening: "x", kegiatan: "k", subKegiatan: "s", paguMurni: 1, paguAktif: 1, jenisDpa: "MURNI", versi: 2 }
    });
    expect(pagu.statusCode).toBe(403);
    const audit = await app.inject({ method: "GET", url: "/api/admin/audit-log", headers: { cookie: operator.cookie } });
    expect(audit.statusCode).toBe(403);
    const created = await app.inject({
      method: "POST", url: "/api/contracts", headers: authHeaders(operator),
      payload: { tahunAnggaran: 2026, sumber: "INTERNAL", subKegiatan: "Kendaraan Dinas", kodeRekening: "5.1.02.03.002.00035", nomorKontrak: "046.1/SPK/NT/SEKR-DISDIK/V/2026", namaPaket: "Body Repair", nilaiKontrak: 16000000, metode: "Pengadaan Langsung", penyediaId, payload: { kontrak: { tanggal: { undangan: "2026-05-11", penawaran: "2026-05-13", evaluasi: "2026-05-14", negosiasi: "2026-05-14", sppbj: "2026-05-18", spk: "2026-05-18", spmk: "2026-05-18" } }, pencairan: [{ tglPpbj: "2026-09-24", tglBapp: "2026-09-24", tglBast: "2026-09-24", tglBaPeny: "2026-09-24", tglBaPemAdm: "2026-10-12", tglBaPemb: "2026-10-12" }] } }
    });
    expect(created.statusCode).toBe(200);
    contractId = created.json().id;
    const del = await app.inject({ method: "DELETE", url: `/api/contracts/${contractId}`, headers: authHeaders(operator) });
    expect(del.statusCode).toBe(403);
  });

  it("menolak transisi hard-copy tanpa scan atau tanpa SP2D", async () => {
    const disb = await app.inject({
      method: "POST", url: "/api/disbursements", headers: authHeaders(operator),
      payload: { contractId, nilaiBruto: 16000000, nilaiPajak: 320000, payload: { tglBast: "2026-09-24", tglBaPemb: "2026-10-12", pajak: 320000 } }
    });
    expect(disb.statusCode).toBe(200);
    disbursementId = disb.json().id;
    const toWait = await app.inject({ method: "POST", url: `/api/disbursements/${disbursementId}/transition`, headers: authHeaders(operator), payload: { to: "MENUNGGU_TTD_HARDCOPY" } });
    expect(toWait.statusCode).toBe(200);
    const noScan = await app.inject({ method: "POST", url: `/api/disbursements/${disbursementId}/transition`, headers: authHeaders(operator), payload: { to: "TTD_TERUPLOAD" } });
    expect([400, 422]).toContain(noScan.statusCode);

    const pdf = Buffer.from("%PDF-1.4 scan tanda tangan");
    const boundary = "----spba";
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityType"\r\n\r\nDisbursement\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityId"\r\n\r\n${disbursementId}\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="kategoriBukti"\r\n\r\nSCAN_BA_TTD\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="scan.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
      pdf,
      Buffer.from(`\r\n--${boundary}--\r\n`)
    ]);
    const up = await app.inject({ method: "POST", url: "/api/attachments", headers: { ...authHeaders(operator), "content-type": `multipart/form-data; boundary=${boundary}` }, payload: body });
    expect(up.statusCode).toBe(200);
    const ttd = await app.inject({ method: "POST", url: `/api/disbursements/${disbursementId}/transition`, headers: authHeaders(operator), payload: { to: "TTD_TERUPLOAD" } });
    expect(ttd.statusCode).toBe(200);
    const sipd = await app.inject({ method: "POST", url: `/api/disbursements/${disbursementId}/transition`, headers: authHeaders(operator), payload: { to: "INPUT_SIPD_RI", sipdRiRef: "SIPD-1", sipdRiTanggal: "2026-10-13" } });
    expect(sipd.statusCode).toBe(200);
    const noPay = await app.inject({ method: "POST", url: `/api/disbursements/${disbursementId}/transition`, headers: authHeaders(operator), payload: { to: "SUDAH_DIBAYAR" } });
    expect([400, 422]).toContain(noPay.statusCode);
  });

  it("menolak edit paket sudah dibayar lalu menaikkan versi setelah koreksi disetujui", async () => {
    const kas = Buffer.from("%PDF-1.4 bukti kas");
    const boundary = "----kas";
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityType"\r\n\r\nDisbursement\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityId"\r\n\r\n${disbursementId}\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="kategoriBukti"\r\n\r\nSCAN_BUKTI_KAS_TTD\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="kas.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
      kas,
      Buffer.from(`\r\n--${boundary}--\r\n`)
    ]);
    const up = await app.inject({ method: "POST", url: "/api/attachments", headers: { ...authHeaders(operator), "content-type": `multipart/form-data; boundary=${boundary}` }, payload: body });
    expect(up.statusCode).toBe(200);
    const paid = await app.inject({
      method: "POST", url: `/api/disbursements/${disbursementId}/transition`, headers: authHeaders(operator),
      payload: { to: "SUDAH_DIBAYAR", sp2dRef: "SP2D-1", tanggalBayar: "2026-10-14" }
    });
    expect(paid.statusCode).toBe(200);
    const edit = await app.inject({ method: "PATCH", url: `/api/contracts/${contractId}`, headers: authHeaders(operator), payload: { namaPaket: "Ubah" } });
    expect([403, 409]).toContain(edit.statusCode);
    const unlock = await app.inject({ method: "POST", url: "/api/unlock-requests", headers: authHeaders(operator), payload: { contractId, disbursementId, reason: "Koreksi nominal setelah scan" } });
    expect(unlock.statusCode).toBe(200);
    const review = await app.inject({ method: "POST", url: `/api/unlock-requests/${unlock.json().id}/review`, headers: authHeaders(admin), payload: { status: "APPROVED", reviewNote: "Disetujui untuk cetak ulang" } });
    expect(review.statusCode).toBe(200);
    const contract = await prisma.contract.findUnique({ where: { id: contractId } });
    expect(contract?.version).toBe(2);
    const docs = await prisma.documentVerification.findMany({ where: { contractId } });
    expect(docs.some((d) => d.statusDokumen === "DIREVISI")).toBe(true);
  });

  it("menolak NIP perempuan untuk pejabat laki-laki", async () => {
    const res = await app.inject({
      method: "POST", url: "/api/admin/pejabat", headers: authHeaders(admin),
      payload: { nama: "ZAINAL MUTAQIN", nip: "19810610 201001 2 002", jenisKelamin: "L", jabatan: "PPTK", skNomor: "SK-Z", skTanggal: "2026-01-01", skTipe: "SK_PPTK", berlakuDari: "2026-01-01", berlakuSampai: "2026-12-31" }
    });
    expect(res.statusCode).toBe(422);
  });

  it("mengunci pagu sehingga hanya satu dari dua kontrak paralel yang lolos", async () => {
    await prisma.masterPaguRekening.create({
      data: { tahunAnggaran: 2026, kodeRekening: "5.1.02.99.RACE", kegiatan: "Race", subKegiatan: "Race", paguMurni: 225100000, paguAktif: 225100000, jenisDpa: "MURNI", versi: 1 }
    });
    const payload = { tahunAnggaran: 2026, sumber: "INTERNAL", subKegiatan: "Race", kodeRekening: "5.1.02.99.RACE", namaPaket: "Race", nilaiKontrak: 150000000, metode: "Pengadaan Langsung", payload: {} };
    const [a, b] = await Promise.all([
      app.inject({ method: "POST", url: "/api/contracts", headers: authHeaders(operator), payload: { ...payload, nomorKontrak: "RACE-A" } }),
      app.inject({ method: "POST", url: "/api/contracts", headers: authHeaders(operator), payload: { ...payload, nomorKontrak: "RACE-B" } })
    ]);
    const codes = [a.statusCode, b.statusCode].sort();
    expect(codes).toEqual([200, 409]);
  });

  it("menolak unggahan xlsm dan exe yang diganti ekstensi pdf", async () => {
    const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    const boundary = "----bad";
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityType"\r\n\r\nDisbursement\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityId"\r\n\r\n${disbursementId}\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="kategoriBukti"\r\n\r\nFOTO_DOKUMENTASI\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="jahat.pdf"\r\nContent-Type: application/pdf\r\n\r\n`),
      exe,
      Buffer.from(`\r\n--${boundary}--\r\n`)
    ]);
    const up = await app.inject({ method: "POST", url: "/api/attachments", headers: { ...authHeaders(operator), "content-type": `multipart/form-data; boundary=${boundary}` }, payload: body });
    expect(up.statusCode).toBe(400);
    const xlsm = await app.inject({
      method: "POST", url: "/api/attachments", headers: { ...authHeaders(operator), "content-type": `multipart/form-data; boundary=${boundary}` },
      payload: Buffer.concat([
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityType"\r\n\r\nDisbursement\r\n`),
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="entityId"\r\n\r\n${disbursementId}\r\n`),
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="kategoriBukti"\r\n\r\nFOTO_DOKUMENTASI\r\n`),
        Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="makro.xlsm"\r\nContent-Type: application/vnd.ms-excel.sheet.macroEnabled.12\r\n\r\n`),
        Buffer.from("PK\u0003\u0004macro"),
        Buffer.from(`\r\n--${boundary}--\r\n`)
      ])
    });
    expect(xlsm.statusCode).toBe(400);
  });

  it("mendeteksi audit yang diubah dan mencatat reveal-sensitive", async () => {
    const noReason = await app.inject({ method: "POST", url: `/api/penyedia/${penyediaId}/reveal-sensitive`, headers: authHeaders(operator), payload: {} });
    expect(noReason.statusCode).toBeGreaterThanOrEqual(400);
    const reveal = await app.inject({ method: "POST", url: `/api/penyedia/${penyediaId}/reveal-sensitive`, headers: authHeaders(operator), payload: { reason: "Cek rekening untuk SP2D" } });
    expect(reveal.statusCode).toBe(200);
    const logged = await prisma.auditLog.findFirst({ where: { action: "REVEAL_SENSITIVE" } });
    expect(logged?.reason).toContain("SP2D");
    const first = await prisma.auditLog.findFirst({ orderBy: { createdAt: "asc" } });
    await setAuditTriggers(false);
    await prisma.$executeRaw`UPDATE "AuditLog" SET action = 'TAMPER' WHERE id = ${first!.id}::uuid`;
    await setAuditTriggers(true);
    const integrity = await app.inject({ method: "GET", url: "/api/admin/audit-integrity", headers: { cookie: admin.cookie } });
    expect(integrity.json().status).toBe("TAMPERED");
  });

  it("mengembalikan verifikasi QR tanpa data sensitif", async () => {
    const doc = await prisma.documentVerification.findFirst({ where: { contractId } });
    expect(doc).toBeTruthy();
    const res = await app.inject({ method: "GET", url: `/api/public/verify/${doc!.docCode}` });
    expect(res.statusCode).toBe(200);
    const json = res.json();
    expect(["SAH", "DIREVISI"]).toContain(json.statusDokumen);
    expect(JSON.stringify(json)).not.toMatch(/npwp|nip|rekening/i);
  });
});

void encryptField;
void hmacHex;
