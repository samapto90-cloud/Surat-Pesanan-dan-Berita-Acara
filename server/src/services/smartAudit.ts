import type { Prisma, PrismaClient } from "@prisma/client";

type GuardTx = Prisma.TransactionClient | PrismaClient;
import { normalizeDigits } from "../security/crypto.js";

export type GuardSeverity = "BLOCKER" | "WARNING";

export interface GuardIssue {
  code: string;
  severity: GuardSeverity;
  field?: string;
  message: string;
}

export type AuditFinding = { level: "blocker" | "warning"; code: string; message: string; field?: string };

export interface OfficialCheckInput {
  label: string;
  nama: string;
  nip: string;
  jenisKelamin: "L" | "P";
  skTipe: string;
  berlakuDari: Date;
  berlakuSampai: Date | null;
}

export interface TimelineDatesInput {
  undangan?: Date | null;
  penawaran?: Date | null;
  evaluasi?: Date | null;
  nego?: Date | null;
  sppbj?: Date | null;
  spk?: Date | null;
  spmk?: Date | null;
  ppbj?: Date | null;
  bapp?: Date | null;
  bast?: Date | null;
  baPeny?: Date | null;
  baPemAdm?: Date | null;
  baPemb?: Date | null;
  tanggalBayar?: Date | null;
}

export interface DocNumberEntry {
  jenis: string;
  nomor: string;
}

export interface EvaluateGuardsInput {
  contractId?: string;
  tahunAnggaran: number;
  kodeRekening: string;
  metodePengadaan: "PENGADAAN_LANGSUNG" | "E_PURCHASING" | "TENDER" | "LAINNYA";
  namaPaket: string;
  teksDokumenGabungan: string;
  nilaiKontrak: number;
  nilaiBrutoPengajuan: number;
  npwpHash: string;
  officials: OfficialCheckInput[];
  tanggalDokumenAcuan: Date;
  timeline: TimelineDatesInput;
  docNumbers: DocNumberEntry[];
  overrideBudgetReason?: string | null;
  auditThreshold?: number;
}

export interface EvaluateGuardsResult {
  blockers: GuardIssue[];
  warnings: GuardIssue[];
  canFinalPrint: boolean;
  canTransition: boolean;
  sisaPaguSetelah: number;
}

const TIMELINE_ORDER: Array<{ key: keyof TimelineDatesInput; label: string }> = [
  { key: "undangan", label: "Undangan" },
  { key: "penawaran", label: "Penawaran" },
  { key: "evaluasi", label: "Evaluasi" },
  { key: "nego", label: "Negosiasi" },
  { key: "sppbj", label: "SPPBJ" },
  { key: "spk", label: "SPK" },
  { key: "spmk", label: "SPMK" },
  { key: "ppbj", label: "BA Pemeriksaan (PPBJ)" },
  { key: "bapp", label: "BA Penyelesaian (BAPP)" },
  { key: "bast", label: "BAST" },
  { key: "baPeny", label: "BA Penyerahan (PA–PPK)" },
  { key: "baPemAdm", label: "BA Pemeriksaan Adm" },
  { key: "baPemb", label: "BA Pembayaran" },
  { key: "tanggalBayar", label: "Tanggal Bayar" }
];

function startOfDayUtc(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function mapMetodePengadaan(metode: string): EvaluateGuardsInput["metodePengadaan"] {
  const value = metode.toLowerCase();
  if (value.includes("langsung")) return "PENGADAAN_LANGSUNG";
  if (value.includes("purchas") || value.includes("katalog") || value.includes("inaproc")) return "E_PURCHASING";
  if (value.includes("tender")) return "TENDER";
  return "LAINNYA";
}

export function findingsOf(result: EvaluateGuardsResult): AuditFinding[] {
  return [...result.blockers, ...result.warnings].map((issue) => ({
    level: issue.severity === "BLOCKER" ? "blocker" : "warning",
    code: issue.code,
    message: issue.message,
    field: issue.field
  }));
}

export function blockersOf(findings: AuditFinding[]): AuditFinding[] {
  return findings.filter((f) => f.level === "blocker");
}

/** 1. Validasi NIP 18 digit, tanggal lahir, & digit ke-15 (jenis kelamin). */
export function validateNipAgainstProfile(official: OfficialCheckInput): GuardIssue[] {
  const issues: GuardIssue[] = [];
  const digits = normalizeDigits(official.nip);

  if (!/^\d{18}$/.test(digits)) {
    issues.push({
      code: "NIP_FORMAT_INVALID",
      severity: "BLOCKER",
      field: `pejabat.${official.label}`,
      message: `NIP ${official.label} (${official.nama}) harus tepat 18 digit angka.`
    });
    return issues;
  }

  const y = Number(digits.slice(0, 4));
  const m = Number(digits.slice(4, 6));
  const d = Number(digits.slice(6, 8));
  const birth = new Date(Date.UTC(y, m - 1, d));
  if (birth.getUTCFullYear() !== y || birth.getUTCMonth() !== m - 1 || birth.getUTCDate() !== d) {
    issues.push({
      code: "NIP_BIRTHDATE_INVALID",
      severity: "BLOCKER",
      field: `pejabat.${official.label}`,
      message: `Tanggal lahir pada NIP ${official.label} (${official.nama}) tidak valid.`
    });
  }

  const genderDigit = digits[14];
  const expectedDigit = official.jenisKelamin === "L" ? "1" : "2";
  if (genderDigit !== expectedDigit) {
    issues.push({
      code: "NIP_GENDER_MISMATCH",
      severity: "BLOCKER",
      field: `pejabat.${official.label}`,
      message: `Digit ke-15 NIP ${official.label} (${official.nama}) bernilai '${genderDigit}', tidak cocok dengan jenis kelamin '${official.jenisKelamin}'. Cek kemungkinan NIP tertukar dengan pejabat lain.`
    });
  }

  return issues;
}

export function validateNipGender(nip: string, jenisKelamin: "L" | "P"): AuditFinding | null {
  const issues = validateNipAgainstProfile({
    label: "Pejabat",
    nama: "Pejabat",
    nip,
    jenisKelamin,
    skTipe: "",
    berlakuDari: new Date(0),
    berlakuSampai: null
  });
  const first = issues[0];
  return first ? { level: "blocker", code: first.code, message: first.message, field: first.field } : null;
}

/**
 * 2. Kunci baris MasterPaguRekening (SELECT ... FOR UPDATE) agar transaksi paralel
 *    pada rekening yang sama tidak melampaui pagu aktif.
 */
async function lockAndCheckBudget(
  tx: GuardTx,
  input: EvaluateGuardsInput
): Promise<{ issues: GuardIssue[]; sisaPaguSetelah: number }> {
  const issues: GuardIssue[] = [];

  const lockedRows = await tx.$queryRaw<Array<{ id: string; paguAktif: string | number }>>`
    SELECT "id", "paguAktif"
    FROM "MasterPaguRekening"
    WHERE "tahunAnggaran" = ${input.tahunAnggaran}
      AND "kodeRekening" = ${input.kodeRekening}
    ORDER BY "versi" DESC
    LIMIT 1
    FOR UPDATE
  `;

  if (lockedRows.length === 0) {
    issues.push({
      code: "PAGU_NOT_FOUND",
      severity: "BLOCKER",
      field: "kodeRekening",
      message: `Pagu DPA untuk rekening ${input.kodeRekening} TA ${input.tahunAnggaran} belum terdaftar di Master Pagu.`
    });
    return { issues, sisaPaguSetelah: 0 };
  }

  const paguAktif = Number(lockedRows[0].paguAktif);

  const aggOtherContracts = await tx.contract.aggregate({
    where: {
      tahunAnggaran: input.tahunAnggaran,
      kodeRekening: input.kodeRekening,
      ...(input.contractId ? { id: { not: input.contractId } } : {})
    },
    _sum: { nilaiKontrak: true }
  });

  const terkontrakLain = Number(aggOtherContracts._sum.nilaiKontrak ?? 0);
  const totalTerkontrak = terkontrakLain + input.nilaiKontrak;
  const sisaPaguSetelah = paguAktif - totalTerkontrak;

  if (sisaPaguSetelah < 0 && !input.overrideBudgetReason) {
    issues.push({
      code: "OVER_BUDGET",
      severity: "BLOCKER",
      field: "nilaiKontrak",
      message: `Nilai kontrak melebihi sisa pagu DPA rekening ${input.kodeRekening} (Pagu Rp${paguAktif.toLocaleString("id-ID")}, total terkontrak menjadi Rp${totalTerkontrak.toLocaleString("id-ID")}).`
    });
  }

  if (input.nilaiBrutoPengajuan > input.nilaiKontrak) {
    issues.push({
      code: "DISBURSEMENT_EXCEEDS_CONTRACT",
      severity: "BLOCKER",
      field: "nilaiBrutoPengajuan",
      message: `Total pencairan bruto (Rp${input.nilaiBrutoPengajuan.toLocaleString("id-ID")}) melebihi nilai kontrak (Rp${input.nilaiKontrak.toLocaleString("id-ID")}).`
    });
  }

  return { issues, sisaPaguSetelah };
}

function asDate(value: unknown): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d;
}

function contractSpkDate(payload: unknown, fallback: Date): Date {
  const root = (payload || {}) as Record<string, unknown>;
  const kontrak = (root.kontrak || {}) as Record<string, unknown>;
  const tanggal = (kontrak.tanggal || {}) as Record<string, unknown>;
  return asDate(tanggal.spk) || fallback;
}

/**
 * 3. Jalankan seluruh Smart Audit Guard (WAJIB dipanggil di dalam tx PostgreSQL).
 */
export async function evaluateGuards(
  tx: GuardTx,
  input: EvaluateGuardsInput
): Promise<EvaluateGuardsResult> {
  const issues: GuardIssue[] = [];

  const acuanMs = startOfDayUtc(input.tanggalDokumenAcuan);
  for (const official of input.officials) {
    issues.push(...validateNipAgainstProfile(official));

    const fromMs = startOfDayUtc(official.berlakuDari);
    const toMs = official.berlakuSampai ? startOfDayUtc(official.berlakuSampai) : Number.POSITIVE_INFINITY;
    if (acuanMs < fromMs || acuanMs > toMs) {
      issues.push({
        code: "SK_EXPIRED_OR_NOT_EFFECTIVE",
        severity: "BLOCKER",
        field: `pejabat.${official.label}`,
        message: `SK ${official.label} (${official.nama}) tidak berlaku pada tanggal dokumen acuan.`
      });
    }
  }

  let prev: { label: string; ms: number } | null = null;
  for (const step of TIMELINE_ORDER) {
    const val = input.timeline[step.key];
    if (!val) continue;

    if (val.getUTCFullYear() !== input.tahunAnggaran) {
      issues.push({
        code: "YEAR_MISMATCH",
        severity: "BLOCKER",
        field: `timeline.${step.key}`,
        message: `Tahun pada ${step.label} (${val.getUTCFullYear()}) tidak sesuai Tahun Anggaran ${input.tahunAnggaran}.`
      });
    }

    const ms = startOfDayUtc(val);
    if (prev && ms < prev.ms) {
      issues.push({
        code: "CHRONOLOGY_VIOLATION",
        severity: "BLOCKER",
        field: `timeline.${step.key}`,
        message: `Tanggal ${step.label} mendahului tanggal ${prev.label}.`
      });
    }
    prev = { label: step.label, ms };
  }

  const seenNumbers = new Map<string, string>();
  for (const doc of input.docNumbers) {
    const normalized = doc.nomor.trim().toUpperCase();
    if (!normalized) continue;

    const existingJenis = seenNumbers.get(normalized);
    if (existingJenis && existingJenis !== doc.jenis) {
      issues.push({
        code: "DUPLICATE_DOC_NUMBER_INTERNAL",
        severity: "BLOCKER",
        field: `nomor.${doc.jenis}`,
        message: `Nomor dokumen "${doc.nomor}" dipakai ganda oleh ${existingJenis} dan ${doc.jenis}.`
      });
    } else {
      seenNumbers.set(normalized, doc.jenis);
    }

    const dbDup = await tx.documentVerification.findFirst({
      where: {
        nomorDokumen: { equals: doc.nomor.trim(), mode: "insensitive" },
        statusDokumen: "SAH",
        ...(input.contractId ? { contractId: { not: input.contractId } } : {})
      },
      select: { jenisDokumen: true, contractId: true }
    });

    if (dbDup) {
      issues.push({
        code: "DUPLICATE_DOC_NUMBER_DB",
        severity: "BLOCKER",
        field: `nomor.${doc.jenis}`,
        message: `Nomor dokumen "${doc.nomor}" sudah terdaftar aktif pada paket lain (${dbDup.jenisDokumen}).`
      });
    }
  }

  const budgetCheck = await lockAndCheckBudget(tx, input);
  issues.push(...budgetCheck.issues);

  const lowerBody = input.teksDokumenGabungan.toLowerCase();
  const lowerTitle = input.namaPaket.toLowerCase();

  const hardErrors = ["#ref!", "#name?", "#div/0!", "#value!", "#n/a"];
  for (const errToken of hardErrors) {
    if (lowerBody.includes(errToken)) {
      issues.push({
        code: "FORMULA_ERROR_TOKEN",
        severity: "BLOCKER",
        message: `Ditemukan sisa error formula "${errToken.toUpperCase()}" pada isi dokumen.`
      });
    }
  }

  const staleRules: Array<{ token: string; allowIfTitleMatches?: RegExp; label: string }> = [
    { token: "nasi kotak", allowIfTitleMatches: /(konsumsi|makan|minum|katering|snack)/, label: "Nasi Kotak" },
    { token: "snack box", allowIfTitleMatches: /(konsumsi|makan|minum|katering|snack)/, label: "Snack Box" },
    { token: "tenaga kebersihan", allowIfTitleMatches: /(kebersihan|cleaning|cs\b)/, label: "Tenaga Kebersihan" },
    { token: "spse 4.3", label: "Referensi lama SPSE 4.3" },
    { token: "nota dinas ini", label: "Kalimat sisa Nota Dinas" },
    { token: "cv suskses", label: "Typo nama penyedia (SUSKSES)" }
  ];

  for (const rule of staleRules) {
    if (!lowerBody.includes(rule.token)) continue;
    if (rule.allowIfTitleMatches && rule.allowIfTitleMatches.test(lowerTitle)) continue;

    issues.push({
      code: "STALE_TEMPLATE_TEXT",
      severity: "BLOCKER",
      message: `Terdeteksi sisa teks template tidak relevan: "${rule.label}".`
    });
  }

  const prevYear = String(input.tahunAnggaran - 1);
  if (lowerBody.includes(`tahun anggaran ${prevYear}`) || lowerBody.includes(`ta ${prevYear}`)) {
    issues.push({
      code: "STALE_FISCAL_YEAR",
      severity: "BLOCKER",
      message: `Teks dokumen masih menyebut Tahun Anggaran ${prevYear} (seharusnya ${input.tahunAnggaran}).`
    });
  }

  if (input.npwpHash) {
    const windowStart = new Date(input.tanggalDokumenAcuan.getTime() - 90 * 24 * 60 * 60 * 1000);
    const recentContracts = await tx.contract.findMany({
      where: {
        kodeRekening: input.kodeRekening,
        penyedia: { npwpHash: input.npwpHash },
        ...(input.contractId ? { id: { not: input.contractId } } : {})
      },
      select: { metode: true, payload: true, createdAt: true }
    });
    const recentSameVendor = recentContracts.filter((row) => {
      if (mapMetodePengadaan(row.metode) !== "PENGADAAN_LANGSUNG") return false;
      const spk = contractSpkDate(row.payload, row.createdAt);
      return spk >= windowStart && spk <= input.tanggalDokumenAcuan;
    }).length;

    if (input.metodePengadaan === "PENGADAAN_LANGSUNG" && recentSameVendor >= 1) {
      issues.push({
        code: "SPLIT_PACKAGE_WARNING",
        severity: "WARNING",
        message: `Penyedia ini sudah memiliki ${recentSameVendor} SPK Pengadaan Langsung lain di rekening ${input.kodeRekening} dalam 90 hari terakhir. Pastikan tidak terindikasi pemecahan paket.`
      });
    }

    const vendorAgg = await tx.contract.aggregate({
      where: {
        tahunAnggaran: input.tahunAnggaran,
        penyedia: { npwpHash: input.npwpHash },
        ...(input.contractId ? { id: { not: input.contractId } } : {})
      },
      _sum: { nilaiKontrak: true }
    });

    const threshold = input.auditThreshold ?? 2_000_000_000;
    const vendorTotal = Number(vendorAgg._sum.nilaiKontrak ?? 0) + input.nilaiKontrak;
    if (vendorTotal >= threshold) {
      issues.push({
        code: "VENDOR_CONCENTRATION_HIGH",
        severity: "WARNING",
        message: `Akumulasi transaksi penyedia TA ${input.tahunAnggaran} mencapai Rp${vendorTotal.toLocaleString("id-ID")} (>= ambang pemantauan Rp${threshold.toLocaleString("id-ID")}).`
      });
    }
  }

  const blockers = issues.filter((i) => i.severity === "BLOCKER");
  const warnings = issues.filter((i) => i.severity === "WARNING");

  return {
    blockers,
    warnings,
    canFinalPrint: blockers.length === 0,
    canTransition: blockers.length === 0,
    sisaPaguSetelah: budgetCheck.sisaPaguSetelah
  };
}
