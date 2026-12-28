import "server-only";

import {
  buildMediaSearchText,
  parseMediaListQuery,
  resolveAssetKindFromFolder,
  resolveLegacyFolderFromAssetKind,
  updateMediaMetadataInputSchema,
  type MediaAssetKind,
  type MediaItem,
  type MediaListQuery,
  type MediaListResponse,
  type MediaScopeInput,
  type MediaUsageReference,
  type MediaUsageSummary,
  type UploadMediaResult,
} from "@/features/media/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import {
  paginateMockItems,
  withMockFallback,
} from "@/lib/mock-fallback.server";
import { MOCK_MEDIA_ITEMS } from "@/lib/mocks/media";
import { MOCK_PROJECTS } from "@/lib/mocks/projects";
import type { ReconcileMediaUsageResult } from "@/server/media/media-links.service";
import {
  batchAssignMediaScope,
  deleteMediaItem,
  getMediaUsageSummary,
  listMediaItems,
  reconcileAllMediaUsage,
  reconcileMediaItem,
  updateMediaMetadata,
  uploadMediaFile,
} from "@/server/media/media.service";
import { detectMagicMimeType } from "@/server/media/media-validation";

export interface UploadAdminMediaOptions {
  folder?: string;
  assetKind?: MediaAssetKind;
  title?: string | null;
  altText?: string | null;
  caption?: string | null;
  capturedAt?: string | null;
  sourceCredit?: string | null;
  scopes?: readonly MediaScopeInput[];
  previewFile?: File | null;
}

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
        entityType: "PROJECT",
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
  const filterUsage = query.usage === "unused" || query.usage === "used";
  const shouldComputeUsage = filterUsage || query.includeUsage !== false;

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

  if (query.assetKind) {
    items = items.filter((item) => item.assetKind === query.assetKind);
  }

  if (query.aiStatus) {
    items = items.filter((item) => item.aiStatus === query.aiStatus);
  }

  if (query.unscoped === true) {
    items = items.filter((item) => (item.scopes?.length ?? 0) === 0);
  } else if (query.entityType && query.entityId) {
    items = items.filter((item) =>
      (item.scopes ?? []).some(
        (scope) =>
          scope.entityType === query.entityType &&
          scope.entityId === query.entityId,
      ),
    );
  } else if (query.entityType) {
    items = items.filter((item) =>
      (item.scopes ?? []).some(
        (scope) => scope.entityType === query.entityType,
      ),
    );
  }

  if (query.search) {
    const search = query.search.toLocaleLowerCase("vi");
    items = items.filter((item) =>
      buildMediaSearchText({
        fileName: item.fileName,
        publicId: item.publicId,
        folder: item.folder,
        title: item.title,
        altText: item.altText,
        caption: item.caption,
        aiSummary: item.aiSummary,
        aiTags: item.aiTags,
      }).includes(search),
    );
  }

  if (query.usage === "unused") {
    items = items.filter((item) => (item.usageCount ?? 0) === 0);
  } else if (query.usage === "used") {
    items = items.filter((item) => (item.usageCount ?? 0) > 0);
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
  folderOrOptions?: string | UploadAdminMediaOptions,
): Promise<UploadMediaResult> {
  const actor = await requireAdminPermission("media:write");
  const options: UploadAdminMediaOptions =
    typeof folderOrOptions === "string"
      ? { folder: folderOrOptions }
      : (folderOrOptions ?? {});
  const buffer = Buffer.from(await file.arrayBuffer());
  const previewBuffer =
    options.previewFile && options.previewFile.size > 0
      ? Buffer.from(await options.previewFile.arrayBuffer())
      : undefined;

  return withMockFallback(
    () =>
      uploadMediaFile(
        {
          originalname: file.name,
          mimetype: file.type,
          size: file.size,
          buffer,
        },
        {
          folder: options.folder,
          assetKind: options.assetKind,
          title: options.title,
          altText: options.altText,
          caption: options.caption,
          capturedAt: options.capturedAt,
          sourceCredit: options.sourceCredit,
          scopes: options.scopes,
          ...(options.previewFile && previewBuffer
            ? {
                previewFile: {
                  originalname: options.previewFile.name,
                  mimetype: options.previewFile.type,
                  size: options.previewFile.size,
                  buffer: previewBuffer,
                },
              }
            : {}),
        },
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

      const resolvedAssetKind: MediaAssetKind =
        options.assetKind ??
        (detectedMime === "application/pdf"
          ? "SALES_DOC"
          : resolveAssetKindFromFolder(options.folder));
      const folderName =
        options.folder?.trim() || resolveLegacyFolderFromAssetKind(resolvedAssetKind);
      const targetFolder = `ho-so-chung-cu/${folderName}`;
      const created: MediaItem = {
        id: crypto.randomUUID(),
        publicId: `mock/${targetFolder}/${Date.now().toString(36)}`,
        url: `data:${detectedMime};base64,${buffer.toString("base64")}`,
        fileName: file.name,
        folder: targetFolder,
        size: file.size,
        mimeType: detectedMime,
        resourceType: detectedMime === "application/pdf" ? "raw" : "image",
        assetKind: resolvedAssetKind,
        title: options.title?.trim() || null,
        altText: options.altText?.trim() || null,
        caption: options.caption?.trim() || null,
        aiTags: [],
        aiStatus:
          detectedMime === "application/pdf"
            ? "SKIPPED"
            : options.title?.trim() && options.altText?.trim()
              ? "VERIFIED"
              : "PENDING",
        capturedAt: options.capturedAt?.trim() || null,
        sourceCredit: options.sourceCredit?.trim() || null,
        scopes: (options.scopes ?? []).map((scope) => ({
          entityType: scope.entityType,
          entityId: scope.entityId,
        })),
        status: "ACTIVE",
        usageCount: 0,
        createdAt: new Date().toISOString(),
      };
      mockUploadedMedia.unshift(created);
      return { media: created, deduplicated: false };
    },
  );
}

export async function updateAdminMediaMetadata(
  id: string,
  payload: unknown,
): Promise<MediaItem> {
  const actor = await requireAdminPermission("media:write");
  const parsed = updateMediaMetadataInputSchema.parse(payload);

  return withMockFallback(
    () => updateMediaMetadata(id, parsed, actor),
    () => {
      const target = findMockMediaItem(id, "Không tìm thấy tệp media.");
      if (parsed.assetKind !== undefined) target.assetKind = parsed.assetKind;
      if (parsed.title !== undefined) target.title = parsed.title;
      if (parsed.altText !== undefined) target.altText = parsed.altText;
      if (parsed.caption !== undefined) target.caption = parsed.caption;
      if (parsed.aiSummary !== undefined) target.aiSummary = parsed.aiSummary;
      if (parsed.aiTags !== undefined) target.aiTags = parsed.aiTags;
      if (parsed.aiStatus !== undefined) target.aiStatus = parsed.aiStatus;
      if (parsed.capturedAt !== undefined) target.capturedAt = parsed.capturedAt;
      if (parsed.sourceCredit !== undefined) {
        target.sourceCredit = parsed.sourceCredit;
      }
      return target;
    },
  );
}

export async function batchAssignAdminMediaScope(
  mediaIds: readonly string[],
  scope: MediaScopeInput,
): Promise<{ updatedCount: number }> {
  const actor = await requireAdminPermission("media:write");
  return batchAssignMediaScope(mediaIds, scope, actor);
}

export async function reconcileAllAdminMediaUsage(): Promise<ReconcileMediaUsageResult> {
  const actor = await requireAdminPermission("media:write");
  return reconcileAllMediaUsage(actor);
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
