import path from "node:path";

/**
 * Cegah Excel/LibreOffice formula injection, termasuk bypass lewat spasi awal.
 */
export function sanitizeSpreadsheetCell(value: string | number | null | undefined): string | number {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;

  const str = String(value);
  const trimmedStart = str.replace(/^[\u0000-\u0020]+/, "");
  if (/^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(trimmedStart)) {
    return `'${str}`;
  }
  return str;
}

export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName).normalize("NFKC");
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  const capped = cleaned.slice(0, 120);
  return capped || "lampiran";
}

export function sanitizeFolderSegment(raw: string): string {
  const clean = raw
    .normalize("NFKC")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
  if (!clean || clean === "." || clean === "..") return "umum";
  return clean;
}

export function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}
