const ALLOWED_EXT = new Set(["pdf", "jpg", "jpeg", "png", "xlsx"]);
const BLOCKED_EXT = new Set(["xlsm", "svg", "html", "htm", "js", "exe", "bat", "cmd", "sh", "msi"]);

export type DetectedFile = { ext: string; mime: string };

export function extensionOf(name: string): string {
  const base = String(name || "").split(/[/\\]/).pop() || "";
  const parts = base.toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() || "" : "";
}

export function detectMagic(buf: Buffer): DetectedFile | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") return { ext: "pdf", mime: "application/pdf" };
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07)) {
    const asText = buf.subarray(0, Math.min(buf.length, 8000)).toString("utf8");
    if (asText.includes("xl/workbook") || asText.includes("[Content_Types].xml")) {
      if (asText.includes("vbaProject") || asText.includes("macroEnabled")) return null;
      return { ext: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
    }
  }
  return null;
}

export function assertSafeUpload(originalName: string, buf: Buffer, maxBytes = 10_485_760): DetectedFile {
  if (buf.length > maxBytes) throw Object.assign(new Error("Berkas melebihi batas unggah"), { statusCode: 400 });
  const ext = extensionOf(originalName);
  if (BLOCKED_EXT.has(ext) || !ALLOWED_EXT.has(ext)) {
    throw Object.assign(new Error("Jenis berkas ditolak"), { statusCode: 400 });
  }
  const magic = detectMagic(buf);
  if (!magic) throw Object.assign(new Error("Isi berkas tidak cocok dengan jenis yang diizinkan"), { statusCode: 400 });
  const extOk = magic.ext === ext || (magic.ext === "jpg" && ext === "jpeg");
  if (!extOk) throw Object.assign(new Error("Ekstensi tidak sesuai isi berkas"), { statusCode: 400 });
  if (magic.ext === "xlsx" && ext !== "xlsx") throw Object.assign(new Error("Berkas Excel makro ditolak"), { statusCode: 400 });
  return magic;
}
