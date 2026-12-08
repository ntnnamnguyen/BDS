import "server-only";

import { cache } from "react";

import {
  parseCreateProjectInput,
  parseProjectListQuery,
  parseUpdateProjectEditorInput,
  parseUpdateProjectMetadataInput,
  parseUpdateProjectPageInput,
  projectDetailPayloadSchema,
  projectListResponseSchema,
  projectPagePayloadSchema,
  type CreateProjectInput,
  type ProjectDetail,
  type ProjectListQuery,
  type ProjectListResponse,
  type ProjectPageContent,
  type UpdateProjectMetadataInput,
  type UpdateProjectEditorInput,
  type UpdateProjectPageInput,
} from "@/features/projects/schemas";
import { apiRequest } from "@/lib/api/client.server";
import { decodeApiResponse } from "@/lib/api/decode";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import {
  MOCK_PROJECTS,
  MOCK_PUBLIC_PROJECTS,
} from "@/lib/mocks/projects";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";

const PUBLIC_PROJECT_REVALIDATE_SECONDS = 60;
const mockProjectOverrides = new Map<string, ProjectDetail>();
const mockDeletedProjectIds = new Set<string>();

function normalizeNullableText(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() || null : value;
}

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
  };
}

function getMockProjectWithOverride(project: ProjectDetail): ProjectDetail {
  return mockProjectOverrides.get(project.id) ?? project;
}

function getMockProjects(
  source: readonly ProjectDetail[],
  query: ProjectListQuery,
): ProjectListResponse {
  let projects = [...source];
  projects = projects.filter(
    (project) => !mockDeletedProjectIds.has(project.id),
  );

  if (query.featured !== undefined) {
    projects = projects.filter((project) => project.featured === query.featured);
  }

  if (query.salesStatus) {
    projects = projects.filter(
      (project) => project.salesStatus === query.salesStatus,
    );
  }

  if (query.search) {
    const search = query.search.toLocaleLowerCase("vi");
    projects = projects.filter((project) =>
      [project.name, project.location, project.description]
        .filter((value): value is string => typeof value === "string")
        .some((value) => value.toLocaleLowerCase("vi").includes(search)),
    );
  }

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
      totalPages: Math.ceil(projects.length / limit),
    },
  };
}

function buildProjectQuery(query: ProjectListQuery): string {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.search) params.set("search", query.search);
  if (query.featured !== undefined) {
    params.set("featured", String(query.featured));
  }
  if (query.salesStatus) params.set("salesStatus", query.salesStatus);

  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

function decodeProjectList(payload: unknown): ProjectListResponse {
  return decodeApiResponse(
    projectListResponseSchema,
    payload,
    "danh sách dự án",
  );
}

function decodeProjectDetail(payload: unknown): ProjectDetail {
  return decodeApiResponse(projectDetailPayloadSchema, payload, "dự án");
}

function decodeProjectPage(payload: unknown): ProjectPageContent {
  return decodeApiResponse(
    projectPagePayloadSchema,
    payload,
    "nội dung trang dự án",
  );
}

export async function getProjects(
  query: ProjectListQuery = {},
): Promise<ProjectListResponse> {
  const parsedQuery = parseProjectListQuery(query);

  if (isApiMockFallbackEnabled()) {
    return getMockProjects(
      MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride),
      parsedQuery,
    );
  }

  const payload = await apiRequest(
    `/projects${buildProjectQuery(parsedQuery)}`,
    {
      next: {
        revalidate: PUBLIC_PROJECT_REVALIDATE_SECONDS,
        tags: ["projects"],
      },
    },
  );
  return decodeProjectList(payload);
}

export const getProjectBySlug = cache(
  async (slug: string): Promise<ProjectDetail> => {
    if (isApiMockFallbackEnabled()) {
      const project = MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride).find(
        (candidate) => candidate.slug === slug,
      );
      if (project) return project;

      throw new ApiError("Không tìm thấy dự án mock.", {
        status: 404,
        code: "MOCK_PROJECT_NOT_FOUND",
      });
    }

    const payload = await apiRequest(`/projects/${encodeURIComponent(slug)}`, {
      next: {
        revalidate: PUBLIC_PROJECT_REVALIDATE_SECONDS,
        tags: ["projects", `project:${slug}`],
      },
    });
    return decodeProjectDetail(payload);
  },
);

export async function getAdminProjects(
  query: Pick<ProjectListQuery, "page" | "limit" | "search"> = {},
): Promise<ProjectListResponse> {
  const parsedQuery = parseProjectListQuery(query);

  if (isApiMockFallbackEnabled()) {
    return getMockProjects(
      MOCK_PROJECTS.map(getMockProjectWithOverride),
      parsedQuery,
    );
  }

  const payload = await apiRequest(
    `/admin/projects${buildProjectQuery(parsedQuery)}`,
    { admin: true, cache: "no-store" },
  );
  return decodeProjectList(payload);
}

export async function getAdminProject(id: string): Promise<ProjectDetail> {
  if (isApiMockFallbackEnabled()) {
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

  const payload = await apiRequest(
    `/admin/projects/${encodeURIComponent(id)}`,
    {
      admin: true,
      cache: "no-store",
    },
  );
  return decodeProjectDetail(payload);
}

export async function createAdminProject(
  input: CreateProjectInput,
): Promise<ProjectDetail> {
  const payload = await apiRequest("/admin/projects", {
    method: "POST",
    admin: true,
    cache: "no-store",
    body: parseCreateProjectInput(input),
  });
  return decodeProjectDetail(payload);
}

export async function updateAdminProject(
  id: string,
  input: UpdateProjectMetadataInput,
): Promise<ProjectDetail> {
  const validatedInput = parseUpdateProjectMetadataInput(input);

  if (isApiMockFallbackEnabled()) {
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

  const payload = await apiRequest(
    `/admin/projects/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      admin: true,
      cache: "no-store",
      body: validatedInput,
    },
  );
  return decodeProjectDetail(payload);
}

export async function updateAdminProjectPage(
  id: string,
  input: UpdateProjectPageInput,
): Promise<ProjectPageContent> {
  const validatedInput = parseUpdateProjectPageInput(input);

  if (isApiMockFallbackEnabled()) {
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

  const payload = await apiRequest(
    `/admin/projects/${encodeURIComponent(id)}/page`,
    {
      method: "PUT",
      admin: true,
      cache: "no-store",
      body: validatedInput,
    },
  );
  return decodeProjectPage(payload);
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

export async function updateAdminProjectEditor(
  id: string,
  input: UpdateProjectEditorInput,
): Promise<ProjectDetail> {
  const validatedInput = parseUpdateProjectEditorInput(input);

  if (isApiMockFallbackEnabled()) {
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

  const payload = await apiRequest(
    `/admin/projects/${encodeURIComponent(id)}/editor`,
    {
      method: "PUT",
      admin: true,
      cache: "no-store",
      body: validatedInput,
    },
  );
  return decodeProjectDetail(payload);
}

export async function deleteAdminDraftProject(id: string): Promise<void> {
  if (isApiMockFallbackEnabled()) {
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

  await apiRequest(`/admin/projects/${encodeURIComponent(id)}`, {
    method: "DELETE",
    admin: true,
    cache: "no-store",
  });
}

export async function publishAdminProject(id: string): Promise<ProjectDetail> {
  if (isApiMockFallbackEnabled()) {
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

  const payload = await apiRequest(
    `/admin/projects/${encodeURIComponent(id)}/publish`,
    {
      method: "POST",
      admin: true,
      cache: "no-store",
    },
  );
  return decodeProjectDetail(payload);
}

export async function archiveAdminProject(id: string): Promise<void> {
  if (isApiMockFallbackEnabled()) {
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

  await apiRequest(
    `/admin/projects/${encodeURIComponent(id)}/archive`,
    {
      method: "POST",
      admin: true,
      cache: "no-store",
    },
  );
}
