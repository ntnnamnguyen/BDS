import "server-only";

import { env } from "cloudflare:workers";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "@/generated/prisma/client";

const prismaClientCache = new WeakMap<D1Database, PrismaClient>();

/**
 * Returns a PrismaClient bound to Cloudflare D1 (`env.DB`) inside workerd.
 */
export function getPrisma(): PrismaClient {
  const database = env.DB;
  if (!database) {
    throw new Error("Cloudflare D1 binding `DB` is not configured.");
  }

  const cached = prismaClientCache.get(database);
  if (cached) return cached;

  const adapter = new PrismaD1(database);
  const client = new PrismaClient({ adapter });
  prismaClientCache.set(database, client);
  return client;
}
