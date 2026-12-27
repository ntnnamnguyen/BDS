import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

import { ADMIN_SESSION_COOKIE } from "@/lib/admin-auth-config";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import {
  ADMIN_ROLES,
  type AdminActorProfile,
  type AdminRole,
} from "@/lib/rbac";

export { ADMIN_SESSION_COOKIE };

const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;
let ephemeralDevMockSecret: string | null = null;

const mockSessionPayloadSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  name: z.string().min(1),
  role: z.enum(ADMIN_ROLES),
  exp: z.number().finite(),
});

function getMockCookieSecret(): string {
  const configured = process.env.ADMIN_UI_SESSION_SECRET?.trim() ?? "";
  if (configured.length >= 16 && !/^(?:replace|change)(?:[-_\s]|$)/i.test(configured)) {
    return configured;
  }
  ephemeralDevMockSecret ??= randomBytes(32).toString("hex");
  return ephemeralDevMockSecret;
}

export function createSignedMockSessionToken(
  role: AdminRole,
  email = `${role.toLowerCase()}@hosochungcu.com`,
  name = `Mock ${role}`,
): string {
  const payload = Buffer.from(
    JSON.stringify({
      id: `mock-${role.toLowerCase()}`,
      email,
      name,
      role,
      exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    }),
  ).toString("base64url");
  const sig = createHmac("sha256", getMockCookieSecret())
    .update(payload)
    .digest("base64url");
  return `mock.${payload}.${sig}`;
}

export function parseSignedMockSessionToken(
  rawToken: string,
): AdminActorProfile | null {
  if (!isApiMockFallbackEnabled()) return null;
  const parts = rawToken.split(".");
  if (parts.length !== 3 || parts[0] !== "mock") return null;

  const payload = parts[1];
  const sig = parts[2];
  if (!payload || !sig) return null;

  const expectedSig = createHmac("sha256", getMockCookieSecret())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const rawJson: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    const parsed = mockSessionPayloadSchema.safeParse(rawJson);
    if (!parsed.success || parsed.data.exp <= Date.now()) {
      return null;
    }
    return {
      id: parsed.data.id,
      email: parsed.data.email,
      name: parsed.data.name,
      role: parsed.data.role,
    };
  } catch {
    return null;
  }
}

export async function getAdminSessionCookieValue(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_SESSION_COOKIE)?.value?.trim() || null;
}

export async function setAdminSessionCookie(value: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
