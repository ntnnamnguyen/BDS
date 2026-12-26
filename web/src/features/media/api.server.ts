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
import {
  paginateMockItems,
  withMockFallback,
} from "@/lib/mock-fallback.server";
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

function findMockMediaItem(id: string, notFoundMessage: string): MediaItem {
  const target = [...mockUploadedMedia, ...MOCK_MEDIA_ITEMS].find(
    (item) => item.id === id && !mockDeletedMediaIds.has(item.id),
  );
  if (!target) {
    throw new ApiError(notFoundMessage, {
      status: 404,
      code: "MEDIA_NOT_FOUND",
    });
  }
  return target;
}

function getMockMediaList(query: MediaListQuery): MediaListResponse {
  const filterUnusedOnly = query.usage === "unused";
  const shouldComputeUsage = filterUnusedOnly || query.includeUsage !== false;

  let items = [...mockUploadedMedia, ...MOCK_MEDIA_ITEMS]
    .filter((item) => !mockDeletedMediaIds.has(item.id))
    .map((item) => ({
      ...item,
      usageCount: shouldComputeUsage ? findMockReferences(item).length : 0,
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

  if (filterUnusedOnly) {
    items = items.filter((item) => (item.usageCount ?? 0) === 0);
  }

  return paginateMockItems(items, query.page ?? 1, query.limit ?? 24);
}

export async function getAdminMedia(
  query: MediaListQuery = {},
): Promise<{ response: MediaListResponse; usingMock: boolean }> {
  await requireAdminPermission("media:read");
  const parsedQuery = parseMediaListQuery(query);

  return withMockFallback<{ response: MediaListResponse; usingMock: boolean }>(
    async () => ({
      response: await listMediaItems(parsedQuery),
      usingMock: false,
    }),
    () => ({
      response: getMockMediaList(parsedQuery),
      usingMock: true,
    }),
  );
}

export async function getAdminMediaUsage(
  id: string,
): Promise<MediaUsageSummary> {
  await requireAdminPermission("media:read");

  return withMockFallback(
    () => getMediaUsageSummary(id),
    () => {
      const target = findMockMediaItem(id, "Không tìm thấy tệp media.");
      const references = findMockReferences(target);
      return {
        mediaId: target.id,
        inUse: references.length > 0,
        referenceCount: references.length,
        references,
      };
    },
  );
}

export async function uploadAdminMedia(
  file: File,
  folder?: string,
): Promise<MediaItem> {
  const actor = await requireAdminPermission("media:write");
  const buffer = Buffer.from(await file.arrayBuffer());

  return withMockFallback(
    () =>
      uploadMediaFile(
        {
          originalname: file.name,
          mimetype: file.type,
          size: file.size,
          buffer,
        },
        folder,
        actor,
      ),
    () => {
      const detectedMime = detectMagicMimeType(buffer);
      if (!detectedMime) {
        throw new ApiError(
          "Định dạng hoặc chữ ký tệp không hợp lệ. Chỉ cho phép JPEG, PNG, WEBP, AVIF, GIF, PDF.",
          { status: 400, code: "MEDIA_UNSUPPORTED_TYPE" },
        );
      }

      const targetFolder = folder ? `ho-so-chung-cu/${folder}` : "ho-so-chung-cu";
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
    },
  );
}

export async function deleteAdminMedia(
  id: string,
  options?: { force?: boolean },
): Promise<void> {
  const actor = await requireAdminPermission(
    options?.force ? "media:force_delete" : "media:delete",
  );

  return withMockFallback(
    () => deleteMediaItem(id, { force: options?.force, actor }),
    () => {
      const target = findMockMediaItem(id, "Không tìm thấy tệp media cần xóa.");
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
    },
  );
}

export async function reconcileAdminMedia(id: string): Promise<void> {
  const actor = await requireAdminPermission("media:force_delete");
  await reconcileMediaItem(id, actor);
}
