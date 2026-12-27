import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { google } from "googleapis";
import type { DriveEnv } from "../env.js";
import { escapeDriveQueryValue, sanitizeFolderSegment } from "../security/sanitize.js";

export type DriveConfig = DriveEnv;

function driveClient(cfg: Extract<DriveConfig, { mode: "drive" }>) {
  const auth = new google.auth.JWT({
    email: cfg.serviceAccount.client_email,
    key: cfg.serviceAccount.private_key,
    scopes: ["https://www.googleapis.com/auth/drive"]
  });
  return google.drive({ version: "v3", auth });
}

function driveError(message: string): Error {
  return Object.assign(new Error(message), { statusCode: 502 });
}

async function ensureFolder(cfg: Extract<DriveConfig, { mode: "drive" }>, parentId: string, name: string): Promise<string> {
  const drive = driveClient(cfg);
  const q = `name='${escapeDriveQueryValue(name)}' and '${escapeDriveQueryValue(parentId)}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  try {
    const found = await drive.files.list({
      q,
      fields: "files(id)",
      supportsAllDrives: true,
      includeItemsFromAllDrives: true
    });
    const existing = found.data.files?.[0]?.id;
    if (existing) return existing;
    const created = await drive.files.create({
      requestBody: { name, mimeType: "application/vnd.google-apps.folder", parents: [parentId] },
      supportsAllDrives: true,
      fields: "id"
    });
    if (!created.data.id) throw driveError("Gagal membuat folder Google Drive");
    return created.data.id;
  } catch (err) {
    if ((err as { statusCode?: number }).statusCode === 502) throw err;
    throw driveError("Permintaan Google Drive gagal");
  }
}

async function ensurePath(cfg: Extract<DriveConfig, { mode: "drive" }>, rootFolderId: string, folder: string): Promise<string> {
  let parent = rootFolderId;
  for (const part of folder.split("/").map((s) => s.trim()).filter(Boolean)) {
    parent = await ensureFolder(cfg, parent, sanitizeFolderSegment(part));
  }
  return parent;
}

export async function storeUpload(cfg: DriveConfig, folder: string, buf: Buffer, ext: string): Promise<string> {
  const id = randomUUID();
  if (cfg.mode === "local") {
    const dir = path.join(cfg.root, ...folder.split("/").map((s) => s.trim()).filter(Boolean).map(sanitizeFolderSegment));
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${id}.${ext}`);
    await writeFile(file, buf);
    return file;
  }
  const parent = await ensurePath(cfg, cfg.rootFolderId, folder);
  try {
    const created = await driveClient(cfg).files.create({
      requestBody: { name: `${id}.${ext}`, parents: [parent] },
      media: { mimeType: "application/octet-stream", body: Readable.from(buf) },
      supportsAllDrives: true,
      fields: "id"
    });
    if (!created.data.id) throw driveError("Unggah Google Drive gagal");
    return created.data.id;
  } catch (err) {
    if ((err as { statusCode?: number }).statusCode === 502) throw err;
    throw driveError("Unggah Google Drive gagal");
  }
}

export async function readUpload(cfg: DriveConfig, fileId: string): Promise<Buffer> {
  if (cfg.mode === "local") return readFile(fileId);
  try {
    const res = await driveClient(cfg).files.get(
      { fileId, alt: "media", supportsAllDrives: true },
      { responseType: "arraybuffer" }
    );
    return Buffer.from(res.data as ArrayBuffer);
  } catch {
    throw driveError("Unduh Google Drive gagal");
  }
}
