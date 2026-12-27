const FORMULA = /^[=+\-@\t\r]/;

export function sanitizeFormula(value: unknown): string {
  const text = String(value ?? "");
  return FORMULA.test(text) ? `'${text}` : text;
}

export function sanitizeFileName(name: string): string {
  return String(name || "berkas")
    .replace(/[/\\?%*:|"<>]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180) || "berkas";
}

export function csvEscape(value: unknown): string {
  const safe = sanitizeFormula(value).replace(/"/g, '""');
  return `"${safe}"`;
}
