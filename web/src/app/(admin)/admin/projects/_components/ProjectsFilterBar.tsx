import Link from "next/link";
import { Search } from "lucide-react";

import {
  getSalesStatusLabel,
  PUBLICATION_STATUSES,
  SALES_STATUSES,
  type CompletenessFilter,
  type PublicationStatus,
  type SalesStatus,
} from "@/features/projects/schemas";

export interface ProjectsFilterValues {
  search?: string;
  publicationStatus?: PublicationStatus;
  salesStatus?: SalesStatus;
  featured?: boolean;
  completeness?: CompletenessFilter;
}

export function ProjectsFilterBar({
  filters,
  hasFilters,
}: {
  filters: ProjectsFilterValues;
  hasFilters: boolean;
}) {
  return (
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
            defaultValue={filters.search ?? ""}
            placeholder="Tìm tên, slug, địa điểm..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20"
          />
        </div>

        <select
          name="publicationStatus"
          aria-label="Lọc theo trạng thái xuất bản"
          defaultValue={filters.publicationStatus ?? ""}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#1F3A32] focus:outline-none"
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
          defaultValue={filters.salesStatus ?? ""}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#1F3A32] focus:outline-none"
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
          defaultValue={filters.completeness ?? ""}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#1F3A32] focus:outline-none"
        >
          <option value="">Tất cả mức độ hoàn thiện</option>
          <option value="complete">Đủ chuẩn xuất bản</option>
          <option value="incomplete">Chưa đủ chuẩn</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          name="featured"
          aria-label="Lọc dự án nổi bật"
          defaultValue={
            filters.featured === undefined ? "" : String(filters.featured)
          }
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
        >
          <option value="">Nổi bật: Tất cả</option>
          <option value="true">Chỉ dự án nổi bật</option>
          <option value="false">Không nổi bật</option>
        </select>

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
  );
}
