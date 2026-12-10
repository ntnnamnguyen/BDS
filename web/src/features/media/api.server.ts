import "server-only";

import { randomUUID } from "node:crypto";

import {
  parseMediaListQuery,
  type MediaItem,
  type MediaListQuery,
  type MediaListResponse,
  type MediaUsageReference,
  type MediaUsageSummary,
} from "@/features/media/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { MOCK_MEDIA_ITEMS } from "@/lib/mocks/media";
import { MOCK_PROJECTS } from "@/lib/mocks/projects";
import {
  deleteMediaItem,
  getMediaUsageSummary,
  listMediaItems,
  reconcileMediaItem,
  uploadMediaFile,
} from "@/server/media/media.service";
import { detectMagicMimeType } from "@/server/media/media-validation";

const mockUploadedMedia: MediaItem[] = [];
const mockDeletedMediaIds = new Set<string>();

function findMockReferences(item: MediaItem): MediaUsageReference[] {
  const refs: MediaUsageReference[] = [];
  for (const project of MOCK_PROJECTS) {
    const locations: string[] = [];
    if (project.thumbnailUrl === item.url) locations.push("thumbnailUrl");
    const serializedBlocks = JSON.stringify(project.page?.blocks ?? []);
    if (
      serializedBlocks.includes(item.url) ||
      serializedBlocks.includes(item.publicId)
    ) {
      locations.push("blocks");
    }
    if (locations.length > 0) {
      refs.push({
        projectId: project.id,
        projectName: project.name,
        projectSlug: project.slug,
        publicationStatus: project.publicationStatus,
        locations,
      });
    }
  }
  return refs;
}

function getMockMediaList(query: MediaListQuery): MediaListResponse {
  let items = [...mockUploadedMedia, ...MOCK_MEDIA_ITEMS]
    .filter((item) => !mockDeletedMediaIds.has(item.id))
    .map((item) => ({
      ...item,
      usageCount: findMockReferences(item).length,
    }));

  if (query.status) {
    items = items.filter((item) => item.status === query.status);
  }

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
  const limit = query.limit ?? 24;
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

export async function getAdminMedia(
  query: MediaListQuery = {},
): Promise<{ response: MediaListResponse; usingMock: boolean }> {
  await requireAdminPermission("media:read");
  const parsedQuery = parseMediaListQuery(query);

  try {
    const response = await listMediaItems(parsedQuery);
    return { response, usingMock: false };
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

export async function getAdminMediaUsage(
  id: string,
): Promise<MediaUsageSummary> {
  await requireAdminPermission("media:read");

  try {
    return await getMediaUsageSummary(id);
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) throw error;
    if (isApiMockFallbackEnabled()) {
      const target = [...mockUploadedMedia, ...MOCK_MEDIA_ITEMS].find(
        (item) => item.id === id && !mockDeletedMediaIds.has(item.id),
      );
      if (!target) {
        throw new ApiError("Không tìm thấy tệp media.", {
          status: 404,
          code: "MEDIA_NOT_FOUND",
        });
      }
      const references = findMockReferences(target);
      return {
        mediaId: target.id,
        inUse: references.length > 0,
        referenceCount: references.length,
        references,
      };
    }
    throw error;
  }
}

export async function uploadAdminMedia(
  file: File,
  folder?: string,
): Promise<MediaItem> {
  const actor = await requireAdminPermission("media:write");
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    return await uploadMediaFile(
      {
        originalname: file.name,
        mimetype: file.type,
        size: file.size,
        buffer,
      },
      folder,
      actor,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) throw error;
    if (isApiMockFallbackEnabled()) {
      const detectedMime = detectMagicMimeType(buffer);
      if (!detectedMime) {
        throw new ApiError(
          "Định dạng hoặc chữ ký tệp không hợp lệ. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF, PDF.",
          { status: 400, code: "MEDIA_UNSUPPORTED_TYPE" },
        );
      }

      const targetFolder = folder ? `hanoi-estate/${folder}` : "hanoi-estate";
      const created: MediaItem = {
        id: randomUUID(),
        publicId: `mock/${targetFolder}/${Date.now().toString(36)}`,
        url: `data:${detectedMime};base64,${buffer.toString("base64")}`,
        fileName: file.name,
        folder: targetFolder,
        size: file.size,
        mimeType: detectedMime,
        resourceType: detectedMime === "application/pdf" ? "raw" : "image",
        status: "ACTIVE",
        usageCount: 0,
        createdAt: new Date().toISOString(),
      };
      mockUploadedMedia.unshift(created);
      return created;
    }

    throw error;
  }
}

export async function deleteAdminMedia(
  id: string,
  options?: { force?: boolean },
): Promise<void> {
  const actor = await requireAdminPermission(
    options?.force ? "media:force_delete" : "media:delete",
  );

  try {
    await deleteMediaItem(id, { force: options?.force, actor });
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) throw error;
    if (isApiMockFallbackEnabled()) {
      const target = [...mockUploadedMedia, ...MOCK_MEDIA_ITEMS].find(
        (item) => item.id === id && !mockDeletedMediaIds.has(item.id),
      );
      if (!target) {
        throw new ApiError("Không tìm thấy tệp media cần xóa.", {
          status: 404,
          code: "MEDIA_NOT_FOUND",
        });
      }
      const references = findMockReferences(target);
      if (references.length > 0 && !options?.force) {
        throw new ApiError(
          `Tệp media đang được sử dụng trong ${references.length} nội dung.`,
          {
            status: 409,
            code: "MEDIA_IN_USE",
            details: { references },
          },
        );
      }
      mockDeletedMediaIds.add(id);
      return;
    }
    throw error;
  }
}

export async function reconcileAdminMedia(id: string): Promise<void> {
  const actor = await requireAdminPermission("media:force_delete");
  await reconcileMediaItem(id, actor);
}
