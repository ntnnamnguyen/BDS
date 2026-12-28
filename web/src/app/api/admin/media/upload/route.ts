import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import {
  uploadAdminMedia,
  type UploadAdminMediaOptions,
} from "@/features/media/api.server";
import {
  MEDIA_ASSET_KINDS,
  mediaScopeInputSchema,
  type MediaAssetKind,
  type MediaScopeInput,
} from "@/features/media/schemas";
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
import { MAX_MEDIA_PREVIEW_SIZE_BYTES } from "@/server/media/media-validation";

const NO_STORE_HEADER = "private, no-store";
const VALID_ASSET_KINDS = new Set<string>(MEDIA_ASSET_KINDS);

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

function parseDamUploadOptions(
  formData: FormData,
): { options: UploadAdminMediaOptions } | { response: NextResponse } {
  const folderEntry = formData.get("folder");
  const assetKindEntry = formData.get("assetKind");
  const scopesEntry = formData.get("scopes");
  const titleEntry = formData.get("title");
  const altTextEntry = formData.get("altText");
  const captionEntry = formData.get("caption");
  const capturedAtEntry = formData.get("capturedAt");
  const sourceCreditEntry = formData.get("sourceCredit");
  const previewEntry = formData.get("preview");

  let assetKind: MediaAssetKind | undefined;
  if (typeof assetKindEntry === "string" && assetKindEntry.trim().length > 0) {
    const clean = assetKindEntry.trim().toUpperCase();
    if (!VALID_ASSET_KINDS.has(clean)) {
      return {
        response: jsonNoStore(
          {
            success: false,
            code: "INVALID_MEDIA_ASSET_KIND",
            error: "Loại tài sản media (assetKind) không hợp lệ.",
          },
          400,
        ),
      };
    }
    assetKind = clean as MediaAssetKind;
  }

  let scopes: MediaScopeInput[] | undefined;
  if (typeof scopesEntry === "string" && scopesEntry.trim().length > 0) {
    try {
      const decoded: unknown = JSON.parse(scopesEntry);
      const parsed = mediaScopeInputSchema.array().safeParse(decoded);
      if (!parsed.success) {
        return {
          response: jsonNoStore(
            {
              success: false,
              code: "INVALID_MEDIA_SCOPES",
              error: "Danh sách phạm vi media (scopes) không hợp lệ.",
            },
            400,
          ),
        };
      }
      scopes = parsed.data;
    } catch {
      return {
        response: jsonNoStore(
          {
            success: false,
            code: "INVALID_MEDIA_SCOPES",
            error: "Trường scopes phải là chuỗi JSON hợp lệ.",
          },
          400,
        ),
      };
    }
  }

  let previewFile: File | null = null;
  if (previewEntry instanceof File && previewEntry.size > 0) {
    if (previewEntry.size > MAX_MEDIA_PREVIEW_SIZE_BYTES) {
      return {
        response: jsonNoStore(
          {
            success: false,
            code: "MEDIA_PREVIEW_TOO_LARGE",
            error: "Dung lượng ảnh preview không được vượt quá 512KB.",
          },
          413,
        ),
      };
    }
    if (isSvgFile(previewEntry)) {
      return {
        response: jsonNoStore(
          {
            success: false,
            code: "MEDIA_UNSUPPORTED_TYPE",
            error:
              "Định dạng SVG đã bị tắt vì lý do bảo mật. Ảnh preview chỉ chấp nhận JPEG, PNG, WEBP, AVIF.",
          },
          400,
        ),
      };
    }
    previewFile = previewEntry;
  }

  return {
    options: {
      folder:
        typeof folderEntry === "string" && folderEntry.trim().length > 0
          ? folderEntry.trim()
          : undefined,
      assetKind,
      scopes,
      title: typeof titleEntry === "string" ? titleEntry.trim() || null : undefined,
      altText:
        typeof altTextEntry === "string" ? altTextEntry.trim() || null : undefined,
      caption:
        typeof captionEntry === "string" ? captionEntry.trim() || null : undefined,
      capturedAt:
        typeof capturedAtEntry === "string"
          ? capturedAtEntry.trim() || null
          : undefined,
      sourceCredit:
        typeof sourceCreditEntry === "string"
          ? sourceCreditEntry.trim() || null
          : undefined,
      previewFile,
    },
  };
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
  if ("response" in parsedOptions) {
    return parsedOptions.response;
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
