import "server-only";

import { cache } from "react";

import {
  getProjectCompletenessIssues,
  isProjectComplete,
} from "@/features/projects/completeness";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import { resolveProjectCoordinates } from "@/features/projects/location";
import { normalizeProjectTags } from "@/features/projects/tags";
import {
  parseAdminProjectListQuery,
  parseCreateProjectInput,
  parseProjectListQuery,
  parseUpdateProjectEditorInput,
  parseUpdateProjectMetadataInput,
  parseUpdateProjectPageInput,
  type AdminProjectListQuery,
  type CreateProjectInput,
  type ProjectDetail,
  type ProjectListQuery,
  type ProjectListResponse,
  type ProjectPageContent,
  type UpdateProjectEditorInput,
  type UpdateProjectMetadataInput,
  type UpdateProjectPageInput,
} from "@/features/projects/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { normalizeNullableText } from "@/lib/format";
import {
  MOCK_PROJECTS,
  MOCK_PUBLIC_PROJECTS,
} from "@/lib/mocks/projects";
import {
  archiveProject,
  createProject,
  findAdminProjectById,
  findAdminProjects,
  findPublishedProjectBySlug,
  findPublishedProjects,
  findPublishedProjectsBySlugs,
  hasPersistedProjects,
  publishProject,
  removeDraftProject,
  updateProjectEditor,
  updateProjectMetadata,
  updateProjectPage,
} from "@/server/projects/projects.service";

async function shouldServeMockProjects(): Promise<boolean> {
  if (!isApiMockFallbackEnabled()) return false;
  try {
    return !(await hasPersistedProjects());
  } catch {
    return true;
  }
}

const mockProjectOverrides = new Map<string, ProjectDetail>();
const mockDeletedProjectIds = new Set<string>();

function normalizeMockMetadata(
  input: UpdateProjectMetadataInput,
): UpdateProjectMetadataInput {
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
    ...(input.priceRange !== undefined
      ? { priceRange: normalizeNullableText(input.priceRange) }
      : {}),
    ...(input.photoTakenAt !== undefined
      ? { photoTakenAt: normalizeNullableText(input.photoTakenAt) }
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
  });
  return coordinates ? { ...resolved, coordinates } : resolved;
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
      (project) => isProjectComplete(project) === wantComplete,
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
  if (action === "NONE") {
    return {
      publicationStatus: current.publicationStatus,
      publishedAt: current.publishedAt,
    };
  }

  const transitions = {
    PUBLISH: { from: "DRAFT", to: "PUBLISHED" },
    ARCHIVE: { from: "PUBLISHED", to: "ARCHIVED" },
    RESTORE_DRAFT: { from: "ARCHIVED", to: "DRAFT" },
  } as const;
  const transition = transitions[action];
  if (current.publicationStatus !== transition.from) {
    throw new ApiError("Chuyển trạng thái dự án không hợp lệ.", {
      status: 400,
      code: "PROJECT_TRANSITION_INVALID",
      details: { currentStatus: current.publicationStatus, action },
    });
  }

  return {
    publicationStatus: transition.to,
    publishedAt: action === "PUBLISH" ? new Date().toISOString() : null,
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

export async function updateAdminProject(
  id: string,
  input: UpdateProjectMetadataInput,
): Promise<ProjectDetail> {
  const actor = await requireAdminPermission("projects:write");
  const validatedInput = parseUpdateProjectMetadataInput(input);

  if (await shouldServeMockProjects()) {
    const current = await getAdminProject(id);
    const normalizedInput = normalizeMockMetadata(validatedInput);
    const updated: ProjectDetail = {
      ...current,
      ...normalizedInput,
      contentVersion: current.contentVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    mockProjectOverrides.set(id, updated);
    return updated;
  }

  return updateProjectMetadata(id, validatedInput, actor);
}

export async function updateAdminProjectPage(
  id: string,
  input: UpdateProjectPageInput,
): Promise<ProjectPageContent> {
  await requireAdminPermission("projects:write");
  const validatedInput = parseUpdateProjectPageInput(input);

  if (await shouldServeMockProjects()) {
    const current = await getAdminProject(id);
    const currentVersion = current.page?.version ?? 1;

    if (validatedInput.expectedVersion !== currentVersion) {
      throw new ApiError(
        "Nội dung trang đã được thay đổi ở phiên khác. Vui lòng tải lại trang trước khi lưu.",
        {
          status: 409,
          code: "MOCK_PAGE_VERSION_CONFLICT",
        },
      );
    }

    const nextPage: ProjectPageContent = {
      blocks: validatedInput.blocks,
      version: currentVersion + 1,
    };
    mockProjectOverrides.set(id, {
      ...current,
      page: nextPage,
      updatedAt: new Date().toISOString(),
    });
    return nextPage;
  }

  return (await updateProjectPage(id, validatedInput)) as ProjectPageContent;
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
      validatedInput.requestedPublicationAction === "PUBLISH" &&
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

export async function publishAdminProject(id: string): Promise<ProjectDetail> {
  const actor = await requireAdminPermission("projects:publish");

  if (await shouldServeMockProjects()) {
    const current = await getAdminProject(id);
    const publication = resolveMockPublication(current, "PUBLISH");
    const issues = getProjectCompletenessIssues(current);
    if (issues.length > 0) {
      throw new ApiError("Dự án chưa đủ điều kiện xuất bản.", {
        status: 400,
        code: "PROJECT_INCOMPLETE",
        details: { issues },
      });
    }
    const updated: ProjectDetail = {
      ...current,
      ...publication,
      contentVersion: current.contentVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    mockProjectOverrides.set(id, updated);
    return updated;
  }

  return publishProject(id, actor);
}

export async function archiveAdminProject(id: string): Promise<void> {
  const actor = await requireAdminPermission("projects:publish");

  if (await shouldServeMockProjects()) {
    const current = await getAdminProject(id);
    const publication = resolveMockPublication(current, "ARCHIVE");
    mockProjectOverrides.set(id, {
      ...current,
      ...publication,
      contentVersion: current.contentVersion + 1,
      updatedAt: new Date().toISOString(),
    });
    return;
  }

  await archiveProject(id, actor);
}
