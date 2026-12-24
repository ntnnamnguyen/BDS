"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  clearAdminSessionCookie,
  createSignedMockSessionToken,
  getAdminSessionCookieValue,
  setAdminSessionCookie,
} from "@/lib/admin-session.server";
import {
  getApiErrorMessage,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { ADMIN_ROLES, type AdminRole } from "@/lib/rbac";
import { resolveClientIpFromHeaders } from "@/lib/request-ip.server";
import {
  bootstrapFirstAdmin,
  loginAdmin,
  logoutAdminSession,
} from "@/server/auth/auth.service";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(200),
});

const bootstrapSchema = loginSchema.extend({
  name: z.string().trim().min(2).max(120),
});

function sanitizeNextPath(rawNext: unknown): string {
  if (typeof rawNext !== "string") return "/admin";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/admin") || trimmed.startsWith("//")) {
    return "/admin";
  }
  if (trimmed === "/admin/login") return "/admin";
  return trimmed;
}

export type AuthActionResult =
  | { success: true; redirectTo: string }
  | { success: false; error: string };

export async function loginAction(formData: FormData): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Vui lòng nhập email hợp lệ và mật khẩu tối thiểu 8 ký tự.",
    };
  }

  const nextPath = sanitizeNextPath(formData.get("next"));

  try {
    const reqHeaders = await headers();
    const result = await loginAdmin(parsed.data, {
      userAgent: reqHeaders.get("user-agent") ?? undefined,
      ipAddress: resolveClientIpFromHeaders(reqHeaders),
    });

    await setAdminSessionCookie(result.sessionToken);
    return { success: true, redirectTo: nextPath };
  } catch (error: unknown) {
    logUnexpectedActionError("loginAction", error);
    return {
      success: false,
      error: getApiErrorMessage(error, "Email hoặc mật khẩu không chính xác."),
    };
  }
}

export async function bootstrapAdminAction(
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = bootstrapSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: "Vui lòng nhập đầy đủ tên, email và mật khẩu (tối thiểu 8 ký tự).",
    };
  }

  try {
    await bootstrapFirstAdmin(parsed.data);
    return loginAction(formData);
  } catch (error: unknown) {
    logUnexpectedActionError("bootstrapAdminAction", error);
    return {
      success: false,
      error: getApiErrorMessage(
        error,
        "Không thể khởi tạo quản trị viên (có thể hệ thống đã có tài khoản).",
      ),
    };
  }
}

export async function loginMockRoleAction(
  role: AdminRole,
  nextPath?: string,
): Promise<AuthActionResult> {
  if (!isApiMockFallbackEnabled()) {
    return {
      success: false,
      error: "Chế độ mock login bị tắt ngoài môi trường development.",
    };
  }

  if (!ADMIN_ROLES.includes(role)) {
    return { success: false, error: "Vai trò không hợp lệ." };
  }

  const token = createSignedMockSessionToken(role);
  await setAdminSessionCookie(token);
  return { success: true, redirectTo: sanitizeNextPath(nextPath) };
}

export async function logoutAction(): Promise<void> {
  const rawToken = await getAdminSessionCookieValue();
  if (rawToken && !rawToken.startsWith("mock.")) {
    await logoutAdminSession(rawToken).catch(() => undefined);
  }

  await clearAdminSessionCookie();
  redirect("/admin/login");
}
