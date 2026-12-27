import { siteConfig } from "@/config/site";
import {
  isMcpOAuthEnabledFlag,
  MCP_OAUTH_CORS_HEADERS,
  oauthTokenRequestSchema,
  parseOAuthBasicAuthHeader,
  readOAuthRequestParams,
} from "@/lib/mcp/oauth";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import {
  exchangeAuthorizationCodeForTokens,
  OAuthProtocolError,
  rotateRefreshToken,
} from "@/server/mcp/oauth.service";
import { enforceMcpOAuthRateLimit } from "@/server/mcp/rate-limit";

export const dynamic = "force-dynamic";

const HEADERS: Record<string, string> = {
  ...MCP_OAUTH_CORS_HEADERS,
  "Cache-Control": "no-store",
  Pragma: "no-cache",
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
    bucket: "token",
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

  const parsed = oauthTokenRequestSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    console.warn(
      "[mcp:oauth:token:invalid]",
      JSON.stringify({
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join(".") || "body",
          code: issue.code,
        })),
      }),
    );
    return oauthJson(
      {
        error: "invalid_request",
        error_description: "Tham số yêu cầu token không hợp lệ.",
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
    if (parsed.data.grant_type === "authorization_code") {
      const tokens = await exchangeAuthorizationCodeForTokens(
        {
          basicAuth,
          bodyClientId: parsed.data.client_id,
          bodyClientSecret: parsed.data.client_secret,
          code: parsed.data.code,
          redirectUri: parsed.data.redirect_uri,
          codeVerifier: parsed.data.code_verifier,
          resource: parsed.data.resource,
        },
        siteConfig.url,
      );
      return oauthJson(tokens, 200);
    }

    const rotated = await rotateRefreshToken(
      {
        basicAuth,
        bodyClientId: parsed.data.client_id,
        bodyClientSecret: parsed.data.client_secret,
        refreshToken: parsed.data.refresh_token,
        resource: parsed.data.resource,
      },
      siteConfig.url,
    );
    return oauthJson(rotated, 200);
  } catch (error: unknown) {
    if (error instanceof OAuthProtocolError) {
      console.warn(
        "[mcp:oauth:token:rejected]",
        JSON.stringify({ status: error.status, error: error.error }),
      );
      return oauthJson(
        { error: error.error, error_description: error.errorDescription },
        error.status,
      );
    }
    console.error(
      "[mcp:oauth:token]",
      error instanceof Error ? error.message : String(error),
    );
    return oauthJson(
      {
        error: "server_error",
        error_description: "Không thể xử lý yêu cầu token lúc này.",
      },
      500,
    );
  }
}
