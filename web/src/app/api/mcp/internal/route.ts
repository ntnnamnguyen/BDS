import {
  authenticateInternalMcpRequest,
  readBoundedJsonBody,
} from "@/server/mcp/internal-auth";
import { handleInternalMcpRequest } from "@/server/mcp/internal-server";
import { enforceInternalMcpRateLimit } from "@/server/mcp/rate-limit";

export const dynamic = "force-dynamic";

const BASE_SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function jsonResponse(
  payload: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  const rateLimited = await enforceInternalMcpRateLimit(request);
  if (rateLimited) return rateLimited;

  const auth = await authenticateInternalMcpRequest(request);
  if (!auth.ok) {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32000,
          message: auth.message,
          data: { code: auth.code },
        },
      },
      auth.status,
      auth.wwwAuthenticate
        ? { "WWW-Authenticate": auth.wwwAuthenticate }
        : undefined,
    );
  }

  const parsedBody = await readBoundedJsonBody(request);
  if (!parsedBody.ok) {
    const rpcCode = parsedBody.code === "MCP_PARSE_ERROR" ? -32700 : -32600;
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: rpcCode,
          message: parsedBody.message,
          data: { code: parsedBody.code },
        },
      },
      parsedBody.status,
    );
  }

  const dispatched = await handleInternalMcpRequest(parsedBody.body, {
    actor: auth.actor,
  });
  if (dispatched.kind === "notification") {
    return new Response(null, {
      status: 202,
      headers: BASE_SECURITY_HEADERS,
    });
  }

  return jsonResponse(dispatched.body, dispatched.status);
}

export async function DELETE(request: Request): Promise<Response> {
  const rateLimited = await enforceInternalMcpRateLimit(request);
  if (rateLimited) return rateLimited;

  const auth = await authenticateInternalMcpRequest(request);
  if (!auth.ok) {
    return jsonResponse(
      {
        error: auth.code,
        message: auth.message,
      },
      auth.status,
      auth.wwwAuthenticate
        ? { "WWW-Authenticate": auth.wwwAuthenticate }
        : undefined,
    );
  }
  return new Response(null, {
    status: 204,
    headers: BASE_SECURITY_HEADERS,
  });
}

export async function GET(request: Request): Promise<Response> {
  const rateLimited = await enforceInternalMcpRateLimit(request);
  if (rateLimited) return rateLimited;

  const auth = await authenticateInternalMcpRequest(request);
  if (!auth.ok) {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32000,
          message: auth.message,
          data: { code: auth.code },
        },
      },
      auth.status,
      auth.wwwAuthenticate
        ? { "WWW-Authenticate": auth.wwwAuthenticate }
        : undefined,
    );
  }

  return new Response("Method Not Allowed", {
    status: 405,
    headers: {
      ...BASE_SECURITY_HEADERS,
      Allow: "POST, DELETE",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
