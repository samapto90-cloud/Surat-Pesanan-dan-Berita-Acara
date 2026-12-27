import { z } from "zod";

const HEX_32 = /^[0-9a-fA-F]{64}$/;

function decodeBase64(value: string): Buffer | null {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length % 4 !== 0) return null;
  const buf = Buffer.from(value, "base64");
  return buf.length ? buf : null;
}

export function decodeAesKey(value: string, allowHex: boolean): Buffer {
  if (allowHex && HEX_32.test(value)) return Buffer.from(value, "hex");
  const decoded = decodeBase64(value);
  if (!decoded || decoded.length !== 32) {
    throw new Error("FIELD_ENCRYPTION_KEY wajib 32 byte setelah base64-decode");
  }
  return decoded;
}

export function decodeHmacKey(value: string, allowHex: boolean): Buffer {
  if (allowHex && HEX_32.test(value)) return Buffer.from(value, "hex");
  const decoded = decodeBase64(value);
  if (!decoded || decoded.length < 32) {
    throw new Error("NPWP_HMAC_KEY wajib minimal 32 byte setelah base64-decode");
  }
  return decoded;
}

function sessionSecretOk(value: string, production: boolean): boolean {
  if (production) {
    const decoded = decodeBase64(value);
    return Boolean(decoded && decoded.length >= 32);
  }
  return value.length >= 32;
}

const rawSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8787),
  TRUST_PROXY: z.string().optional(),
  DATABASE_URL: z.string().min(1),
  DATABASE_MIGRATE_URL: z.string().min(1).optional(),
  SESSION_SECRET: z.string().min(1),
  FIELD_ENCRYPTION_KEY: z.string().min(1),
  NPWP_HMAC_KEY: z.string().min(1).optional(),
  SESSION_IDLE_MINUTES: z.coerce.number().positive().default(20),
  SESSION_MAX_HOURS: z.coerce.number().positive().default(8),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  MFA_ISSUER: z.string().min(1).default("DisdikBatam-PBJ"),
  GOOGLE_DRIVE_ROOT_FOLDER_ID: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_JSON_BASE64: z.string().optional(),
  GOOGLE_DRIVE_CREDENTIALS: z.string().optional(),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(10_485_760),
  ALLOWED_ORIGINS: z.string().min(1),
  AUDIT_THRESHOLD_RP: z.coerce.number().positive().optional(),
  AUDIT_THRESHOLD: z.coerce.number().positive().optional(),
  UPLOAD_DIR: z.string().optional()
});

export type DriveEnv =
  | { mode: "local"; root: string }
  | { mode: "drive"; rootFolderId: string; serviceAccount: { client_email: string; private_key: string; token_uri?: string } };

export type Env = {
  NODE_ENV: "development" | "test" | "production";
  PORT: number;
  TRUST_PROXY: boolean;
  DATABASE_URL: string;
  DATABASE_MIGRATE_URL?: string;
  SESSION_SECRET: string;
  FIELD_ENCRYPTION_KEY: Buffer;
  NPWP_HMAC_KEY: Buffer;
  SESSION_IDLE_MINUTES: number;
  SESSION_MAX_HOURS: number;
  COOKIE_SECURE: "true" | "false";
  MFA_ISSUER: string;
  MAX_UPLOAD_BYTES: number;
  ALLOWED_ORIGINS: string;
  AUDIT_THRESHOLD: number;
  drive: DriveEnv;
};

function parseTrustProxy(raw: string | undefined, production: boolean): boolean {
  if (raw == null || raw === "") return production;
  if (raw === "true" || raw === "1") return true;
  if (raw === "false" || raw === "0") return false;
  const hops = Number(raw);
  if (Number.isInteger(hops) && hops >= 0) return hops > 0;
  throw new Error("TRUST_PROXY tidak valid");
}

function parseDrive(raw: z.infer<typeof rawSchema>): DriveEnv {
  const production = raw.NODE_ENV === "production";
  if (raw.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 && raw.GOOGLE_DRIVE_ROOT_FOLDER_ID) {
    let parsed: { client_email?: string; private_key?: string; token_uri?: string };
    try {
      parsed = JSON.parse(Buffer.from(raw.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64, "base64").toString("utf8"));
    } catch {
      throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON_BASE64 bukan JSON service account yang valid");
    }
    if (!parsed.client_email || !parsed.private_key) {
      throw new Error("Service account Google Drive wajib berisi client_email dan private_key");
    }
    return {
      mode: "drive",
      rootFolderId: raw.GOOGLE_DRIVE_ROOT_FOLDER_ID,
      serviceAccount: { client_email: parsed.client_email, private_key: parsed.private_key, token_uri: parsed.token_uri }
    };
  }
  if (production) {
    throw new Error("Produksi wajib mengisi GOOGLE_DRIVE_ROOT_FOLDER_ID dan GOOGLE_SERVICE_ACCOUNT_JSON_BASE64");
  }
  if (raw.GOOGLE_DRIVE_CREDENTIALS) {
    const local = JSON.parse(raw.GOOGLE_DRIVE_CREDENTIALS) as { mode?: string; root?: string };
    if (local.mode === "local") return { mode: "local", root: local.root || raw.UPLOAD_DIR || "/tmp/spba-uploads" };
  }
  return { mode: "local", root: raw.UPLOAD_DIR || "/tmp/spba-uploads" };
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = rawSchema.safeParse(source);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Konfigurasi server tidak lengkap: ${detail}`);
  }
  const raw = parsed.data;
  const production = raw.NODE_ENV === "production";
  const allowHex = !production;
  if (!sessionSecretOk(raw.SESSION_SECRET, production)) {
    throw new Error(production
      ? "SESSION_SECRET wajib hasil openssl rand -base64 32"
      : "SESSION_SECRET minimal 32 karakter");
  }
  if (production && !raw.NPWP_HMAC_KEY) throw new Error("NPWP_HMAC_KEY wajib diisi");
  const cookieSecure = raw.COOKIE_SECURE || (production ? "true" : "false");
  return {
    NODE_ENV: raw.NODE_ENV,
    PORT: raw.PORT,
    TRUST_PROXY: parseTrustProxy(raw.TRUST_PROXY, production),
    DATABASE_URL: raw.DATABASE_URL,
    DATABASE_MIGRATE_URL: raw.DATABASE_MIGRATE_URL,
    SESSION_SECRET: raw.SESSION_SECRET,
    FIELD_ENCRYPTION_KEY: decodeAesKey(raw.FIELD_ENCRYPTION_KEY, allowHex),
    NPWP_HMAC_KEY: decodeHmacKey(raw.NPWP_HMAC_KEY || raw.FIELD_ENCRYPTION_KEY, allowHex),
    SESSION_IDLE_MINUTES: raw.SESSION_IDLE_MINUTES,
    SESSION_MAX_HOURS: raw.SESSION_MAX_HOURS,
    COOKIE_SECURE: cookieSecure,
    MFA_ISSUER: raw.MFA_ISSUER,
    MAX_UPLOAD_BYTES: raw.MAX_UPLOAD_BYTES,
    ALLOWED_ORIGINS: raw.ALLOWED_ORIGINS,
    AUDIT_THRESHOLD: raw.AUDIT_THRESHOLD_RP || raw.AUDIT_THRESHOLD || 2_000_000_000,
    drive: parseDrive(raw)
  };
}

export function allowedOrigins(env: Env): string[] {
  return env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);
}
