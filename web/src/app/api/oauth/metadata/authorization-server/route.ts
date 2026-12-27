import { siteConfig } from "@/config/site";
import {
  buildAuthorizationServerMetadata,
  isMcpOAuthDcrEnabledFlag,
  isMcpOAuthEnabledFlag,
  MCP_OAUTH_METADATA_CORS_HEADERS,
} from "@/lib/mcp/oauth";
import { getWorkerEnvString } from "@/server/cloudflare-env";

export const dynamic = "force-dynamic";

const HEADERS: Record<string, string> = {
  ...MCP_OAUTH_METADATA_CORS_HEADERS,
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: HEADERS });
}

export async function GET(): Promise<Response> {
  if (!isMcpOAuthEnabledFlag(getWorkerEnvString("MCP_OAUTH_ENABLED"))) {
    return new Response(
      JSON.stringify({
        error: "temporarily_unavailable",
        error_description: "OAuth 2.1 cho Internal MCP đang tạm tắt.",
      }),
      {
        status: 503,
        headers: {
          ...HEADERS,
          "Content-Type": "application/json; charset=utf-8",
        },
      },
    );
  }

  const allowDcr = isMcpOAuthDcrEnabledFlag(
    getWorkerEnvString("MCP_OAUTH_ALLOW_DCR"),
  );

  return new Response(
    JSON.stringify(
      buildAuthorizationServerMetadata(siteConfig.url, { allowDcr }),
    ),
    {
      status: 200,
      headers: {
        ...HEADERS,
        "Content-Type": "application/json; charset=utf-8",
      },
    },
  );
}
