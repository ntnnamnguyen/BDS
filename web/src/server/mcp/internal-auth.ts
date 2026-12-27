import "server-only";

import { siteConfig } from "@/config/site";
import {
  buildInternalMcpActor,
  isAllowedMcpOrigin,
  isJsonContentType,
  MAX_MCP_BODY_BYTES,
  MIN_MCP_TOKEN_LENGTH,
  verifyBearerTokenConstantTime,
} from "@/lib/mcp/internal-guards";
import {
  buildWwwAuthenticateHeader,
  isMcpOAuthEnabledFlag,
  MCP_OAUTH_ACCESS_TOKEN_PREFIX,
  MCP_OAUTH_INTERNAL_PATH,
} from "@/lib/mcp/oauth";
import type { AdminActorProfile } from "@/lib/rbac";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import { verifyMcpOAuthAccessToken } from "@/server/mcp/oauth.service";

export type InternalMcpAuthResult =
  | { ok: true; actor: AdminActorProfile }
  | {
      ok: false;
      status: 401 | 403 | 503;
      code: string;
      message: string;
      wwwAuthenticate?: string;
    };

export type BoundedJsonReadResult =
  | { ok: true; body: unknown }
  | { ok: false; status: 400 | 413 | 415; code: string; message: string };

function extractBearerToken(
  authHeader: string | null | undefined,
): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim();
  return token || null;
}

/**
 * Authenticates requests to `/api/mcp/internal` in dual mode:
 * OAuth 2.1 access tokens (`hscc_at_*`) and static `MCP_INTERNAL_TOKEN`.
 * Rejections emit structured logs without writing D1 rows.
 */
export async function authenticateInternalMcpRequest(
  request: Request,
): Promise<InternalMcpAuthResult> {
  const configuredToken = getWorkerEnvString("MCP_INTERNAL_TOKEN");
  const oauthEnabled = isMcpOAuthEnabledFlag(
    getWorkerEnvString("MCP_OAUTH_ENABLED"),
  );
  const hasStaticToken = configuredToken.length >= MIN_MCP_TOKEN_LENGTH;

  if (!oauthEnabled && !hasStaticToken) {
    return {
      ok: false,
      status: 503,
      code: "MCP_INTERNAL_NOT_CONFIGURED",
      message:
        "Internal MCP Server chưa được cấu hình MCP_INTERNAL_TOKEN (tối thiểu 32 ký tự).",
    };
  }

  const originHeader = request.headers.get("origin");
  const isProduction = process.env.NODE_ENV === "production";
  if (!isAllowedMcpOrigin(originHeader, siteConfig.url, isProduction)) {
    console.warn(
      JSON.stringify({
        event: "mcp.internal.origin_forbidden",
        method: request.method,
        origin: originHeader?.slice(0, 120) ?? null,
      }),
    );
    return {
      ok: false,
      status: 403,
      code: "MCP_ORIGIN_FORBIDDEN",
      message: "Origin không được phép gọi Internal MCP Server.",
    };
  }

  const authHeader = request.headers.get("authorization");
  const bearer = extractBearerToken(authHeader);
  if (!bearer) {
    console.warn(
      JSON.stringify({
        event: "mcp.internal.auth_failed",
        method: request.method,
        reason: authHeader ? "INVALID_BEARER_FORMAT" : "MISSING_AUTHORIZATION_HEADER",
      }),
    );
    return {
      ok: false,
      status: 401,
      code: "MCP_UNAUTHORIZED",
      message: "Authorization Bearer token không hợp lệ hoặc bị thiếu.",
      ...(oauthEnabled
        ? { wwwAuthenticate: buildWwwAuthenticateHeader(siteConfig.url) }
        : {}),
    };
  }

  if (oauthEnabled && bearer.startsWith(MCP_OAUTH_ACCESS_TOKEN_PREFIX)) {
    const expectedResource = `${siteConfig.url}${MCP_OAUTH_INTERNAL_PATH}`;
    const oauthCheck = await verifyMcpOAuthAccessToken(bearer, expectedResource);
    if (oauthCheck.ok) {
      return { ok: true, actor: oauthCheck.actor };
    }
    if (oauthCheck.kind === "unavailable") {
      return {
        ok: false,
        status: 503,
        code: "MCP_OAUTH_UNAVAILABLE",
        message: "Hệ thống xác thực OAuth tạm thời gián đoạn, vui lòng thử lại sau.",
      };
    }
    console.warn(
      JSON.stringify({
        event: "mcp.internal.auth_failed",
        method: request.method,
        reason: "INVALID_OAUTH_TOKEN",
      }),
    );
    return {
      ok: false,
      status: 401,
      code: "MCP_UNAUTHORIZED",
      message: "OAuth access token không hợp lệ, đã hết hạn hoặc đã thu hồi.",
      wwwAuthenticate: buildWwwAuthenticateHeader(siteConfig.url, {
        error: "invalid_token",
      }),
    };
  }

  if (hasStaticToken) {
    const verification = await verifyBearerTokenConstantTime(
      authHeader,
      configuredToken,
    );
    if (!verification.ok) {
      console.warn(
        JSON.stringify({
          event: "mcp.internal.auth_failed",
          method: request.method,
          reason: verification.reason,
        }),
      );
      return {
        ok: false,
        status: 401,
        code: "MCP_UNAUTHORIZED",
        message: "Authorization Bearer token không hợp lệ hoặc bị thiếu.",
        ...(oauthEnabled
          ? {
              wwwAuthenticate: buildWwwAuthenticateHeader(siteConfig.url, {
                error: "invalid_token",
              }),
            }
          : {}),
      };
    }

    const actor = buildInternalMcpActor(request.headers.get("x-mcp-client-name"));
    return { ok: true, actor };
  }

  console.warn(
    JSON.stringify({
      event: "mcp.internal.auth_failed",
      method: request.method,
      reason: "UNRECOGNIZED_BEARER_TOKEN",
    }),
  );
  return {
    ok: false,
    status: 401,
    code: "MCP_UNAUTHORIZED",
    message: "Authorization Bearer token không hợp lệ hoặc bị thiếu.",
    wwwAuthenticate: buildWwwAuthenticateHeader(siteConfig.url, {
      error: "invalid_token",
    }),
  };
}

export async function readBoundedJsonBody(
  request: Request,
  maxBytes: number = MAX_MCP_BODY_BYTES,
): Promise<BoundedJsonReadResult> {
  if (!isJsonContentType(request.headers.get("content-type"))) {
    return {
      ok: false,
      status: 415,
      code: "MCP_UNSUPPORTED_MEDIA_TYPE",
      message: "Chỉ chấp nhận Content-Type: application/json.",
    };
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: "MCP_PAYLOAD_TOO_LARGE",
        message: `Payload vượt giới hạn ${maxBytes} bytes.`,
      };
    }
  }

  const rawText = await request.text();
  const actualBytes = new TextEncoder().encode(rawText).byteLength;
  if (actualBytes > maxBytes) {
    return {
      ok: false,
      status: 413,
      code: "MCP_PAYLOAD_TOO_LARGE",
      message: `Payload vượt giới hạn ${maxBytes} bytes.`,
    };
  }

  if (!rawText.trim()) {
    return {
      ok: false,
      status: 400,
      code: "MCP_PARSE_ERROR",
      message: "Parse error: empty JSON body.",
    };
  }

  try {
    return { ok: true, body: JSON.parse(rawText) as unknown };
  } catch {
    return {
      ok: false,
      status: 400,
      code: "MCP_PARSE_ERROR",
      message: "Parse error: invalid JSON payload.",
    };
  }
}
