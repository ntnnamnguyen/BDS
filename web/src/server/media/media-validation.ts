import path from "node:path";

import { ApiError } from "@/lib/api/errors";

export const MAX_MEDIA_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export type AllowedMediaMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/avif"
  | "image/gif"
  | "application/pdf";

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

const AVIF_BRANDS = new Set(["avif", "avis", "mif1", "msf1"]);

export function detectMagicMimeType(
  buffer: Buffer,
): AllowedMediaMimeType | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  if (buffer.length >= 6) {
    const header = buffer.subarray(0, 6).toString("ascii");
    if (header === "GIF87a" || header === "GIF89a") {
      return "image/gif";
    }
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(4, 8).toString("ascii") === "ftyp"
  ) {
    const majorBrand = buffer.subarray(8, 12).toString("ascii");
    if (AVIF_BRANDS.has(majorBrand)) {
      return "image/avif";
    }
    for (
      let offset = 16;
      offset + 4 <= Math.min(buffer.length, 64);
      offset += 4
    ) {
      const compatible = buffer.subarray(offset, offset + 4).toString("ascii");
      if (AVIF_BRANDS.has(compatible)) {
        return "image/avif";
      }
    }
  }

  if (buffer.length >= 5) {
    const headText = buffer
      .subarray(0, Math.min(buffer.length, 64))
      .toString("latin1");
    const trimmed = headText.replace(/^\uFEFF/, "").trimStart();
    if (trimmed.startsWith("%PDF-")) {
      return "application/pdf";
    }
  }

  return null;
}

function looksLikeSvgPayload(buffer: Buffer, declaredMime?: string): boolean {
  if (declaredMime?.toLowerCase().includes("svg")) return true;
  const sample = buffer
    .subarray(0, Math.min(buffer.length, 512))
    .toString("utf8")
    .trimStart()
    .toLowerCase();
  return (
    sample.startsWith("<svg") ||
    (sample.startsWith("<?xml") && sample.includes("<svg"))
  );
}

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

function extractPngDimensions(
  buffer: Buffer,
): { width: number; height: number } | null {
  if (buffer.length < 24) return null;
  if (buffer.subarray(12, 16).toString("ascii") !== "IHDR") return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function extractGifDimensions(
  buffer: Buffer,
): { width: number; height: number } | null {
  if (buffer.length < 10) return null;
  return {
    width: buffer.readUInt16LE(6),
    height: buffer.readUInt16LE(8),
  };
}

function extractJpegDimensions(
  buffer: Buffer,
): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === undefined) break;
    if (
      marker === 0xd8 ||
      marker === 0xd9 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      offset += 2;
      continue;
    }
    if (offset + 4 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2 || offset + 2 + segmentLength > buffer.length) break;

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && offset + 9 <= buffer.length) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + segmentLength;
  }
  return null;
}

function extractWebpDimensions(
  buffer: Buffer,
): { width: number; height: number } | null {
  if (buffer.length < 30) return null;
  const chunkHeader = buffer.subarray(12, 16).toString("ascii");
  if (chunkHeader === "VP8X" && buffer.length >= 30) {
    const width = 1 + buffer.readUIntLE(24, 3);
    const height = 1 + buffer.readUIntLE(27, 3);
    return { width, height };
  }
  if (chunkHeader === "VP8 " && buffer.length >= 30) {
    const width = buffer.readUInt16LE(26) & 0x3fff;
    const height = buffer.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  if (chunkHeader === "VP8L" && buffer.length >= 25) {
    const bits = buffer.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height };
  }
  return null;
}

function extractPdfPageCount(buffer: Buffer): number | null {
  const text = buffer.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches && matches.length > 0 ? matches.length : null;
}

export function validateMediaUpload(
  file:
    | {
        originalname?: string;
        mimetype?: string;
        size?: number;
        buffer?: Buffer;
      }
    | undefined,
): ValidatedMediaFile {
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

  if (normalizedDeclaredMime) {
    const mappedDeclared = MIME_ALIASES[normalizedDeclaredMime];
    if (!mappedDeclared) {
      throw new ApiError(
        "Loại tệp không được hỗ trợ. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF, PDF.",
        { status: 400, code: "MEDIA_UNSUPPORTED_TYPE" },
      );
    }
    if (mappedDeclared !== detectedMime) {
      throw new ApiError(
        `MIME khai báo (${normalizedDeclaredMime}) không khớp chữ ký thực tế (${detectedMime}).`,
        { status: 400, code: "MEDIA_SIGNATURE_MISMATCH" },
      );
    }
  }

  let dimensions: { width: number; height: number } | null = null;
  if (detectedMime === "image/png") {
    dimensions = extractPngDimensions(file.buffer);
  } else if (detectedMime === "image/gif") {
    dimensions = extractGifDimensions(file.buffer);
  } else if (detectedMime === "image/jpeg") {
    dimensions = extractJpegDimensions(file.buffer);
  } else if (detectedMime === "image/webp") {
    dimensions = extractWebpDimensions(file.buffer);
  }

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
