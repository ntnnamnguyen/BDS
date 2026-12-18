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

const NO_STORE_HEADER = "private, no-store";

function nextNoStore(): NextResponse {
  const response = NextResponse.next();
  response.headers.set("cache-control", NO_STORE_HEADER);
  return response;
}

function noStoreTextResponse(
  body: string,
  status: number,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return new NextResponse(body, {
    status,
    headers: {
      "cache-control": NO_STORE_HEADER,
      ...extraHeaders,
    },
  });
}

function hasValidSameOrigin(request: NextRequest): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const requestHost =
      request.headers.get("x-forwarded-host") || request.headers.get("host");
    return Boolean(requestHost && originHost === requestHost);
  } catch {
    return false;
  }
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
      "www-authenticate": 'Basic realm="Thế Nam Advisory Admin", charset="UTF-8"',
    });
  }

  return nextNoStore();
}

export function proxy(request: NextRequest) {
  if (!hasValidSameOrigin(request)) {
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
  if (!sessionCookie) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.headers.set("cache-control", NO_STORE_HEADER);
    return response;
  }

  return nextNoStore();
}

export const config = {
  matcher: "/admin/:path*",
};
