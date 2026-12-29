import "server-only";

import { normalizeProjectAreaKeyInput } from "@/features/projects/areas";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import { normalizeProjectFaq } from "@/features/projects/faq";
import { collectProjectPreviewImages } from "@/features/projects/image";
import { resolveProjectCoordinates } from "@/features/projects/location";
import {
  projectDetailSchema,
  projectSummarySchema,
  type ProjectDetail,
  type ProjectSummary,
  type UpdateProjectEditorInput,
} from "@/features/projects/schemas";
import { normalizeProjectTags } from "@/features/projects/tags";
import {
  Prisma,
  type ProjectProductType,
  type PublicationStatus,
  type SalesStatus,
} from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import { normalizeNullableText } from "@/lib/format";
import {
  hasPrismaCode,
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";

export const projectSitemapSelect = {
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
  areaKey: true,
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
} satisfies Prisma.ProjectSelect;

export const projectSummarySelect = {
  ...projectSitemapSelect,
  page: {
    select: {
      blocks: true,
    },
  },
} satisfies Prisma.ProjectSelect;

export const projectOptionSelect = {
  id: true,
  slug: true,
  name: true,
  location: true,
} satisfies Prisma.ProjectSelect;

export const publicProjectDetailSelect = {
  ...projectSummarySelect,
  page: {
    select: {
      blocks: true,
      version: true,
    },
  },
} satisfies Prisma.ProjectSelect;

export const projectDetailInclude = {
  page: {
    select: {
      blocks: true,
      version: true,
    },
  },
} satisfies Prisma.ProjectInclude;

export type ProjectSummaryRow = Omit<
  Prisma.ProjectGetPayload<{ select: typeof projectSummarySelect }>,
  "page"
> & {
  page?: { blocks: unknown } | null;
};

export interface ProjectSelectorOption {
  id: string;
  slug: string;
  name: string;
  location: string | null;
}

export type ProjectDetailRow =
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

export function serializeProjectSummary(
  row: Omit<ProjectSummaryRow, "updatedAt"> & { updatedAt?: Date },
): ProjectSummary {
  const areaKey = normalizeProjectAreaKeyInput(row.areaKey);
  const coordinates = resolveProjectCoordinates({
    blocks: row.page?.blocks,
    location: row.location,
    areaKey,
  });
  const previewImages = collectProjectPreviewImages({
    thumbnailUrl: row.thumbnailUrl,
    blocks: row.page?.blocks,
  });

  return projectSummarySchema.parse({
    ...row,
    areaKey,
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

export function serializeProjectDetail(
  row: ProjectDetailRow & { createdAt?: Date },
): ProjectDetail {
  const areaKey = normalizeProjectAreaKeyInput(row.areaKey);
  const coordinates = resolveProjectCoordinates({
    blocks: row.page?.blocks,
    location: row.location,
    areaKey,
  });
  const previewImages = collectProjectPreviewImages({
    thumbnailUrl: row.thumbnailUrl,
    blocks: row.page?.blocks,
  });

  return projectDetailSchema.parse({
    ...row,
    areaKey,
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

export function rethrowKnownProjectError(error: unknown): never {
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

export function normalizeEditorMetadata(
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
      if (value === null) {
        target[key] = Prisma.DbNull;
      } else if (key === "analysis" && value && typeof value === "object") {
        const { faq, ...rest } = value as Record<string, unknown>;
        const normalizedFaq = normalizeProjectFaq(
          faq as Parameters<typeof normalizeProjectFaq>[0],
        );
        target[key] = (
          normalizedFaq.length > 0 ? { ...rest, faq: normalizedFaq } : rest
        ) as Prisma.InputJsonValue;
      } else {
        target[key] = value as Prisma.InputJsonValue;
      }
    }
  }

  if (metadata.productType !== undefined) {
    data.productType = metadata.productType as ProjectProductType;
  }
  if (metadata.areaKey !== undefined) {
    data.areaKey = normalizeProjectAreaKeyInput(metadata.areaKey);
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

export function projectVersionConflict(
  projectVersion: number,
  pageVersion: number,
) {
  return new ApiError(
    "Dự án đã được cập nhật từ phiên làm việc khác; hãy tải lại trước khi lưu.",
    {
      status: 409,
      code: "PROJECT_VERSION_CONFLICT",
      details: { serverState: { projectVersion, pageVersion } },
    },
  );
}

export function assertProjectCompletenessForPublish(
  summary: ProjectSummary,
): void {
  const issues = getProjectCompletenessIssues(summary);
  if (issues.length > 0) {
    throw new ApiError("Dự án chưa đủ điều kiện xuất bản.", {
      status: 400,
      code: "PROJECT_INCOMPLETE",
      details: { issues },
    });
  }
}

export function buildCandidateSummaryForCompleteness(
  current: Prisma.ProjectGetPayload<{ include: typeof projectDetailInclude }>,
  rawMetadata: EditorMetadataInput | undefined,
  normalizedMetadata: Prisma.ProjectUpdateManyMutationInput,
  transition: { publicationStatus: PublicationStatus; publishedAt: Date | null },
): ProjectSummary {
  const merged = {
    ...current,
    ...(normalizedMetadata as Partial<ProjectSummaryRow>),
    legalDossier:
      rawMetadata &&
      Object.prototype.hasOwnProperty.call(rawMetadata, "legalDossier")
        ? (rawMetadata.legalDossier ?? null)
        : current.legalDossier,
    analysis:
      rawMetadata &&
      Object.prototype.hasOwnProperty.call(rawMetadata, "analysis")
        ? (rawMetadata.analysis ?? null)
        : current.analysis,
    publicationStatus: transition.publicationStatus,
    publishedAt: transition.publishedAt,
    updatedAt: new Date(),
  };
  return serializeProjectSummary(merged as ProjectSummaryRow);
}
