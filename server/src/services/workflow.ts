import type { DisbursementStatus } from "@prisma/client";

const NEXT: Record<string, DisbursementStatus | undefined> = {
  DRAFT: "MENUNGGU_TTD_HARDCOPY",
  MENUNGGU_TTD_HARDCOPY: "TTD_TERUPLOAD",
  TTD_TERUPLOAD: "INPUT_SIPD_RI",
  INPUT_SIPD_RI: "SUDAH_DIBAYAR",
  SUDAH_DIBAYAR: "DIARSIPKAN"
};

export function nextStatus(current: DisbursementStatus): DisbursementStatus | null {
  return NEXT[current] || null;
}

export function isLockedStatus(status: DisbursementStatus): boolean {
  return status === "TTD_TERUPLOAD" || status === "INPUT_SIPD_RI" || status === "SUDAH_DIBAYAR" || status === "DIARSIPKAN";
}

export function isImmutablePaid(status: DisbursementStatus): boolean {
  return status === "SUDAH_DIBAYAR" || status === "DIARSIPKAN";
}
