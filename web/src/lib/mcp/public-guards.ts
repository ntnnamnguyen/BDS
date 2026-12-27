import { z } from "zod";

import { ApiError } from "@/lib/api/errors";

export const MAX_PUBLIC_MCP_BODY_BYTES = 64 * 1024;

export const PUBLIC_DATA_UNAVAILABLE_MESSAGE =
  "Hệ thống dữ liệu công khai tạm thời gián đoạn, vui lòng thử lại sau.";

export const PUBLIC_MCP_CORS_HEADERS: Readonly<Record<string, string>> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

export function isPublicMcpEnabledFlag(
  rawValue: string | null | undefined,
): boolean {
  return rawValue?.trim().toLowerCase() !== "false";
}

export function isPublicJsonContentType(
  header: string | null | undefined,
): boolean {
  if (!header) return false;
  const mediaType = header.split(";")[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

export type PublicBoundedJsonResult =
  | { ok: true; body: unknown }
  | {
      ok: false;
      status: 400 | 413;
      code: "MCP_PARSE_ERROR" | "MCP_PAYLOAD_TOO_LARGE";
      message: string;
    };

export async function readPublicBoundedJsonBody(
  request: Request,
  maxBytes: number = MAX_PUBLIC_MCP_BODY_BYTES,
): Promise<PublicBoundedJsonResult> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader.trim());
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: "MCP_PAYLOAD_TOO_LARGE",
        message: `Payload vượt giới hạn ${maxBytes} bytes.`,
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
            code: "MCP_PAYLOAD_TOO_LARGE",
            message: `Payload vượt giới hạn ${maxBytes} bytes.`,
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

  try {
    return { ok: true, body: JSON.parse(rawText) };
  } catch {
    return {
      ok: false,
      status: 400,
      code: "MCP_PARSE_ERROR",
      message: "JSON payload không hợp lệ.",
    };
  }
}

export function sanitizePublicMcpToolError(input: {
  toolName: string;
  error: unknown;
  logError?: (payload: Record<string, unknown>) => void;
}): { code: string; message: string; details?: unknown } {
  const { toolName, error, logError } = input;

  if (error instanceof ApiError && error.status < 500) {
    return {
      code: error.code ?? "PUBLIC_REQUEST_ERROR",
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    };
  }

  if (error instanceof z.ZodError) {
    return {
      code: "VALIDATION_ERROR",
      message: "Tham số đầu vào không hợp lệ.",
      details: error.issues.map((issue) => ({
        path: issue.path.join(".") || "(root)",
        message: issue.message,
      })),
    };
  }

  const logger =
    logError ??
    ((payload: Record<string, unknown>) => {
      console.error("[public-mcp]", JSON.stringify(payload));
    });

  logger({
    toolName,
    errorName: error instanceof Error ? error.name : typeof error,
    message: error instanceof Error ? error.message : String(error),
    status: error instanceof ApiError ? error.status : 500,
  });

  return {
    code: "PUBLIC_DATA_UNAVAILABLE",
    message: PUBLIC_DATA_UNAVAILABLE_MESSAGE,
  };
}

export async function guardPublicResourceRead<T>(
  resourceName: string,
  fn: () => Promise<T> | T,
  logError?: (payload: Record<string, unknown>) => void,
): Promise<T> {
  try {
    return await fn();
  } catch (error: unknown) {
    if (error instanceof ApiError && error.status === 404) {
      throw error;
    }

    const logger =
      logError ??
      ((payload: Record<string, unknown>) => {
        console.error("[public-mcp:resource]", JSON.stringify(payload));
      });

    logger({
      resourceName,
      errorName: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
      status: error instanceof ApiError ? error.status : 500,
    });

    throw new Error(PUBLIC_DATA_UNAVAILABLE_MESSAGE);
  }
}
