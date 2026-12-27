import { z } from "zod";

import { timingSafeEqualBytes } from "@/lib/mcp/internal-guards";
import type { AdminActorProfile } from "@/lib/rbac";

export const MCP_OAUTH_SCOPE = "mcp:draft";
export const MCP_OAUTH_INTERNAL_PATH = "/api/mcp/internal";
export const MCP_OAUTH_PROTECTED_RESOURCE_METADATA_PATH =
  "/.well-known/oauth-protected-resource/api/mcp/internal";
export const MCP_OAUTH_AUTHORIZATION_SERVER_METADATA_PATH =
  "/.well-known/oauth-authorization-server";

export const MCP_OAUTH_ACCESS_TOKEN_PREFIX = "hscc_at_";
export const MCP_OAUTH_REFRESH_TOKEN_PREFIX = "hscc_rt_";
export const MCP_OAUTH_CLIENT_ID_PREFIX = "hscc_client_";
export const MCP_OAUTH_CLIENT_SECRET_PREFIX = "hscc_cs_";
export const MCP_OAUTH_CODE_PREFIX = "hscc_ac_";

export const MCP_OAUTH_CODE_TTL_SECONDS = 60;
export const MCP_OAUTH_ACCESS_TOKEN_TTL_SECONDS = 3600;
export const MCP_OAUTH_REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

export const MAX_OAUTH_REQUEST_BODY_BYTES = 16 * 1024;
export const MAX_OAUTH_REDIRECT_URIS = 20;
export const MAX_ACTIVE_DCR_CLIENTS = 50;
export const MCP_OAUTH_DCR_RATE_LIMIT_DELTA = 10;
export const MCP_OAUTH_LAST_USED_UPDATE_INTERVAL_MS = 5 * 60 * 1000;
export const MAX_ADMIN_OAUTH_LIST_ITEMS = 100;

export const MCP_OAUTH_AUTH_METHODS = [
  "none",
  "client_secret_post",
  "client_secret_basic",
] as const;
export type McpOAuthAuthMethod = (typeof MCP_OAUTH_AUTH_METHODS)[number];

export const MCP_OAUTH_CORS_HEADERS: Readonly<Record<string, string>> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};

export const MCP_OAUTH_METADATA_CORS_HEADERS: Readonly<Record<string, string>> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
  "Access-Control-Max-Age": "86400",
};

const PKCE_VERIFIER_PATTERN = /^[A-Za-z0-9._~-]{43,128}$/;

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += (bytes[i] ?? 0).toString(16).padStart(2, "0");
  }
  return out;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

export function generateOpaqueToken(prefix: string, byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return `${prefix}${toBase64Url(bytes)}`;
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  return timingSafeEqualBytes(encoder.encode(a), encoder.encode(b));
}

export async function computePkceS256Challenge(
  codeVerifier: string,
): Promise<string> {
  const encoded = new TextEncoder().encode(codeVerifier);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return toBase64Url(new Uint8Array(digest));
}

export async function verifyPkceS256(
  codeVerifier: string,
  expectedChallenge: string,
): Promise<boolean> {
  if (!PKCE_VERIFIER_PATTERN.test(codeVerifier)) {
    return false;
  }
  const trimmedChallenge = expectedChallenge.trim();
  if (!trimmedChallenge || trimmedChallenge.length > 256) {
    return false;
  }
  const computed = await computePkceS256Challenge(codeVerifier);
  const encoder = new TextEncoder();
  return timingSafeEqualBytes(
    encoder.encode(computed),
    encoder.encode(trimmedChallenge),
  );
}

export function parseAllowedRedirectHosts(
  raw: string | null | undefined,
): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function isLoopbackHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

export function validateRedirectUri(
  rawUri: string,
  allowedHosts?: readonly string[],
): { ok: true; uri: string } | { ok: false; reason: string } {
  const trimmed = rawUri.trim();
  if (!trimmed) {
    return { ok: false, reason: "redirect_uri không được để trống." };
  }
  if (trimmed.length > 1024) {
    return { ok: false, reason: "redirect_uri vượt quá 1024 ký tự." };
  }
  if (trimmed.includes("#")) {
    return { ok: false, reason: "redirect_uri không được chứa fragment (#)." };
  }
  if (trimmed.includes("*")) {
    return { ok: false, reason: "redirect_uri không được chứa ký tự đại diện (*)." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "redirect_uri không phải URL hợp lệ." };
  }

  const hostname = parsed.hostname.toLowerCase();
  const isHttps = parsed.protocol === "https:";
  const isHttpLoopback =
    parsed.protocol === "http:" && isLoopbackHostname(hostname);

  if (!isHttps && !isHttpLoopback) {
    return {
      ok: false,
      reason:
        "redirect_uri phải dùng HTTPS (chỉ cho phép HTTP với localhost hoặc 127.0.0.1).",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      reason: "redirect_uri không được chứa thông tin đăng nhập.",
    };
  }

  if (allowedHosts && allowedHosts.length > 0 && !isLoopbackHostname(hostname)) {
    const normalizedAllow = allowedHosts.map((h) => h.trim().toLowerCase());
    if (!normalizedAllow.includes(hostname)) {
      return {
        ok: false,
        reason: `Host callback '${hostname}' không nằm trong danh sách cho phép.`,
      };
    }
  }

  return { ok: true, uri: trimmed };
}

function resolveCanonicalOrigin(canonicalOrigin: string): string {
  return new URL(canonicalOrigin).origin;
}

export function normalizeOAuthResource(
  rawResource: string | null | undefined,
  canonicalOrigin: string,
): string | null {
  const origin = resolveCanonicalOrigin(canonicalOrigin);
  const expected = `${origin}${MCP_OAUTH_INTERNAL_PATH}`;
  const trimmed = rawResource?.trim();
  if (!trimmed) {
    return expected;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.search || parsed.hash) {
    return null;
  }
  const normalizedPath = parsed.pathname.replace(/\/+$/, "");
  const normalized = `${parsed.origin}${normalizedPath}`;
  return normalized === expected ? expected : null;
}

export function isMatchingOAuthResource(
  rawResource: string | null | undefined,
  canonicalOrigin: string,
): boolean {
  return normalizeOAuthResource(rawResource, canonicalOrigin) !== null;
}

export function isMcpOAuthEnabledFlag(
  rawValue: string | null | undefined,
): boolean {
  return rawValue?.trim().toLowerCase() !== "false";
}

export function isMcpOAuthDcrEnabledFlag(
  rawValue: string | null | undefined,
): boolean {
  return rawValue?.trim().toLowerCase() !== "false";
}

export function buildWwwAuthenticateHeader(
  canonicalOrigin: string,
  options?: {
    error?: "invalid_token" | "insufficient_scope";
    description?: string;
  },
): string {
  const origin = resolveCanonicalOrigin(canonicalOrigin);
  const metadataUrl = `${origin}${MCP_OAUTH_PROTECTED_RESOURCE_METADATA_PATH}`;
  const parts = [
    'realm="hosochungcu-internal-mcp"',
    `resource_metadata="${metadataUrl}"`,
    `scope="${MCP_OAUTH_SCOPE}"`,
  ];
  if (options?.error) {
    parts.push(`error="${options.error}"`);
  }
  if (options?.description) {
    const safeDesc = options.description.replace(/["\\\r\n]/g, " ").trim();
    if (safeDesc) {
      parts.push(`error_description="${safeDesc}"`);
    }
  }
  return `Bearer ${parts.join(", ")}`;
}

export function buildProtectedResourceMetadata(canonicalOrigin: string) {
  const origin = resolveCanonicalOrigin(canonicalOrigin);
  return {
    resource: `${origin}${MCP_OAUTH_INTERNAL_PATH}`,
    authorization_servers: [origin],
    scopes_supported: [MCP_OAUTH_SCOPE],
    bearer_methods_supported: ["header"],
    resource_documentation: `${origin}/admin/oauth`,
  };
}

export function buildAuthorizationServerMetadata(
  canonicalOrigin: string,
  options?: { allowDcr?: boolean },
) {
  const origin = resolveCanonicalOrigin(canonicalOrigin);
  const allowDcr = options?.allowDcr !== false;

  return {
    issuer: origin,
    authorization_endpoint: `${origin}/admin/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    ...(allowDcr ? { registration_endpoint: `${origin}/api/oauth/register` } : {}),
    revocation_endpoint: `${origin}/api/oauth/revoke`,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: [...MCP_OAUTH_AUTH_METHODS],
    revocation_endpoint_auth_methods_supported: [...MCP_OAUTH_AUTH_METHODS],
    code_challenge_methods_supported: ["S256"],
    scopes_supported: [MCP_OAUTH_SCOPE],
  };
}

function decodeFormComponentSafe(value: string): string | null {
  try {
    return decodeURIComponent(value.replace(/\+/g, " "));
  } catch {
    return null;
  }
}

export function parseOAuthBasicAuthHeader(
  authHeader: string | null | undefined,
): { clientId: string; clientSecret: string } | null {
  if (!authHeader) return null;
  const match = /^Basic\s+([A-Za-z0-9+/=]+)$/i.exec(authHeader.trim());
  if (!match || !match[1]) return null;

  let decoded: string;
  try {
    decoded = atob(match[1]);
  } catch {
    return null;
  }

  const colonIdx = decoded.indexOf(":");
  if (colonIdx <= 0) return null;

  const rawId = decoded.slice(0, colonIdx);
  const rawSecret = decoded.slice(colonIdx + 1);
  const clientId = decodeFormComponentSafe(rawId);
  const clientSecret = decodeFormComponentSafe(rawSecret);

  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

/**
 * Always locks OAuth-authenticated MCP actors to `EDITOR` draft-only permissions,
 * even when the approving admin user holds `ADMIN`.
 */
export function buildOAuthActorFromToken(input: {
  userId: string;
  userEmail: string;
  userName: string;
  clientName: string;
}): AdminActorProfile {
  const safeClient = input.clientName.trim().slice(0, 40) || "OAuth Client";
  return {
    id: `mcp-oauth:${input.userId}`,
    email: input.userEmail,
    name: `${input.userName} (MCP OAuth: ${safeClient})`,
    role: "EDITOR",
  };
}

// Non-strict so extra RFC 7591 registration metadata fields are safely ignored.
export const dcrRegisterRequestSchema = z.object({
  client_name: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      const trimmed = typeof value === "string" ? value.trim() : "";
      return trimmed.length > 0 ? trimmed : "MCP Client";
    })
    .pipe(z.string().min(1).max(200)),
  redirect_uris: z.array(z.string().trim().min(1).max(1024)).min(1).max(MAX_OAUTH_REDIRECT_URIS),
  token_endpoint_auth_method: z
    .union([
      z.enum(MCP_OAUTH_AUTH_METHODS),
      z.literal(""),
      z.null(),
      z.undefined(),
    ])
    .transform((value) => (value ? value : undefined)),
});

export const createPreRegisteredClientInputSchema = z.object({
  clientName: z.string().trim().min(2).max(100),
  redirectUris: z.array(z.string().trim().min(1).max(1024)).min(1).max(MAX_OAUTH_REDIRECT_URIS),
});

export const oauthAuthorizeQuerySchema = z.object({
  response_type: z.literal("code"),
  client_id: z.string().trim().min(1).max(256),
  redirect_uri: z.string().trim().min(1).max(1024),
  code_challenge: z.string().trim().min(43).max(256),
  code_challenge_method: z.literal("S256"),
  scope: z
    .string()
    .trim()
    .optional()
    .transform((value) => value || MCP_OAUTH_SCOPE),
  state: z.string().max(4096).optional(),
  resource: z.string().trim().max(1024).optional(),
});

export const oauthTokenRequestSchema = z.object({
  grant_type: z.enum(["authorization_code", "refresh_token"]),
  client_id: z.string().trim().min(1).max(256).optional(),
  client_secret: z.string().min(1).max(512).optional(),
  code: z.string().trim().min(1).max(512).optional(),
  redirect_uri: z.string().trim().min(1).max(1024).optional(),
  code_verifier: z.string().min(43).max(128).optional(),
  refresh_token: z.string().trim().min(1).max(512).optional(),
  resource: z.string().trim().max(1024).optional(),
});

export const oauthRevokeRequestSchema = z.object({
  token: z.string().trim().min(1).max(512),
  token_type_hint: z.enum(["access_token", "refresh_token"]).optional(),
  client_id: z.string().trim().min(1).max(256).optional(),
  client_secret: z.string().min(1).max(512).optional(),
});

export type OAuthBodyParseResult =
  | { ok: true; data: Record<string, unknown> }
  | {
      ok: false;
      status: 400 | 413 | 415;
      error: "invalid_request";
      errorDescription: string;
    };

export async function readOAuthRequestParams(
  request: Request,
  options?: {
    allowForm?: boolean;
    maxBytes?: number;
  },
): Promise<OAuthBodyParseResult> {
  const maxBytes = options?.maxBytes ?? MAX_OAUTH_REQUEST_BODY_BYTES;
  const allowForm = options?.allowForm ?? true;
  const contentTypeRaw = request.headers.get("content-type") ?? "";
  const mediaType = contentTypeRaw.split(";", 1)[0]?.trim().toLowerCase() ?? "";

  const isJson = mediaType === "application/json";
  const isForm =
    allowForm && mediaType === "application/x-www-form-urlencoded";

  if (!isJson && !isForm) {
    return {
      ok: false,
      status: 415,
      error: "invalid_request",
      errorDescription: allowForm
        ? "Content-Type phải là application/x-www-form-urlencoded hoặc application/json."
        : "Content-Type phải là application/json.",
    };
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader.trim());
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "invalid_request",
        errorDescription: `Payload vượt giới hạn ${maxBytes} bytes.`,
      };
    }
  }

  let rawText = "";
  if (request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          return {
            ok: false,
            status: 413,
            error: "invalid_request",
            errorDescription: `Payload vượt giới hạn ${maxBytes} bytes.`,
          };
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    rawText = new TextDecoder().decode(merged);
  }

  if (isForm) {
    const params = new URLSearchParams(rawText);
    const out: Record<string, unknown> = {};
    for (const [k, v] of params.entries()) {
      if (v.length > 0) {
        out[k] = v;
      }
    }
    return { ok: true, data: out };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        status: 400,
        error: "invalid_request",
        errorDescription: "JSON body phải là một object.",
      };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      status: 400,
      error: "invalid_request",
      errorDescription: "JSON payload không hợp lệ.",
    };
  }
}
