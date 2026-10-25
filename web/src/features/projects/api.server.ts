import "server-only";

import { cache } from "react";

import {
  parseCreateProjectInput,
  parseProjectListQuery,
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

const PUBLIC_PROJECT_REVALIDATE_SECONDS = 60;
const mockProjectOverrides = new Map<string, ProjectDetail>();

function getMockProjectWithOverride(project: ProjectDetail): ProjectDetail {
  return mockProjectOverrides.get(project.id) ?? project;
}

function getMockProjects(
  source: readonly ProjectDetail[],
  query: ProjectListQuery,
): ProjectListResponse {
  let projects = [...source];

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
      (candidate) => candidate.id === id,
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
    const updated: ProjectDetail = {
      ...current,
      ...(validatedInput.name !== undefined ? { name: validatedInput.name } : {}),
      ...(validatedInput.slug !== undefined ? { slug: validatedInput.slug } : {}),
      ...(validatedInput.thumbnailUrl !== undefined
        ? { thumbnailUrl: validatedInput.thumbnailUrl }
        : {}),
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

export async function publishAdminProject(id: string): Promise<ProjectDetail> {
  if (isApiMockFallbackEnabled()) {
    const current = await getAdminProject(id);
    const updated: ProjectDetail = {
      ...current,
      publicationStatus: "PUBLISHED",
      publishedAt: new Date().toISOString(),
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
    mockProjectOverrides.set(id, {
      ...current,
      publicationStatus: "ARCHIVED",
      publishedAt: null,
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
