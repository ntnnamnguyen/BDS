import Link from "next/link";
import { Building2, Edit3, Eye, Search } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

import { CreateProjectButton } from "@/app/(admin)/admin/projects/_components/ProjectActions";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminProjects } from "@/features/projects/api.server";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import {
  completenessFilterSchema,
  getSalesStatusLabel,
  PUBLICATION_STATUSES,
  publicationStatusSchema,
  SALES_STATUSES,
  salesStatusSchema,
  type CompletenessFilter,
  type ProjectSummary,
  type PublicationStatus,
  type SalesStatus,
} from "@/features/projects/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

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

function formatUpdatedAt(value?: string): string {
  if (!value) return "Chưa có dữ liệu";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Không xác định";
  return formatDistanceToNow(date, { addSuffix: true, locale: vi });
}

function buildFilterHref(params: {
  search?: string;
  publicationStatus?: PublicationStatus;
  salesStatus?: SalesStatus;
  featured?: boolean;
  completeness?: CompletenessFilter;
  page?: number;
}): string {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.publicationStatus) {
    query.set("publicationStatus", params.publicationStatus);
  }
  if (params.salesStatus) query.set("salesStatus", params.salesStatus);
  if (params.featured !== undefined) {
    query.set("featured", String(params.featured));
  }
  if (params.completeness) query.set("completeness", params.completeness);
  if (params.page && params.page > 1) query.set("page", String(params.page));

  const qs = query.toString();
  return qs ? `/admin/projects?${qs}` : "/admin/projects";
}

export default async function ProjectListPage({
  searchParams,
}: ProjectListPageProps) {
  const resolved = (await searchParams) ?? {};
  const searchQuery = resolved.search?.trim() || undefined;
  const parsedPub = publicationStatusSchema.safeParse(resolved.publicationStatus);
  const activePub = parsedPub.success ? parsedPub.data : undefined;
  const parsedSales = salesStatusSchema.safeParse(resolved.salesStatus);
  const activeSales = parsedSales.success ? parsedSales.data : undefined;
  const activeFeatured =
    resolved.featured === "true"
      ? true
      : resolved.featured === "false"
        ? false
        : undefined;
  const parsedComp = completenessFilterSchema.safeParse(resolved.completeness);
  const activeComp = parsedComp.success ? parsedComp.data : undefined;
  const parsedPage = Number(resolved.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let projects: ProjectSummary[] = [];
  let totalProjects = 0;
  let totalPages = 1;
  let backendError: string | null = null;
  const showMockData = isApiMockFallbackEnabled();

  try {
    const response = await getAdminProjects({
      page: currentPage,
      limit: 20,
      search: searchQuery,
      publicationStatus: activePub,
      salesStatus: activeSales,
      featured: activeFeatured,
      completeness: activeComp,
    });
    projects = response.data;
    totalProjects = response.meta.total;
    totalPages = response.meta.totalPages;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  const hasFilters = Boolean(
    searchQuery ||
      activePub ||
      activeSales ||
      activeFeatured !== undefined ||
      activeComp,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-800">Danh sách Dự án</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
              <Building2 size={14} aria-hidden="true" />
              {totalProjects} dự án
            </span>
            {showMockData && (
              <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
            )}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Quản lý nội dung, checklist xuất bản và cấu trúc trang dự án Hanoi Estate
          </p>
        </div>
        <CreateProjectButton />
      </div>

      {/* Bộ lọc & tìm kiếm */}
      <form
        action="/admin/projects"
        method="GET"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              name="search"
              aria-label="Tìm theo tên, slug hoặc địa điểm"
              defaultValue={searchQuery ?? ""}
              placeholder="Tìm tên, slug, địa điểm..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            name="publicationStatus"
            aria-label="Lọc theo trạng thái xuất bản"
            defaultValue={activePub ?? ""}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Tất cả trạng thái xuất bản</option>
            {PUBLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            name="salesStatus"
            aria-label="Lọc theo trạng thái bán hàng"
            defaultValue={activeSales ?? ""}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Tất cả trạng thái bán</option>
            {SALES_STATUSES.map((status) => (
              <option key={status} value={status}>
                {getSalesStatusLabel(status)}
              </option>
            ))}
          </select>

          <select
            name="completeness"
            aria-label="Lọc theo điều kiện xuất bản"
            defaultValue={activeComp ?? ""}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Tất cả mức độ hoàn thiện</option>
            <option value="complete">Đủ chuẩn xuất bản</option>
            <option value="incomplete">Chưa đủ chuẩn</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
            <select
              name="featured"
              aria-label="Lọc dự án nổi bật"
              defaultValue={
                activeFeatured === undefined ? "" : String(activeFeatured)
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Nổi bật: Tất cả</option>
              <option value="true">Chỉ dự án nổi bật</option>
              <option value="false">Không nổi bật</option>
            </select>
          </label>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <Link
                href="/admin/projects"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Xóa bộ lọc
              </Link>
            )}
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Áp dụng lọc
            </button>
          </div>
        </div>
      </form>

      {backendError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          <p className="font-semibold">Không tải được dữ liệu từ backend.</p>
          <p className="mt-1 text-xs text-red-600">{backendError}</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs font-sans">
            <tr>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Tên dự án
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Slug & Địa điểm
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Trạng thái & Chuẩn SEO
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
            {projects.map((p) => {
              const issues = getProjectCompletenessIssues(p);
              const isPublished = p.publicationStatus === "PUBLISHED";
              const viewHref = isPublished
                ? `/projects/${p.slug}`
                : `/admin/projects/${p.id}/preview`;
              const viewLabel = isPublished
                ? `Xem công khai ${p.name}`
                : `Xem trước bảo vệ ${p.name}`;

              return (
                <tr
                  key={p.id}
                  className="hover:bg-slate-50/50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-800">{p.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      v{p.contentVersion} · ID: {p.id.slice(0, 8)}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div className="text-slate-600 font-mono text-xs">
                      /{p.slug}
                    </div>
                    {p.location && (
                      <div className="text-xs text-slate-400 mt-0.5">
                        {p.location}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider border ${
                          p.publicationStatus === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : p.publicationStatus === "ARCHIVED"
                              ? "bg-slate-100 text-slate-600 border-slate-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {p.publicationStatus}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          issues.length === 0
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {issues.length === 0
                          ? "Đủ chuẩn"
                          : `Thiếu ${issues.length} mục`}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm whitespace-nowrap">
                    {formatUpdatedAt(p.updatedAt)}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <div className="inline-flex justify-end gap-1.5">
                      <Link
                        href={viewHref}
                        target="_blank"
                        aria-label={viewLabel}
                        title={
                          isPublished
                            ? "Xem trang công khai"
                            : "Xem trước bảo vệ"
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <Eye size={14} aria-hidden="true" />
                        <span>{isPublished ? "Xem" : "Preview"}</span>
                      </Link>
                      <Link
                        href={`/admin/projects/${p.id}/edit`}
                        aria-label={`Chỉnh sửa ${p.name}`}
                        title="Chỉnh sửa"
                        className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <Edit3 size={14} aria-hidden="true" />
                        <span>Sửa</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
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
          buildFilterHref({
            search: searchQuery,
            publicationStatus: activePub,
            salesStatus: activeSales,
            featured: activeFeatured,
            completeness: activeComp,
            page,
          })
        }
      />
    </div>
  );
}
