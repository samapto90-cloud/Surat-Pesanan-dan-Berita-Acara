import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8787),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  FIELD_ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/),
  GOOGLE_DRIVE_CREDENTIALS: z.string().min(2),
  ALLOWED_ORIGINS: z.string().min(1),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false"),
  AUDIT_THRESHOLD: z.coerce.number().positive().default(2_000_000_000),
  UPLOAD_DIR: z.string().optional()
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Konfigurasi server tidak lengkap: ${detail}`);
  }
  return parsed.data;
}

export function allowedOrigins(env: Env): string[] {
  return env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);
}
