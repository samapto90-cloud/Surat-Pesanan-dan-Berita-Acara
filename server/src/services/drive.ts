import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createSign, randomUUID } from "node:crypto";
import type { DriveEnv } from "../env.js";

export type DriveConfig = DriveEnv;

type TokenCache = { token: string; exp: number };
const tokenCache = new WeakMap<object, TokenCache>();

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

async function googleAccessToken(cfg: Extract<DriveConfig, { mode: "drive" }>): Promise<string> {
  const cached = tokenCache.get(cfg);
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: cfg.serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/drive",
    aud: cfg.serviceAccount.token_uri || "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const jwt = `${header}.${claim}.${signer.sign(cfg.serviceAccount.private_key, "base64url")}`;
  const res = await fetch(cfg.serviceAccount.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt })
  });
  if (!res.ok) throw Object.assign(new Error("Autentikasi Google Drive gagal"), { statusCode: 502 });
  const body = await res.json() as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw Object.assign(new Error("Token Google Drive kosong"), { statusCode: 502 });
  tokenCache.set(cfg, { token: body.access_token, exp: Date.now() + (body.expires_in || 3600) * 1000 });
  return body.access_token;
}

async function driveJson(token: string, url: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    ...init,
    headers: { authorization: `Bearer ${token}`, ...(init?.headers || {}) }
  });
  if (!res.ok) throw Object.assign(new Error("Permintaan Google Drive gagal"), { statusCode: 502 });
  return await res.json() as Record<string, unknown>;
}

async function ensureFolder(token: string, parentId: string, name: string): Promise<string> {
  const q = encodeURIComponent(`name='${name.replace(/'/g, "\\'")}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const found = await driveJson(token, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&supportsAllDrives=true&includeItemsFromAllDrives=true`);
  const files = (found.files as Array<{ id: string }> | undefined) || [];
  if (files[0]?.id) return files[0].id;
  const created = await driveJson(token, "https://www.googleapis.com/drive/v3/files?supportsAllDrives=true", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", parents: [parentId] })
  });
  if (!created.id) throw Object.assign(new Error("Gagal membuat folder Google Drive"), { statusCode: 502 });
  return String(created.id);
}

async function ensurePath(token: string, rootFolderId: string, folder: string): Promise<string> {
  let parent = rootFolderId;
  for (const part of folder.split("/").map((s) => s.trim()).filter(Boolean)) {
    parent = await ensureFolder(token, parent, part);
  }
  return parent;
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
  const token = await googleAccessToken(cfg);
  const parent = await ensurePath(token, cfg.rootFolderId, folder);
  const metadata = { name: `${id}.${ext}`, parents: [parent] };
  const boundary = `spba_${id}`;
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Type: application/octet-stream\r\n\r\n`),
    buf,
    Buffer.from(`\r\n--${boundary}--`)
  ]);
  const created = await driveJson(token, "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id", {
    method: "POST",
    headers: { "content-type": `multipart/related; boundary=${boundary}` },
    body
  });
  if (!created.id) throw Object.assign(new Error("Unggah Google Drive gagal"), { statusCode: 502 });
  return String(created.id);
}

export async function readUpload(cfg: DriveConfig, fileId: string): Promise<Buffer> {
  if (cfg.mode === "local") return readFile(fileId);
  const token = await googleAccessToken(cfg);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`, {
    headers: { authorization: `Bearer ${token}` }
  });
  if (!res.ok) throw Object.assign(new Error("Unduh Google Drive gagal"), { statusCode: 502 });
  return Buffer.from(await res.arrayBuffer());
}
