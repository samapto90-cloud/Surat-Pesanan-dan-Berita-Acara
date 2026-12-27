import { createCipheriv, createDecipheriv, createHmac, randomBytes, createHash } from "node:crypto";

export function sha256Hex(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

function sortCanonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortCanonical);
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>).sort().reduce<Record<string, unknown>>((acc, key) => {
      acc[key] = sortCanonical((value as Record<string, unknown>)[key]);
      return acc;
    }, {});
  }
  return value;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortCanonical(value ?? null));
}

export function hmacHex(key: Buffer, value: string): string {
  return createHmac("sha256", key).update(value).digest("hex");
}

export function encryptField(key: Buffer, plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

export function decryptField(key: Buffer, packed: string): string {
  const [ivHex, tagHex, dataHex] = packed.split(":");
  if (!ivHex || !tagHex || !dataHex) throw new Error("Ciphertext tidak valid");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}

export function maskLast4(last4: string, groups = 4): string {
  const tail = String(last4 || "").slice(-4).padStart(4, "•");
  return `${Array.from({ length: groups }, () => "••••").join(" ")} ${tail}`.trim();
}

export function digitsOnly(value: string): string {
  return String(value || "").replace(/\D+/g, "");
}

export function normalizeDigits(value: string): string {
  return digitsOnly(value);
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}
