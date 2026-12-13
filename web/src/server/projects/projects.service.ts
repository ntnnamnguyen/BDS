import "server-only";

import {
  getProjectCompletenessIssues,
  isProjectComplete,
} from "@/features/projects/completeness";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import { resolveProjectCoordinates } from "@/features/projects/location";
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
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
import {
  resolvePublicationTransition,
  type ProjectPublicationAction,
} from "@/server/projects/publication-policy";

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

function toIso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

function serializeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  const page = row.page as { blocks?: unknown } | null | undefined;
  const coordinates = resolveProjectCoordinates({
    blocks: page?.blocks,
    location: typeof row.location === "string" ? row.location : null,
  });

  return projectSummarySchema.parse({
    ...row,
    features: Array.isArray(row.features) ? row.features : [],
    coordinates,
    legalCheckedAt: toIso(row.legalCheckedAt as Date | null | undefined),
    priceAsOf: toIso(row.priceAsOf as Date | null | undefined),
    publishedAt: toIso(row.publishedAt as Date | null | undefined),
    updatedAt:
      row.updatedAt instanceof Date ? row.updatedAt.toISOString() : undefined,
  });
}

function serializeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  const page = row.page as { blocks?: unknown; version?: number } | null;
  const coordinates = resolveProjectCoordinates({
    blocks: page?.blocks,
    location: typeof row.location === "string" ? row.location : null,
  });

  return projectDetailSchema.parse({
    ...row,
    features: Array.isArray(row.features) ? row.features : [],
    coordinates,
    legalCheckedAt: toIso(row.legalCheckedAt as Date | null | undefined),
    priceAsOf: toIso(row.priceAsOf as Date | null | undefined),
    publishedAt: toIso(row.publishedAt as Date | null | undefined),
    updatedAt:
      row.updatedAt instanceof Date ? row.updatedAt.toISOString() : undefined,
    createdAt:
      row.createdAt instanceof Date ? row.createdAt.toISOString() : undefined,
    page: page
      ? {
          blocks: Array.isArray(page.blocks) ? page.blocks : [],
          version: typeof page.version === "number" ? page.version : 1,
        }
      : null,
  });
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === code
  );
}

function rethrowKnownProjectError(error: unknown): never {
  if (error instanceof ApiError) throw error;

  if (hasPrismaCode(error, "P2034")) {
    throw new ApiError(
      "Dự án đang được cập nhật đồng thời; vui lòng tải lại trước khi lưu.",
      { status: 409, code: "PROJECT_VERSION_CONFLICT" },
    );
  }

  if (hasPrismaCode(error, "P2002")) {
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

function normalizeNullableText(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return value.trim() || null;
}

function normalizeEditorMetadata(
  metadata: UpdateProjectEditorInput["metadata"],
): Prisma.ProjectUpdateManyMutationInput {
  if (!metadata) return {};

  const data: Prisma.ProjectUpdateManyMutationInput = {};

  if (metadata.name !== undefined) data.name = metadata.name.trim();
  if (metadata.slug !== undefined) data.slug = metadata.slug.trim();
  if (metadata.description !== undefined) {
    data.description = normalizeNullableText(metadata.description);
  }
  if (metadata.thumbnailUrl !== undefined) {
    data.thumbnailUrl = normalizeNullableText(metadata.thumbnailUrl);
  }
  if (metadata.location !== undefined) {
    data.location = normalizeNullableText(metadata.location);
  }
  if (metadata.productType !== undefined) {
    data.productType = metadata.productType as ProjectProductType;
  }
  if (metadata.priceRange !== undefined) {
    data.priceRange = normalizeNullableText(metadata.priceRange);
  }
  if (metadata.minPriceBillion !== undefined) {
    data.minPriceBillion = metadata.minPriceBillion;
  }
  if (metadata.maxPriceBillion !== undefined) {
    data.maxPriceBillion = metadata.maxPriceBillion;
  }
  if (metadata.photoTakenAt !== undefined) {
    data.photoTakenAt = normalizeNullableText(metadata.photoTakenAt);
  }
  if (metadata.salesStatus !== undefined) {
    data.salesStatus = metadata.salesStatus as SalesStatus;
  }
  if (metadata.legalStatus !== undefined) {
    data.legalStatus = normalizeNullableText(metadata.legalStatus);
  }
  if (metadata.legalSourceUrl !== undefined) {
    data.legalSourceUrl = normalizeNullableText(metadata.legalSourceUrl);
  }
  if (metadata.legalCheckedAt !== undefined) {
    data.legalCheckedAt = metadata.legalCheckedAt
      ? new Date(metadata.legalCheckedAt)
      : null;
  }
  if (metadata.priceAsOf !== undefined) {
    data.priceAsOf = metadata.priceAsOf ? new Date(metadata.priceAsOf) : null;
  }
  if (metadata.expectedYield !== undefined) {
    data.expectedYield = normalizeNullableText(metadata.expectedYield);
  }
  if (metadata.yieldAssumptions !== undefined) {
    data.yieldAssumptions = normalizeNullableText(metadata.yieldAssumptions);
  }
  if (metadata.analystName !== undefined) {
    data.analystName = normalizeNullableText(metadata.analystName);
  }
  if (metadata.reviewerName !== undefined) {
    data.reviewerName = normalizeNullableText(metadata.reviewerName);
  }
  if (metadata.commercialDisclosure !== undefined) {
    data.commercialDisclosure = normalizeNullableText(
      metadata.commercialDisclosure,
    );
  }
  if (metadata.imageRightsConfirmed !== undefined) {
    data.imageRightsConfirmed = metadata.imageRightsConfirmed;
  }
  if (metadata.featured !== undefined) {
    data.featured = metadata.featured;
  }
  if (metadata.sortOrder !== undefined) {
    data.sortOrder = metadata.sortOrder;
  }
  if (metadata.features !== undefined) {
    data.features = metadata.features
      .map((item) => item.trim())
      .filter(Boolean) as Prisma.InputJsonValue;
  }
  if (Object.prototype.hasOwnProperty.call(metadata, "legalDossier")) {
    data.legalDossier =
      metadata.legalDossier === null
        ? Prisma.DbNull
        : (metadata.legalDossier as unknown as Prisma.InputJsonValue);
  }
  if (Object.prototype.hasOwnProperty.call(metadata, "analysis")) {
    data.analysis =
      metadata.analysis === null
        ? Prisma.DbNull
        : (metadata.analysis as unknown as Prisma.InputJsonValue);
  }
  if (metadata.seoTitle !== undefined) {
    data.seoTitle = normalizeNullableText(metadata.seoTitle);
  }
  if (metadata.seoDescription !== undefined) {
    data.seoDescription = normalizeNullableText(metadata.seoDescription);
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

function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
) {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function hasPersistedProjects(): Promise<boolean> {
  const prisma = getPrisma();
  return (await prisma.project.count()) > 0;
}

export async function findPublishedProjects(
  query: ProjectListQuery = {},
): Promise<ProjectListResponse> {
  const prisma = getPrisma();
  const page = query.page ?? 1;
  const limit = query.limit ?? 12;
  const search = query.search?.trim();

  const where: Prisma.ProjectWhereInput = {
    publicationStatus: PublicationStatus.PUBLISHED,
    ...(query.featured !== undefined ? { featured: query.featured } : {}),
    ...(query.salesStatus ? { salesStatus: query.salesStatus } : {}),
    ...(query.productType
      ? { productType: query.productType as ProjectProductType }
      : {}),
  };

  if (search || query.budget || query.minLegalMilestones) {
    const candidates = await prisma.project.findMany({
      where,
      select: projectSummarySelect,
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
    });
    const serialized = candidates
      .map(serializeProjectSummary)
      .filter((item) => matchesProjectQueryFilters(item, query));
    const start = (page - 1) * limit;
    return paginate(
      serialized.slice(start, start + limit),
      serialized.length,
      page,
      limit,
    );
  }

  const skip = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    prisma.project.findMany({
      where,
      select: projectSummarySelect,
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { updatedAt: "desc" }],
      skip,
      take: limit,
    }),
    prisma.project.count({ where }),
  ]);

  return paginate(rows.map(serializeProjectSummary), total, page, limit);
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
    .map(serializeProjectDetail);
}

export async function findAdminProjects(
  query: AdminProjectListQuery = {},
): Promise<ProjectListResponse> {
  const prisma = getPrisma();
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const search = query.search?.trim();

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

  if (query.completeness || search || query.budget || query.minLegalMilestones) {
    const candidates = await prisma.project.findMany({
      where,
      include: projectDetailInclude,
      orderBy: [{ updatedAt: "desc" }],
    });

    const wantComplete = query.completeness === "complete";
    const serialized = candidates
      .map(serializeProjectDetail)
      .filter((item) => matchesProjectQueryFilters(item, query))
      .filter((item) =>
        query.completeness ? isProjectComplete(item) === wantComplete : true,
      );

    const start = (page - 1) * limit;
    return paginate(
      serialized.slice(start, start + limit),
      serialized.length,
      page,
      limit,
    );
  }

  const skip = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    prisma.project.findMany({
      where,
      include: projectDetailInclude,
      orderBy: [{ updatedAt: "desc" }],
      skip,
      take: limit,
    }),
    prisma.project.count({ where }),
  ]);

  return paginate(rows.map(serializeProjectSummary), total, page, limit);
}

export async function findAdminProjectById(id: string): Promise<ProjectDetail> {
  const prisma = getPrisma();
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

  return serializeProjectDetail(row);
}

export async function createProject(
  input: CreateProjectInput,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  const prisma = getPrisma();
  const slug = slugify(input.name);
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
    const current = await prisma.project.findUnique({
      where: { id },
      include: projectDetailInclude,
    });

    if (!current) {
      throw new ApiError("Không tìm thấy dự án.", {
        status: 404,
        code: "PROJECT_NOT_FOUND",
      });
    }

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

    const candidateSummary = serializeProjectSummary({
      ...current,
      ...metadata,
      ...transition,
      updatedAt: new Date(),
    });

    if (input.requestedPublicationAction === "PUBLISH") {
      const issues = getProjectCompletenessIssues(candidateSummary);
      if (issues.length > 0) {
        throw new ApiError("Dự án chưa đủ điều kiện xuất bản.", {
          status: 400,
          code: "PROJECT_INCOMPLETE",
          details: { issues },
        });
      }
    }

    const projectUpdate = await prisma.project.updateMany({
      where: { id, contentVersion: input.expectedProjectVersion },
      data: {
        ...metadata,
        ...transition,
        contentVersion: { increment: 1 },
      },
    });

    if (projectUpdate.count !== 1) {
      const latest = await prisma.project.findUnique({
        where: { id },
        select: {
          contentVersion: true,
          page: { select: { version: true } },
        },
      });
      throw projectVersionConflict(
        latest?.contentVersion ?? input.expectedProjectVersion,
        latest?.page?.version ?? input.expectedPageVersion,
      );
    }

    if (current.page) {
      const pageUpdate = await prisma.projectPage.updateMany({
        where: { projectId: id, version: input.expectedPageVersion },
        data: {
          blocks: input.blocks as unknown as Prisma.InputJsonValue,
          version: { increment: 1 },
        },
      });
      if (pageUpdate.count !== 1) {
        throw projectVersionConflict(
          input.expectedProjectVersion,
          input.expectedPageVersion,
        );
      }
    } else {
      await prisma.projectPage.create({
        data: {
          projectId: id,
          blocks: input.blocks as unknown as Prisma.InputJsonValue,
          version: input.expectedPageVersion + 1,
        },
      });
    }

    const updated = await prisma.project.findUniqueOrThrow({
      where: { id },
      include: projectDetailInclude,
    });

    const auditAction =
      input.requestedPublicationAction === "PUBLISH"
        ? "PROJECT_PUBLISHED"
        : input.requestedPublicationAction === "ARCHIVE"
          ? "PROJECT_ARCHIVED"
          : input.requestedPublicationAction === "RESTORE_DRAFT"
            ? "PROJECT_RESTORED_DRAFT"
            : "PROJECT_EDITOR_SAVED";

    await recordAudit({
      actor,
      action: auditAction,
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
  const current = await prisma.project.findUnique({
    where: { id },
    include: projectDetailInclude,
  });

  if (!current) {
    throw new ApiError("Không tìm thấy dự án.", {
      status: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }

  if (action === "PUBLISH") {
    const summary = serializeProjectSummary(current);
    const issues = getProjectCompletenessIssues(summary);
    if (issues.length > 0) {
      throw new ApiError("Dự án chưa đủ điều kiện xuất bản.", {
        status: 400,
        code: "PROJECT_INCOMPLETE",
        details: { issues },
      });
    }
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

  const auditAction =
    action === "PUBLISH"
      ? "PROJECT_PUBLISHED"
      : action === "ARCHIVE"
        ? "PROJECT_ARCHIVED"
        : "PROJECT_RESTORED_DRAFT";

  await recordAudit({
    actor,
    action: auditAction,
    entityType: "project",
    entityId: id,
    beforeState: { publicationStatus: current.publicationStatus },
    afterState: { publicationStatus: updated.publicationStatus },
  });

  return serializeProjectDetail(updated);
}

export async function publishProject(
  id: string,
  actor?: AdminActorProfile,
): Promise<ProjectDetail> {
  return transitionProjectPublication(id, "PUBLISH", actor);
}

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
  const result = await prisma.project.deleteMany({
    where: { id, publicationStatus: PublicationStatus.DRAFT },
  });

  if (result.count === 1) {
    await recordAudit({
      actor,
      action: "PROJECT_DRAFT_DELETED",
      entityType: "project",
      entityId: id,
    });
    return;
  }

  const project = await prisma.project.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!project) {
    throw new ApiError("Không tìm thấy dự án.", {
      status: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }

  throw new ApiError(
    "Chỉ có thể xóa vĩnh viễn dự án ở trạng thái bản nháp; hãy lưu trữ dự án đã xuất bản.",
    { status: 409, code: "PROJECT_DELETE_REQUIRES_DRAFT" },
  );
}
