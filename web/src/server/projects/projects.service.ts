import "server-only";

import {
  getProjectCompletenessIssues,
  isProjectComplete,
} from "@/features/projects/completeness";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import { collectProjectPreviewImages } from "@/features/projects/image";
import { resolveProjectCoordinates } from "@/features/projects/location";
import { normalizeProjectTags } from "@/features/projects/tags";
import {
  projectDetailSchema,
  projectSummarySchema,
  type AdminProjectListQuery,
  type CreateProjectInput,
  type ProjectDetail,
  type ProjectListQuery,
  type ProjectListResponse,
  type ProjectSummary,
  type UpdateProjectEditorInput,
  type UpdateProjectMetadataInput,
  type UpdateProjectPageInput,
} from "@/features/projects/schemas";
import {
  Prisma,
  ProjectProductType,
  PublicationStatus,
  SalesStatus,
} from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import { buildPaginationMeta, paginateItems } from "@/lib/api/pagination";
import { normalizeNullableText, slugifyVietnamese } from "@/lib/format";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { deleteDraftEntity } from "@/server/db/draft-delete";
import { getPrisma } from "@/server/db/prisma";
import {
  hasPrismaCode,
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";
import {
  resolvePublicationTransition,
  type ProjectPublicationAction,
} from "@/server/projects/publication-policy";
import { resolvePublicationAuditAction } from "@/server/publication-transition";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

const projectSummarySelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  thumbnailUrl: true,
  publicationStatus: true,
  contentVersion: true,
  productType: true,
  salesStatus: true,
  handoverTime: true,
  location: true,
  priceRange: true,
  minPriceBillion: true,
  maxPriceBillion: true,
  photoTakenAt: true,
  legalStatus: true,
  legalSourceUrl: true,
  legalCheckedAt: true,
  legalDossier: true,
  priceAsOf: true,
  expectedYield: true,
  yieldAssumptions: true,
  analystName: true,
  reviewerName: true,
  commercialDisclosure: true,
  imageRightsConfirmed: true,
  features: true,
  tags: true,
  analysis: true,
  featured: true,
  sortOrder: true,
  seoTitle: true,
  seoDescription: true,
  publishedAt: true,
  updatedAt: true,
  page: {
    select: {
      blocks: true,
    },
  },
} satisfies Prisma.ProjectSelect;

const publicProjectDetailSelect = {
  ...projectSummarySelect,
  page: {
    select: {
      blocks: true,
      version: true,
    },
  },
} satisfies Prisma.ProjectSelect;

const projectDetailInclude = {
  page: {
    select: {
      blocks: true,
      version: true,
    },
  },
} satisfies Prisma.ProjectInclude;

type ProjectSummaryRow = Prisma.ProjectGetPayload<{
  select: typeof projectSummarySelect;
}>;

type ProjectDetailRow =
  | Prisma.ProjectGetPayload<{ include: typeof projectDetailInclude }>
  | Prisma.ProjectGetPayload<{ select: typeof publicProjectDetailSelect }>;

type EditorMetadataInput = NonNullable<UpdateProjectEditorInput["metadata"]>;

const TRIMMED_METADATA_KEYS = ["name", "slug"] as const;

const NULLABLE_TEXT_METADATA_KEYS = [
  "description",
  "thumbnailUrl",
  "location",
  "priceRange",
  "photoTakenAt",
  "handoverTime",
  "legalStatus",
  "legalSourceUrl",
  "expectedYield",
  "yieldAssumptions",
  "analystName",
  "reviewerName",
  "commercialDisclosure",
  "seoTitle",
  "seoDescription",
] as const;

const PASSTHROUGH_METADATA_KEYS = [
  "minPriceBillion",
  "maxPriceBillion",
  "imageRightsConfirmed",
  "featured",
  "sortOrder",
] as const;

const DATE_METADATA_KEYS = ["legalCheckedAt", "priceAsOf"] as const;
const JSON_NULLABLE_METADATA_KEYS = ["legalDossier", "analysis"] as const;

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function serializeProjectSummary(
  row: Omit<ProjectSummaryRow, "updatedAt"> & { updatedAt?: Date },
): ProjectSummary {
  const coordinates = resolveProjectCoordinates({
    blocks: row.page?.blocks,
    location: row.location,
  });
  const previewImages = collectProjectPreviewImages({
    thumbnailUrl: row.thumbnailUrl,
    blocks: row.page?.blocks,
  });

  return projectSummarySchema.parse({
    ...row,
    previewImages,
    features: toStringArray(row.features),
    tags: normalizeProjectTags(toStringArray(row.tags)),
    coordinates,
    legalCheckedAt: toIso(row.legalCheckedAt),
    priceAsOf: toIso(row.priceAsOf),
    publishedAt: toIso(row.publishedAt),
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : undefined,
  });
}

function serializeProjectDetail(
  row: ProjectDetailRow & { createdAt?: Date },
): ProjectDetail {
  const coordinates = resolveProjectCoordinates({
    blocks: row.page?.blocks,
    location: row.location,
  });
  const previewImages = collectProjectPreviewImages({
    thumbnailUrl: row.thumbnailUrl,
    blocks: row.page?.blocks,
  });

  return projectDetailSchema.parse({
    ...row,
    previewImages,
    features: toStringArray(row.features),
    tags: normalizeProjectTags(toStringArray(row.tags)),
    coordinates,
    legalCheckedAt: toIso(row.legalCheckedAt),
    priceAsOf: toIso(row.priceAsOf),
    publishedAt: toIso(row.publishedAt),
    updatedAt: row.updatedAt.toISOString(),
    createdAt: row.createdAt ? row.createdAt.toISOString() : undefined,
    page: row.page
      ? {
          blocks: Array.isArray(row.page.blocks) ? row.page.blocks : [],
          version: typeof row.page.version === "number" ? row.page.version : 1,
        }
      : null,
  });
}

function rethrowKnownProjectError(error: unknown): never {
  if (error instanceof ApiError) throw error;

  const dbError = toDiagnosticDatabaseError(error);
  if (dbError) throw dbError;

  if (hasPrismaCode(error, "P2034")) {
    throw new ApiError(
      "Dự án đang được cập nhật đồng thời; vui lòng tải lại trước khi lưu.",
      { status: 409, code: "PROJECT_VERSION_CONFLICT" },
    );
  }

  if (isPrismaUniqueConstraintError(error)) {
    throw new ApiError("Slug dự án đã tồn tại.", {
      status: 409,
      code: "PROJECT_SLUG_CONFLICT",
    });
  }

  if (hasPrismaCode(error, "P2025")) {
    throw new ApiError("Không tìm thấy dự án.", {
      status: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }

  throw error;
}

function normalizeEditorMetadata(
  metadata: UpdateProjectEditorInput["metadata"],
): Prisma.ProjectUpdateManyMutationInput {
  if (!metadata) return {};

  const data: Prisma.ProjectUpdateManyMutationInput = {};
  const target = data as Record<string, unknown>;
  const source = metadata as Record<string, unknown>;

  for (const key of TRIMMED_METADATA_KEYS) {
    const value = metadata[key];
    if (value !== undefined) target[key] = value.trim();
  }

  for (const key of NULLABLE_TEXT_METADATA_KEYS) {
    const value = metadata[key];
    if (value !== undefined) {
      target[key] = normalizeNullableText(value);
    }
  }

  for (const key of PASSTHROUGH_METADATA_KEYS) {
    if (metadata[key] !== undefined) target[key] = metadata[key];
  }

  for (const key of DATE_METADATA_KEYS) {
    const value = metadata[key];
    if (value !== undefined) {
      target[key] = value ? new Date(value) : null;
    }
  }

  for (const key of JSON_NULLABLE_METADATA_KEYS) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const value = metadata[key];
      target[key] =
        value === null ? Prisma.DbNull : (value as Prisma.InputJsonValue);
    }
  }

  if (metadata.productType !== undefined) {
    data.productType = metadata.productType as ProjectProductType;
  }
  if (metadata.salesStatus !== undefined) {
    data.salesStatus = metadata.salesStatus as SalesStatus;
  }
  if (metadata.features !== undefined) {
    data.features = metadata.features
      .map((item) => item.trim())
      .filter(Boolean) as Prisma.InputJsonValue;
  }
  if (metadata.tags !== undefined) {
    data.tags = normalizeProjectTags(metadata.tags) as Prisma.InputJsonValue;
  }

  return data;
}

function projectVersionConflict(projectVersion: number, pageVersion: number) {
  return new ApiError(
    "Dự án đã được cập nhật từ phiên làm việc khác; hãy tải lại trước khi lưu.",
    {
      status: 409,
      code: "PROJECT_VERSION_CONFLICT",
      details: { serverState: { projectVersion, pageVersion } },
    },
  );
}

function assertProjectCompletenessForPublish(summary: ProjectSummary): void {
  const issues = getProjectCompletenessIssues(summary);
  if (issues.length > 0) {
    throw new ApiError("Dự án chưa đủ điều kiện xuất bản.", {
      status: 400,
      code: "PROJECT_INCOMPLETE",
      details: { issues },
    });
  }
}

async function requireProjectDetailRow(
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

function buildCandidateSummaryForCompleteness(
  current: Prisma.ProjectGetPayload<{ include: typeof projectDetailInclude }>,
  rawMetadata: EditorMetadataInput | undefined,
  normalizedMetadata: Prisma.ProjectUpdateManyMutationInput,
  transition: { publicationStatus: PublicationStatus; publishedAt: Date | null },
): ProjectSummary {
  const merged = {
    ...current,
    ...(normalizedMetadata as Partial<ProjectSummaryRow>),
    legalDossier:
      rawMetadata && Object.prototype.hasOwnProperty.call(rawMetadata, "legalDossier")
        ? (rawMetadata.legalDossier ?? null)
        : current.legalDossier,
    analysis:
      rawMetadata && Object.prototype.hasOwnProperty.call(rawMetadata, "analysis")
        ? (rawMetadata.analysis ?? null)
        : current.analysis,
    publicationStatus: transition.publicationStatus,
    publishedAt: transition.publishedAt,
    updatedAt: new Date(),
  };
  return serializeProjectSummary(merged as ProjectSummaryRow);
}

/**
 * Persists page blocks first and project metadata second inside `$transaction`,
 * with compensating page rollback so partial state cannot persist on D1 when transactions are emulated.
 */
async function persistProjectEditorAtomically(input: {
  prisma: PrismaClientInstance;
  id: string;
  currentPage: { blocks: Prisma.JsonValue; version: number } | null;
  expectedProjectVersion: number;
  expectedPageVersion: number;
  blocks: UpdateProjectEditorInput["blocks"];
  metadata: Prisma.ProjectUpdateManyMutationInput;
  transition: { publicationStatus: PublicationStatus; publishedAt: Date | null };
}): Promise<void> {
  const {
    prisma,
    id,
    currentPage,
    expectedProjectVersion,
    expectedPageVersion,
    blocks,
    metadata,
    transition,
  } = input;

  let pageMutated = false;

  try {
    await prisma.$transaction(async (tx) => {
      if (currentPage) {
        const pageUpdate = await tx.projectPage.updateMany({
          where: { projectId: id, version: expectedPageVersion },
          data: {
            blocks: blocks as unknown as Prisma.InputJsonValue,
            version: { increment: 1 },
          },
        });
        if (pageUpdate.count !== 1) {
          const latest = await tx.project.findUnique({
            where: { id },
            select: {
              contentVersion: true,
              page: { select: { version: true } },
            },
          });
          throw projectVersionConflict(
            latest?.contentVersion ?? expectedProjectVersion,
            latest?.page?.version ?? expectedPageVersion,
          );
        }
      } else {
        await tx.projectPage.create({
          data: {
            projectId: id,
            blocks: blocks as unknown as Prisma.InputJsonValue,
            version: expectedPageVersion + 1,
          },
        });
      }
      pageMutated = true;

      const projectUpdate = await tx.project.updateMany({
        where: { id, contentVersion: expectedProjectVersion },
        data: {
          ...metadata,
          ...transition,
          contentVersion: { increment: 1 },
        },
      });

      if (projectUpdate.count !== 1) {
        const latest = await tx.project.findUnique({
          where: { id },
          select: {
            contentVersion: true,
            page: { select: { version: true } },
          },
        });
        throw projectVersionConflict(
          latest?.contentVersion ?? expectedProjectVersion,
          latest?.page?.version ?? expectedPageVersion,
        );
      }
    });
  } catch (error) {
    if (pageMutated) {
      if (currentPage) {
        await prisma.projectPage
          .updateMany({
            where: { projectId: id, version: expectedPageVersion + 1 },
            data: {
              blocks: currentPage.blocks as Prisma.InputJsonValue,
              version: currentPage.version,
            },
          })
          .catch((rollbackError: unknown) => {
            console.error(
              `Failed to rollback projectPage for project ${id}:`,
              rollbackError,
            );
          });
      } else {
        await prisma.projectPage
          .deleteMany({
            where: { projectId: id, version: expectedPageVersion + 1 },
          })
          .catch((rollbackError: unknown) => {
            console.error(
              `Failed to rollback created projectPage for project ${id}:`,
              rollbackError,
            );
          });
      }
    }
    throw error;
  }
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
      (query.completeness ? isProjectComplete(item) === wantComplete : true),
  });
}

export async function findAdminProjectById(id: string): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const row = await requireProjectDetailRow(prisma, id);
  return serializeProjectDetail(row);
}

export async function createProject(
  input: CreateProjectInput,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const slug = slugifyVietnamese(input.name);
  if (!slug) {
    throw new ApiError("Tên dự án không thể tạo slug hợp lệ.", {
      status: 400,
      code: "PROJECT_SLUG_INVALID",
    });
  }

  try {
    const created = await prisma.project.create({
      data: {
        name: input.name.trim(),
        slug,
        publicationStatus: PublicationStatus.DRAFT,
        page: { create: { blocks: [] } },
      },
      include: projectDetailInclude,
    });

    await recordAudit({
      actor,
      action: "PROJECT_CREATED",
      entityType: "project",
      entityId: created.id,
      afterState: {
        slug: created.slug,
        publicationStatus: created.publicationStatus,
        contentVersion: created.contentVersion,
      },
    });

    return serializeProjectDetail(created);
  } catch (error: unknown) {
    rethrowKnownProjectError(error);
  }
}

/** @deprecated Prefer `updateProjectEditor` for atomic metadata + block updates. */
export async function updateProjectMetadata(
  id: string,
  input: UpdateProjectMetadataInput,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  try {
    const data = normalizeEditorMetadata(input);
    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...data,
        contentVersion: { increment: 1 },
      },
      include: projectDetailInclude,
    });

    await recordAudit({
      actor,
      action: "PROJECT_UPDATED",
      entityType: "project",
      entityId: id,
      afterState: {
        slug: updated.slug,
        contentVersion: updated.contentVersion,
      },
    });

    return serializeProjectDetail(updated);
  } catch (error: unknown) {
    rethrowKnownProjectError(error);
  }
}

/** @deprecated Prefer `updateProjectEditor` for atomic metadata + block updates. */
export async function updateProjectPage(
  id: string,
  input: UpdateProjectPageInput,
) {
  const prisma = getPrisma();
  const result = await prisma.projectPage.updateMany({
    where: { projectId: id, version: input.expectedVersion },
    data: {
      blocks: input.blocks as unknown as Prisma.InputJsonValue,
      version: { increment: 1 },
    },
  });

  if (result.count === 0) {
    const page = await prisma.projectPage.findUnique({
      where: { projectId: id },
      select: { id: true },
    });

    if (!page) {
      throw new ApiError("Không tìm thấy trang nội dung của dự án.", {
        status: 404,
        code: "PROJECT_PAGE_NOT_FOUND",
      });
    }

    throw new ApiError(
      "Nội dung trang đã được cập nhật từ phiên khác; vui lòng tải lại trước khi lưu.",
      { status: 409, code: "PROJECT_VERSION_CONFLICT" },
    );
  }

  const updated = await prisma.projectPage.findUniqueOrThrow({
    where: { projectId: id },
    select: { blocks: true, version: true },
  });

  return {
    blocks: Array.isArray(updated.blocks) ? updated.blocks : [],
    version: updated.version,
  };
}

export async function updateProjectEditor(
  id: string,
  input: UpdateProjectEditorInput,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  try {
    const current = await requireProjectDetailRow(prisma, id);
    const currentPageVersion = current.page?.version ?? 1;
    if (
      current.contentVersion !== input.expectedProjectVersion ||
      currentPageVersion !== input.expectedPageVersion
    ) {
      throw projectVersionConflict(current.contentVersion, currentPageVersion);
    }

    const metadata = normalizeEditorMetadata(input.metadata);
    const transition = resolvePublicationTransition(
      current.publicationStatus,
      current.publishedAt,
      input.requestedPublicationAction,
    );

    if (input.requestedPublicationAction === "PUBLISH") {
      const candidateSummary = buildCandidateSummaryForCompleteness(
        current,
        input.metadata,
        metadata,
        transition,
      );
      assertProjectCompletenessForPublish(candidateSummary);
    }

    await persistProjectEditorAtomically({
      prisma,
      id,
      currentPage: current.page,
      expectedProjectVersion: input.expectedProjectVersion,
      expectedPageVersion: input.expectedPageVersion,
      blocks: input.blocks,
      metadata,
      transition,
    });

    const updated = await requireProjectDetailRow(prisma, id);

    await recordAudit({
      actor,
      action: resolvePublicationAuditAction(
        "PROJECT",
        input.requestedPublicationAction,
        "PROJECT_EDITOR_SAVED",
      ),
      entityType: "project",
      entityId: id,
      beforeState: {
        publicationStatus: current.publicationStatus,
        contentVersion: current.contentVersion,
      },
      afterState: {
        publicationStatus: updated.publicationStatus,
        contentVersion: updated.contentVersion,
      },
    });

    return serializeProjectDetail(updated);
  } catch (error: unknown) {
    rethrowKnownProjectError(error);
  }
}

async function transitionProjectPublication(
  id: string,
  action: ProjectPublicationAction,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const current = await requireProjectDetailRow(prisma, id);

  if (action === "PUBLISH") {
    assertProjectCompletenessForPublish(serializeProjectSummary(current));
  }

  const transition = resolvePublicationTransition(
    current.publicationStatus,
    current.publishedAt,
    action,
  );

  const updated = await prisma.project.update({
    where: { id },
    data: {
      ...transition,
      contentVersion: { increment: 1 },
    },
    include: projectDetailInclude,
  });

  await recordAudit({
    actor,
    action: resolvePublicationAuditAction("PROJECT", action, "PROJECT_UPDATED"),
    entityType: "project",
    entityId: id,
    beforeState: { publicationStatus: current.publicationStatus },
    afterState: { publicationStatus: updated.publicationStatus },
  });

  return serializeProjectDetail(updated);
}

/** @deprecated Prefer `updateProjectEditor` with `requestedPublicationAction: "PUBLISH"`. */
export async function publishProject(
  id: string,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  return transitionProjectPublication(id, "PUBLISH", actor);
}

/** @deprecated Prefer `updateProjectEditor` with `requestedPublicationAction: "ARCHIVE"`. */
export async function archiveProject(
  id: string,
  actor?: AdminActorProfile,
): Promise<void> {
  await transitionProjectPublication(id, "ARCHIVE", actor);
}

export async function removeDraftProject(
  id: string,
  actor?: AdminActorProfile,
): Promise<void> {
  const prisma = getPrisma();
  await deleteDraftEntity({
    id,
    actor,
    entityType: "project",
    auditAction: "PROJECT_DRAFT_DELETED",
    notFoundError: {
      message: "Không tìm thấy dự án.",
      code: "PROJECT_NOT_FOUND",
    },
    requiresDraftError: {
      message:
        "Chỉ có thể xóa vĩnh viễn dự án ở trạng thái bản nháp; hãy lưu trữ dự án đã xuất bản.",
      code: "PROJECT_DELETE_REQUIRES_DRAFT",
    },
    deleteDraft: () =>
      prisma.project.deleteMany({
        where: { id, publicationStatus: PublicationStatus.DRAFT },
      }),
    findExists: () =>
      prisma.project.findUnique({ where: { id }, select: { id: true } }),
  });
}
