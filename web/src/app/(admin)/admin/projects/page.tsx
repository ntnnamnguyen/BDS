import { Building2 } from "lucide-react";

import { CreateProjectButton } from "@/app/(admin)/admin/projects/_components/ProjectActions";
import {
  ProjectsFilterBar,
  type ProjectsFilterValues,
} from "@/app/(admin)/admin/projects/_components/ProjectsFilterBar";
import { ProjectTableRow } from "@/app/(admin)/admin/projects/_components/ProjectTableRow";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { getAdminProjects } from "@/features/projects/api.server";
import {
  completenessFilterSchema,
  publicationStatusSchema,
  salesStatusSchema,
  type ProjectSummary,
} from "@/features/projects/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { buildQueryHref } from "@/lib/format";
import { hasAdminPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

interface ProjectListPageProps {
  searchParams?: Promise<{
    search?: string;
    publicationStatus?: string;
    salesStatus?: string;
    featured?: string;
    completeness?: string;
    page?: string;
  }>;
}

export default async function ProjectListPage({
  searchParams,
}: ProjectListPageProps) {
  const actor = await requireAdminPermission("projects:read");
  const canCreateProject = hasAdminPermission(actor.role, "projects:write");

  const resolved = (await searchParams) ?? {};
  const parsedPub = publicationStatusSchema.safeParse(resolved.publicationStatus);
  const parsedSales = salesStatusSchema.safeParse(resolved.salesStatus);
  const parsedComp = completenessFilterSchema.safeParse(resolved.completeness);
  const activeFeatured =
    resolved.featured === "true"
      ? true
      : resolved.featured === "false"
        ? false
        : undefined;
  const parsedPage = Number(resolved.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const filters: ProjectsFilterValues = {
    search: resolved.search?.trim() || undefined,
    publicationStatus: parsedPub.success ? parsedPub.data : undefined,
    salesStatus: parsedSales.success ? parsedSales.data : undefined,
    featured: activeFeatured,
    completeness: parsedComp.success ? parsedComp.data : undefined,
  };

  let projects: ProjectSummary[] = [];
  let totalProjects = 0;
  let totalPages = 1;
  let backendError: string | null = null;
  const showMockData = isApiMockFallbackEnabled();

  try {
    const response = await getAdminProjects({
      page: currentPage,
      limit: 20,
      ...filters,
    });
    projects = response.data;
    totalProjects = response.meta.total;
    totalPages = response.meta.totalPages;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  const hasFilters = Boolean(
    filters.search ||
      filters.publicationStatus ||
      filters.salesStatus ||
      filters.featured !== undefined ||
      filters.completeness,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Danh sách Dự án"
        description="Quản lý nội dung, checklist xuất bản và cấu trúc trang dự án Thế Nam Advisory"
        usingMock={showMockData}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF3F0] px-3 py-1 text-xs font-bold text-[#1F3A32] border border-[#C5D8CF]">
            <Building2 size={14} aria-hidden="true" />
            {totalProjects} dự án
          </span>
        }
        actions={canCreateProject ? <CreateProjectButton /> : undefined}
      />

      <ProjectsFilterBar filters={filters} hasFilters={hasFilters} />

      {backendError && (
        <AdminErrorAlert
          title="Không tải được dữ liệu từ backend."
          message={backendError}
        />
      )}

      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs font-sans">
            <tr>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Tên dự án
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Slug &amp; Địa điểm
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Trạng thái &amp; Chuẩn SEO
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Cập nhật
              </th>
              <th className="px-6 py-4 font-semibold text-right uppercase tracking-wider">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {projects.map((project) => (
              <ProjectTableRow key={project.id} project={project} />
            ))}
            {!backendError && projects.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-20 text-center text-slate-400 italic"
                >
                  {hasFilters
                    ? "Không tìm thấy dự án nào phù hợp với bộ lọc."
                    : 'Chưa có dự án nào. Hãy nhấn "Thêm dự án mới".'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={currentPage}
        totalPages={totalPages}
        total={totalProjects}
        itemLabel="dự án"
        hrefForPage={(page) =>
          buildQueryHref("/admin/projects", { ...filters, page })
        }
      />
    </div>
  );
}
