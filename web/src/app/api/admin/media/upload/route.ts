import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { uploadAdminMedia } from "@/features/media/api.server";
import {
  isSvgFile,
  MAX_MEDIA_FILE_SIZE_BYTES,
} from "@/features/media/utils";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { isBasicAuthTransitionalMode } from "@/lib/admin-auth-config";
import {
  getAdminUiCredentials,
  isAdminUiAuthRequired,
  isValidAdminAuthorization,
} from "@/lib/admin-basic-auth";
import {
  D1_SCHEMA_NOT_READY_MESSAGE,
  getApiErrorMessage,
  isApiError,
  isDatabaseSchemaNotReadyError,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import { hasValidSameOrigin } from "@/lib/security/same-origin";
import { parseDamUploadOptions } from "@/server/media/media-upload-form";

const NO_STORE_HEADER = "private, no-store";

function jsonNoStore(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "cache-control": NO_STORE_HEADER,
      ...extraHeaders,
    },
  });
}

function enforceBasicAuthTransitionalMode(
  request: Request,
): NextResponse | null {
  if (!isBasicAuthTransitionalMode() || !isAdminUiAuthRequired()) {
    return null;
  }

  const credentials = getAdminUiCredentials();
  if (!credentials) {
    return jsonNoStore(
      {
        success: false,
        code: "ADMIN_AUTH_UNCONFIGURED",
        error: "Admin UI is not configured.",
      },
      503,
    );
  }

  if (
    !isValidAdminAuthorization(
      request.headers.get("authorization"),
      credentials,
    )
  ) {
    return jsonNoStore(
      {
        success: false,
        code: "ADMIN_AUTH_REQUIRED",
        error: "Authentication required.",
      },
      401,
      {
        "www-authenticate":
          'Basic realm="Hồ Sơ Chung Cư Admin", charset="UTF-8"',
      },
    );
  }

  return null;
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!hasValidSameOrigin(request)) {
    return jsonNoStore(
      {
        success: false,
        code: "CSRF_ORIGIN_MISMATCH",
        error: "CSRF origin check failed.",
      },
      403,
    );
  }

  const basicAuthResponse = enforceBasicAuthTransitionalMode(request);
  if (basicAuthResponse) {
    return basicAuthResponse;
  }

  try {
    await requireAdminPermission("media:write");
  } catch (error: unknown) {
    return jsonNoStore(
      {
        success: false,
        code: isApiError(error)
          ? (error.code ?? "ADMIN_PERMISSION_REQUIRED")
          : "ADMIN_PERMISSION_REQUIRED",
        error: getApiErrorMessage(
          error,
          "Vui lòng đăng nhập với quyền tải tệp lên.",
        ),
      },
      isApiError(error) ? error.status : 401,
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonNoStore(
      {
        success: false,
        code: "INVALID_FORM_DATA",
        error: "Dữ liệu biểu mẫu không hợp lệ.",
      },
      400,
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size <= 0) {
    return jsonNoStore(
      {
        success: false,
        code: "MEDIA_FILE_EMPTY",
        error: "Vui lòng chọn một tệp hình ảnh hoặc PDF hợp lệ để tải lên.",
      },
      400,
    );
  }

  if (fileEntry.size > MAX_MEDIA_FILE_SIZE_BYTES) {
    return jsonNoStore(
      {
        success: false,
        code: "MEDIA_FILE_TOO_LARGE",
        error: "Dung lượng tệp vượt quá giới hạn 15MB.",
      },
      413,
    );
  }

  if (isSvgFile(fileEntry)) {
    return jsonNoStore(
      {
        success: false,
        code: "MEDIA_UNSUPPORTED_TYPE",
        error:
          "Định dạng SVG đã bị tắt vì lý do bảo mật. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF hoặc PDF.",
      },
      400,
    );
  }

  const parsedOptions = parseDamUploadOptions(formData);
  if (!parsedOptions.ok) {
    return jsonNoStore(
      {
        success: false,
        code: parsedOptions.code,
        error: parsedOptions.error,
      },
      parsedOptions.status,
    );
  }

  try {
    const { media, deduplicated } = await uploadAdminMedia(
      fileEntry,
      parsedOptions.options,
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
    logUnexpectedActionError("POST /api/admin/media/upload", error);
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
