import "server-only";

import { headers } from "next/headers";

import {
  getAdminUiCredentials,
  isAdminUiAuthRequired,
  isValidAdminAuthorization,
} from "@/lib/admin-basic-auth";
import {
  getAdminSessionCookieValue,
  isBasicAuthTransitionalMode,
  parseSignedMockSessionToken,
} from "@/lib/admin-session.server";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import {
  hasAdminPermission,
  type AdminActorProfile,
  type AdminPermission,
} from "@/lib/rbac";
import { validateAdminSessionToken } from "@/server/auth/auth.service";

export async function assertAdminUiAccess(): Promise<void> {
  if (isBasicAuthTransitionalMode()) {
    if (!isAdminUiAuthRequired()) return;

    const credentials = getAdminUiCredentials();
    if (!credentials) {
      throw new ApiError(
        "Admin UI chưa được cấu hình thông tin đăng nhập hợp lệ.",
        { status: 503, code: "ADMIN_UI_AUTH_MISSING" },
      );
    }

    const requestHeaders = await headers();
    if (
      !isValidAdminAuthorization(
        requestHeaders.get("authorization"),
        credentials,
      )
    ) {
      throw new ApiError("Không có quyền truy cập giao diện quản trị.", {
        status: 401,
        code: "ADMIN_UI_UNAUTHORIZED",
      });
    }
    return;
  }

  const sessionToken = await getAdminSessionCookieValue();
  if (sessionToken) return;

  if (
    process.env.NODE_ENV !== "production" &&
    process.env.ADMIN_UI_AUTH_DISABLED === "true"
  ) {
    return;
  }

  throw new ApiError("Vui lòng đăng nhập để tiếp tục.", {
    status: 401,
    code: "ADMIN_UI_UNAUTHORIZED",
  });
}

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
    if (
      process.env.NODE_ENV !== "production" &&
      process.env.ADMIN_UI_AUTH_DISABLED === "true"
    ) {
      return {
        id: "dev-admin",
        email: "dev@hanoiestate.vn",
        name: "Dev Admin",
        role: "ADMIN",
      };
    }
    return null;
  }

  const mockActor = parseSignedMockSessionToken(rawCookie);
  if (mockActor) return mockActor;

  try {
    return await validateAdminSessionToken(rawCookie);
  } catch {
    if (isApiMockFallbackEnabled()) {
      return {
        id: "dev-fallback-admin",
        email: "admin@hanoiestate.vn",
        name: "Admin (Dev Fallback)",
        role: "ADMIN",
      };
    }
    return null;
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
