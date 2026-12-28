import path from "node:path";

import { ApiError } from "@/lib/api/errors";
import {
  detectMagicMimeType,
  extractImageDimensions,
  extractPdfPageCount,
  looksLikeSvgPayload,
  type AllowedMediaMimeType,
} from "@/server/media/media-binary-inspect";

export { detectMagicMimeType, type AllowedMediaMimeType };

export const MAX_MEDIA_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_MEDIA_PREVIEW_SIZE_BYTES = 512 * 1024; // 512 KB

const ALLOWED_PREVIEW_MIME_TYPES = new Set<AllowedMediaMimeType>([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export interface ValidatedMediaFile {
  buffer: Buffer;
  fileName: string;
  mimeType: AllowedMediaMimeType;
  resourceType: "image" | "raw";
  size: number;
  width: number | null;
  height: number | null;
  pageCount: number | null;
}

export interface RawMediaUploadInput {
  originalname?: string;
  mimetype?: string;
  size?: number;
  buffer?: Buffer;
}

const MIME_ALIASES: Record<string, AllowedMediaMimeType> = {
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/jpeg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
  "image/avif": "image/avif",
  "image/gif": "image/gif",
  "application/pdf": "application/pdf",
};

const DEFAULT_EXTENSIONS: Record<AllowedMediaMimeType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

/**
 * Normalizes and sanitizes an uploaded file name to match the detected MIME type.
 */
export function sanitizeMediaFileName(
  rawName: string | undefined,
  mimeType: AllowedMediaMimeType,
): string {
  const baseName = path.posix
    .basename((rawName ?? "").replace(/\\/g, "/"))
    .trim();
  const parsed = path.posix.parse(baseName);
  const safeStem = parsed.name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

  const expectedExt = DEFAULT_EXTENSIONS[mimeType];
  const rawExt = parsed.ext.toLowerCase().replace(/[^a-z0-9.]/g, "");
  const validExt =
    mimeType === "image/jpeg" && (rawExt === ".jpg" || rawExt === ".jpeg")
      ? rawExt
      : rawExt === expectedExt
        ? rawExt
        : expectedExt;

  return `${safeStem || "media"}${validExt}`;
}

function assertUploadBufferWithinLimits(
  file: RawMediaUploadInput | undefined,
): asserts file is RawMediaUploadInput & { buffer: Buffer } {
  if (
    !file ||
    !file.buffer ||
    file.buffer.length === 0 ||
    (file.size ?? 0) <= 0
  ) {
    throw new ApiError("Vui lòng chọn tệp hợp lệ và không để trống.", {
      status: 400,
      code: "MEDIA_FILE_EMPTY",
    });
  }

  if (
    file.buffer.length > MAX_MEDIA_FILE_SIZE_BYTES ||
    (file.size ?? 0) > MAX_MEDIA_FILE_SIZE_BYTES
  ) {
    throw new ApiError("Dung lượng tệp không được vượt quá 15MB.", {
      status: 413,
      code: "MEDIA_FILE_TOO_LARGE",
    });
  }
}

function assertDeclaredMimeMatches(
  declaredMime: string | undefined,
  detectedMime: AllowedMediaMimeType,
): void {
  if (!declaredMime) return;

  const mappedDeclared = MIME_ALIASES[declaredMime];
  if (!mappedDeclared) {
    throw new ApiError(
      "Loại tệp không được hỗ trợ. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF, PDF.",
      { status: 400, code: "MEDIA_UNSUPPORTED_TYPE" },
    );
  }
  if (mappedDeclared !== detectedMime) {
    throw new ApiError(
      `MIME khai báo (${declaredMime}) không khớp chữ ký thực tế (${detectedMime}).`,
      { status: 400, code: "MEDIA_SIGNATURE_MISMATCH" },
    );
  }
}

/**
 * Validates an uploaded media payload against size limits, SVG blocks, magic bytes, and metadata.
 */
export function validateMediaUpload(
  file: RawMediaUploadInput | undefined,
): ValidatedMediaFile {
  assertUploadBufferWithinLimits(file);

  const normalizedDeclaredMime = file.mimetype?.trim().toLowerCase();
  if (looksLikeSvgPayload(file.buffer, normalizedDeclaredMime)) {
    throw new ApiError(
      "Định dạng SVG đã bị tắt vì lý do bảo mật. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF, PDF.",
      { status: 400, code: "MEDIA_UNSUPPORTED_TYPE" },
    );
  }

  const detectedMime = detectMagicMimeType(file.buffer);
  if (!detectedMime) {
    throw new ApiError(
      "Chữ ký tệp không hợp lệ hoặc bị hỏng. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF, PDF.",
      { status: 400, code: "MEDIA_UNSUPPORTED_TYPE" },
    );
  }

  assertDeclaredMimeMatches(normalizedDeclaredMime, detectedMime);

  const dimensions = extractImageDimensions(file.buffer, detectedMime);
  const pageCount =
    detectedMime === "application/pdf"
      ? extractPdfPageCount(file.buffer)
      : null;

  return {
    buffer: file.buffer,
    fileName: sanitizeMediaFileName(file.originalname, detectedMime),
    mimeType: detectedMime,
    resourceType: detectedMime === "application/pdf" ? "raw" : "image",
    size: file.buffer.length,
    width: dimensions?.width ?? null,
    height: dimensions?.height ?? null,
    pageCount,
  };
}

/**
 * Computes a lowercase SHA-256 hex digest using Web Crypto (Cloudflare Workers compatible).
 */
export async function computeSha256Hex(buffer: Uint8Array): Promise<string> {
  const copy = new Uint8Array(buffer.byteLength);
  copy.set(buffer);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  const bytes = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, "0");
  }
  return hex;
}

/**
 * Validates an optional raster preview image (JPEG/PNG/WEBP/AVIF, <= 512 KB, no SVG/PDF/GIF).
 */
export function validateMediaPreviewUpload(
  file: RawMediaUploadInput | undefined,
): ValidatedMediaFile {
  if (
    !file ||
    !file.buffer ||
    file.buffer.length === 0 ||
    (file.size ?? 0) <= 0
  ) {
    throw new ApiError("Tệp preview rỗng hoặc không hợp lệ.", {
      status: 400,
      code: "MEDIA_PREVIEW_EMPTY",
    });
  }

  if (
    file.buffer.length > MAX_MEDIA_PREVIEW_SIZE_BYTES ||
    (file.size ?? 0) > MAX_MEDIA_PREVIEW_SIZE_BYTES
  ) {
    throw new ApiError("Dung lượng ảnh preview không được vượt quá 512KB.", {
      status: 413,
      code: "MEDIA_PREVIEW_TOO_LARGE",
    });
  }

  const normalizedDeclaredMime = file.mimetype?.trim().toLowerCase();
  if (looksLikeSvgPayload(file.buffer, normalizedDeclaredMime)) {
    throw new ApiError(
      "Định dạng SVG đã bị tắt vì lý do bảo mật. Ảnh preview chỉ chấp nhận JPEG, PNG, WEBP, AVIF.",
      { status: 400, code: "MEDIA_UNSUPPORTED_TYPE" },
    );
  }

  const detectedMime = detectMagicMimeType(file.buffer);
  if (!detectedMime || !ALLOWED_PREVIEW_MIME_TYPES.has(detectedMime)) {
    throw new ApiError(
      "Ảnh preview không hợp lệ. Chỉ cho phép JPEG, PNG, WEBP, AVIF.",
      { status: 400, code: "MEDIA_PREVIEW_UNSUPPORTED_TYPE" },
    );
  }

  assertDeclaredMimeMatches(normalizedDeclaredMime, detectedMime);

  const dimensions = extractImageDimensions(file.buffer, detectedMime);
  return {
    buffer: file.buffer,
    fileName: sanitizeMediaFileName(file.originalname, detectedMime),
    mimeType: detectedMime,
    resourceType: "image",
    size: file.buffer.length,
    width: dimensions?.width ?? null,
    height: dimensions?.height ?? null,
    pageCount: null,
  };
}
