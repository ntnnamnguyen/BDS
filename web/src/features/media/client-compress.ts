import { isSvgFile } from "@/features/media/utils";

const FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES = 2.5 * 1024 * 1024;
const FLOOR_PLAN_MAX_EDGE = 3600;
const FLOOR_PLAN_WEBP_QUALITY = 0.94;
const DEFAULT_MAX_EDGE = 2400;
const DEFAULT_WEBP_QUALITY = 0.88;

const PREVIEW_MAX_EDGE = 768;
const PREVIEW_WEBP_QUALITY = 0.78;
const PREVIEW_FALLBACK_WEBP_QUALITY = 0.68;
const PREVIEW_MAX_BYTES = 512 * 1024;

export const CLIENT_COMPRESS_CONFIG = {
  defaultMaxEdge: DEFAULT_MAX_EDGE,
  defaultWebpQuality: DEFAULT_WEBP_QUALITY,
  floorPlanMaxEdge: FLOOR_PLAN_MAX_EDGE,
  floorPlanWebpQuality: FLOOR_PLAN_WEBP_QUALITY,
  floorPlanPngKeepLimitBytes: FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES,
} as const;

export const PREVIEW_COMPRESS_CONFIG = {
  maxEdge: PREVIEW_MAX_EDGE,
  webpQuality: PREVIEW_WEBP_QUALITY,
  fallbackWebpQuality: PREVIEW_FALLBACK_WEBP_QUALITY,
  maxBytes: PREVIEW_MAX_BYTES,
} as const;

const HIGH_DETAIL_TARGETS = new Set([
  "floor-plans",
  "floor_plan",
  "chart_map",
  "chart-map",
]);

/**
 * Returns true for technical drawings, floor plans, and market charts/maps
 * that should preserve 3600px sharpness and PNGs <= 2.5MB.
 */
export function isHighDetailCompressionTarget(
  folderOrKind?: string,
): boolean {
  const normalized = folderOrKind
    ?.trim()
    .toLowerCase()
    .replace(/^ho-so-chung-cu\//, "")
    .replace(/^\/+|\/+$/g, "");
  return Boolean(normalized && HIGH_DETAIL_TARGETS.has(normalized));
}

export interface ClientCompressOptions {
  preserveOriginal?: boolean;
}

export interface ClientCompressResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  skipped: boolean;
  savedBytes: number;
}

function makeSkippedResult(file: File): ClientCompressResult {
  return {
    file,
    originalSize: file.size,
    compressedSize: file.size,
    skipped: true,
    savedBytes: 0,
  };
}

function isNonCompressibleOrUnsupported(file: File): boolean {
  const mime = (file.type ?? "").trim().toLowerCase();
  const name = (file.name ?? "").trim().toLowerCase();

  if (
    mime === "application/pdf" ||
    name.endsWith(".pdf") ||
    mime === "image/gif" ||
    name.endsWith(".gif") ||
    isSvgFile(file)
  ) {
    return true;
  }

  return Boolean(mime && !mime.startsWith("image/"));
}

function replaceExtensionWithWebp(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "image.webp";
  const withoutExt = trimmed.replace(/\.[^/.]+$/, "").trim();
  return `${withoutExt || "image"}.webp`;
}

async function encodeBitmapToWebp(
  bitmap: ImageBitmap,
  targetWidth: number,
  targetHeight: number,
  quality: number,
): Promise<Blob | null> {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    try {
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

      return await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/webp", quality);
      });
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(targetWidth, targetHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    return await canvas.convertToBlob({ type: "image/webp", quality });
  }

  return null;
}

/**
 * Resizes and re-encodes raster images to WebP in the browser before upload
 * so R2 originals stay lightweight and EXIF/GPS metadata is stripped.
 */
export async function compressMediaFileForUpload(
  file: File,
  folderOrKind?: string,
  options?: ClientCompressOptions,
): Promise<ClientCompressResult> {
  if (file.size <= 0 || options?.preserveOriginal) {
    return makeSkippedResult(file);
  }

  if (isNonCompressibleOrUnsupported(file)) {
    return makeSkippedResult(file);
  }

  const mime = (file.type ?? "").trim().toLowerCase();
  const name = (file.name ?? "").trim().toLowerCase();
  const isHighDetail = isHighDetailCompressionTarget(folderOrKind);
  const isPng = mime === "image/png" || name.endsWith(".png");

  if (isHighDetail && isPng && file.size <= FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES) {
    return makeSkippedResult(file);
  }

  if (typeof createImageBitmap !== "function") {
    return makeSkippedResult(file);
  }

  const maxEdge = isHighDetail ? FLOOR_PLAN_MAX_EDGE : DEFAULT_MAX_EDGE;
  const quality = isHighDetail ? FLOOR_PLAN_WEBP_QUALITY : DEFAULT_WEBP_QUALITY;

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    if (width <= 0 || height <= 0) return makeSkippedResult(file);

    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const blob = await encodeBitmapToWebp(
      bitmap,
      targetWidth,
      targetHeight,
      quality,
    );

    if (
      !blob ||
      blob.type !== "image/webp" ||
      blob.size <= 0 ||
      blob.size >= file.size
    ) {
      return makeSkippedResult(file);
    }

    const compressedFile = new File(
      [blob],
      replaceExtensionWithWebp(file.name),
      {
        type: "image/webp",
        lastModified: file.lastModified,
      },
    );

    return {
      file: compressedFile,
      originalSize: file.size,
      compressedSize: compressedFile.size,
      skipped: false,
      savedBytes: file.size - compressedFile.size,
    };
  } catch {
    return makeSkippedResult(file);
  } finally {
    bitmap?.close();
  }
}

/**
 * Generates a lightweight <= 768px WebP preview (<= 512KB) in the browser
 * for multimodal AI vision triage without consuming Worker CPU/RAM.
 */
export async function generateMediaPreviewForUpload(
  file: File,
): Promise<File | null> {
  if (file.size <= 0 || isNonCompressibleOrUnsupported(file)) {
    return null;
  }

  if (typeof createImageBitmap !== "function") {
    return null;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    if (width <= 0 || height <= 0) return null;

    const scale = Math.min(1, PREVIEW_MAX_EDGE / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    let blob = await encodeBitmapToWebp(
      bitmap,
      targetWidth,
      targetHeight,
      PREVIEW_WEBP_QUALITY,
    );

    if (blob && blob.type === "image/webp" && blob.size > PREVIEW_MAX_BYTES) {
      blob = await encodeBitmapToWebp(
        bitmap,
        targetWidth,
        targetHeight,
        PREVIEW_FALLBACK_WEBP_QUALITY,
      );
    }

    if (
      !blob ||
      blob.type !== "image/webp" ||
      blob.size <= 0 ||
      blob.size > PREVIEW_MAX_BYTES
    ) {
      return null;
    }

    return new File([blob], replaceExtensionWithWebp(file.name), {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}
