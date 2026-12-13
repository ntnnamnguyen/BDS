import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  getAdminUiCredentials,
  isAdminUiAuthRequired,
  isValidAdminAuthorization,
} from "@/lib/admin-basic-auth";

const ADMIN_SESSION_COOKIE = "he_admin_session";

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

export function proxy(request: NextRequest) {
  if (!hasValidSameOrigin(request)) {
    return new NextResponse("CSRF origin check failed.", {
      status: 403,
      headers: { "cache-control": "private, no-store" },
    });
  }

  const pathname = request.nextUrl.pathname;
  if (pathname === "/admin/login") {
    const response = NextResponse.next();
    response.headers.set("cache-control", "private, no-store");
    return response;
  }

  if (process.env.ADMIN_AUTH_MODE?.trim() === "basic") {
    if (!isAdminUiAuthRequired()) {
      const response = NextResponse.next();
      response.headers.set("cache-control", "private, no-store");
      return response;
    }

    const credentials = getAdminUiCredentials();
    if (!credentials) {
      return new NextResponse("Admin UI is not configured.", {
        status: 503,
        headers: { "cache-control": "private, no-store" },
      });
    }

    if (
      !isValidAdminAuthorization(
        request.headers.get("authorization"),
        credentials,
      )
    ) {
      return new NextResponse("Authentication required.", {
        status: 401,
        headers: {
          "cache-control": "private, no-store",
          "www-authenticate": 'Basic realm="Thế Nam Advisory Admin", charset="UTF-8"',
        },
      });
    }

    const response = NextResponse.next();
    response.headers.set("cache-control", "private, no-store");
    return response;
  }

  if (
    process.env.NODE_ENV !== "production" &&
    process.env.ADMIN_UI_AUTH_DISABLED === "true"
  ) {
    const response = NextResponse.next();
    response.headers.set("cache-control", "private, no-store");
    return response;
  }

  const sessionCookie = request.cookies.get(ADMIN_SESSION_COOKIE)?.value?.trim();
  if (!sessionCookie) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.headers.set("cache-control", "private, no-store");
    return response;
  }

  const response = NextResponse.next();
  response.headers.set("cache-control", "private, no-store");
  return response;
}

export const config = {
  matcher: "/admin/:path*",
};
