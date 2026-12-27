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
import type { AdminActorProfile } from "@/lib/rbac";
import { getWorkerEnvString } from "@/server/cloudflare-env";

export type InternalMcpAuthResult =
  | { ok: true; actor: AdminActorProfile }
  | { ok: false; status: 401 | 403 | 503; code: string; message: string };

export type BoundedJsonReadResult =
  | { ok: true; body: unknown }
  | { ok: false; status: 400 | 413 | 415; code: string; message: string };

/**
 * Authenticates requests to `/api/mcp/internal` with fail-closed bearer token verification.
 * Unauthenticated rejections emit structured logs to Workers Observability without writing D1 rows.
 */
export async function authenticateInternalMcpRequest(
  request: Request,
): Promise<InternalMcpAuthResult> {
  const configuredToken = getWorkerEnvString("MCP_INTERNAL_TOKEN");
  if (configuredToken.length < MIN_MCP_TOKEN_LENGTH) {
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

  const verification = await verifyBearerTokenConstantTime(
    request.headers.get("authorization"),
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
    };
  }

  const actor = buildInternalMcpActor(request.headers.get("x-mcp-client-name"));
  return { ok: true, actor };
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
