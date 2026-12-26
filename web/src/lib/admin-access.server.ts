import "server-only";

import {
  isBasicAuthTransitionalMode,
  isDevAuthBypassEnabled,
} from "@/lib/admin-auth-config";
import {
  getAdminSessionCookieValue,
  parseSignedMockSessionToken,
} from "@/lib/admin-session.server";
import { ApiError, isApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import {
  hasAdminPermission,
  type AdminActorProfile,
  type AdminPermission,
} from "@/lib/rbac";
import { validateAdminSessionToken } from "@/server/auth/auth.service";

const DEV_ADMIN_ACTOR: AdminActorProfile = {
  id: "dev-admin",
  email: "dev@hosochungcu.com",
  name: "Dev Admin",
  role: "ADMIN",
};

const DEV_FALLBACK_ADMIN_ACTOR: AdminActorProfile = {
  id: "dev-fallback-admin",
  email: "admin@hosochungcu.com",
  name: "Admin (Dev Fallback)",
  role: "ADMIN",
};

/**
 * Resolves the authenticated admin actor from transitional Basic Auth, session cookie, or explicit dev fallback.
 */
export async function getCurrentAdminActor(): Promise<AdminActorProfile | null> {
  if (isBasicAuthTransitionalMode()) {
    return {
      id: "basic-auth-admin",
      email: process.env.ADMIN_UI_USERNAME?.trim() || "admin",
      name: "Admin (Basic Auth)",
      role: "ADMIN",
    };
  }

  const rawCookie = await getAdminSessionCookieValue();
  if (!rawCookie) {
    return isDevAuthBypassEnabled() ? DEV_ADMIN_ACTOR : null;
  }

  const mockActor = parseSignedMockSessionToken(rawCookie);
  if (mockActor) return mockActor;

  try {
    return await validateAdminSessionToken(rawCookie);
  } catch (error: unknown) {
    if (isApiError(error)) {
      return null;
    }
    return isApiMockFallbackEnabled() ? DEV_FALLBACK_ADMIN_ACTOR : null;
  }
}

export async function requireAdminPermission(
  permission: AdminPermission,
): Promise<AdminActorProfile> {
  const actor = await getCurrentAdminActor();
  if (!actor) {
    throw new ApiError("Vui lòng đăng nhập để thực hiện thao tác này.", {
      status: 401,
      code: "ADMIN_SESSION_REQUIRED",
    });
  }

  if (!hasAdminPermission(actor.role, permission)) {
    throw new ApiError(
      `Tài khoản (${actor.role}) không có quyền '${permission}'.`,
      { status: 403, code: "ADMIN_FORBIDDEN" },
    );
  }

  return actor;
}
