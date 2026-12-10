import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { isApiMockFallbackEnabled } from "@/lib/env.server";
import {
  ADMIN_ROLES,
  type AdminActorProfile,
  type AdminRole,
} from "@/lib/rbac";

export const ADMIN_SESSION_COOKIE = "he_admin_session";

function getMockCookieSecret(): string {
  return (
    process.env.ADMIN_UI_SESSION_SECRET?.trim() ||
    "dev-only-mock-session-secret-key"
  );
}

export function isBasicAuthTransitionalMode(): boolean {
  return process.env.ADMIN_AUTH_MODE?.trim() === "basic";
}

export function createSignedMockSessionToken(
  role: AdminRole,
  email = `${role.toLowerCase()}@hanoiestate.vn`,
  name = `Mock ${role}`,
): string {
  const payload = Buffer.from(
    JSON.stringify({
      id: `mock-${role.toLowerCase()}`,
      email,
      name,
      role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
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
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as {
      id?: string;
      email?: string;
      name?: string;
      role?: AdminRole;
      exp?: number;
    };
    if (
      !parsed.id ||
      !parsed.email ||
      !parsed.name ||
      !parsed.role ||
      !ADMIN_ROLES.includes(parsed.role) ||
      !parsed.exp ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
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
    maxAge: 12 * 60 * 60,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
