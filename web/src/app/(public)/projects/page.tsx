import { ProjectsExplorer } from "@/features/projects/components/ProjectsExplorer";
import { getProjects } from "@/features/projects/api.server";
import { salesStatusSchema, type SalesStatus } from "@/features/projects/schemas";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Dự án bất động sản Hà Nội được phân tích",
  description:
    "Danh mục dự án bất động sản Hà Nội được phân tích về pháp lý, dữ liệu thị trường, dòng tiền và các kịch bản rủi ro trước khi đầu tư.",
  path: "/projects",
});

interface ProjectsPageProps {
  searchParams?: Promise<{
    search?: string;
    salesStatus?: string;
    featured?: string;
    page?: string;
  }>;
}

export default async function ProjectsPage({
  searchParams,
}: ProjectsPageProps) {
  const resolved = (await searchParams) ?? {};
  const searchQuery = resolved.search?.trim() || undefined;
  const parsedSales = salesStatusSchema.safeParse(resolved.salesStatus);
  const activeSalesStatus: SalesStatus | undefined = parsedSales.success
    ? parsedSales.data
    : undefined;
  const activeFeatured = resolved.featured === "true" ? true : undefined;
  const parsedPage = Number(resolved.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const response = await getProjects({
    page: currentPage,
    limit: 12,
    search: searchQuery,
    salesStatus: activeSalesStatus,
    featured: activeFeatured,
  });

  return (
    <ProjectsExplorer
      projects={response.data}
      meta={response.meta}
      filters={{
        search: searchQuery,
        salesStatus: activeSalesStatus,
        featured: activeFeatured,
      }}
      showMockData={isApiMockFallbackEnabled()}
    />
  );
}
