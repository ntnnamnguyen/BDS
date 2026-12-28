import "server-only";

import { env as workerEnv } from "cloudflare:workers";

import { ApiError } from "@/lib/api/errors";
import { getWorkerEnvString } from "@/server/cloudflare-env";

const PREVIEW_EXTENSION_BY_MIME: Record<string, string> = {
  "image/webp": ".webp",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/avif": ".avif",
};

function getUtcDatePrefix(now: Date = new Date()): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}/${month}`;
}

function normalizeFolder(folder?: string): string {
  const clean = folder
    ?.trim()
    .replace(/[^a-zA-Z0-9/_-]+/g, "-")
    .replace(/^\/+|\/+$/g, "");
  return clean ? `ho-so-chung-cu/${clean}` : "ho-so-chung-cu";
}

function getR2Bucket(): R2Bucket {
  const bucket = workerEnv.MEDIA_BUCKET;
  if (!bucket) {
    throw new ApiError(
      "Cloudflare R2 binding `MEDIA_BUCKET` chưa được cấu hình.",
      { status: 500, code: "R2_BUCKET_MISSING" },
    );
  }
  return bucket;
}

function buildPublicMediaUrl(objectKey: string): string {
  const configuredBase =
    getWorkerEnvString("NEXT_PUBLIC_R2_PUBLIC_BASE_URL") ||
    getWorkerEnvString("R2_PUBLIC_BASE_URL");
  if (configuredBase) {
    return `${configuredBase.replace(/\/+$/, "")}/${objectKey}`;
  }
  return `/api/media/${objectKey}`;
}

export async function uploadToR2(input: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  resourceType: "image" | "raw";
  size: number;
  folder?: string;
}) {
  const bucket = getR2Bucket();
  const folder = normalizeFolder(input.folder);
  const datePrefix = getUtcDatePrefix();
  const key = `ho-so-chung-cu/${datePrefix}/${crypto.randomUUID()}-${input.fileName}`;

  await bucket.put(key, input.buffer, {
    httpMetadata: {
      contentType: input.mimeType,
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: {
      fileName: input.fileName,
      resourceType: input.resourceType,
    },
  });

  return {
    publicId: key,
    url: buildPublicMediaUrl(key),
    fileName: input.fileName,
    folder,
    size: input.size,
    resourceType: input.resourceType,
  };
}

export async function uploadPreviewToR2(input: {
  buffer: Buffer;
  mimeType: string;
}): Promise<{ publicId: string; url: string; size: number }> {
  const bucket = getR2Bucket();
  const datePrefix = getUtcDatePrefix();
  const ext = PREVIEW_EXTENSION_BY_MIME[input.mimeType] ?? ".webp";
  const key = `ho-so-chung-cu/previews/${datePrefix}/${crypto.randomUUID()}-preview${ext}`;

  await bucket.put(key, input.buffer, {
    httpMetadata: {
      contentType: input.mimeType,
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: {
      resourceType: "preview",
    },
  });

  return {
    publicId: key,
    url: buildPublicMediaUrl(key),
    size: input.buffer.length,
  };
}

export async function deleteFromR2(objectKey: string): Promise<void> {
  const bucket = getR2Bucket();
  await bucket.delete(objectKey);
}

export async function getFromR2(objectKey: string): Promise<R2ObjectBody | null> {
  const bucket = getR2Bucket();
  return bucket.get(objectKey);
}
