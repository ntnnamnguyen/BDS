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

  const where: Prisma.MediaWhereInput = {
    ...(query.status ? { status: query.status } : {}),
  };

  const folderFilter = query.folder?.trim().toLocaleLowerCase("vi");
  const searchFilter = query.search?.trim().toLocaleLowerCase("vi");

  const [rows, projects, articles] = await Promise.all([
    prisma.media.findMany({
      where,
      orderBy: { createdAt: "desc" },
    }),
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

  const filtered = rows.filter((item) => {
    if (
      folderFilter &&
      !item.folder?.toLocaleLowerCase("vi").includes(folderFilter)
    ) {
      return false;
    }
    if (searchFilter) {
      const matched = [item.fileName, item.publicId, item.folder]
        .filter((v): v is string => typeof v === "string")
        .some((v) => v.toLocaleLowerCase("vi").includes(searchFilter));
      if (!matched) return false;
    }
    return true;
  });

  const start = (page - 1) * limit;
  const sliced = filtered.slice(start, start + limit);
  const data = sliced.map((item) => {
    const refs = findMediaReferencesInContent(item, projects, articles);
    return serializeMediaItem(item, refs.length);
  });

  return {
    data,
    meta: {
      page,
      limit,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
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
        .catch(() => undefined);
    }
    throw dbError;
  }
}

export async function getMediaUsageSummary(
  id: string,
): Promise<MediaUsageSummary> {
  const prisma = getPrisma();
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) {
    throw new ApiError("Không tìm thấy tệp media.", {
      status: 404,
      code: "MEDIA_NOT_FOUND",
    });
  }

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
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) {
    throw new ApiError("Không tìm thấy tệp media.", {
      status: 404,
      code: "MEDIA_NOT_FOUND",
    });
  }

  if (media.status === MediaStatus.DELETING) {
    throw new ApiError("Tệp media đang trong quá trình xóa.", {
      status: 409,
      code: "MEDIA_DELETE_IN_PROGRESS",
    });
  }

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
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) {
    throw new ApiError("Không tìm thấy tệp media.", {
      status: 404,
      code: "MEDIA_NOT_FOUND",
    });
  }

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
