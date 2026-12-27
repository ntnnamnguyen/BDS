import {
  isMcpOAuthEnabledFlag,
  MCP_OAUTH_CORS_HEADERS,
  oauthRevokeRequestSchema,
  parseOAuthBasicAuthHeader,
  readOAuthRequestParams,
} from "@/lib/mcp/oauth";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import {
  OAuthProtocolError,
  revokeOAuthToken,
} from "@/server/mcp/oauth.service";
import { enforceMcpOAuthRateLimit } from "@/server/mcp/rate-limit";

export const dynamic = "force-dynamic";

const HEADERS: Record<string, string> = {
  ...MCP_OAUTH_CORS_HEADERS,
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function oauthJson(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: HEADERS });
}

export async function POST(request: Request): Promise<Response> {
  if (!isMcpOAuthEnabledFlag(getWorkerEnvString("MCP_OAUTH_ENABLED"))) {
    return oauthJson(
      {
        error: "temporarily_unavailable",
        error_description: "OAuth 2.1 cho Internal MCP đang tạm tắt.",
      },
      503,
    );
  }

  const rateLimited = await enforceMcpOAuthRateLimit(request, {
    bucket: "revoke",
  });
  if (rateLimited) return rateLimited;

  const parsedBody = await readOAuthRequestParams(request, { allowForm: true });
  if (!parsedBody.ok) {
    return oauthJson(
      {
        error: parsedBody.error,
        error_description: parsedBody.errorDescription,
      },
      parsedBody.status,
    );
  }

  const parsed = oauthRevokeRequestSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return oauthJson(
      {
        error: "invalid_request",
        error_description: "Tham số thu hồi token không hợp lệ.",
      },
      400,
    );
  }

  const rawAuthHeader = request.headers.get("authorization");
  const basicAuth = parseOAuthBasicAuthHeader(rawAuthHeader);
  if (rawAuthHeader && /^Basic\s+/i.test(rawAuthHeader.trim()) && !basicAuth) {
    return oauthJson(
      {
        error: "invalid_client",
        error_description: "Header Authorization Basic không hợp lệ.",
      },
      401,
    );
  }

  try {
    await revokeOAuthToken({
      basicAuth,
      bodyClientId: parsed.data.client_id,
      bodyClientSecret: parsed.data.client_secret,
      token: parsed.data.token,
    });
    return oauthJson({ revoked: true }, 200);
  } catch (error: unknown) {
    if (error instanceof OAuthProtocolError) {
      return oauthJson(
        { error: error.error, error_description: error.errorDescription },
        error.status,
      );
    }
    console.error(
      "[mcp:oauth:revoke]",
      error instanceof Error ? error.message : String(error),
    );
    return oauthJson(
      {
        error: "server_error",
        error_description: "Không thể thu hồi token lúc này.",
      },
      500,
    );
  }
}
