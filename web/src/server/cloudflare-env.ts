import "server-only";

import { env as workerEnv } from "cloudflare:workers";

/**
 * Reads a trimmed string binding from Cloudflare Worker `env`, falling back to `process.env`.
 */
export function getWorkerEnvString(key: string): string {
  const fromWorker = (workerEnv as unknown as Record<string, unknown>)[key];
  if (typeof fromWorker === "string" && fromWorker.trim()) {
    return fromWorker.trim();
  }
  return process.env[key]?.trim() ?? "";
}
