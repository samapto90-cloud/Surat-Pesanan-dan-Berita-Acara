import { z } from "zod";

const HEX_32 = /^[0-9a-fA-F]{64}$/;

const base64Key32 = z
  .string()
  .min(1)
  .refine((v) => {
    try {
      return Buffer.from(v, "base64").length === 32;
    } catch {
      return false;
    }
  }, "Kunci harus base64 valid tepat 32 byte (gunakan: openssl rand -base64 32)");

const localKey32 = z
  .string()
  .min(1)
  .refine((v) => HEX_32.test(v) || Buffer.from(v, "base64").length === 32, "Kunci harus hex 64 karakter atau base64 tepat 32 byte");

const originsSchema = z
  .string()
  .min(1)
  .transform((s) =>
    s
      .split(",")
      .map((x) => x.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  );

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  TRUST_PROXY: z.string().default("1"),
  ALLOWED_ORIGINS: originsSchema,
  DATABASE_URL: z.string().url(),
  DATABASE_MIGRATE_URL: z.string().url().optional(),
  SESSION_SECRET: base64Key32,
  FIELD_ENCRYPTION_KEY: base64Key32,
  NPWP_HMAC_KEY: base64Key32,
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(120).default(20),
  SESSION_MAX_HOURS: z.coerce.number().int().min(1).max(24).default(8),
  COOKIE_SECURE: z.enum(["true", "false"]).default("true").transform((v) => v === "true"),
  MFA_ISSUER: z.string().min(1).default("DisdikBatam-PBJ"),
  GOOGLE_DRIVE_ROOT_FOLDER_ID: z.string().min(5),
  GOOGLE_SERVICE_ACCOUNT_JSON_BASE64: z.string().min(16),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().max(25 * 1024 * 1024).default(10 * 1024 * 1024),
  AUDIT_THRESHOLD_RP: z.coerce.number().int().positive().default(2_000_000_000)
});

const LocalEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  TRUST_PROXY: z.string().default("0"),
  ALLOWED_ORIGINS: originsSchema,
  DATABASE_URL: z.string().url(),
  DATABASE_MIGRATE_URL: z.string().url().optional(),
  SESSION_SECRET: z.string().min(32),
  FIELD_ENCRYPTION_KEY: localKey32,
  NPWP_HMAC_KEY: localKey32,
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(120).default(20),
  SESSION_MAX_HOURS: z.coerce.number().int().min(1).max(24).default(8),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  MFA_ISSUER: z.string().min(1).default("DisdikBatam-PBJ"),
  GOOGLE_DRIVE_ROOT_FOLDER_ID: z.string().min(5).optional(),
  GOOGLE_SERVICE_ACCOUNT_JSON_BASE64: z.string().min(16).optional(),
  GOOGLE_DRIVE_CREDENTIALS: z.string().optional(),
  UPLOAD_DIR: z.string().optional(),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().max(25 * 1024 * 1024).default(10 * 1024 * 1024),
  AUDIT_THRESHOLD_RP: z.coerce.number().int().positive().default(2_000_000_000),
  AUDIT_THRESHOLD: z.coerce.number().int().positive().optional()
});

export type AppEnv = z.infer<typeof EnvSchema>;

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
  COOKIE_SECURE: boolean;
  MFA_ISSUER: string;
  MAX_UPLOAD_BYTES: number;
  ALLOWED_ORIGINS: string[];
  AUDIT_THRESHOLD: number;
  drive: DriveEnv;
};

function decodeKey(value: string, allowHex: boolean): Buffer {
  if (allowHex && HEX_32.test(value)) return Buffer.from(value, "hex");
  return Buffer.from(value, "base64");
}

function parseTrustProxy(raw: string): boolean {
  if (raw === "true" || raw === "1") return true;
  if (raw === "false" || raw === "0") return false;
  const hops = Number(raw);
  if (Number.isInteger(hops) && hops >= 0) return hops > 0;
  throw new Error("TRUST_PROXY tidak valid");
}

function parseDrive(raw: {
  NODE_ENV: "development" | "test" | "production";
  GOOGLE_DRIVE_ROOT_FOLDER_ID?: string;
  GOOGLE_SERVICE_ACCOUNT_JSON_BASE64?: string;
  GOOGLE_DRIVE_CREDENTIALS?: string;
  UPLOAD_DIR?: string;
}): DriveEnv {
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
  if (raw.NODE_ENV === "production") {
    throw new Error("Produksi wajib mengisi GOOGLE_DRIVE_ROOT_FOLDER_ID dan GOOGLE_SERVICE_ACCOUNT_JSON_BASE64");
  }
  if (raw.GOOGLE_DRIVE_CREDENTIALS) {
    const local = JSON.parse(raw.GOOGLE_DRIVE_CREDENTIALS) as { mode?: string; root?: string };
    if (local.mode === "local") return { mode: "local", root: local.root || raw.UPLOAD_DIR || "/tmp/spba-uploads" };
  }
  return { mode: "local", root: raw.UPLOAD_DIR || "/tmp/spba-uploads" };
}

function failEnv(error: z.ZodError): never {
  const fieldErrors = error.flatten().fieldErrors;
  console.error("Konfigurasi environment tidak valid:", fieldErrors);
  throw new Error(`Konfigurasi environment tidak valid: ${JSON.stringify(fieldErrors)}`);
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const production = source.NODE_ENV === "production";
  const parsed = production ? EnvSchema.safeParse(source) : LocalEnvSchema.safeParse(source);
  if (!parsed.success) failEnv(parsed.error);
  const raw = parsed.data;
  const allowHex = raw.NODE_ENV !== "production";
  const fieldKey = decodeKey(raw.FIELD_ENCRYPTION_KEY, allowHex);
  const npwpKey = decodeKey(raw.NPWP_HMAC_KEY, allowHex);
  if (fieldKey.length !== 32) throw new Error("FIELD_ENCRYPTION_KEY wajib 32 byte setelah base64-decode");
  return {
    NODE_ENV: raw.NODE_ENV,
    PORT: raw.PORT,
    TRUST_PROXY: parseTrustProxy(raw.TRUST_PROXY),
    DATABASE_URL: raw.DATABASE_URL,
    DATABASE_MIGRATE_URL: raw.DATABASE_MIGRATE_URL,
    SESSION_SECRET: raw.SESSION_SECRET,
    FIELD_ENCRYPTION_KEY: fieldKey,
    NPWP_HMAC_KEY: npwpKey,
    SESSION_IDLE_MINUTES: raw.SESSION_IDLE_MINUTES,
    SESSION_MAX_HOURS: raw.SESSION_MAX_HOURS,
    COOKIE_SECURE: raw.COOKIE_SECURE,
    MFA_ISSUER: raw.MFA_ISSUER,
    MAX_UPLOAD_BYTES: raw.MAX_UPLOAD_BYTES,
    ALLOWED_ORIGINS: raw.ALLOWED_ORIGINS,
    AUDIT_THRESHOLD: ("AUDIT_THRESHOLD_RP" in raw && raw.AUDIT_THRESHOLD_RP) || ("AUDIT_THRESHOLD" in raw && raw.AUDIT_THRESHOLD) || 2_000_000_000,
    drive: parseDrive(raw)
  };
}

export function allowedOrigins(env: Env): string[] {
  return env.ALLOWED_ORIGINS;
}
