import crypto from "node:crypto";
import argon2 from "argon2";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient, Role } from "@prisma/client";
import type { Env } from "../env.js";
import { sha256Hex } from "./crypto.js";

export function sessionCookieName(env: Env): string {
  return env.COOKIE_SECURE ? "__Host-pbj_sid" : "pbj_sid";
}

export interface AuthUser {
  id: string;
  email: string;
  nama: string;
  role: Role;
  subKegiatanScopes: string[];
  mfaEnabled: boolean;
  mfaRequired: boolean;
  sessionId: string;
  mfaVerifiedAt: Date | null;
}

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1
  });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

export function generateSessionToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  return { rawToken, tokenHash: sha256Hex(rawToken) };
}

export function setSessionCookie(reply: FastifyReply, env: Env, rawToken: string): void {
  reply.setCookie(sessionCookieName(env), rawToken, {
    path: "/",
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    maxAge: env.SESSION_MAX_HOURS * 60 * 60
  });
}

export function clearSessionCookie(reply: FastifyReply, env: Env): void {
  reply.clearCookie(sessionCookieName(env), {
    path: "/",
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax"
  });
}

export async function createRotatedSession(
  prisma: PrismaClient,
  env: Env,
  params: {
    userId: string;
    ipAddress: string;
    userAgent: string;
    mfaVerifiedAt?: Date | null;
    oldSessionId?: string;
    csrfToken: string;
  }
): Promise<string> {
  if (params.oldSessionId) {
    await prisma.session.deleteMany({ where: { id: params.oldSessionId } });
  }

  const { rawToken, tokenHash } = generateSessionToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + env.SESSION_MAX_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId: params.userId,
      tokenHash,
      csrfToken: params.csrfToken,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent.slice(0, 300),
      lastActivityAt: now,
      expiresAt,
      mfaVerifiedAt: params.mfaVerifiedAt ?? null
    }
  });

  return rawToken;
}

/**
 * Validasi Origin/Referer pada request mutasi (pertahanan CSRF lapis kedua
 * mendampingi cookie SameSite=Lax).
 */
export function verifyMutationOrigin(req: FastifyRequest, reply: FastifyReply, env: Env): boolean {
  const method = req.method.toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return true;

  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;
  let candidateOrigin = originHeader ?? "";

  if (!candidateOrigin && refererHeader) {
    try {
      candidateOrigin = new URL(refererHeader).origin;
    } catch {
      candidateOrigin = "";
    }
  }

  if (!candidateOrigin || !env.ALLOWED_ORIGINS.includes(candidateOrigin)) {
    reply.code(403).send({ error: "Origin request tidak diizinkan (CSRF check gagal)" });
    return false;
  }
  return true;
}

export function buildRequireAuth(prisma: PrismaClient, env: Env) {
  return async function requireAuth(req: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!verifyMutationOrigin(req, reply, env)) return;

    const rawToken = req.cookies[sessionCookieName(env)];
    if (!rawToken) {
      reply.code(401).send({ error: "Sesi tidak ditemukan. Silakan login kembali." });
      return;
    }

    const tokenHash = sha256Hex(rawToken);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: { user: true }
    });

    const now = Date.now();
    const idleLimitMs = env.SESSION_IDLE_MINUTES * 60 * 1000;

    if (
      !session ||
      session.revokedAt ||
      !session.user.isActive ||
      session.expiresAt.getTime() <= now ||
      now - session.lastActivityAt.getTime() > idleLimitMs
    ) {
      if (session && !session.revokedAt) {
        await prisma.session.deleteMany({ where: { id: session.id } });
      }
      clearSessionCookie(reply, env);
      reply.code(401).send({ error: "Sesi berakhir atau tidak aktif. Silakan login kembali." });
      return;
    }

    await prisma.session.update({
      where: { id: session.id },
      data: { lastActivityAt: new Date(now) }
    });

    req.authUser = {
      id: session.user.id,
      email: session.user.email,
      nama: session.user.nama,
      role: session.user.role,
      subKegiatanScopes: session.user.subKegiatanScopes,
      mfaEnabled: session.user.mfaEnabled,
      mfaRequired: session.user.mfaRequired || session.user.role === "ADMIN",
      sessionId: session.id,
      mfaVerifiedAt: session.mfaVerifiedAt
    };
  };
}

export async function requireMfaVerified(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const user = req.authUser;
  if (!user) {
    reply.code(401).send({ error: "Belum terautentikasi" });
    return;
  }
  if (user.mfaRequired && !user.mfaVerifiedAt) {
    reply.code(403).send({
      error: "Verifikasi MFA (TOTP) wajib diselesaikan sebelum mengakses fitur ini.",
      code: "MFA_REQUIRED"
    });
  }
}

export async function requireAdmin(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!req.authUser) {
    reply.code(401).send({ error: "Belum terautentikasi" });
    return;
  }
  if (req.authUser.role !== "ADMIN") {
    reply.code(403).send({ error: "Akses khusus ADMIN" });
    return;
  }
  await requireMfaVerified(req, reply);
}

export function hasSubKegiatanScope(user: AuthUser, subKegiatan: string): boolean {
  if (user.role === "ADMIN") return true;
  if (user.subKegiatanScopes.includes("*")) return true;
  const target = subKegiatan.trim().toLowerCase();
  return user.subKegiatanScopes.some((s) => s.trim().toLowerCase() === target);
}

export function getActorMode(user: AuthUser, isOperationalMutation = false): "NORMAL" | "ADMIN_OVERRIDE" {
  if (user.role === "ADMIN" && isOperationalMutation) return "ADMIN_OVERRIDE";
  return "NORMAL";
}
