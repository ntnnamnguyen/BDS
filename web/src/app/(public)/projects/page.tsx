import type { Metadata } from "next";

import { ProjectsExplorer } from "@/features/projects/components/ProjectsExplorer";
import type { ProjectsViewMode } from "@/features/projects/components/ProjectsExplorerInteractive";
import { getProjects } from "@/features/projects/api.server";
import {
  projectBudgetBucketSchema,
  projectProductTypeSchema,
  salesStatusSchema,
  type ProjectBudgetBucket,
  type ProjectProductType,
  type SalesStatus,
} from "@/features/projects/schemas";
import {
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import {
  createCollectionPageSchema,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

const PROJECTS_PAGE_TITLE = "Danh mục dự án BĐS Hà Nội đã thẩm định độc lập";
const PROJECTS_PAGE_DESCRIPTION =
  "Danh mục dự án bất động sản Hà Nội đa dạng tầm tài chính, thẩm định công tâm theo 6 mốc pháp lý gốc, giá bán thực tế, dòng tiền và cảnh báo điểm trừ trước khi mua.";

interface ProjectsSearchParams {
  search?: string;
  tag?: string;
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

function parseProjectsQuery(resolved: ProjectsSearchParams) {
  const searchQuery = resolved.search?.trim() || undefined;
  const activeTag = resolved.tag?.trim() || undefined;
  const parsedProductType = projectProductTypeSchema.safeParse(
    resolved.productType,
  );
  const activeProductType: ProjectProductType | undefined =
    parsedProductType.success ? parsedProductType.data : undefined;

  const parsedBudget = projectBudgetBucketSchema.safeParse(resolved.budget);
  const activeBudget: ProjectBudgetBucket | undefined = parsedBudget.success
    ? parsedBudget.data
    : undefined;

  const parsedMinLegal = Number(resolved.minLegalMilestones);
  const activeMinLegal =
    Number.isInteger(parsedMinLegal) &&
    parsedMinLegal >= 1 &&
    parsedMinLegal <= 6
      ? parsedMinLegal
      : undefined;

  const parsedSales = salesStatusSchema.safeParse(resolved.salesStatus);
  const activeSalesStatus: SalesStatus | undefined = parsedSales.success
    ? parsedSales.data
    : undefined;

  const activeFeatured = resolved.featured === "true" ? true : undefined;
  const activeView: ProjectsViewMode | undefined =
    resolved.view === "map" ||
    resolved.view === "list" ||
    resolved.view === "split"
      ? resolved.view
      : undefined;
  const parsedPage = Number(resolved.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const isFiltered = Boolean(
    searchQuery ||
      activeTag ||
      activeProductType ||
      activeBudget ||
      activeMinLegal ||
      activeSalesStatus ||
      activeFeatured,
  );

  return {
    searchQuery,
    activeTag,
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
    noIndex: isFiltered || Boolean(activeView) || isApiMockFallbackEnabled(),
  });
}

export default async function ProjectsPage({
  searchParams,
}: ProjectsPageProps) {
  const resolved = (await searchParams) ?? {};
  const {
    searchQuery,
    activeTag,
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
    limit: activeView === "map" ? 50 : 12,
    search: searchQuery,
    tag: activeTag,
    productType: activeProductType,
    budget: activeBudget,
    minLegalMilestones: activeMinLegal,
    salesStatus: activeSalesStatus,
    featured: activeFeatured,
  });

  const isMock = isApiMockFallbackEnabled();
  const collectionSchema =
    !isFiltered && !isMock && response.data.length > 0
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
          tag: activeTag,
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
