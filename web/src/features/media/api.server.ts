import "server-only";

import { randomUUID } from "node:crypto";

import {
  mediaItemPayloadSchema,
  mediaListResponseSchema,
  parseMediaListQuery,
  type MediaItem,
  type MediaListQuery,
  type MediaListResponse,
} from "@/features/media/schemas";
import { apiRequest } from "@/lib/api/client.server";
import { decodeApiResponse } from "@/lib/api/decode";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { MOCK_MEDIA_ITEMS } from "@/lib/mocks/media";

const mockUploadedMedia: MediaItem[] = [];
const mockDeletedMediaIds = new Set<string>();

function getMockMediaList(query: MediaListQuery): MediaListResponse {
  let items = [...mockUploadedMedia, ...MOCK_MEDIA_ITEMS].filter(
    (item) => !mockDeletedMediaIds.has(item.id),
  );

  if (query.folder) {
    const folderFilter = query.folder.toLocaleLowerCase("vi");
    items = items.filter((item) =>
      item.folder?.toLocaleLowerCase("vi").includes(folderFilter),
    );
  }

  if (query.search) {
    const search = query.search.toLocaleLowerCase("vi");
    items = items.filter((item) =>
      [item.fileName, item.publicId, item.folder]
        .filter((val): val is string => typeof val === "string")
        .some((val) => val.toLocaleLowerCase("vi").includes(search)),
    );
  }

  const page = query.page ?? 1;
  const limit = query.limit ?? 40;
  const start = (page - 1) * limit;
  const data = items.slice(start, start + limit);

  return {
    data,
    meta: {
      page,
      limit,
      total: items.length,
      totalPages: Math.max(1, Math.ceil(items.length / limit)),
    },
  };
}

function buildMediaQuery(query: MediaListQuery): string {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.folder) params.set("folder", query.folder);
  if (query.search) params.set("search", query.search);

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function decodeMediaList(payload: unknown): MediaListResponse {
  return decodeApiResponse(
    mediaListResponseSchema,
    payload,
    "danh sách thư viện media",
  );
}

function decodeMediaItem(payload: unknown): MediaItem {
  return decodeApiResponse(mediaItemPayloadSchema, payload, "tệp media");
}

export async function getAdminMedia(
  query: MediaListQuery = {},
): Promise<{ response: MediaListResponse; usingMock: boolean }> {
  const parsedQuery = parseMediaListQuery(query);

  try {
    const payload = await apiRequest(
      `/admin/media${buildMediaQuery(parsedQuery)}`,
      {
        admin: true,
        cache: "no-store",
      },
    );
    return {
      response: decodeMediaList(payload),
      usingMock: false,
    };
  } catch (error) {
    if (isApiMockFallbackEnabled()) {
      return {
        response: getMockMediaList(parsedQuery),
        usingMock: true,
      };
    }
    throw error;
  }
}

export async function uploadAdminMedia(
  file: File,
  folder?: string,
): Promise<MediaItem> {
  const backendFormData = new FormData();
  backendFormData.append("file", file, file.name);
  if (folder) {
    backendFormData.append("folder", folder);
  }

  try {
    const payload = await apiRequest("/admin/media/upload", {
      method: "POST",
      admin: true,
      cache: "no-store",
      body: backendFormData,
      timeoutMs: 30_000,
    });
    return decodeMediaItem(payload);
  } catch (error) {
    if (
      isApiMockFallbackEnabled() &&
      error instanceof ApiError &&
      (error.code === "API_UNAVAILABLE" || error.code === "API_TIMEOUT")
    ) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const mimeType = file.type || "image/jpeg";
      const targetFolder = folder ? `hanoi-estate/${folder}` : "hanoi-estate";
      const created: MediaItem = {
        id: randomUUID(),
        publicId: `mock/${targetFolder}/${Date.now().toString(36)}`,
        url: `data:${mimeType};base64,${buffer.toString("base64")}`,
        fileName: file.name,
        folder: targetFolder,
        size: file.size,
        createdAt: new Date().toISOString(),
      };
      mockUploadedMedia.unshift(created);
      return created;
    }

    throw error;
  }
}

export async function deleteAdminMedia(id: string): Promise<void> {
  try {
    await apiRequest(`/admin/media/${encodeURIComponent(id)}`, {
      method: "DELETE",
      admin: true,
      cache: "no-store",
    });
  } catch (error) {
    if (
      isApiMockFallbackEnabled() &&
      error instanceof ApiError &&
      (error.code === "API_UNAVAILABLE" ||
        error.code === "API_TIMEOUT" ||
        error.status === 404)
    ) {
      mockDeletedMediaIds.add(id);
      return;
    }
    throw error;
  }
}

