import "server-only";

import {
  isProjectComplete,
  isProjectReadyToPublish,
} from "@/features/projects/completeness";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import type {
  AdminProjectListQuery,
  ProjectDetail,
  ProjectListQuery,
  ProjectListResponse,
  ProjectSummary,
} from "@/features/projects/schemas";
import {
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

export async function findPublishedSitemapProjects(
  limit = 1000,
): Promise<ProjectSummary[]> {
  const prisma = getPrisma();
  const rows = await prisma.project.findMany({
    where: { publicationStatus: PublicationStatus.PUBLISHED },
    select: projectSitemapSelect,
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    take: limit,
  });
  return rows.map((row) => serializeProjectSummary(row));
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
