import "server-only";

import {
  buildMediaSearchText,
  computeMediaAspectRatio,
  mediaItemSchema,
  resolveAssetKindFromFolder,
  resolveLegacyFolderFromAssetKind,
  updateMediaMetadataInputSchema,
  type MediaAssetKind,
  type MediaItem,
  type MediaListQuery,
  type MediaListResponse,
  type MediaScopeInput,
  type MediaScopeLink,
  type MediaUsageReference,
  type MediaUsageSummary,
  type UploadMediaResult,
} from "@/features/media/schemas";
import {
  MediaAiStatus,
  MediaLinkRole,
  MediaStatus,
  type Prisma,
} from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
import {
  addMediaScopeLinks,
  reconcileAllMediaUsageLinks,
  removeMediaScopeLinks,
  replaceMediaScopeLinks,
  resolveEntityLabelsMap,
  validateMediaScopes,
  type ReconcileMediaUsageResult,
} from "@/server/media/media-links.service";
import {
  computeSha256Hex,
  validateMediaPreviewUpload,
  validateMediaUpload,
  type RawMediaUploadInput,
} from "@/server/media/media-validation";
import {
  deleteFromR2,
  getFromR2,
  uploadPreviewToR2,
  uploadToR2,
} from "@/server/media/r2-storage";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

export const MAX_MCP_FALLBACK_IMAGE_BYTES = 786_432; // 768 KB

const ALLOWED_MCP_RASTER_MIME_TYPES = new Set<string>([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export interface UploadMediaOptions {
  folder?: string;
  assetKind?: MediaAssetKind;
  title?: string | null;
  altText?: string | null;
  caption?: string | null;
  capturedAt?: string | null;
  sourceCredit?: string | null;
  scopes?: readonly MediaScopeInput[];
  previewFile?: RawMediaUploadInput;
  allowAutoVerify?: boolean;
}

export interface InspectMediaForMcpResult {
  metadata: Record<string, unknown>;
  previewAvailable: boolean;
  reason?: string;
  image?: {
    data: string;
    mimeType: string;
  };
}

interface MediaRowLike {
  id: string;
  publicId: string;
  url: string;
  fileName: string | null;
  folder: string | null;
  size: number | null;
  mimeType: string | null;
  resourceType: string | null;
  width: number | null;
  height: number | null;
  pageCount: number | null;
  assetKind: string;
  title: string | null;
  altText: string | null;
  caption: string | null;
  aiSummary: string | null;
  aiTags: unknown;
  searchText: string | null;
  aiStatus: string;
  capturedAt: string | null;
  sourceCredit: string | null;
  sha256: string | null;
  previewPublicId: string | null;
  status: MediaStatus;
  deleteError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseAiTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function normalizeUploadOptions(
  folderOrOptions?: string | UploadMediaOptions,
): UploadMediaOptions {
  if (typeof folderOrOptions === "string") {
    return { folder: folderOrOptions };
  }
  return folderOrOptions ?? {};
}

async function requireMediaById(prisma: PrismaClientInstance, id: string) {
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) {
    throw new ApiError("Không tìm thấy tệp media.", {
      status: 404,
      code: "MEDIA_NOT_FOUND",
    });
  }
  return media;
}

async function recordR2DeleteReconciliation(
  prisma: PrismaClientInstance,
  input: {
    mediaId: string | null;
    publicId: string;
    resourceType: "image" | "raw";
    lastError: string;
  },
): Promise<void> {
  await prisma.mediaReconciliation
    .create({
      data: {
        mediaId: input.mediaId,
        publicId: input.publicId,
        resourceType: input.resourceType,
        action: "DELETE",
        status: "PENDING",
        attempts: 1,
        lastError: input.lastError,
      },
    })
    .catch((reconcileError: unknown) => {
      console.error(
        `Failed to record media reconciliation for ${input.publicId}:`,
        reconcileError instanceof Error
          ? reconcileError.stack || reconcileError.message
          : String(reconcileError),
      );
    });
}

async function cleanupUploadedR2Object(
  prisma: PrismaClientInstance,
  input: {
    publicId: string;
    resourceType: "image" | "raw";
    contextError: unknown;
  },
): Promise<void> {
  try {
    await deleteFromR2(input.publicId);
  } catch (cleanupError: unknown) {
    await recordR2DeleteReconciliation(prisma, {
      mediaId: null,
      publicId: input.publicId,
      resourceType: input.resourceType,
      lastError: `Upload/DB error: ${input.contextError instanceof Error ? input.contextError.message : "unknown"}; R2 cleanup error: ${cleanupError instanceof Error ? cleanupError.message : "unknown"}`,
    });
  }
}

function serializeMediaItem(
  row: MediaRowLike,
  opts?: { usageCount?: number; scopes?: MediaScopeLink[] },
): MediaItem {
  return mediaItemSchema.parse({
    id: row.id,
    publicId: row.publicId,
    url: row.url,
    fileName: row.fileName,
    folder: row.folder,
    size: row.size,
    mimeType: row.mimeType,
    resourceType: row.resourceType,
    width: row.width,
    height: row.height,
    pageCount: row.pageCount,
    assetKind: row.assetKind,
    title: row.title,
    altText: row.altText,
    caption: row.caption,
    aiSummary: row.aiSummary,
    aiTags: parseAiTags(row.aiTags),
    aiStatus: row.aiStatus,
    capturedAt: row.capturedAt,
    sourceCredit: row.sourceCredit,
    sha256: row.sha256,
    previewPublicId: row.previewPublicId,
    aspectRatio: computeMediaAspectRatio(row.width, row.height),
    scopes: opts?.scopes ?? [],
    status: row.status,
    deleteError: row.deleteError,
    usageCount: opts?.usageCount ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

async function loadScopesMapByMediaIds(
  prisma: PrismaClientInstance,
  mediaIds: readonly string[],
): Promise<Map<string, MediaScopeLink[]>> {
  const map = new Map<string, MediaScopeLink[]>();
  if (mediaIds.length === 0) return map;

  const scopeLinks = await prisma.mediaLink.findMany({
    where: {
      mediaId: { in: Array.from(mediaIds) },
      linkRole: MediaLinkRole.SCOPE,
    },
    select: {
      mediaId: true,
      entityType: true,
      entityId: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (scopeLinks.length === 0) return map;

  const labels = await resolveEntityLabelsMap(prisma, scopeLinks);
  for (const link of scopeLinks) {
    const resolved = labels.get(`${link.entityType}:${link.entityId}`);
    const list = map.get(link.mediaId) ?? [];
    list.push({
      entityType: link.entityType,
      entityId: link.entityId,
      ...(resolved ? { label: resolved.label, slug: resolved.slug } : {}),
    });
    map.set(link.mediaId, list);
  }

  return map;
}

async function loadUsageCountMapByMediaIds(
  prisma: PrismaClientInstance,
  mediaIds: readonly string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (mediaIds.length === 0) return counts;

  const usageLinks = await prisma.mediaLink.findMany({
    where: {
      mediaId: { in: Array.from(mediaIds) },
      linkRole: MediaLinkRole.USAGE,
    },
    select: {
      mediaId: true,
      entityType: true,
      entityId: true,
    },
  });

  const seenByMediaId = new Map<string, Set<string>>();
  for (const link of usageLinks) {
    const entityKey = `${link.entityType}:${link.entityId}`;
    const set = seenByMediaId.get(link.mediaId) ?? new Set<string>();
    set.add(entityKey);
    seenByMediaId.set(link.mediaId, set);
  }

  for (const [mediaId, set] of seenByMediaId.entries()) {
    counts.set(mediaId, set.size);
  }

  return counts;
}

function buildMediaListWhere(query: MediaListQuery): Prisma.MediaWhereInput {
  const andFilters: Prisma.MediaWhereInput[] = [];
  const folderFilter = query.folder?.trim();
  const searchFilter = query.search?.trim();

  if (folderFilter) {
    andFilters.push({ folder: { contains: folderFilter } });
  }

  if (query.assetKind) {
    andFilters.push({ assetKind: query.assetKind });
  }

  if (query.aiStatus) {
    andFilters.push({ aiStatus: query.aiStatus });
  }

  if (query.unscoped === true) {
    andFilters.push({
      links: { none: { linkRole: MediaLinkRole.SCOPE } },
    });
  } else if (query.entityType && query.entityId) {
    andFilters.push({
      links: {
        some: {
          entityType: query.entityType,
          entityId: query.entityId,
          linkRole: MediaLinkRole.SCOPE,
        },
      },
    });
  } else if (query.entityType) {
    andFilters.push({
      links: {
        some: {
          entityType: query.entityType,
          linkRole: MediaLinkRole.SCOPE,
        },
      },
    });
  }

  if (query.usage === "unused") {
    andFilters.push({
      links: { none: { linkRole: MediaLinkRole.USAGE } },
    });
  } else if (query.usage === "used") {
    andFilters.push({
      links: { some: { linkRole: MediaLinkRole.USAGE } },
    });
  }

  if (searchFilter) {
    const normalizedSearch = searchFilter.toLocaleLowerCase("vi");
    andFilters.push({
      OR: [
        { searchText: { contains: normalizedSearch } },
        { fileName: { contains: searchFilter } },
        { publicId: { contains: searchFilter } },
        { folder: { contains: searchFilter } },
      ],
    });
  }

  return {
    ...(query.status ? { status: query.status } : {}),
    ...(andFilters.length > 0 ? { AND: andFilters } : {}),
  };
}

export async function listMediaItems(
  query: MediaListQuery = {},
): Promise<MediaListResponse> {
  const prisma = getPrisma();
  const page = query.page ?? 1;
  const limit = query.limit ?? 24;
  const where = buildMediaListWhere(query);
  const shouldLoadUsage = query.includeUsage !== false;

  const [total, rows] = await Promise.all([
    prisma.media.count({ where }),
    prisma.media.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  const mediaIds = rows.map((row) => row.id);
  const scopesMap =
    mediaIds.length > 0
      ? await loadScopesMapByMediaIds(prisma, mediaIds)
      : new Map<string, MediaScopeLink[]>();
  const usageCountMap =
    shouldLoadUsage && mediaIds.length > 0
      ? await loadUsageCountMapByMediaIds(prisma, mediaIds)
      : new Map<string, number>();

  const data = rows.map((item) =>
    serializeMediaItem(item, {
      usageCount: usageCountMap.get(item.id) ?? 0,
      scopes: scopesMap.get(item.id) ?? [],
    }),
  );

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function uploadMediaFile(
  file: RawMediaUploadInput,
  folderOrOptions?: string | UploadMediaOptions,
  actor?: AdminActorProfile,
): Promise<UploadMediaResult> {
  const prisma = getPrisma();
  const options = normalizeUploadOptions(folderOrOptions);
  const validated = validateMediaUpload(file);
  const validatedPreview = options.previewFile
    ? validateMediaPreviewUpload(options.previewFile)
    : null;
  const validatedScopes =
    options.scopes && options.scopes.length > 0
      ? await validateMediaScopes(prisma, options.scopes)
      : [];

  const sha256 = await computeSha256Hex(validated.buffer);

  const existing = await prisma.media.findFirst({
    where: {
      sha256,
      mimeType: validated.mimeType,
      status: MediaStatus.ACTIVE,
    },
  });

  if (existing) {
    const addedScopes =
      validatedScopes.length > 0
        ? await addMediaScopeLinks(prisma, existing.id, validatedScopes)
        : 0;

    let backfilledPreviewKey: string | null = existing.previewPublicId;
    if (!existing.previewPublicId && validatedPreview) {
      const uploadedPreview = await uploadPreviewToR2({
        buffer: validatedPreview.buffer,
        mimeType: validatedPreview.mimeType,
      });
      try {
        await prisma.media.update({
          where: { id: existing.id },
          data: { previewPublicId: uploadedPreview.publicId },
        });
        backfilledPreviewKey = uploadedPreview.publicId;
      } catch (dbError: unknown) {
        await cleanupUploadedR2Object(prisma, {
          publicId: uploadedPreview.publicId,
          resourceType: "image",
          contextError: dbError,
        });
        throw dbError;
      }
    }

    const [scopesMap, usageCountMap] = await Promise.all([
      loadScopesMapByMediaIds(prisma, [existing.id]),
      loadUsageCountMapByMediaIds(prisma, [existing.id]),
    ]);

    await recordAudit({
      actor,
      action: "MEDIA_UPLOAD_DEDUPLICATED",
      entityType: "media",
      entityId: existing.id,
      afterState: {
        sha256,
        addedScopes,
        previewBackfilled:
          !existing.previewPublicId && Boolean(backfilledPreviewKey),
      },
    });

    return {
      media: serializeMediaItem(
        { ...existing, previewPublicId: backfilledPreviewKey },
        {
          scopes: scopesMap.get(existing.id) ?? [],
          usageCount: usageCountMap.get(existing.id) ?? 0,
        },
      ),
      deduplicated: true,
    };
  }

  const assetKind: MediaAssetKind =
    options.assetKind ??
    (validated.resourceType === "raw"
      ? "SALES_DOC"
      : resolveAssetKindFromFolder(options.folder));
  const targetFolder = options.folder?.trim() || resolveLegacyFolderFromAssetKind(assetKind);
  const title = normalizeOptionalText(options.title);
  const altText = normalizeOptionalText(options.altText);
  const caption = normalizeOptionalText(options.caption);
  const capturedAt = normalizeOptionalText(options.capturedAt);
  const sourceCredit = normalizeOptionalText(options.sourceCredit);
  const aiStatus: MediaAiStatus =
    validated.resourceType === "raw"
      ? MediaAiStatus.SKIPPED
      : title && altText
        ? options.allowAutoVerify === false
          ? MediaAiStatus.ANALYZED
          : MediaAiStatus.VERIFIED
        : MediaAiStatus.PENDING;

  const uploaded = await uploadToR2({
    buffer: validated.buffer,
    fileName: validated.fileName,
    mimeType: validated.mimeType,
    resourceType: validated.resourceType,
    size: validated.size,
    folder: targetFolder,
  });

  let uploadedPreview: { publicId: string; url: string; size: number } | null =
    null;
  if (validatedPreview) {
    try {
      uploadedPreview = await uploadPreviewToR2({
        buffer: validatedPreview.buffer,
        mimeType: validatedPreview.mimeType,
      });
    } catch (previewError: unknown) {
      await cleanupUploadedR2Object(prisma, {
        publicId: uploaded.publicId,
        resourceType: uploaded.resourceType,
        contextError: previewError,
      });
      throw previewError;
    }
  }

  const searchText = buildMediaSearchText({
    fileName: uploaded.fileName,
    publicId: uploaded.publicId,
    folder: uploaded.folder,
    title,
    altText,
    caption,
    aiSummary: null,
    aiTags: [],
  });

  let created: MediaRowLike;
  try {
    created = await prisma.media.create({
      data: {
        publicId: uploaded.publicId,
        url: uploaded.url,
        fileName: uploaded.fileName,
        folder: uploaded.folder,
        size: uploaded.size,
        mimeType: validated.mimeType,
        resourceType: uploaded.resourceType,
        width: validated.width,
        height: validated.height,
        pageCount: validated.pageCount,
        assetKind,
        title,
        altText,
        caption,
        aiTags: [],
        searchText,
        aiStatus,
        capturedAt,
        sourceCredit,
        sha256,
        previewPublicId: uploadedPreview?.publicId ?? null,
        status: MediaStatus.ACTIVE,
      },
    });
  } catch (dbError: unknown) {
    await cleanupUploadedR2Object(prisma, {
      publicId: uploaded.publicId,
      resourceType: uploaded.resourceType,
      contextError: dbError,
    });
    if (uploadedPreview) {
      await cleanupUploadedR2Object(prisma, {
        publicId: uploadedPreview.publicId,
        resourceType: "image",
        contextError: dbError,
      });
    }
    throw dbError;
  }

  // Secondary steps run outside the R2-cleanup catch so an ACTIVE D1 row is never left pointing to deleted R2 objects.
  if (validatedScopes.length > 0) {
    await addMediaScopeLinks(prisma, created.id, validatedScopes);
  }

  const scopesMap = await loadScopesMapByMediaIds(prisma, [created.id]);

  await recordAudit({
    actor,
    action: "MEDIA_UPLOADED",
    entityType: "media",
    entityId: created.id,
    afterState: {
      publicId: created.publicId,
      previewPublicId: created.previewPublicId,
      assetKind: created.assetKind,
      mimeType: created.mimeType,
      size: created.size,
      sha256: created.sha256,
    },
  });

  return {
    media: serializeMediaItem(created, {
      usageCount: 0,
      scopes: scopesMap.get(created.id) ?? [],
    }),
    deduplicated: false,
  };
}

export async function getMediaUsageSummary(
  id: string,
): Promise<MediaUsageSummary> {
  const prisma = getPrisma();
  const media = await requireMediaById(prisma, id);

  const usageLinks = await prisma.mediaLink.findMany({
    where: {
      mediaId: media.id,
      linkRole: MediaLinkRole.USAGE,
    },
    select: {
      entityType: true,
      entityId: true,
      slot: true,
    },
    orderBy: [{ entityType: "asc" }, { slot: "asc" }],
  });

  if (usageLinks.length === 0) {
    return {
      mediaId: media.id,
      inUse: false,
      referenceCount: 0,
      references: [],
    };
  }

  const labels = await resolveEntityLabelsMap(prisma, usageLinks);
  const grouped = new Map<
    string,
    { entityType: "PROJECT" | "ARTICLE"; entityId: string; locations: string[] }
  >();

  for (const link of usageLinks) {
    if (link.entityType !== "PROJECT" && link.entityType !== "ARTICLE") {
      continue;
    }
    const key = `${link.entityType}:${link.entityId}`;
    const entry = grouped.get(key) ?? {
      entityType: link.entityType,
      entityId: link.entityId,
      locations: [],
    };
    const slotLabel = link.slot.trim() || "reference";
    if (!entry.locations.includes(slotLabel)) {
      entry.locations.push(slotLabel);
    }
    grouped.set(key, entry);
  }

  const references: MediaUsageReference[] = [];
  for (const [key, entry] of grouped.entries()) {
    const resolved = labels.get(key);
    references.push({
      projectId: entry.entityId,
      projectName: resolved?.label ?? entry.entityId,
      projectSlug: resolved?.slug ?? "",
      publicationStatus: resolved?.publicationStatus ?? "UNKNOWN",
      locations: entry.locations,
      entityType: entry.entityType,
    });
  }

  return {
    mediaId: media.id,
    inUse: references.length > 0,
    referenceCount: references.length,
    references,
  };
}

async function executeTwoPhaseDelete(media: {
  id: string;
  publicId: string;
  previewPublicId: string | null;
  resourceType: string | null;
  mimeType: string | null;
}) {
  const prisma = getPrisma();
  const resourceType =
    media.resourceType === "raw" || media.mimeType === "application/pdf"
      ? "raw"
      : "image";

  await prisma.media.update({
    where: { id: media.id },
    data: { status: MediaStatus.DELETING, deleteError: null },
  });

  try {
    await deleteFromR2(media.publicId);
  } catch (storageError) {
    const errorMessage =
      storageError instanceof Error
        ? storageError.message
        : "Không thể xóa đối tượng trên Cloudflare R2.";

    await prisma.media.update({
      where: { id: media.id },
      data: {
        status: MediaStatus.DELETE_FAILED,
        deleteError: errorMessage,
      },
    });

    await recordR2DeleteReconciliation(prisma, {
      mediaId: media.id,
      publicId: media.publicId,
      resourceType,
      lastError: errorMessage,
    });

    throw new ApiError(errorMessage, {
      status: 502,
      code: "MEDIA_STORAGE_DELETE_FAILED",
    });
  }

  // Best-effort cleanup for preview object so primary deletion never gets stuck in DELETE_FAILED.
  if (media.previewPublicId) {
    try {
      await deleteFromR2(media.previewPublicId);
    } catch (previewError: unknown) {
      const errorMessage =
        previewError instanceof Error
          ? previewError.message
          : "Không thể xóa ảnh preview trên Cloudflare R2.";
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "media_preview_delete_failed",
          mediaId: media.id,
          previewPublicId: media.previewPublicId,
          message: errorMessage,
        }),
      );
      await recordR2DeleteReconciliation(prisma, {
        mediaId: null,
        publicId: media.previewPublicId,
        resourceType: "image",
        lastError: errorMessage,
      });
    }
  }

  await prisma.media.delete({ where: { id: media.id } });
  await prisma.mediaReconciliation.updateMany({
    where: {
      publicId: media.publicId,
      status: { in: ["PENDING", "FAILED"] },
    },
    data: {
      status: "RESOLVED",
      resolvedAt: new Date(),
    },
  });
}

export async function deleteMediaItem(
  id: string,
  options?: { force?: boolean; actor?: AdminActorProfile },
): Promise<void> {
  const prisma = getPrisma();
  const media = await requireMediaById(prisma, id);

  if (media.status === MediaStatus.DELETING) {
    throw new ApiError("Tệp media đang trong quá trình xóa.", {
      status: 409,
      code: "MEDIA_DELETE_IN_PROGRESS",
    });
  }

  // Only USAGE links block deletion; SCOPE links are purely organizational.
  const usage = await getMediaUsageSummary(id);

  if (usage.inUse && !options?.force) {
    throw new ApiError(
      `Tệp media đang được sử dụng trong ${usage.referenceCount} nội dung.`,
      {
        status: 409,
        code: "MEDIA_IN_USE",
        details: { references: usage.references },
      },
    );
  }

  await executeTwoPhaseDelete(media);
  await recordAudit({
    actor: options?.actor,
    action:
      options?.force && usage.inUse
        ? "MEDIA_FORCE_DELETED"
        : "MEDIA_DELETED",
    entityType: "media",
    entityId: id,
    beforeState: {
      publicId: media.publicId,
      previewPublicId: media.previewPublicId,
      referenceCount: usage.referenceCount,
    },
  });
}

export async function reconcileMediaItem(
  id: string,
  actor?: AdminActorProfile,
): Promise<{ resolved: true; mediaId: string }> {
  const prisma = getPrisma();
  const media = await requireMediaById(prisma, id);

  if (media.status !== MediaStatus.DELETE_FAILED) {
    throw new ApiError("Tệp media không ở trạng thái lỗi xóa (DELETE_FAILED).", {
      status: 409,
      code: "MEDIA_RECONCILE_NOT_REQUIRED",
    });
  }

  await executeTwoPhaseDelete(media);
  await recordAudit({
    actor,
    action: "MEDIA_RECONCILED",
    entityType: "media",
    entityId: id,
  });
  return { resolved: true, mediaId: id };
}

export async function updateMediaMetadata(
  id: string,
  rawInput: unknown,
  actor?: AdminActorProfile,
): Promise<MediaItem> {
  const prisma = getPrisma();
  const input = updateMediaMetadataInputSchema.parse(rawInput);
  const existing = await requireMediaById(prisma, id);

  if (input.replaceScopes !== undefined) {
    const validated = await validateMediaScopes(prisma, input.replaceScopes);
    await replaceMediaScopeLinks(prisma, id, validated);
  } else {
    if (input.addScopes && input.addScopes.length > 0) {
      const validated = await validateMediaScopes(prisma, input.addScopes);
      await addMediaScopeLinks(prisma, id, validated);
    }
    if (input.removeScopes && input.removeScopes.length > 0) {
      await removeMediaScopeLinks(prisma, id, input.removeScopes);
    }
  }

  const nextAssetKind = input.assetKind ?? existing.assetKind;
  const nextTitle =
    input.title !== undefined ? normalizeOptionalText(input.title) : existing.title;
  const nextAltText =
    input.altText !== undefined ? normalizeOptionalText(input.altText) : existing.altText;
  const nextCaption =
    input.caption !== undefined ? normalizeOptionalText(input.caption) : existing.caption;
  const nextAiSummary =
    input.aiSummary !== undefined
      ? normalizeOptionalText(input.aiSummary)
      : existing.aiSummary;
  const nextAiTags =
    input.aiTags !== undefined
      ? Array.from(new Set(input.aiTags.map((tag) => tag.trim()).filter(Boolean)))
      : parseAiTags(existing.aiTags);
  const nextAiStatus = input.aiStatus ?? existing.aiStatus;
  const nextCapturedAt =
    input.capturedAt !== undefined
      ? normalizeOptionalText(input.capturedAt)
      : existing.capturedAt;
  const nextSourceCredit =
    input.sourceCredit !== undefined
      ? normalizeOptionalText(input.sourceCredit)
      : existing.sourceCredit;

  const nextSearchText = buildMediaSearchText({
    fileName: existing.fileName,
    publicId: existing.publicId,
    folder: existing.folder,
    title: nextTitle,
    altText: nextAltText,
    caption: nextCaption,
    aiSummary: nextAiSummary,
    aiTags: nextAiTags,
  });

  const updated = await prisma.media.update({
    where: { id },
    data: {
      assetKind: nextAssetKind,
      title: nextTitle,
      altText: nextAltText,
      caption: nextCaption,
      aiSummary: nextAiSummary,
      aiTags: nextAiTags,
      searchText: nextSearchText,
      aiStatus: nextAiStatus,
      capturedAt: nextCapturedAt,
      sourceCredit: nextSourceCredit,
    },
  });

  const [scopesMap, usageCountMap] = await Promise.all([
    loadScopesMapByMediaIds(prisma, [id]),
    loadUsageCountMapByMediaIds(prisma, [id]),
  ]);

  await recordAudit({
    actor,
    action: "MEDIA_METADATA_UPDATED",
    entityType: "media",
    entityId: id,
    beforeState: {
      assetKind: existing.assetKind,
      aiStatus: existing.aiStatus,
      title: existing.title,
    },
    afterState: {
      assetKind: updated.assetKind,
      aiStatus: updated.aiStatus,
      title: updated.title,
      tagCount: nextAiTags.length,
    },
  });

  return serializeMediaItem(updated, {
    scopes: scopesMap.get(id) ?? [],
    usageCount: usageCountMap.get(id) ?? 0,
  });
}

export async function batchAssignMediaScope(
  mediaIds: readonly string[],
  scope: MediaScopeInput,
  actor?: AdminActorProfile,
): Promise<{ updatedCount: number }> {
  const prisma = getPrisma();
  const uniqueIds = Array.from(
    new Set(mediaIds.map((id) => id.trim()).filter(Boolean)),
  ).slice(0, 50);
  if (uniqueIds.length === 0) {
    return { updatedCount: 0 };
  }

  const [validatedScope] = await validateMediaScopes(prisma, [scope]);
  if (!validatedScope) {
    return { updatedCount: 0 };
  }

  const existingMedia = await prisma.media.findMany({
    where: { id: { in: uniqueIds }, status: MediaStatus.ACTIVE },
    select: { id: true },
  });

  let updatedCount = 0;
  for (const row of existingMedia) {
    await addMediaScopeLinks(prisma, row.id, [validatedScope]);
    updatedCount += 1;
  }

  await recordAudit({
    actor,
    action: "MEDIA_SCOPE_BATCH_ASSIGNED",
    entityType: "media",
    afterState: {
      scope: validatedScope,
      updatedCount,
    },
  });

  return { updatedCount };
}

export async function reconcileAllMediaUsage(
  actor?: AdminActorProfile,
): Promise<ReconcileMediaUsageResult> {
  const prisma = getPrisma();
  const result = await reconcileAllMediaUsageLinks(prisma);
  await recordAudit({
    actor,
    action: "MEDIA_USAGE_RECONCILED",
    entityType: "media",
    afterState: {
      projectsSynced: result.projectsSynced,
      articlesSynced: result.articlesSynced,
      errorCount: result.errors.length,
    },
  });
  return result;
}

/**
 * Reads bounded preview image bytes (<= 768 KB fallback) from R2 for multimodal MCP inspection.
 */
export async function inspectMediaAssetForMcp(
  id: string,
): Promise<InspectMediaForMcpResult> {
  const prisma = getPrisma();
  const media = await requireMediaById(prisma, id);

  if (media.status !== MediaStatus.ACTIVE) {
    throw new ApiError("Tệp media không ở trạng thái ACTIVE.", {
      status: 409,
      code: "MEDIA_NOT_ACTIVE",
    });
  }

  const scopesMap = await loadScopesMapByMediaIds(prisma, [media.id]);
  const metadata: Record<string, unknown> = {
    id: media.id,
    url: media.url,
    fileName: media.fileName,
    assetKind: media.assetKind,
    aiStatus: media.aiStatus,
    title: media.title,
    altText: media.altText,
    caption: media.caption,
    aiSummary: media.aiSummary,
    aiTags: parseAiTags(media.aiTags),
    mimeType: media.mimeType,
    width: media.width,
    height: media.height,
    aspectRatio: computeMediaAspectRatio(media.width, media.height),
    size: media.size,
    pageCount: media.pageCount,
    capturedAt: media.capturedAt,
    sourceCredit: media.sourceCredit,
    scopes: scopesMap.get(media.id) ?? [],
  };

  if (
    media.mimeType === "application/pdf" ||
    media.resourceType === "raw"
  ) {
    return {
      metadata,
      previewAvailable: false,
      reason: "Tệp PDF không hỗ trợ xem trước dạng hình ảnh qua MCP.",
    };
  }

  let objectKey: string | null = null;
  let mimeType = "image/webp";
  const normalizedMediaMime =
    media.mimeType?.split(";")[0]?.trim().toLowerCase() ?? "";

  if (media.previewPublicId) {
    objectKey = media.previewPublicId;
    mimeType = "image/webp";
  } else if (
    media.size != null &&
    media.size <= MAX_MCP_FALLBACK_IMAGE_BYTES &&
    ALLOWED_MCP_RASTER_MIME_TYPES.has(normalizedMediaMime)
  ) {
    objectKey = media.publicId;
    mimeType = normalizedMediaMime;
  } else {
    return {
      metadata,
      previewAvailable: false,
      reason:
        "Ảnh gốc vượt quá giới hạn 768 KB, sai định dạng raster hoặc chưa có bản preview tối ưu; hãy xem qua URL hoặc tải lại qua Admin UI có preview.",
    };
  }

  const object = await getFromR2(objectKey);
  if (!object) {
    return {
      metadata,
      previewAvailable: false,
      reason: "Không tìm thấy đối tượng hình ảnh tương ứng trên Cloudflare R2.",
    };
  }

  if (object.size === 0 || object.size > MAX_MCP_FALLBACK_IMAGE_BYTES) {
    await object.body?.cancel().catch(() => undefined);
    return {
      metadata,
      previewAvailable: false,
      reason:
        "Kích thước đối tượng ảnh trên R2 không hợp lệ hoặc vượt quá giới hạn 768 KB.",
    };
  }

  const rawContentType = object.httpMetadata?.contentType;
  if (rawContentType) {
    const normalizedContentType = rawContentType
      .split(";")[0]
      ?.trim()
      .toLowerCase();
    if (
      !normalizedContentType ||
      !ALLOWED_MCP_RASTER_MIME_TYPES.has(normalizedContentType)
    ) {
      await object.body?.cancel().catch(() => undefined);
      return {
        metadata,
        previewAvailable: false,
        reason:
          "Định dạng ảnh trên R2 không nằm trong danh sách raster cho phép (chặn SVG).",
      };
    }
    mimeType = normalizedContentType;
  }

  if (!ALLOWED_MCP_RASTER_MIME_TYPES.has(mimeType)) {
    await object.body?.cancel().catch(() => undefined);
    return {
      metadata,
      previewAvailable: false,
      reason:
        "Định dạng ảnh không nằm trong danh sách raster cho phép (chặn SVG).",
    };
  }

  const bytes = new Uint8Array(await object.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_MCP_FALLBACK_IMAGE_BYTES) {
    return {
      metadata,
      previewAvailable: false,
      reason:
        "Kích thước dữ liệu ảnh đọc từ R2 không hợp lệ hoặc vượt quá giới hạn 768 KB.",
    };
  }

  return {
    metadata,
    previewAvailable: true,
    image: {
      data: uint8ArrayToBase64(bytes),
      mimeType,
    },
  };
}
