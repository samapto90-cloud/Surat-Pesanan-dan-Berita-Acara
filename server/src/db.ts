import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import pg from "pg";

let client: PrismaClient | null = null;

export function pgPoolConfig(connectionString = process.env.DATABASE_URL): pg.PoolConfig {
  const ssl = connectionString?.includes("sslmode=require")
    ? { rejectUnauthorized: process.env.DATABASE_SSL_NO_VERIFY !== "true" }
    : undefined;
  return { connectionString, ssl };
}

export function getPrisma(): PrismaClient {
  if (!client) {
    const pool = new pg.Pool(pgPoolConfig());
    const adapter = new PrismaPg(pool);
    client = new PrismaClient({ adapter });
  }
  return client;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const value = Reflect.get(getPrisma(), prop, receiver);
    return typeof value === "function" ? value.bind(getPrisma()) : value;
  }
});
