import "server-only";

import { randomUUID } from "node:crypto";
import { env as workerEnv } from "cloudflare:workers";

import { ApiError } from "@/lib/api/errors";

function normalizeFolder(folder?: string): string {
  const clean = folder
    ?.trim()
    .replace(/[^a-zA-Z0-9/_-]+/g, "-")
    .replace(/^\/+|\/+$/g, "");
  return clean ? `hanoi-estate/${clean}` : "hanoi-estate";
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
  const configuredBase = (
    (workerEnv as unknown as Record<string, unknown>).R2_PUBLIC_BASE_URL ??
    process.env.R2_PUBLIC_BASE_URL
  );
  if (typeof configuredBase === "string" && configuredBase.trim()) {
    return `${configuredBase.trim().replace(/\/+$/, "")}/${objectKey}`;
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
  const key = `${folder}/${randomUUID()}-${input.fileName}`;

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

export async function deleteFromR2(objectKey: string): Promise<void> {
  const bucket = getR2Bucket();
  await bucket.delete(objectKey);
}

export async function getFromR2(objectKey: string): Promise<R2ObjectBody | null> {
  const bucket = getR2Bucket();
  return bucket.get(objectKey);
}
