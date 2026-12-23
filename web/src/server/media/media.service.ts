import "server-only";

import {
  mediaItemSchema,
  type MediaItem,
  type MediaListQuery,
  type MediaListResponse,
  type MediaUsageSummary,
} from "@/features/media/schemas";
import { MediaStatus, type Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
import { findMediaReferencesInContent } from "@/server/media/media-usage";
import { validateMediaUpload } from "@/server/media/media-validation";
import { deleteFromR2, uploadToR2 } from "@/server/media/r2-storage";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

async function loadMediaUsageTargets(prisma: PrismaClientInstance) {
  const [projects, articles] = await Promise.all([
    prisma.project.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        publicationStatus: true,
        thumbnailUrl: true,
        legalDossier: true,
        page: { select: { blocks: true } },
      },
    }),
    prisma.article.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        coverUrl: true,
        content: true,
      },
    }),
  ]);
  return { projects, articles };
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

function serializeMediaItem(
  row: {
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
    status: MediaStatus;
    deleteError: string | null;
    createdAt: Date;
  },
  usageCount = 0,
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
    status: row.status,
    deleteError: row.deleteError,
    usageCount,
    createdAt: row.createdAt.toISOString(),
  });
}

export async function listMediaItems(
  query: MediaListQuery = {},
): Promise<MediaListResponse> {
  const prisma = getPrisma();
  const page = query.page ?? 1;
  const limit = query.limit ?? 24;
  const folderFilter = query.folder?.trim();
  const searchFilter = query.search?.trim();

  const andFilters: Prisma.MediaWhereInput[] = [];
  if (folderFilter) {
    andFilters.push({
      folder: { contains: folderFilter },
    });
  }
  if (searchFilter) {
    andFilters.push({
      OR: [
        { fileName: { contains: searchFilter } },
        { publicId: { contains: searchFilter } },
        { folder: { contains: searchFilter } },
      ],
    });
  }

  const where: Prisma.MediaWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(andFilters.length > 0 ? { AND: andFilters } : {}),
  };

  const filterUnusedOnly = query.usage === "unused";
  const shouldLoadUsage = filterUnusedOnly || query.includeUsage !== false;

  if (filterUnusedOnly) {
    const [allRows, targets] = await Promise.all([
      prisma.media.findMany({
        where,
        orderBy: { createdAt: "desc" },
      }),
      loadMediaUsageTargets(prisma),
    ]);

    const unusedRows = allRows.filter(
      (item) =>
        findMediaReferencesInContent(item, targets.projects, targets.articles)
          .length === 0,
    );

    const total = unusedRows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const data = unusedRows
      .slice(start, start + limit)
      .map((item) => serializeMediaItem(item, 0));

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

  const [total, rows] = await Promise.all([
    prisma.media.count({ where }),
    prisma.media.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  const targets =
    shouldLoadUsage && rows.length > 0
      ? await loadMediaUsageTargets(prisma)
      : null;

  const data = rows.map((item) => {
    const usageCount = targets
      ? findMediaReferencesInContent(item, targets.projects, targets.articles)
          .length
      : 0;
    return serializeMediaItem(item, usageCount);
  });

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
  file: {
    originalname?: string;
    mimetype?: string;
    size?: number;
    buffer?: Buffer;
  },
  folder?: string,
  actor?: AdminActorProfile,
): Promise<MediaItem> {
  const prisma = getPrisma();
  const validated = validateMediaUpload(file);

  const uploaded = await uploadToR2({
    buffer: validated.buffer,
    fileName: validated.fileName,
    mimeType: validated.mimeType,
    resourceType: validated.resourceType,
    size: validated.size,
    folder,
  });

  try {
    const created = await prisma.media.create({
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
        status: MediaStatus.ACTIVE,
      },
    });

    await recordAudit({
      actor,
      action: "MEDIA_UPLOADED",
      entityType: "media",
      entityId: created.id,
      afterState: {
        publicId: created.publicId,
        mimeType: created.mimeType,
        size: created.size,
      },
    });

    return serializeMediaItem(created, 0);
  } catch (dbError) {
    try {
      await deleteFromR2(uploaded.publicId);
    } catch (compensationError) {
      await prisma.mediaReconciliation
        .create({
          data: {
            mediaId: null,
            publicId: uploaded.publicId,
            resourceType: uploaded.resourceType,
            action: "DELETE",
            status: "PENDING",
            attempts: 1,
            lastError: `DB error: ${dbError instanceof Error ? dbError.message : "unknown"}; R2 cleanup error: ${compensationError instanceof Error ? compensationError.message : "unknown"}`,
          },
        })
        .catch((reconcileError: unknown) => {
          console.error(
            `Failed to record media reconciliation for ${uploaded.publicId}:`,
            reconcileError instanceof Error
              ? reconcileError.stack || reconcileError.message
              : String(reconcileError),
          );
        });
    }
    throw dbError;
  }
}

export async function getMediaUsageSummary(
  id: string,
): Promise<MediaUsageSummary> {
  const prisma = getPrisma();
  const media = await requireMediaById(prisma, id);
  const { projects, articles } = await loadMediaUsageTargets(prisma);
  const references = findMediaReferencesInContent(media, projects, articles);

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

    await prisma.mediaReconciliation.create({
      data: {
        mediaId: media.id,
        publicId: media.publicId,
        resourceType,
        action: "DELETE",
        status: "PENDING",
        attempts: 1,
        lastError: errorMessage,
      },
    });

    throw new ApiError(errorMessage, {
      status: 502,
      code: "MEDIA_STORAGE_DELETE_FAILED",
    });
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

  const { projects, articles } = await loadMediaUsageTargets(prisma);
  const references = findMediaReferencesInContent(media, projects, articles);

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

  await executeTwoPhaseDelete(media);
  await recordAudit({
    actor: options?.actor,
    action:
      options?.force && references.length > 0
        ? "MEDIA_FORCE_DELETED"
        : "MEDIA_DELETED",
    entityType: "media",
    entityId: id,
    beforeState: {
      publicId: media.publicId,
      referenceCount: references.length,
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
