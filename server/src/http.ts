import type { FastifyReply, FastifyRequest } from "fastify";

export function httpError(statusCode: number, message: string) {
  return Object.assign(new Error(message), { statusCode });
}

export function sendError(reply: FastifyReply, err: unknown) {
  const status = typeof err === "object" && err && "statusCode" in err ? Number((err as { statusCode: number }).statusCode) : 500;
  const message = err instanceof Error ? err.message : "Kesalahan server";
  return reply.code(status >= 400 ? status : 500).send({ error: message });
}

export function clientIp(req: FastifyRequest): string {
  return String(req.headers["x-forwarded-for"] || req.ip || "");
}
