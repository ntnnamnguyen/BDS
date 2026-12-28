import { revalidatePath } from "next/cache";

import {
  D1_SCHEMA_NOT_READY_MESSAGE,
  getApiErrorMessage,
  isApiError,
  isDatabaseSchemaNotReadyError,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import { hasAdminPermission } from "@/lib/rbac";
import { authenticateInternalMcpRequest } from "@/server/mcp/internal-auth";
import { enforceInternalMcpRateLimit } from "@/server/mcp/rate-limit";
import { uploadMediaFile } from "@/server/media/media.service";
import {
  MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES,
  parseMediaUploadForm,
} from "@/server/media/media-upload-form";

export const dynamic = "force-dynamic";

const BASE_SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function jsonNoStore(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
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
    return jsonNoStore(
      {
        success: false,
        code: auth.code,
        error: auth.message,
      },
      auth.status,
      auth.wwwAuthenticate
        ? { "WWW-Authenticate": auth.wwwAuthenticate }
        : undefined,
    );
  }

  if (!hasAdminPermission(auth.actor.role, "media:write")) {
    return jsonNoStore(
      {
        success: false,
        code: "ADMIN_PERMISSION_REQUIRED",
        error: "Tài khoản MCP không có quyền tải tệp media lên.",
      },
      403,
    );
  }

  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!contentType.includes("multipart/form-data")) {
    return jsonNoStore(
      {
        success: false,
        code: "MCP_UNSUPPORTED_MEDIA_TYPE",
        error: "Content-Type phải là multipart/form-data.",
      },
      415,
    );
  }

  const rawContentLength = request.headers.get("content-length");
  if (rawContentLength !== null) {
    const contentLength = Number(rawContentLength.trim());
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES
    ) {
      return jsonNoStore(
        {
          success: false,
          code: "MEDIA_FILE_TOO_LARGE",
          error:
            "Dung lượng yêu cầu multipart vượt quá giới hạn cho phép (~16.5MB).",
        },
        413,
      );
    }
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonNoStore(
      {
        success: false,
        code: "INVALID_FORM_DATA",
        error: "Dữ liệu biểu mẫu multipart không hợp lệ.",
      },
      400,
    );
  }

  const parsed = parseMediaUploadForm(formData);
  if (!parsed.ok) {
    return jsonNoStore(
      {
        success: false,
        code: parsed.code,
        error: parsed.error,
      },
      parsed.status,
    );
  }

  try {
    const buffer = Buffer.from(await parsed.file.arrayBuffer());
    const previewBuffer =
      parsed.options.previewFile && parsed.options.previewFile.size > 0
        ? Buffer.from(await parsed.options.previewFile.arrayBuffer())
        : undefined;

    const { media, deduplicated } = await uploadMediaFile(
      {
        originalname: parsed.file.name,
        mimetype: parsed.file.type,
        size: parsed.file.size,
        buffer,
      },
      {
        folder: parsed.options.folder,
        assetKind: parsed.options.assetKind,
        title: parsed.options.title,
        altText: parsed.options.altText,
        caption: parsed.options.caption,
        capturedAt: parsed.options.capturedAt,
        sourceCredit: parsed.options.sourceCredit,
        scopes: parsed.options.scopes,
        allowAutoVerify: false,
        ...(parsed.options.previewFile && previewBuffer
          ? {
              previewFile: {
                originalname: parsed.options.previewFile.name,
                mimetype: parsed.options.previewFile.type,
                size: parsed.options.previewFile.size,
                buffer: previewBuffer,
              },
            }
          : {}),
      },
      auth.actor,
    );

    revalidatePath("/admin/media");
    return jsonNoStore(
      {
        success: true,
        media,
        deduplicated,
      },
      deduplicated ? 200 : 201,
    );
  } catch (error: unknown) {
    logUnexpectedActionError("POST /api/mcp/internal/media/upload", error);
    if (isDatabaseSchemaNotReadyError(error)) {
      return jsonNoStore(
        {
          success: false,
          code: "D1_SCHEMA_NOT_READY",
          error: D1_SCHEMA_NOT_READY_MESSAGE,
        },
        503,
      );
    }
    return jsonNoStore(
      {
        success: false,
        code: isApiError(error)
          ? (error.code ?? "MEDIA_UPLOAD_FAILED")
          : "MEDIA_UPLOAD_FAILED",
        error: getApiErrorMessage(
          error,
          "Không thể tải tệp lên Cloudflare R2 lúc này. Vui lòng kiểm tra cấu hình.",
        ),
      },
      isApiError(error) ? error.status : 500,
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  const rateLimited = await enforceInternalMcpRateLimit(request);
  if (rateLimited) return rateLimited;

  const auth = await authenticateInternalMcpRequest(request);
  if (!auth.ok) {
    return jsonNoStore(
      {
        success: false,
        code: auth.code,
        error: auth.message,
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
      Allow: "POST",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
