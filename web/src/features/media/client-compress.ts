import { isSvgFile } from "@/features/media/utils";

const FLOOR_PLAN_FOLDER = "floor-plans";
const FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES = 2.5 * 1024 * 1024;
const FLOOR_PLAN_MAX_EDGE = 3600;
const FLOOR_PLAN_WEBP_QUALITY = 0.94;
const DEFAULT_MAX_EDGE = 2400;
const DEFAULT_WEBP_QUALITY = 0.88;

export const CLIENT_COMPRESS_CONFIG = {
  defaultMaxEdge: DEFAULT_MAX_EDGE,
  defaultWebpQuality: DEFAULT_WEBP_QUALITY,
  floorPlanMaxEdge: FLOOR_PLAN_MAX_EDGE,
  floorPlanWebpQuality: FLOOR_PLAN_WEBP_QUALITY,
  floorPlanPngKeepLimitBytes: FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES,
} as const;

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
  folder?: string,
  options?: ClientCompressOptions,
): Promise<ClientCompressResult> {
  if (file.size <= 0 || options?.preserveOriginal) {
    return makeSkippedResult(file);
  }

  const mime = (file.type ?? "").trim().toLowerCase();
  const name = (file.name ?? "").trim().toLowerCase();

  if (
    mime === "application/pdf" ||
    name.endsWith(".pdf") ||
    mime === "image/gif" ||
    name.endsWith(".gif") ||
    isSvgFile(file)
  ) {
    return makeSkippedResult(file);
  }

  if (mime && !mime.startsWith("image/")) {
    return makeSkippedResult(file);
  }

  const isFloorPlan = folder?.trim().toLowerCase() === FLOOR_PLAN_FOLDER;
  const isPng = mime === "image/png" || name.endsWith(".png");

  if (isFloorPlan && isPng && file.size <= FLOOR_PLAN_PNG_KEEP_LIMIT_BYTES) {
    return makeSkippedResult(file);
  }

  if (typeof createImageBitmap !== "function") {
    return makeSkippedResult(file);
  }

  const maxEdge = isFloorPlan ? FLOOR_PLAN_MAX_EDGE : DEFAULT_MAX_EDGE;
  const quality = isFloorPlan ? FLOOR_PLAN_WEBP_QUALITY : DEFAULT_WEBP_QUALITY;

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
