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
import { MAX_MEDIA_PREVIEW_SIZE_BYTES } from "@/server/media/media-validation";

const VALID_ASSET_KINDS = new Set<string>(MEDIA_ASSET_KINDS);

/**
 * Early `Content-Length` ceiling for multipart MCP media uploads (~16.5 MB):
 * 15 MB main file + 512 KB preview + 1 MB multipart framing overhead.
 */
export const MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES =
  MAX_MEDIA_FILE_SIZE_BYTES + MAX_MEDIA_PREVIEW_SIZE_BYTES + 1024 * 1024;

export interface ParsedDamUploadOptions {
  folder?: string;
  assetKind?: MediaAssetKind;
  scopes?: MediaScopeInput[];
  title?: string | null;
  altText?: string | null;
  caption?: string | null;
  capturedAt?: string | null;
  sourceCredit?: string | null;
  previewFile?: File | null;
}

export interface MediaUploadFormError {
  ok: false;
  status: number;
  code: string;
  error: string;
}

/**
 * Parses and validates optional DAM metadata, scopes, and preview file from FormData.
 * Shared by both Admin session upload and Internal MCP Bearer upload routes.
 */
export function parseDamUploadOptions(
  formData: FormData,
): { ok: true; options: ParsedDamUploadOptions } | MediaUploadFormError {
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
        ok: false,
        status: 400,
        code: "INVALID_MEDIA_ASSET_KIND",
        error: "Loại tài sản media (assetKind) không hợp lệ.",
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
          ok: false,
          status: 400,
          code: "INVALID_MEDIA_SCOPES",
          error: "Danh sách phạm vi media (scopes) không hợp lệ.",
        };
      }
      scopes = parsed.data;
    } catch {
      return {
        ok: false,
        status: 400,
        code: "INVALID_MEDIA_SCOPES",
        error: "Trường scopes phải là chuỗi JSON hợp lệ.",
      };
    }
  }

  let previewFile: File | null = null;
  if (previewEntry instanceof File && previewEntry.size > 0) {
    if (previewEntry.size > MAX_MEDIA_PREVIEW_SIZE_BYTES) {
      return {
        ok: false,
        status: 413,
        code: "MEDIA_PREVIEW_TOO_LARGE",
        error: "Dung lượng ảnh preview không được vượt quá 512KB.",
      };
    }
    if (isSvgFile(previewEntry)) {
      return {
        ok: false,
        status: 400,
        code: "MEDIA_UNSUPPORTED_TYPE",
        error:
          "Định dạng SVG đã bị tắt vì lý do bảo mật. Ảnh preview chỉ chấp nhận JPEG, PNG, WEBP, AVIF.",
      };
    }
    previewFile = previewEntry;
  }

  return {
    ok: true,
    options: {
      folder:
        typeof folderEntry === "string" && folderEntry.trim().length > 0
          ? folderEntry.trim()
          : undefined,
      assetKind,
      scopes,
      title:
        typeof titleEntry === "string" ? titleEntry.trim() || null : undefined,
      altText:
        typeof altTextEntry === "string"
          ? altTextEntry.trim() || null
          : undefined,
      caption:
        typeof captionEntry === "string"
          ? captionEntry.trim() || null
          : undefined,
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

/**
 * Validates the required primary `file` entry (<= 15 MB, non-SVG) along with DAM options.
 */
export function parseMediaUploadForm(
  formData: FormData,
):
  | { ok: true; file: File; options: ParsedDamUploadOptions }
  | MediaUploadFormError {
  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size <= 0) {
    return {
      ok: false,
      status: 400,
      code: "MEDIA_FILE_EMPTY",
      error: "Vui lòng chọn một tệp hình ảnh hoặc PDF hợp lệ để tải lên.",
    };
  }

  if (fileEntry.size > MAX_MEDIA_FILE_SIZE_BYTES) {
    return {
      ok: false,
      status: 413,
      code: "MEDIA_FILE_TOO_LARGE",
      error: "Dung lượng tệp vượt quá giới hạn 15MB.",
    };
  }

  if (isSvgFile(fileEntry)) {
    return {
      ok: false,
      status: 400,
      code: "MEDIA_UNSUPPORTED_TYPE",
      error:
        "Định dạng SVG đã bị tắt vì lý do bảo mật. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF hoặc PDF.",
    };
  }

  const parsedOptions = parseDamUploadOptions(formData);
  if (!parsedOptions.ok) {
    return parsedOptions;
  }

  return {
    ok: true,
    file: fileEntry,
    options: parsedOptions.options,
  };
}
