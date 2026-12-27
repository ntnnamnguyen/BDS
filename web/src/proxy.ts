import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  ADMIN_SESSION_COOKIE,
  isBasicAuthTransitionalMode,
  isDevAuthBypassEnabled,
} from "@/lib/admin-auth-config";
import {
  getAdminUiCredentials,
  isAdminUiAuthRequired,
  isValidAdminAuthorization,
} from "@/lib/admin-basic-auth";
import { hasValidSameOrigin } from "@/lib/security/same-origin";

const NO_STORE_HEADER = "private, no-store";
const SESSION_HEX_PATTERN = /^[a-f0-9]{64}$/;
const MOCK_TOKEN_PATTERN = /^mock\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function applyAdminSecurityHeaders(headers: Headers): void {
  headers.set("cache-control", NO_STORE_HEADER);
  headers.set("x-frame-options", "DENY");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "origin-when-cross-origin");
  headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
}

function nextNoStore(): NextResponse {
  const response = NextResponse.next();
  applyAdminSecurityHeaders(response.headers);
  return response;
}

function noStoreTextResponse(
  body: string,
  status: number,
  extraHeaders?: Record<string, string>,
): NextResponse {
  const response = new NextResponse(body, {
    status,
    headers: extraHeaders,
  });
  applyAdminSecurityHeaders(response.headers);
  return response;
}

function isStructurallyValidSessionCookie(token: string | undefined): boolean {
  if (!token) return false;
  if (SESSION_HEX_PATTERN.test(token)) return true;
  if (process.env.NODE_ENV !== "production" && MOCK_TOKEN_PATTERN.test(token)) {
    return true;
  }
  return false;
}

function handleBasicAuth(request: NextRequest): NextResponse {
  if (!isAdminUiAuthRequired()) {
    return nextNoStore();
  }

  const credentials = getAdminUiCredentials();
  if (!credentials) {
    return noStoreTextResponse("Admin UI is not configured.", 503);
  }

  if (
    !isValidAdminAuthorization(
      request.headers.get("authorization"),
      credentials,
    )
  ) {
    return noStoreTextResponse("Authentication required.", 401, {
      "www-authenticate": 'Basic realm="Hồ Sơ Chung Cư Admin", charset="UTF-8"',
    });
  }

  return nextNoStore();
}

export function proxy(request: NextRequest) {
  if (!hasValidSameOrigin(request, { allowSafeMethods: true })) {
    return noStoreTextResponse("CSRF origin check failed.", 403);
  }

  const pathname = request.nextUrl.pathname;
  if (pathname === "/admin/login") {
    return nextNoStore();
  }

  if (isBasicAuthTransitionalMode()) {
    return handleBasicAuth(request);
  }

  if (isDevAuthBypassEnabled()) {
    return nextNoStore();
  }

  const sessionCookie = request.cookies.get(ADMIN_SESSION_COOKIE)?.value?.trim();
  if (!isStructurallyValidSessionCookie(sessionCookie)) {
    if (pathname.startsWith("/api/admin/")) {
      const response = NextResponse.json(
        {
          success: false,
          code: "ADMIN_SESSION_REQUIRED",
          error: "Vui lòng đăng nhập để thực hiện thao tác này.",
        },
        { status: 401 },
      );
      applyAdminSecurityHeaders(response.headers);
      return response;
    }

    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    const response = NextResponse.redirect(loginUrl);
    applyAdminSecurityHeaders(response.headers);
    return response;
  }

  return nextNoStore();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
