import {
  isMcpOAuthDcrEnabledFlag,
  isMcpOAuthEnabledFlag,
  MCP_OAUTH_CORS_HEADERS,
  MCP_OAUTH_DCR_RATE_LIMIT_DELTA,
  readOAuthRequestParams,
} from "@/lib/mcp/oauth";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import {
  OAuthProtocolError,
  registerDynamicOAuthClient,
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

  if (!isMcpOAuthDcrEnabledFlag(getWorkerEnvString("MCP_OAUTH_ALLOW_DCR"))) {
    return oauthJson(
      {
        error: "access_denied",
        error_description:
          "Dynamic Client Registration đang tắt. Vui lòng tạo client tại /admin/oauth.",
      },
      403,
    );
  }

  const rateLimited = await enforceMcpOAuthRateLimit(request, {
    bucket: "register",
    delta: MCP_OAUTH_DCR_RATE_LIMIT_DELTA,
  });
  if (rateLimited) return rateLimited;

  const parsed = await readOAuthRequestParams(request, { allowForm: false });
  if (!parsed.ok) {
    return oauthJson(
      { error: parsed.error, error_description: parsed.errorDescription },
      parsed.status,
    );
  }

  try {
    const client = await registerDynamicOAuthClient(parsed.data);
    return oauthJson(client, 201);
  } catch (error: unknown) {
    if (error instanceof OAuthProtocolError) {
      console.warn(
        "[mcp:oauth:register:rejected]",
        JSON.stringify({ status: error.status, error: error.error }),
      );
      return oauthJson(
        { error: error.error, error_description: error.errorDescription },
        error.status,
      );
    }
    console.error(
      "[mcp:oauth:register]",
      error instanceof Error ? error.message : String(error),
    );
    return oauthJson(
      {
        error: "server_error",
        error_description: "Không thể đăng ký OAuth client lúc này.",
      },
      500,
    );
  }
}
