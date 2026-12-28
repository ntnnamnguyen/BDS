import "server-only";

import type { MediaScopeInput } from "@/features/media/schemas";
import { HANOI_AREA_KEYS, HANOI_AREAS } from "@/features/projects/areas";
import {
  MediaEntityType,
  MediaLinkRole,
  MediaStatus,
  type Prisma,
} from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import type { getPrisma } from "@/server/db/prisma";
import { isPrismaUniqueConstraintError } from "@/server/db/prisma-errors";
import {
  extractArticleMediaSlots,
  extractProjectMediaSlots,
  type ExtractedMediaSlot,
} from "@/server/media/media-usage";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

const VALID_AREA_KEYS = new Set<string>(HANOI_AREA_KEYS);
const AREA_LABEL_BY_KEY = new Map<string, string>(
  HANOI_AREAS.map((area) => [area.key, area.label]),
);

export interface ResolvedEntityLabel {
  label: string;
  slug: string | null;
  publicationStatus?: string;
}

export interface ReconcileMediaUsageResult {
  projectsSynced: number;
  articlesSynced: number;
  errors: Array<{ entityType: string; entityId: string; message: string }>;
}

function dedupeScopes(
  scopes: readonly MediaScopeInput[],
): MediaScopeInput[] {
  const seen = new Set<string>();
  const unique: MediaScopeInput[] = [];
  for (const scope of scopes) {
    const entityId = scope.entityId.trim();
    if (!entityId) continue;
    const key = `${scope.entityType}:${entityId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ entityType: scope.entityType, entityId });
  }
  return unique;
}

/**
 * Validates that every scope references an existing Project/Article or a canonical HanoiAreaKey.
 */
export async function validateMediaScopes(
  prisma: PrismaClientInstance,
  scopes: readonly MediaScopeInput[],
): Promise<MediaScopeInput[]> {
  const unique = dedupeScopes(scopes);
  if (unique.length === 0) return [];

  const projectIds: string[] = [];
  const articleIds: string[] = [];

  for (const scope of unique) {
    if (scope.entityType === "AREA") {
      if (!VALID_AREA_KEYS.has(scope.entityId)) {
        throw new ApiError(
          `Mã khu vực "${scope.entityId}" không nằm trong danh mục HanoiAreaKey chuẩn.`,
          { status: 400, code: "MEDIA_SCOPE_INVALID" },
        );
      }
      continue;
    }
    if (scope.entityType === "PROJECT") {
      projectIds.push(scope.entityId);
    } else if (scope.entityType === "ARTICLE") {
      articleIds.push(scope.entityId);
    }
  }

  if (projectIds.length > 0) {
    const foundProjects = await prisma.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true },
    });
    const existingSet = new Set(foundProjects.map((row) => row.id));
    const missing = projectIds.find((id) => !existingSet.has(id));
    if (missing) {
      throw new ApiError(`Không tìm thấy dự án "${missing}" để gán phạm vi media.`, {
        status: 404,
        code: "MEDIA_SCOPE_TARGET_NOT_FOUND",
      });
    }
  }

  if (articleIds.length > 0) {
    const foundArticles = await prisma.article.findMany({
      where: { id: { in: articleIds } },
      select: { id: true },
    });
    const existingSet = new Set(foundArticles.map((row) => row.id));
    const missing = articleIds.find((id) => !existingSet.has(id));
    if (missing) {
      throw new ApiError(`Không tìm thấy bài viết "${missing}" để gán phạm vi media.`, {
        status: 404,
        code: "MEDIA_SCOPE_TARGET_NOT_FOUND",
      });
    }
  }

  return unique;
}

/**
 * Adds `SCOPE` links sequentially (D1-safe, no interactive `$transaction`).
 */
export async function addMediaScopeLinks(
  prisma: PrismaClientInstance,
  mediaId: string,
  scopes: readonly MediaScopeInput[],
): Promise<number> {
  const unique = dedupeScopes(scopes);
  if (unique.length === 0) return 0;

  const existing = await prisma.mediaLink.findMany({
    where: {
      mediaId,
      linkRole: MediaLinkRole.SCOPE,
    },
    select: {
      entityType: true,
      entityId: true,
    },
  });
  const existingKeys = new Set(
    existing.map((row) => `${row.entityType}:${row.entityId}`),
  );

  let inserted = 0;
  for (const scope of unique) {
    const key = `${scope.entityType}:${scope.entityId}`;
    if (existingKeys.has(key)) continue;
    try {
      await prisma.mediaLink.create({
        data: {
          mediaId,
          entityType: scope.entityType,
          entityId: scope.entityId,
          linkRole: MediaLinkRole.SCOPE,
          slot: "",
        },
      });
      existingKeys.add(key);
      inserted += 1;
    } catch (error: unknown) {
      if (!isPrismaUniqueConstraintError(error)) {
        throw error;
      }
    }
  }
  return inserted;
}

export async function removeMediaScopeLinks(
  prisma: PrismaClientInstance,
  mediaId: string,
  scopes: readonly MediaScopeInput[],
): Promise<number> {
  const unique = dedupeScopes(scopes);
  if (unique.length === 0) return 0;

  let removed = 0;
  for (const scope of unique) {
    const result = await prisma.mediaLink.deleteMany({
      where: {
        mediaId,
        entityType: scope.entityType,
        entityId: scope.entityId,
        linkRole: MediaLinkRole.SCOPE,
      },
    });
    removed += result.count;
  }
  return removed;
}

export async function replaceMediaScopeLinks(
  prisma: PrismaClientInstance,
  mediaId: string,
  scopes: readonly MediaScopeInput[],
): Promise<void> {
  const unique = dedupeScopes(scopes);
  const desiredKeys = new Set(
    unique.map((scope) => `${scope.entityType}:${scope.entityId}`),
  );

  const existing = await prisma.mediaLink.findMany({
    where: {
      mediaId,
      linkRole: MediaLinkRole.SCOPE,
    },
    select: {
      id: true,
      entityType: true,
      entityId: true,
    },
  });

  const staleIds = existing
    .filter((row) => !desiredKeys.has(`${row.entityType}:${row.entityId}`))
    .map((row) => row.id);

  if (staleIds.length > 0) {
    await prisma.mediaLink.deleteMany({
      where: { id: { in: staleIds } },
    });
  }

  await addMediaScopeLinks(prisma, mediaId, unique);
}

async function resolveDesiredUsagePairs(
  prisma: PrismaClientInstance,
  slots: readonly ExtractedMediaSlot[],
): Promise<Array<{ mediaId: string; slot: string }>> {
  const allPublicIds = new Set<string>();
  const allUrls = new Set<string>();

  for (const entry of slots) {
    for (const pid of entry.publicIds) allPublicIds.add(pid);
    for (const url of entry.urls) allUrls.add(url);
  }

  const orConditions: Prisma.MediaWhereInput[] = [];
  if (allPublicIds.size > 0) {
    orConditions.push({ publicId: { in: Array.from(allPublicIds) } });
  }
  if (allUrls.size > 0) {
    orConditions.push({ url: { in: Array.from(allUrls) } });
  }

  if (orConditions.length === 0) {
    return [];
  }

  const matchedMedia = await prisma.media.findMany({
    where: {
      status: MediaStatus.ACTIVE,
      OR: orConditions,
    },
    select: {
      id: true,
      publicId: true,
      url: true,
    },
  });

  if (matchedMedia.length === 0) {
    return [];
  }

  const mediaIdByPublicId = new Map<string, string>();
  const mediaIdByUrl = new Map<string, string>();
  for (const row of matchedMedia) {
    mediaIdByPublicId.set(row.publicId, row.id);
    mediaIdByUrl.set(row.url, row.id);
  }

  const pairKeys = new Set<string>();
  const pairs: Array<{ mediaId: string; slot: string }> = [];

  for (const entry of slots) {
    const matchedIds = new Set<string>();
    for (const pid of entry.publicIds) {
      const id = mediaIdByPublicId.get(pid);
      if (id) matchedIds.add(id);
    }
    for (const url of entry.urls) {
      const id = mediaIdByUrl.get(url);
      if (id) matchedIds.add(id);
    }
    for (const mediaId of matchedIds) {
      const pairKey = `${mediaId}\u0000${entry.slot}`;
      if (pairKeys.has(pairKey)) continue;
      pairKeys.add(pairKey);
      pairs.push({ mediaId, slot: entry.slot });
    }
  }

  return pairs;
}

async function applyUsageSyncForEntity(
  prisma: PrismaClientInstance,
  entityType: "PROJECT" | "ARTICLE",
  entityId: string,
  slots: readonly ExtractedMediaSlot[],
): Promise<void> {
  const desired = await resolveDesiredUsagePairs(prisma, slots);
  const desiredKeys = new Set(
    desired.map((pair) => `${pair.mediaId}\u0000${pair.slot}`),
  );

  // Never touch linkRole: "SCOPE" when syncing USAGE references.
  const existing = await prisma.mediaLink.findMany({
    where: {
      entityType,
      entityId,
      linkRole: MediaLinkRole.USAGE,
    },
    select: {
      id: true,
      mediaId: true,
      slot: true,
    },
  });

  const staleIds = existing
    .filter((row) => !desiredKeys.has(`${row.mediaId}\u0000${row.slot}`))
    .map((row) => row.id);

  if (staleIds.length > 0) {
    await prisma.mediaLink.deleteMany({
      where: { id: { in: staleIds } },
    });
  }

  const existingKeys = new Set(
    existing.map((row) => `${row.mediaId}\u0000${row.slot}`),
  );

  for (const pair of desired) {
    const pairKey = `${pair.mediaId}\u0000${pair.slot}`;
    if (existingKeys.has(pairKey)) continue;
    try {
      await prisma.mediaLink.create({
        data: {
          mediaId: pair.mediaId,
          entityType,
          entityId,
          linkRole: MediaLinkRole.USAGE,
          slot: pair.slot,
        },
      });
      existingKeys.add(pairKey);
    } catch (error: unknown) {
      if (!isPrismaUniqueConstraintError(error)) {
        throw error;
      }
    }
  }
}

export async function syncProjectMediaUsageLinks(
  prisma: PrismaClientInstance,
  projectId: string,
): Promise<void> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      slug: true,
      publicationStatus: true,
      thumbnailUrl: true,
      legalSourceUrl: true,
      legalDossier: true,
      page: { select: { blocks: true } },
      salesPolicies: {
        select: {
          id: true,
          versionCode: true,
          sourceDocumentUrl: true,
        },
      },
    },
  });

  if (!project) {
    await prisma.mediaLink.deleteMany({
      where: {
        entityType: MediaEntityType.PROJECT,
        entityId: projectId,
        linkRole: MediaLinkRole.USAGE,
      },
    });
    return;
  }

  const slots = extractProjectMediaSlots(project);
  await applyUsageSyncForEntity(prisma, MediaEntityType.PROJECT, projectId, slots);
}

export async function syncArticleMediaUsageLinks(
  prisma: PrismaClientInstance,
  articleId: string,
): Promise<void> {
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      coverUrl: true,
      content: true,
    },
  });

  if (!article) {
    await prisma.mediaLink.deleteMany({
      where: {
        entityType: MediaEntityType.ARTICLE,
        entityId: articleId,
        linkRole: MediaLinkRole.USAGE,
      },
    });
    return;
  }

  const slots = extractArticleMediaSlots(article);
  await applyUsageSyncForEntity(prisma, MediaEntityType.ARTICLE, articleId, slots);
}

export async function cleanupEntityMediaLinks(
  prisma: PrismaClientInstance,
  entityType: "PROJECT" | "ARTICLE",
  entityId: string,
): Promise<void> {
  await prisma.mediaLink.deleteMany({
    where: {
      entityType,
      entityId,
    },
  });
}

/**
 * Re-synchronizes `USAGE` links across all projects and articles and prunes orphaned entity links.
 */
export async function reconcileAllMediaUsageLinks(
  prisma: PrismaClientInstance,
): Promise<ReconcileMediaUsageResult> {
  const [projects, articles] = await Promise.all([
    prisma.project.findMany({ select: { id: true } }),
    prisma.article.findMany({ select: { id: true } }),
  ]);

  const errors: ReconcileMediaUsageResult["errors"] = [];
  let projectsSynced = 0;
  let articlesSynced = 0;

  for (const project of projects) {
    try {
      await syncProjectMediaUsageLinks(prisma, project.id);
      projectsSynced += 1;
    } catch (error: unknown) {
      errors.push({
        entityType: "PROJECT",
        entityId: project.id,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  for (const article of articles) {
    try {
      await syncArticleMediaUsageLinks(prisma, article.id);
      articlesSynced += 1;
    } catch (error: unknown) {
      errors.push({
        entityType: "ARTICLE",
        entityId: article.id,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const validProjectIds = new Set(projects.map((p) => p.id));
  const validArticleIds = new Set(articles.map((a) => a.id));

  const entityLinks = await prisma.mediaLink.findMany({
    where: {
      entityType: { in: [MediaEntityType.PROJECT, MediaEntityType.ARTICLE] },
    },
    select: {
      id: true,
      entityType: true,
      entityId: true,
    },
  });

  const orphanIds = entityLinks
    .filter((link) => {
      if (link.entityType === MediaEntityType.PROJECT) {
        return !validProjectIds.has(link.entityId);
      }
      return !validArticleIds.has(link.entityId);
    })
    .map((link) => link.id);

  if (orphanIds.length > 0) {
    await prisma.mediaLink.deleteMany({
      where: { id: { in: orphanIds } },
    });
  }

  return {
    projectsSynced,
    articlesSynced,
    errors,
  };
}

/**
 * Batch-resolves human-readable labels, slugs, and statuses for MediaLink targets (no N+1).
 */
export async function resolveEntityLabelsMap(
  prisma: PrismaClientInstance,
  links: ReadonlyArray<{ entityType: MediaEntityType; entityId: string }>,
): Promise<Map<string, ResolvedEntityLabel>> {
  const result = new Map<string, ResolvedEntityLabel>();
  const projectIds = new Set<string>();
  const articleIds = new Set<string>();

  for (const link of links) {
    if (link.entityType === MediaEntityType.PROJECT) {
      projectIds.add(link.entityId);
    } else if (link.entityType === MediaEntityType.ARTICLE) {
      articleIds.add(link.entityId);
    } else if (link.entityType === MediaEntityType.AREA) {
      result.set(`AREA:${link.entityId}`, {
        label: AREA_LABEL_BY_KEY.get(link.entityId) ?? link.entityId,
        slug: link.entityId,
      });
    }
  }

  if (projectIds.size > 0) {
    const projects = await prisma.project.findMany({
      where: { id: { in: Array.from(projectIds) } },
      select: {
        id: true,
        name: true,
        slug: true,
        publicationStatus: true,
      },
    });
    for (const project of projects) {
      result.set(`PROJECT:${project.id}`, {
        label: project.name,
        slug: project.slug,
        publicationStatus: project.publicationStatus,
      });
    }
  }

  if (articleIds.size > 0) {
    const articles = await prisma.article.findMany({
      where: { id: { in: Array.from(articleIds) } },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
      },
    });
    for (const article of articles) {
      result.set(`ARTICLE:${article.id}`, {
        label: article.title,
        slug: article.slug,
        publicationStatus: article.status,
      });
    }
  }

  return result;
}

/**
 * Runs secondary media usage synchronization safely so transient D1 errors never block primary writes.
 */
export async function runSafeUsageSync(
  label: string,
  fn: () => Promise<void>,
): Promise<void> {
  try {
    await fn();
  } catch (error: unknown) {
    console.warn(
      JSON.stringify({
        level: "warn",
        event: "media_usage_sync_failed",
        scope: label,
        message: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}
