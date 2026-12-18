import "server-only";

import { headers } from "next/headers";

/** Extracts the client IP address from Cloudflare / proxy request headers. */
export function resolveClientIpFromHeaders(reqHeaders: Headers): string | undefined {
  return (
    reqHeaders.get("cf-connecting-ip") ??
    reqHeaders.get("x-forwarded-for") ??
    undefined
  );
}

/** Resolves the client IP address from the current Next.js request headers. */
export async function resolveClientIp(): Promise<string | undefined> {
  return resolveClientIpFromHeaders(await headers());
}
