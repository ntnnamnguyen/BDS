import {
  isPublicJsonContentType,
  isPublicMcpEnabledFlag,
  PUBLIC_DATA_UNAVAILABLE_MESSAGE,
  PUBLIC_MCP_CORS_HEADERS,
  readPublicBoundedJsonBody,
} from "@/lib/mcp/public-guards";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import { handlePublicMcpRequest } from "@/server/mcp/public-server";
import { enforcePublicMcpRateLimit } from "@/server/mcp/rate-limit";

export const dynamic = "force-dynamic";

const PUBLIC_MCP_HEADERS: Record<string, string> = {
  ...PUBLIC_MCP_CORS_HEADERS,
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...PUBLIC_MCP_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function disabledResponse(): Response | null {
  if (isPublicMcpEnabledFlag(getWorkerEnvString("PUBLIC_MCP_ENABLED"))) {
    return null;
  }
  return jsonResponse(
    {
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32000,
        message: "Public MCP server đang tạm tắt.",
        data: { code: "PUBLIC_MCP_DISABLED" },
      },
    },
    503,
  );
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: PUBLIC_MCP_HEADERS,
  });
}

export async function DELETE(request: Request): Promise<Response> {
  const disabled = disabledResponse();
  if (disabled) return disabled;
  const rateLimited = await enforcePublicMcpRateLimit(request);
  if (rateLimited) return rateLimited;
  return new Response(null, {
    status: 204,
    headers: PUBLIC_MCP_HEADERS,
  });
}

export async function GET(): Promise<Response> {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: {
      ...PUBLIC_MCP_HEADERS,
      Allow: "POST, DELETE, OPTIONS",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  const disabled = disabledResponse();
  if (disabled) return disabled;

  const rateLimited = await enforcePublicMcpRateLimit(request);
  if (rateLimited) return rateLimited;

  if (!isPublicJsonContentType(request.headers.get("content-type"))) {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32600,
          message: "Content-Type phải là application/json.",
          data: { code: "MCP_UNSUPPORTED_MEDIA_TYPE" },
        },
      },
      415,
    );
  }

  const parsed = await readPublicBoundedJsonBody(request);
  if (!parsed.ok) {
    const rpcCode = parsed.code === "MCP_PARSE_ERROR" ? -32700 : -32600;
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: rpcCode,
          message: parsed.message,
          data: { code: parsed.code },
        },
      },
      parsed.status,
    );
  }

  let dispatched;
  try {
    dispatched = await handlePublicMcpRequest(parsed.body);
  } catch (error: unknown) {
    console.error(
      "[public-mcp:route]",
      JSON.stringify({
        errorName: error instanceof Error ? error.name : typeof error,
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32603,
          message: PUBLIC_DATA_UNAVAILABLE_MESSAGE,
          data: { code: "PUBLIC_DATA_UNAVAILABLE" },
        },
      },
      500,
    );
  }
  if (dispatched.kind === "notification") {
    return new Response(null, {
      status: 202,
      headers: PUBLIC_MCP_HEADERS,
    });
  }

  return jsonResponse(dispatched.body, dispatched.status);
}
