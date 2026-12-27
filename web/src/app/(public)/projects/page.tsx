import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProjectsExplorer } from "@/features/projects/components/ProjectsExplorer";
import type { ProjectsViewMode } from "@/features/projects/components/ProjectsExplorerInteractive";
import { getProjects } from "@/features/projects/api.server";
import {
  CATALOG_DISPLAY_LIMITS,
  TAG_DISPLAY_LIMITS,
} from "@/features/projects/display-limits";
import {
  normalizeQueryAreaList,
  normalizeQueryTagList,
} from "@/features/projects/filters";
import { projectListQuerySchema } from "@/features/projects/schemas";
import {
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

const PROJECTS_PAGE_TITLE = "Danh mục dự án chung cư Hà Nội đã kiểm chứng";
const PROJECTS_PAGE_DESCRIPTION =
  "Danh mục dự án chung cư Hà Nội đa dạng tầm tài chính, đối chiếu công tâm theo 6 mốc pháp lý gốc, giá bán thực tế, dòng tiền và cảnh báo điểm trừ trước khi mua.";

interface ProjectsSearchParams {
  search?: string;
  area?: string | string[];
  tag?: string | string[];
  productType?: string;
  budget?: string;
  minLegalMilestones?: string;
  salesStatus?: string;
  featured?: string;
  page?: string;
  view?: string;
}

interface ProjectsPageProps {
  searchParams?: Promise<ProjectsSearchParams>;
}

function parseSchemaField<T>(
  schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false } },
  value: unknown,
): T | undefined {
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}

function parseOptionalInt(raw: string | undefined): number | undefined {
  if (!raw?.trim()) return undefined;
  const parsed = Number(raw);
  return Number.isInteger(parsed) ? parsed : undefined;
}

function parseMultiParam(
  raw: string | string[] | undefined,
  itemSchema: {
    safeParse: (
      value: unknown,
    ) => { success: true; data: string | undefined } | { success: false };
  },
  arraySchema: {
    safeParse: (
      value: unknown,
    ) => { success: true; data: string[] | undefined } | { success: false };
  },
  normalize: (values: string[]) => string[],
  maxItems: number,
): string[] {
  const rawItems = Array.isArray(raw) ? raw : raw !== undefined ? [raw] : [];
  const validated = rawItems
    .map((value) => parseSchemaField(itemSchema, value))
    .filter((value): value is string => Boolean(value));
  const normalized = normalize(validated);
  return parseSchemaField(arraySchema, normalized) ?? normalized.slice(0, maxItems);
}

function parseProjectsQuery(resolved: ProjectsSearchParams) {
  const { shape } = projectListQuerySchema;
  const searchQuery = resolved.search?.trim() || undefined;
  const activeAreas = parseMultiParam(
    resolved.area,
    shape.area,
    shape.areas,
    (areas) => normalizeQueryAreaList({ areas }),
    TAG_DISPLAY_LIMITS.queryMaxAreas,
  );
  const activeTags = parseMultiParam(
    resolved.tag,
    shape.tag,
    shape.tags,
    (tags) => normalizeQueryTagList({ tags }),
    TAG_DISPLAY_LIMITS.queryMaxTags,
  );
  const activeProductType = parseSchemaField(
    shape.productType,
    resolved.productType,
  );
  const activeBudget = parseSchemaField(shape.budget, resolved.budget);
  const activeMinLegal = parseSchemaField(
    shape.minLegalMilestones,
    parseOptionalInt(resolved.minLegalMilestones),
  );
  const activeSalesStatus = parseSchemaField(
    shape.salesStatus,
    resolved.salesStatus,
  );
  const activeFeatured = resolved.featured === "true" ? true : undefined;
  const activeView: ProjectsViewMode | undefined =
    resolved.view === "map" ||
    resolved.view === "list" ||
    resolved.view === "split"
      ? resolved.view
      : undefined;
  const currentPage =
    parseSchemaField(shape.page, parseOptionalInt(resolved.page)) ?? 1;

  const isFiltered = Boolean(
    searchQuery ||
      activeAreas.length > 0 ||
      activeTags.length > 0 ||
      activeProductType ||
      activeBudget ||
      activeMinLegal ||
      activeSalesStatus ||
      activeFeatured,
  );

  return {
    searchQuery,
    activeAreas,
    activeTags,
    activeProductType,
    activeBudget,
    activeMinLegal,
    activeSalesStatus,
    activeFeatured,
    activeView,
    currentPage,
    isFiltered,
  };
}

export async function generateMetadata({
  searchParams,
}: ProjectsPageProps): Promise<Metadata> {
  const resolved = (await searchParams) ?? {};
  const { currentPage, isFiltered, activeView } = parseProjectsQuery(resolved);
  const isAlternateView = activeView === "map" || activeView === "list";
  const isNoIndex = isFiltered || isAlternateView || isApiMockFallbackEnabled();
  const pageSuffix = currentPage > 1 ? ` - Trang ${currentPage}` : "";

  return createPageMetadata({
    title: isFiltered
      ? `Lọc ${PROJECTS_PAGE_TITLE.toLowerCase()}`
      : `${PROJECTS_PAGE_TITLE}${pageSuffix}`,
    description:
      !isFiltered && currentPage > 1
        ? `${PROJECTS_PAGE_DESCRIPTION} (Trang ${currentPage})`
        : PROJECTS_PAGE_DESCRIPTION,
    path:
      !isFiltered && currentPage > 1
        ? `/projects?page=${currentPage}`
        : "/projects",
    noIndex: isNoIndex,
    ...(isNoIndex ? { follow: true, omitCanonical: true } : {}),
  });
}

export default async function ProjectsPage({
  searchParams,
}: ProjectsPageProps) {
  const resolved = (await searchParams) ?? {};
  const {
    searchQuery,
    activeAreas,
    activeTags,
    activeProductType,
    activeBudget,
    activeMinLegal,
    activeSalesStatus,
    activeFeatured,
    activeView,
    currentPage,
    isFiltered,
  } = parseProjectsQuery(resolved);

  const response = await getProjects({
    page: activeView === "map" ? 1 : currentPage,
    limit:
      activeView === "map"
        ? CATALOG_DISPLAY_LIMITS.projectsMapPageSize
        : CATALOG_DISPLAY_LIMITS.projectsListPageSize,
    search: searchQuery,
    areas: activeAreas.length > 0 ? activeAreas : undefined,
    tags: activeTags.length > 0 ? activeTags : undefined,
    productType: activeProductType,
    budget: activeBudget,
    minLegalMilestones: activeMinLegal,
    salesStatus: activeSalesStatus,
    featured: activeFeatured,
  });

  if (
    currentPage > 1 &&
    response.meta.total > 0 &&
    currentPage > Math.max(1, response.meta.totalPages)
  ) {
    notFound();
  }

  const isMock = isApiMockFallbackEnabled();
  const isAlternateView = activeView === "map" || activeView === "list";
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Trang chủ", path: "/" },
    { name: "Dự án", path: "/projects" },
  ]);
  const collectionSchema =
    !isFiltered && !isAlternateView && !isMock && response.data.length > 0
      ? createCollectionPageSchema({
          name:
            currentPage > 1
              ? `${PROJECTS_PAGE_TITLE} - Trang ${currentPage}`
              : PROJECTS_PAGE_TITLE,
          description: PROJECTS_PAGE_DESCRIPTION,
          path:
            currentPage > 1 ? `/projects?page=${currentPage}` : "/projects",
          items: response.data.map((project) => ({
            name: project.name,
            path: `/projects/${project.slug}`,
            description: project.description,
          })),
        })
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      {collectionSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
        />
      )}
      <ProjectsExplorer
        projects={response.data}
        meta={response.meta}
        initialView={activeView}
        filters={{
          search: searchQuery,
          areas: activeAreas,
          tags: activeTags,
          productType: activeProductType,
          budget: activeBudget,
          minLegalMilestones: activeMinLegal,
          salesStatus: activeSalesStatus,
          featured: activeFeatured,
        }}
        showMockData={isPublicMockBadgeEnabled()}
      />
    </>
  );
}
