import type { PrismaClient } from "@prisma/client";
import { digitsOnly } from "../security/crypto.js";

export type AuditFinding = { level: "blocker" | "warning"; code: string; message: string };

const TEMPLATE_BLOCK = ["#REF!", "#NAME?"];
const TEMPLATE_WARN = ["Nasi Kotak", "Snack Box", "Tenaga Kebersihan", "SPSE 4.3", "2023", "2024"];

export function validateNipGender(nip: string, jenisKelamin: "L" | "P"): AuditFinding | null {
  const digits = digitsOnly(nip);
  if (!/^\d{18}$/.test(digits)) {
    return { level: "blocker", code: "NIP_FORMAT", message: `NIP ${nip} harus 18 digit.` };
  }
  const genderDigit = digits.charAt(14);
  const expected = jenisKelamin === "L" ? "1" : "2";
  if (genderDigit !== expected) {
    return {
      level: "blocker",
      code: "NIP_GENDER",
      message: `NIP ${digits} digit ke-15 (${genderDigit}) tidak cocok dengan jenis kelamin ${jenisKelamin}.`
    };
  }
  return null;
}

function asDate(value: unknown): Date | null {
  if (!value) return null;
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function chronologicalFindings(payload: Record<string, unknown>, tanggalBayar?: string | null): AuditFinding[] {
  const kontrak = (payload.kontrak || {}) as Record<string, unknown>;
  const tanggal = (kontrak.tanggal || {}) as Record<string, string>;
  const pencairan = Array.isArray(payload.pencairan) ? payload.pencairan as Array<Record<string, string>> : [];
  const term = pencairan[0] || {};
  const seq: Array<[string, unknown]> = [
    ["undangan", tanggal.undangan],
    ["penawaran", tanggal.penawaran],
    ["evaluasi", tanggal.evaluasi],
    ["nego", tanggal.negosiasi],
    ["sppbj", tanggal.sppbj],
    ["spk", tanggal.spk],
    ["spmk", tanggal.spmk],
    ["ppbj", term.tglPpbj],
    ["bapp", term.tglBapp],
    ["bast", term.tglBast],
    ["baPeny", term.tglBaPeny],
    ["baPemAdm", term.tglBaPemAdm],
    ["baPemb", term.tglBaPemb],
    ["tanggalBayar", tanggalBayar || term.tanggalBayar]
  ];
  const findings: AuditFinding[] = [];
  let prev: { label: string; date: Date } | null = null;
  const years = new Set<number>();
  for (const [label, raw] of seq) {
    const date = asDate(raw);
    if (!date) continue;
    years.add(date.getUTCFullYear());
    if (prev && date < prev.date) {
      findings.push({ level: "blocker", code: "KRONOLOGI", message: `${label} mendahului ${prev.label}.` });
    }
    prev = { label, date };
  }
  if (years.size > 1) findings.push({ level: "blocker", code: "TAHUN", message: "Tahun dokumen tidak konsisten." });
  return findings;
}

export function templateFindings(text: string): AuditFinding[] {
  const findings: AuditFinding[] = [];
  for (const word of TEMPLATE_BLOCK) {
    if (text.includes(word)) findings.push({ level: "blocker", code: "TEMPLATE", message: `Teks sisa template terdeteksi: ${word}` });
  }
  for (const word of TEMPLATE_WARN) {
    if (text.includes(word)) findings.push({ level: "warning", code: "TEMPLATE", message: `Kemungkinan teks sisa atau tahun lama: ${word}` });
  }
  return findings;
}

export async function evaluateGuards(prisma: PrismaClient, input: {
  payload: Record<string, unknown>;
  pejabat: Array<{ nama: string; nip: string; jenisKelamin: "L" | "P"; berlakuSampai: Date }>;
  nomorAgenda?: Array<{ jenis: string; nomor: string }>;
  tanggalBayar?: string | null;
  npwpHash?: string | null;
  kodeRekening?: string | null;
  nilaiBaru?: number;
  metode?: string;
  threshold: number;
}): Promise<AuditFinding[]> {
  const findings: AuditFinding[] = [];
  for (const p of input.pejabat) {
    const nipIssue = validateNipGender(p.nip, p.jenisKelamin);
    if (nipIssue) findings.push({ ...nipIssue, message: `${p.nama}: ${nipIssue.message}` });
    if (p.berlakuSampai < new Date()) {
      findings.push({ level: "warning", code: "SK_EXPIRED", message: `SK ${p.nama} sudah lewat masa berlaku.` });
    }
  }
  findings.push(...chronologicalFindings(input.payload, input.tanggalBayar));
  const seen = new Map<string, string>();
  for (const row of input.nomorAgenda || []) {
    const key = row.nomor.trim();
    if (!key) continue;
    if (seen.has(key) && seen.get(key) !== row.jenis) {
      findings.push({ level: "blocker", code: "AGENDA_KEMBAR", message: `Nomor agenda ${key} dipakai pada ${seen.get(key)} dan ${row.jenis}.` });
    } else seen.set(key, row.jenis);
  }
  findings.push(...templateFindings(JSON.stringify(input.payload)));

  if (input.npwpHash && input.kodeRekening && (input.metode || "").toLowerCase().includes("langsung")) {
    const since = new Date(Date.now() - 90 * 24 * 3600 * 1000);
    const contracts = await prisma.contract.findMany({
      where: { kodeRekening: input.kodeRekening, createdAt: { gte: since }, penyedia: { npwpHash: input.npwpHash } }
    });
    const total = contracts.reduce((sum, c) => sum + Number(c.nilaiKontrak), 0) + (input.nilaiBaru || 0);
    if (contracts.length >= 2) {
      findings.push({ level: "warning", code: "PECAH_PAKET", message: "Penyedia yang sama menerima beberapa SPK Pengadaan Langsung pada rekening yang sama dalam 90 hari." });
    }
    if (total > input.threshold) {
      findings.push({ level: "warning", code: "KONSENTRASI", message: `Nilai kumulatif penyedia melewati ambang audit ${input.threshold}.` });
    }
  }
  return findings;
}

export function blockersOf(findings: AuditFinding[]): AuditFinding[] {
  return findings.filter((f) => f.level === "blocker");
}
