import "server-only";

import { cache } from "react";

import {
  getProjectCompletenessIssues,
  isProjectComplete,
  isProjectReadyToPublish,
} from "@/features/projects/completeness";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import { collectProjectPreviewImages } from "@/features/projects/image";
import { resolveProjectCoordinates } from "@/features/projects/location";
import { normalizeProjectAreaKeyInput } from "@/features/projects/areas";
import {
  rankRelatedProjects,
  type ProjectRelatedLinkItem,
} from "@/features/projects/related";
import { normalizeProjectTags } from "@/features/projects/tags";
import {
  parseAdminProjectListQuery,
  parseCreateProjectInput,
  parseProjectListQuery,
  parseUpdateProjectEditorInput,
  type AdminProjectListQuery,
  type CreateProjectInput,
  type ProjectDetail,
  type ProjectListQuery,
  type ProjectListResponse,
  type UpdateProjectEditorInput,
} from "@/features/projects/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import {
  isApiMockFallbackEnabled,
  isForcedProjectMockEnabled,
} from "@/lib/env.server";
import { normalizeNullableText } from "@/lib/format";
import {
  MOCK_PROJECTS,
  MOCK_PUBLIC_PROJECTS,
} from "@/lib/mocks/projects";
import {
  createProject,
  findAdminProjectById,
  findAdminProjects,
  findPublishedProjectBySlug,
  findPublishedProjectOptions,
  findPublishedProjects,
  findPublishedProjectsBySlugs,
  findPublishedSitemapProjects,
  findRelatedPublishedProjects,
  hasPersistedProjects,
  removeDraftProject,
  updateProjectEditor,
} from "@/server/projects/projects.service";
import type { ProjectSelectorOption } from "@/server/projects/projects.serialization";
import { resolvePublicationTransition } from "@/server/projects/publication-policy";

async function shouldServeMockProjects(): Promise<boolean> {
  if (!isApiMockFallbackEnabled()) return false;
  if (isForcedProjectMockEnabled()) return true;
  try {
    return !(await hasPersistedProjects());
  } catch {
    return true;
  }
}

const mockProjectOverrides = new Map<string, ProjectDetail>();
const mockDeletedProjectIds = new Set<string>();

type EditorMetadataInput = NonNullable<UpdateProjectEditorInput["metadata"]>;

function normalizeMockMetadata(
  input: EditorMetadataInput,
): EditorMetadataInput {
  return {
    ...input,
    ...(input.description !== undefined
      ? { description: normalizeNullableText(input.description) }
      : {}),
    ...(input.thumbnailUrl !== undefined
      ? { thumbnailUrl: normalizeNullableText(input.thumbnailUrl) }
      : {}),
    ...(input.location !== undefined
      ? { location: normalizeNullableText(input.location) }
      : {}),
    ...(input.areaKey !== undefined
      ? { areaKey: normalizeProjectAreaKeyInput(input.areaKey) }
      : {}),
    ...(input.priceRange !== undefined
      ? { priceRange: normalizeNullableText(input.priceRange) }
      : {}),
    ...(input.photoTakenAt !== undefined
      ? { photoTakenAt: normalizeNullableText(input.photoTakenAt) }
      : {}),
    ...(input.handoverTime !== undefined
      ? { handoverTime: normalizeNullableText(input.handoverTime) }
      : {}),
    ...(input.legalStatus !== undefined
      ? { legalStatus: normalizeNullableText(input.legalStatus) }
      : {}),
    ...(input.expectedYield !== undefined
      ? { expectedYield: normalizeNullableText(input.expectedYield) }
      : {}),
    ...(input.yieldAssumptions !== undefined
      ? { yieldAssumptions: normalizeNullableText(input.yieldAssumptions) }
      : {}),
    ...(input.analystName !== undefined
      ? { analystName: normalizeNullableText(input.analystName) }
      : {}),
    ...(input.reviewerName !== undefined
      ? { reviewerName: normalizeNullableText(input.reviewerName) }
      : {}),
    ...(input.commercialDisclosure !== undefined
      ? {
          commercialDisclosure: normalizeNullableText(
            input.commercialDisclosure,
          ),
        }
      : {}),
    ...(input.seoTitle !== undefined
      ? { seoTitle: normalizeNullableText(input.seoTitle) }
      : {}),
    ...(input.seoDescription !== undefined
      ? { seoDescription: normalizeNullableText(input.seoDescription) }
      : {}),
    ...(input.tags !== undefined
      ? { tags: normalizeProjectTags(input.tags) }
      : {}),
  };
}

function getMockProjectWithOverride(project: ProjectDetail): ProjectDetail {
  const resolved = mockProjectOverrides.get(project.id) ?? project;
  const coordinates = resolveProjectCoordinates({
    coordinates: resolved.coordinates,
    blocks: resolved.page?.blocks,
    location: resolved.location,
    areaKey: resolved.areaKey,
  });
  const previewImages = collectProjectPreviewImages({
    thumbnailUrl: resolved.thumbnailUrl,
    blocks: resolved.page?.blocks,
  });
  return {
    ...resolved,
    ...(coordinates ? { coordinates } : {}),
    previewImages,
  };
}

function getMockProjects(
  source: readonly ProjectDetail[],
  query: AdminProjectListQuery,
): ProjectListResponse {
  let projects = [...source];
  projects = projects.filter(
    (project) => !mockDeletedProjectIds.has(project.id),
  );

  if (query.publicationStatus) {
    projects = projects.filter(
      (project) => project.publicationStatus === query.publicationStatus,
    );
  }

  if (query.completeness) {
    const wantComplete = query.completeness === "complete";
    projects = projects.filter(
      (project) =>
        (project.publicationStatus === "PUBLISHED"
          ? isProjectComplete(project)
          : isProjectReadyToPublish(project)) === wantComplete,
    );
  }

  if (query.featured !== undefined) {
    projects = projects.filter((project) => project.featured === query.featured);
  }

  if (query.salesStatus) {
    projects = projects.filter(
      (project) => project.salesStatus === query.salesStatus,
    );
  }

  projects = projects.filter((project) =>
    matchesProjectQueryFilters(project, query),
  );

  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const start = (page - 1) * limit;
  const data = projects.slice(start, start + limit);

  return {
    data,
    meta: {
      page,
      limit,
      total: projects.length,
      totalPages: Math.max(1, Math.ceil(projects.length / limit)),
    },
  };
}

function resolveMockPublication(
  current: ProjectDetail,
  action: UpdateProjectEditorInput["requestedPublicationAction"],
): Pick<ProjectDetail, "publicationStatus" | "publishedAt"> {
  const transition = resolvePublicationTransition(
    current.publicationStatus,
    current.publishedAt ? new Date(current.publishedAt) : null,
    action,
  );

  return {
    publicationStatus: transition.publicationStatus,
    publishedAt: transition.publishedAt
      ? transition.publishedAt.toISOString()
      : null,
  };
}

export async function getProjects(
  query: ProjectListQuery = {},
): Promise<ProjectListResponse> {
  const parsedQuery = parseProjectListQuery(query);

  if (await shouldServeMockProjects()) {
    return getMockProjects(
      MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride),
      parsedQuery,
    );
  }

  return findPublishedProjects(parsedQuery);
}

export async function getPublishedProjectOptions(
  limit = 100,
): Promise<ProjectSelectorOption[]> {
  if (await shouldServeMockProjects()) {
    return MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride)
      .filter((project) => project.publicationStatus === "PUBLISHED")
      .slice(0, limit)
      .map((project) => ({
        id: project.id,
        slug: project.slug,
        name: project.name,
        location: project.location,
      }));
  }

  return findPublishedProjectOptions(limit);
}

export async function getPublishedSitemapProjects() {
  if (await shouldServeMockProjects()) {
    return [];
  }

  return findPublishedSitemapProjects(1000, { includeMediaImages: true });
}

export async function getRelatedProjectsForDetail(
  project: Pick<ProjectDetail, "id" | "areaKey" | "productType">,
  limit = 3,
): Promise<ProjectRelatedLinkItem[]> {
  if (await shouldServeMockProjects()) {
    return rankRelatedProjects(
      MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride),
      {
        excludeProjectId: project.id,
        areaKey: project.areaKey,
        productType: project.productType,
        limit,
      },
    );
  }

  return findRelatedPublishedProjects({
    excludeProjectId: project.id,
    areaKey: project.areaKey,
    productType: project.productType,
    limit,
  });
}

export const getProjectBySlug = cache(
  async (slug: string): Promise<ProjectDetail> => {
    if (await shouldServeMockProjects()) {
      const project = MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride).find(
        (candidate) => candidate.slug === slug,
      );
      if (project) return project;

      throw new ApiError("Không tìm thấy dự án mock.", {
        status: 404,
        code: "MOCK_PROJECT_NOT_FOUND",
      });
    }

    return findPublishedProjectBySlug(slug);
  },
);

export async function getProjectsBySlugsForComparison(
  slugs: readonly string[],
): Promise<ProjectDetail[]> {
  const cleanSlugs = Array.from(
    new Set(slugs.map((item) => item.trim()).filter(Boolean)),
  ).slice(0, 3);

  if (cleanSlugs.length === 0) return [];

  if (await shouldServeMockProjects()) {
    const bySlug = new Map(
      MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride).map((project) => [
        project.slug,
        project,
      ]),
    );
    return cleanSlugs
      .map((slug) => bySlug.get(slug))
      .filter((project): project is ProjectDetail => Boolean(project));
  }

  return findPublishedProjectsBySlugs(cleanSlugs);
}

export async function getAdminProjects(
  query: AdminProjectListQuery = {},
): Promise<ProjectListResponse> {
  await requireAdminPermission("projects:read");
  const parsedQuery = parseAdminProjectListQuery(query);

  if (await shouldServeMockProjects()) {
    return getMockProjects(
      MOCK_PROJECTS.map(getMockProjectWithOverride),
      parsedQuery,
    );
  }

  return findAdminProjects(parsedQuery);
}

export async function getAdminProject(id: string): Promise<ProjectDetail> {
  await requireAdminPermission("projects:read");

  if (await shouldServeMockProjects()) {
    const project = MOCK_PROJECTS.map(getMockProjectWithOverride).find(
      (candidate) =>
        candidate.id === id && !mockDeletedProjectIds.has(candidate.id),
    );
    if (project) return project;

    throw new ApiError("Không tìm thấy dự án mock trong trang quản trị.", {
      status: 404,
      code: "MOCK_ADMIN_PROJECT_NOT_FOUND",
    });
  }

  return findAdminProjectById(id);
}

export async function createAdminProject(
  input: CreateProjectInput,
): Promise<ProjectDetail> {
  const actor = await requireAdminPermission("projects:write");
  const parsedInput = parseCreateProjectInput(input);
  return createProject(parsedInput, actor);
}

export async function updateAdminProjectEditor(
  id: string,
  input: UpdateProjectEditorInput,
): Promise<ProjectDetail> {
  const validatedInput = parseUpdateProjectEditorInput(input);
  const actor = await requireAdminPermission(
    validatedInput.requestedPublicationAction === "NONE"
      ? "projects:write"
      : "projects:publish",
  );

  if (await shouldServeMockProjects()) {
    const current = await getAdminProject(id);
    const currentPageVersion = current.page?.version ?? 1;
    if (
      current.contentVersion !== validatedInput.expectedProjectVersion ||
      currentPageVersion !== validatedInput.expectedPageVersion
    ) {
      throw new ApiError(
        "Dự án đã được thay đổi ở phiên làm việc khác.",
        {
          status: 409,
          code: "PROJECT_VERSION_CONFLICT",
          details: {
            serverState: {
              projectVersion: current.contentVersion,
              pageVersion: currentPageVersion,
            },
          },
        },
      );
    }

    const publication = resolveMockPublication(
      current,
      validatedInput.requestedPublicationAction,
    );
    const normalizedMetadata = validatedInput.metadata
      ? normalizeMockMetadata(validatedInput.metadata)
      : undefined;
    const candidate: ProjectDetail = {
      ...current,
      ...normalizedMetadata,
      ...publication,
      contentVersion: current.contentVersion + 1,
      page: {
        blocks: validatedInput.blocks,
        version: currentPageVersion + 1,
      },
      updatedAt: new Date().toISOString(),
    };

    if (
      publication.publicationStatus === "PUBLISHED" &&
      getProjectCompletenessIssues(candidate).length > 0
    ) {
      throw new ApiError("Dự án chưa đủ điều kiện xuất bản.", {
        status: 400,
        code: "PROJECT_INCOMPLETE",
        details: { issues: getProjectCompletenessIssues(candidate) },
      });
    }

    mockProjectOverrides.set(id, candidate);
    return candidate;
  }

  return updateProjectEditor(id, validatedInput, actor);
}

export async function deleteAdminDraftProject(id: string): Promise<void> {
  const actor = await requireAdminPermission("projects:delete_draft");

  if (await shouldServeMockProjects()) {
    const current = await getAdminProject(id);
    if (current.publicationStatus !== "DRAFT") {
      throw new ApiError("Chỉ có thể xóa vĩnh viễn bản nháp.", {
        status: 409,
        code: "PROJECT_DELETE_REQUIRES_DRAFT",
      });
    }
    mockProjectOverrides.delete(id);
    mockDeletedProjectIds.add(id);
    return;
  }

  await removeDraftProject(id, actor);
}
