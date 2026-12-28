import "server-only";

import { cache } from "react";
import { env } from "cloudflare:workers";
import { PrismaD1 } from "@prisma/adapter-d1";

import { PrismaClient } from "@/generated/prisma/client";

function createPrismaClient(database: D1Database): PrismaClient {
  const adapter = new PrismaD1(database);
  return new PrismaClient({ adapter });
}

const getRequestScopedPrisma = cache(createPrismaClient);

/**
 * Returns a request-scoped PrismaClient bound to Cloudflare D1 (`env.DB`) inside workerd.
 *
 * Do not cache `PrismaClient` across requests in module state: `env.DB` is shared across
 * concurrent requests in the same Worker isolate, so reusing one `PrismaClient` shares its
 * internal `DataLoader` batch queue across request contexts and triggers workerd cross-request
 * promise cancellation (Cloudflare Error 1101: "Worker's code had hung").
 *
 * Wrapping in `React.cache()` reuses one client per RSC render request (isolated via
 * AsyncLocalStorage) and creates a fresh isolated client outside React render contexts
 * (Route Handlers and Server Actions).
 */
export function getPrisma(): PrismaClient {
  const database = env.DB;
  if (!database) {
    throw new Error("Cloudflare D1 binding `DB` is not configured.");
  }

  return getRequestScopedPrisma(database);
}
