export type McpRateLimitScope = "internal" | "public";

export const MCP_RATE_LIMIT_SCOPES = {
  internal: {
    bindingName: "INTERNAL_MCP_LIMITER",
    keyPrefix: "mcp-internal",
    limit: 60,
    periodSeconds: 60,
  },
  public: {
    bindingName: "PUBLIC_MCP_LIMITER",
    keyPrefix: "mcp-public",
    limit: 60,
    periodSeconds: 60,
  },
} as const;

export const MCP_RATE_LIMITED_RPC_CODE = -32029;

export interface McpRateLimiterLike {
  limit(options: { key: string; delta?: number }): Promise<{ success: boolean }>;
}

export interface McpRateLimitedBody {
  jsonrpc: "2.0";
  id: null;
  error: {
    code: typeof MCP_RATE_LIMITED_RPC_CODE;
    message: string;
    data: {
      code: "MCP_RATE_LIMITED";
      scope: McpRateLimitScope;
      retryAfterSeconds: number;
    };
  };
}

export type McpRateLimitEvaluation =
  | { allowed: true; bypassed?: boolean }
  | {
      allowed: false;
      key: string;
      retryAfterSeconds: number;
      body: McpRateLimitedBody;
    };

export function normalizeClientIpForRateLimit(
  rawIp: string | null | undefined,
): string {
  if (!rawIp) return "local";
  const trimmed = rawIp.trim();
  if (!trimmed) return "local";

  const firstHop = trimmed.split(",")[0]?.trim() ?? "";
  if (!firstHop) return "local";

  const sanitized = firstHop.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64);
  return sanitized || "unknown";
}

export function buildMcpRateLimitKey(
  scope: McpRateLimitScope,
  rawIp: string | null | undefined,
): string {
  return `${MCP_RATE_LIMIT_SCOPES[scope].keyPrefix}:${normalizeClientIpForRateLimit(rawIp)}`;
}

export function buildMcpRateLimitedBody(
  scope: McpRateLimitScope,
): McpRateLimitedBody {
  const { limit, periodSeconds } = MCP_RATE_LIMIT_SCOPES[scope];
  return {
    jsonrpc: "2.0",
    id: null,
    error: {
      code: MCP_RATE_LIMITED_RPC_CODE,
      message: `Quá giới hạn tần suất gọi MCP (${limit} lượt/${periodSeconds} giây). Vui lòng thử lại sau.`,
      data: {
        code: "MCP_RATE_LIMITED",
        scope,
        retryAfterSeconds: periodSeconds,
      },
    },
  };
}

export async function evaluateMcpRateLimiter(input: {
  limiter?: McpRateLimiterLike | null;
  scope: McpRateLimitScope;
  rawIp?: string | null;
  delta?: number;
  onError?: (payload: Record<string, unknown>) => void;
}): Promise<McpRateLimitEvaluation> {
  const { limiter, scope, rawIp, delta, onError } = input;
  if (!limiter) {
    return { allowed: true, bypassed: true };
  }

  const key = buildMcpRateLimitKey(scope, rawIp);
  try {
    const outcome = await limiter.limit(
      delta !== undefined ? { key, delta } : { key },
    );
    if (outcome.success === false) {
      return {
        allowed: false,
        key,
        retryAfterSeconds: MCP_RATE_LIMIT_SCOPES[scope].periodSeconds,
        body: buildMcpRateLimitedBody(scope),
      };
    }
    return { allowed: true };
  } catch (error: unknown) {
    const logger =
      onError ??
      ((payload: Record<string, unknown>) => {
        console.warn("[mcp:rate-limit]", JSON.stringify(payload));
      });

    logger({
      scope,
      errorName: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
    });

    return { allowed: true, bypassed: true };
  }
}
