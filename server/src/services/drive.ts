import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type DriveConfig = { mode: "local"; root: string } | { mode: "drive"; credentials: unknown };

export function parseDriveConfig(raw: string, fallbackDir?: string): DriveConfig {
  const parsed = JSON.parse(raw) as { mode?: string; root?: string };
  if (parsed.mode === "local") return { mode: "local", root: parsed.root || fallbackDir || "/tmp/spba-uploads" };
  return { mode: "drive", credentials: parsed };
}

export async function storeUpload(cfg: DriveConfig, folder: string, buf: Buffer, ext: string): Promise<string> {
  const id = randomUUID();
  if (cfg.mode === "local") {
    const dir = path.join(cfg.root, folder);
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${id}.${ext}`);
    await writeFile(file, buf);
    return file;
  }
  throw Object.assign(new Error("Unggah Google Drive belum dikonfigurasi pada lingkungan ini."), { statusCode: 501 });
}

export async function readUpload(cfg: DriveConfig, fileId: string): Promise<Buffer> {
  if (cfg.mode === "local") return readFile(fileId);
  throw Object.assign(new Error("Unduh Google Drive belum dikonfigurasi pada lingkungan ini."), { statusCode: 501 });
}
