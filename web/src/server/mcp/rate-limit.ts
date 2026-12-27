import "server-only";

import { env as workerEnv } from "cloudflare:workers";

import { MCP_OAUTH_CORS_HEADERS } from "@/lib/mcp/oauth";
import { PUBLIC_MCP_CORS_HEADERS } from "@/lib/mcp/public-guards";
import {
  evaluateMcpRateLimiter,
  MCP_RATE_LIMIT_SCOPES,
  normalizeClientIpForRateLimit,
  type McpRateLimiterLike,
  type McpRateLimitScope,
} from "@/lib/mcp/rate-limit";
import { resolveClientIpFromHeaders } from "@/lib/request-ip.server";

function resolveRateLimiter(
  scope: McpRateLimitScope,
): McpRateLimiterLike | null {
  const candidate: unknown =
    scope === "internal"
      ? workerEnv.INTERNAL_MCP_LIMITER
      : workerEnv.PUBLIC_MCP_LIMITER;

  if (
    typeof candidate === "object" &&
    candidate !== null &&
    "limit" in candidate &&
    typeof (candidate as { limit?: unknown }).limit === "function"
  ) {
    return candidate as McpRateLimiterLike;
  }
  return null;
}

export async function enforceInternalMcpRateLimit(
  request: Request,
): Promise<Response | null> {
  const rawIp = resolveClientIpFromHeaders(request.headers);
  const result = await evaluateMcpRateLimiter({
    limiter: resolveRateLimiter("internal"),
    scope: "internal",
    rawIp,
  });

  if (result.allowed) {
    return null;
  }

  console.warn(
    "[mcp:rate-limit:blocked]",
    JSON.stringify({
      scope: "internal",
      keyPrefix: MCP_RATE_LIMIT_SCOPES.internal.keyPrefix,
      retryAfterSeconds: result.retryAfterSeconds,
    }),
  );

  return new Response(JSON.stringify(result.body), {
    status: 429,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Retry-After": String(result.retryAfterSeconds),
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    },
  });
}

export async function enforcePublicMcpRateLimit(
  request: Request,
): Promise<Response | null> {
  const rawIp = resolveClientIpFromHeaders(request.headers);
  const result = await evaluateMcpRateLimiter({
    limiter: resolveRateLimiter("public"),
    scope: "public",
    rawIp,
  });

  if (result.allowed) {
    return null;
  }

  console.warn(
    "[mcp:rate-limit:blocked]",
    JSON.stringify({
      scope: "public",
      keyPrefix: MCP_RATE_LIMIT_SCOPES.public.keyPrefix,
      retryAfterSeconds: result.retryAfterSeconds,
    }),
  );

  return new Response(JSON.stringify(result.body), {
    status: 429,
    headers: {
      ...PUBLIC_MCP_CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Retry-After": String(result.retryAfterSeconds),
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    },
  });
}

export async function enforceMcpOAuthRateLimit(
  request: Request,
  options?: { bucket?: "register" | "token" | "revoke"; delta?: number },
): Promise<Response | null> {
  const bucket = options?.bucket ?? "token";
  const cleanIp = normalizeClientIpForRateLimit(
    resolveClientIpFromHeaders(request.headers),
  );
  const result = await evaluateMcpRateLimiter({
    limiter: resolveRateLimiter("internal"),
    scope: "internal",
    rawIp: `oauth-${bucket}:${cleanIp}`,
    delta: options?.delta,
  });

  if (result.allowed) {
    return null;
  }

  console.warn(
    "[mcp:oauth:rate-limit:blocked]",
    JSON.stringify({
      bucket,
      retryAfterSeconds: result.retryAfterSeconds,
    }),
  );

  return new Response(
    JSON.stringify({
      error: "temporarily_unavailable",
      error_description:
        "Quá giới hạn tần suất yêu cầu OAuth. Vui lòng thử lại sau.",
    }),
    {
      status: 429,
      headers: {
        ...MCP_OAUTH_CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Retry-After": String(result.retryAfterSeconds),
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
      },
    },
  );
}
