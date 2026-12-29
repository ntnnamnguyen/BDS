import "server-only";

import {
  isProjectComplete,
  isProjectReadyToPublish,
} from "@/features/projects/completeness";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import { getProjectImageSource } from "@/features/projects/image";
import {
  rankRelatedProjects,
  type ProjectRelatedLinkItem,
} from "@/features/projects/related";
import type {
  AdminProjectListQuery,
  ProjectDetail,
  ProjectListQuery,
  ProjectListResponse,
  ProjectSummary,
} from "@/features/projects/schemas";
import {
  MediaAssetKind,
  MediaEntityType,
  MediaLinkRole,
  MediaStatus,
  PublicationStatus,
  type Prisma,
  type ProjectProductType,
} from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import { buildPaginationMeta, paginateItems } from "@/lib/api/pagination";
import { getPrisma } from "@/server/db/prisma";
import {
  projectDetailInclude,
  projectOptionSelect,
  projectSitemapSelect,
  projectSummarySelect,
  publicProjectDetailSelect,
  serializeProjectDetail,
  serializeProjectSummary,
  type ProjectSelectorOption,
} from "./projects.serialization";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

export async function requireProjectDetailRow(
  prisma: PrismaClientInstance,
  id: string,
) {
  const row = await prisma.project.findUnique({
    where: { id },
    include: projectDetailInclude,
  });

  if (!row) {
    throw new ApiError("Không tìm thấy dự án.", {
      status: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }

  return row;
}

async function queryProjectsWithFallbackFilter(input: {
  where: Prisma.ProjectWhereInput;
  orderBy: Prisma.ProjectOrderByWithRelationInput[];
  page: number;
  limit: number;
  needsInMemoryFilter: boolean;
  filterItem?: (item: ProjectSummary) => boolean;
}): Promise<ProjectListResponse> {
  const prisma = getPrisma();

  if (input.needsInMemoryFilter) {
    const candidates = await prisma.project.findMany({
      where: input.where,
      select: projectSummarySelect,
      orderBy: input.orderBy,
    });
    const serialized = candidates
      .map((row) => serializeProjectSummary(row))
      .filter((item) => (input.filterItem ? input.filterItem(item) : true));
    return paginateItems(serialized, input.page, input.limit);
  }

  const skip = (input.page - 1) * input.limit;
  const [rows, total] = await Promise.all([
    prisma.project.findMany({
      where: input.where,
      select: projectSummarySelect,
      orderBy: input.orderBy,
      skip,
      take: input.limit,
    }),
    prisma.project.count({ where: input.where }),
  ]);

  return {
    data: rows.map((row) => serializeProjectSummary(row)),
    meta: buildPaginationMeta(input.page, input.limit, total),
  };
}

export async function hasPersistedProjects(): Promise<boolean> {
  const prisma = getPrisma();
  return (await prisma.project.count()) > 0;
}

export async function findPublishedProjects(
  query: ProjectListQuery = {},
): Promise<ProjectListResponse> {
  const search = query.search?.trim();
  const area = query.area?.trim();
  const where: Prisma.ProjectWhereInput = {
    publicationStatus: PublicationStatus.PUBLISHED,
    ...(query.featured !== undefined ? { featured: query.featured } : {}),
    ...(query.salesStatus ? { salesStatus: query.salesStatus } : {}),
    ...(query.productType
      ? { productType: query.productType as ProjectProductType }
      : {}),
  };

  return queryProjectsWithFallbackFilter({
    where,
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    page: query.page ?? 1,
    limit: query.limit ?? 12,
    needsInMemoryFilter: Boolean(
      search ||
        area ||
        (query.areas && query.areas.length > 0) ||
        query.budget ||
        query.minLegalMilestones ||
        query.tag ||
        (query.tags && query.tags.length > 0),
    ),
    filterItem: (item) => matchesProjectQueryFilters(item, query),
  });
}

export async function findPublishedProjectBySlug(
  slug: string,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const row = await prisma.project.findFirst({
    where: {
      slug,
      publicationStatus: PublicationStatus.PUBLISHED,
    },
    select: publicProjectDetailSelect,
  });

  if (!row) {
    throw new ApiError("Không tìm thấy dự án.", {
      status: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }

  return serializeProjectDetail(row);
}

export async function findPublishedProjectOptions(
  limit = 100,
): Promise<ProjectSelectorOption[]> {
  const prisma = getPrisma();
  return prisma.project.findMany({
    where: { publicationStatus: PublicationStatus.PUBLISHED },
    select: projectOptionSelect,
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    take: limit,
  });
}

const SITEMAP_MEDIA_LINK_CHUNK_SIZE = 50;
const FALLBACK_PROJECT_IMAGE = "/images/project-fallback.svg";

function isUsableSitemapRasterUrl(rawUrl: string): boolean {
  const normalized = getProjectImageSource(rawUrl);
  if (normalized === FALLBACK_PROJECT_IMAGE) return false;
  return !/\.svg(?:$|[?#])/i.test(normalized);
}

async function attachSitemapMediaImages(
  prisma: PrismaClientInstance,
  summaries: ProjectSummary[],
): Promise<ProjectSummary[]> {
  if (summaries.length === 0) return summaries;

  const projectIds = summaries.map((item) => item.id);
  const rowsByProjectId = new Map<
    string,
    Array<{
      url: string;
      linkRole: MediaLinkRole;
      assetKind: MediaAssetKind;
      createdAt: Date;
    }>
  >();

  for (let i = 0; i < projectIds.length; i += SITEMAP_MEDIA_LINK_CHUNK_SIZE) {
    const chunk = projectIds.slice(i, i + SITEMAP_MEDIA_LINK_CHUNK_SIZE);
    const links = await prisma.mediaLink.findMany({
      where: {
        entityType: MediaEntityType.PROJECT,
        entityId: { in: chunk },
        linkRole: { in: [MediaLinkRole.USAGE, MediaLinkRole.SCOPE] },
        media: {
          status: MediaStatus.ACTIVE,
          resourceType: "image",
          assetKind: {
            in: [MediaAssetKind.ACTUAL_PHOTO, MediaAssetKind.RENDER],
          },
        },
      },
      select: {
        entityId: true,
        linkRole: true,
        media: {
          select: {
            url: true,
            assetKind: true,
            createdAt: true,
          },
        },
      },
    });

    for (const link of links) {
      const list = rowsByProjectId.get(link.entityId) ?? [];
      list.push({
        url: link.media.url,
        linkRole: link.linkRole,
        assetKind: link.media.assetKind,
        createdAt: link.media.createdAt,
      });
      rowsByProjectId.set(link.entityId, list);
    }
  }

  return summaries.map((summary) => {
    const candidates = rowsByProjectId.get(summary.id);
    if (!candidates || candidates.length === 0) return summary;

    candidates.sort((a, b) => {
      const roleRankA = a.linkRole === MediaLinkRole.USAGE ? 0 : 1;
      const roleRankB = b.linkRole === MediaLinkRole.USAGE ? 0 : 1;
      if (roleRankA !== roleRankB) return roleRankA - roleRankB;

      const kindRankA = a.assetKind === MediaAssetKind.ACTUAL_PHOTO ? 0 : 1;
      const kindRankB = b.assetKind === MediaAssetKind.ACTUAL_PHOTO ? 0 : 1;
      if (kindRankA !== kindRankB) return kindRankA - kindRankB;

      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const seen = new Set<string>();
    const nextImages: string[] = [];
    const safeThumb =
      summary.thumbnailUrl && isUsableSitemapRasterUrl(summary.thumbnailUrl)
        ? getProjectImageSource(summary.thumbnailUrl)
        : null;
    if (safeThumb) {
      seen.add(safeThumb);
      nextImages.push(safeThumb);
    }

    let appended = 0;
    for (const candidate of candidates) {
      if (appended >= 3) break;
      if (!isUsableSitemapRasterUrl(candidate.url)) continue;
      const normalized = getProjectImageSource(candidate.url);
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      nextImages.push(normalized);
      appended += 1;
    }

    return nextImages.length > 0
      ? { ...summary, previewImages: nextImages }
      : summary;
  });
}

export async function findPublishedSitemapProjects(
  limit = 1000,
  options?: { includeMediaImages?: boolean },
): Promise<ProjectSummary[]> {
  const prisma = getPrisma();
  const rows = await prisma.project.findMany({
    where: { publicationStatus: PublicationStatus.PUBLISHED },
    select: projectSitemapSelect,
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    take: limit,
  });
  const summaries = rows.map((row) => serializeProjectSummary(row));
  if (options?.includeMediaImages === true) {
    return attachSitemapMediaImages(prisma, summaries);
  }
  return summaries;
}

export async function findRelatedPublishedProjects(input: {
  excludeProjectId: string;
  areaKey?: string | null;
  productType?: ProjectProductType | null;
  limit?: number;
}): Promise<ProjectRelatedLinkItem[]> {
  const limit = Math.max(1, input.limit ?? 3);
  const prisma = getPrisma();
  const areaKey = input.areaKey?.trim() || null;

  const sameAreaRows = areaKey
    ? await prisma.project.findMany({
        where: {
          publicationStatus: PublicationStatus.PUBLISHED,
          areaKey,
          id: { not: input.excludeProjectId },
        },
        select: projectSitemapSelect,
        orderBy: [
          { featured: "desc" },
          { sortOrder: "asc" },
          { updatedAt: "desc" },
        ],
        take: 16,
      })
    : [];

  const sameAreaSummaries = sameAreaRows.map((row) =>
    serializeProjectSummary(row),
  );
  const sameAreaRanked = rankRelatedProjects(sameAreaSummaries, {
    excludeProjectId: input.excludeProjectId,
    areaKey,
    productType: input.productType,
    limit,
  });
  if (sameAreaRanked.length >= limit) {
    return sameAreaRanked;
  }

  const excludedIds = [
    input.excludeProjectId,
    ...sameAreaRows.map((row) => row.id),
  ];
  const fallbackRows = await prisma.project.findMany({
    where: {
      publicationStatus: PublicationStatus.PUBLISHED,
      id: { notIn: excludedIds },
    },
    select: projectSitemapSelect,
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    take: 24,
  });

  const combined = [
    ...sameAreaSummaries,
    ...fallbackRows.map((row) => serializeProjectSummary(row)),
  ];
  return rankRelatedProjects(combined, {
    excludeProjectId: input.excludeProjectId,
    areaKey,
    productType: input.productType,
    limit,
  });
}

export async function findPublishedCompleteProjectDetails(
  limit = 50,
): Promise<ProjectDetail[]> {
  const prisma = getPrisma();
  const rows = await prisma.project.findMany({
    where: { publicationStatus: PublicationStatus.PUBLISHED },
    select: publicProjectDetailSelect,
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
  });
  return rows
    .map((row) => serializeProjectDetail(row))
    .filter((project) => isProjectComplete(project))
    .slice(0, Math.max(1, limit));
}

export async function findPublishedProjectsBySlugs(
  slugs: readonly string[],
): Promise<ProjectDetail[]> {
  const cleanSlugs = Array.from(
    new Set(slugs.map((item) => item.trim()).filter(Boolean)),
  ).slice(0, 3);

  if (cleanSlugs.length === 0) return [];

  const prisma = getPrisma();
  const rows = await prisma.project.findMany({
    where: {
      slug: { in: cleanSlugs },
      publicationStatus: PublicationStatus.PUBLISHED,
    },
    select: publicProjectDetailSelect,
  });

  const bySlug = new Map(rows.map((row) => [row.slug, row]));
  return cleanSlugs
    .map((slug) => bySlug.get(slug))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .map((row) => serializeProjectDetail(row));
}

export async function findAdminProjects(
  query: AdminProjectListQuery = {},
): Promise<ProjectListResponse> {
  const search = query.search?.trim();
  const area = query.area?.trim();
  const where: Prisma.ProjectWhereInput = {
    ...(query.publicationStatus
      ? { publicationStatus: query.publicationStatus }
      : {}),
    ...(query.featured !== undefined ? { featured: query.featured } : {}),
    ...(query.salesStatus ? { salesStatus: query.salesStatus } : {}),
    ...(query.productType
      ? { productType: query.productType as ProjectProductType }
      : {}),
  };

  const wantComplete = query.completeness === "complete";
  return queryProjectsWithFallbackFilter({
    where,
    orderBy: [{ updatedAt: "desc" }],
    page: query.page ?? 1,
    limit: query.limit ?? 20,
    needsInMemoryFilter: Boolean(
      query.completeness ||
        search ||
        area ||
        (query.areas && query.areas.length > 0) ||
        query.budget ||
        query.minLegalMilestones ||
        query.tag ||
        (query.tags && query.tags.length > 0),
    ),
    filterItem: (item) =>
      matchesProjectQueryFilters(item, query) &&
      (query.completeness
        ? (item.publicationStatus === "PUBLISHED"
            ? isProjectComplete(item)
            : isProjectReadyToPublish(item)) === wantComplete
        : true),
  });
}

export async function findAdminProjectById(id: string): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const row = await requireProjectDetailRow(prisma, id);
  return serializeProjectDetail(row);
}
