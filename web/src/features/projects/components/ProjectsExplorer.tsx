import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import {
  getSalesStatusLabel,
  SALES_STATUSES,
  type ProjectSummary,
  type SalesStatus,
} from "@/features/projects/schemas";
import type { PaginationMeta } from "@/lib/api/schemas";

interface ProjectsExplorerProps {
  projects: ProjectSummary[];
  meta: PaginationMeta;
  filters?: {
    search?: string;
    salesStatus?: SalesStatus;
    featured?: boolean;
  };
  showMockData?: boolean;
}

const AREA_CHIPS = [
  "Tây Hồ",
  "Hoàn Kiếm",
  "Ba Đình",
  "Thanh Xuân",
  "Cầu Giấy",
  "Long Biên",
] as const;

function buildProjectsHref(params: {
  search?: string;
  salesStatus?: SalesStatus;
  featured?: boolean;
  page?: number;
}): string {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.salesStatus) query.set("salesStatus", params.salesStatus);
  if (params.featured) query.set("featured", "true");
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `/projects?${qs}` : "/projects";
}

export function ProjectsExplorer({
  projects,
  meta,
  filters,
  showMockData = false,
}: ProjectsExplorerProps) {
  const activeSearch = filters?.search;
  const activeSalesStatus = filters?.salesStatus;
  const activeFeatured = filters?.featured;
  const hasFilters = Boolean(activeSearch || activeSalesStatus || activeFeatured);
  const totalPages = Math.max(1, meta.totalPages);

  return (
    <main className="min-h-screen bg-luxury-base pt-32 pb-20">
      <div className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-8">
          <div className="max-w-2xl">
            <SectionHeading
              as="h1"
              subtitle="Portfolio"
              title="Danh mục Quỹ căn Tuyển lựa"
            />
            {showMockData && (
              <MockDataBadge className="mb-4 border-amber-700/30 bg-amber-50 text-amber-800" />
            )}
            <p className="font-sans text-luxury-stone text-sm md:text-base leading-relaxed max-w-lg">
              Tổng hợp dự án bất động sản nội đô cùng dữ liệu pháp lý, dòng
              tiền và rủi ro hiện có. Mức độ đầy đủ của từng phân tích được
              thể hiện trực tiếp trên trang dự án.
            </p>
          </div>

          <form
            action="/projects"
            method="GET"
            className="flex flex-wrap items-center gap-3"
          >
            {activeFeatured && (
              <input type="hidden" name="featured" value="true" />
            )}
            <div className="relative">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-luxury-stone"
              />
              <input
                type="search"
                name="search"
                aria-label="Tìm dự án theo tên hoặc khu vực"
                defaultValue={activeSearch ?? ""}
                placeholder="Tìm dự án, quận, tuyến đường..."
                className="h-10 w-64 max-w-full border border-luxury-taupe bg-transparent pl-9 pr-3 font-sans text-xs text-luxury-ink placeholder:text-luxury-stone/70 focus:border-luxury-bronze focus:outline-none"
              />
            </div>

            <select
              name="salesStatus"
              aria-label="Lọc theo trạng thái bán hàng"
              defaultValue={activeSalesStatus ?? ""}
              className="h-10 border border-luxury-taupe bg-luxury-base px-3 font-sans text-xs uppercase tracking-widest text-luxury-ink focus:border-luxury-bronze focus:outline-none"
            >
              <option value="">Tất cả trạng thái</option>
              {SALES_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {getSalesStatusLabel(status)}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="h-10 bg-luxury-ink px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-luxury-bronze cursor-pointer"
            >
              Tìm kiếm
            </button>

            {hasFilters && (
              <Link
                href="/projects"
                className="inline-flex h-10 items-center border border-luxury-taupe/60 px-3 font-sans text-[10px] uppercase tracking-widest text-luxury-stone hover:border-luxury-bronze hover:text-luxury-ink"
              >
                Xóa lọc
              </Link>
            )}
          </form>
        </div>

        {/* Gợi ý lọc nhanh theo quận */}
        <nav
          aria-label="Lọc nhanh theo quận Hà Nội"
          className="mb-14 flex flex-wrap items-center gap-2 border-y border-luxury-taupe/30 py-4"
        >
          <span className="mr-2 font-sans text-[10px] uppercase tracking-[0.25em] text-luxury-stone">
            Khu vực:
          </span>
          <Link
            href={buildProjectsHref({
              salesStatus: activeSalesStatus,
              featured: activeFeatured,
            })}
            className={`px-3 py-1 font-sans text-[11px] uppercase tracking-widest transition-colors border ${
              !activeSearch
                ? "border-luxury-ink bg-luxury-ink text-white"
                : "border-luxury-taupe/40 text-luxury-stone hover:border-luxury-bronze hover:text-luxury-ink"
            }`}
          >
            Tất cả
          </Link>
          {AREA_CHIPS.map((area) => {
            const isActive = activeSearch?.toLocaleLowerCase("vi") === area.toLocaleLowerCase("vi");
            return (
              <Link
                key={area}
                href={buildProjectsHref({
                  search: area,
                  salesStatus: activeSalesStatus,
                  featured: activeFeatured,
                })}
                className={`px-3 py-1 font-sans text-[11px] uppercase tracking-widest transition-colors border ${
                  isActive
                    ? "border-luxury-ink bg-luxury-ink text-white"
                    : "border-luxury-taupe/40 text-luxury-stone hover:border-luxury-bronze hover:text-luxury-ink"
                }`}
              >
                {area}
              </Link>
            );
          })}
        </nav>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-20">
          {projects.map((project) => (
            <div
              key={project.id}
              className="animate-in fade-in slide-in-from-bottom-6 duration-700"
            >
              <ProjectCard
                title={project.name}
                location={project.location || "Hà Nội"}
                price={project.priceRange || "Liên hệ chuyên gia"}
                image={project.thumbnailUrl || "/window.svg"}
                slug={project.slug}
                salesStatus={project.salesStatus}
              />
              <div className="mt-4 flex items-center gap-3 text-[9px] uppercase tracking-widest text-luxury-bronze">
                {project.expectedYield && (
                  <span className="px-2 py-0.5 border border-luxury-bronze/30 italic">
                    Yield: {project.expectedYield}
                  </span>
                )}
                {project.expectedYield && (
                  <span className="text-luxury-stone/50">|</span>
                )}
                <span>{getSalesStatusLabel(project.salesStatus)}</span>
              </div>
            </div>
          ))}
        </div>

        {projects.length === 0 && (
          <div className="py-32 text-center space-y-4">
            <p className="font-serif text-2xl text-luxury-stone">
              Chưa có dự án phù hợp với tiêu chí đang chọn.
            </p>
            {hasFilters && (
              <Link
                href="/projects"
                className="inline-block font-sans text-[10px] uppercase tracking-luxury text-luxury-bronze border-b border-luxury-bronze pb-0.5"
              >
                Quay lại danh sách đầy đủ
              </Link>
            )}
          </div>
        )}

        {meta.total > 0 && totalPages > 1 && (
          <nav
            aria-label="Phân trang danh mục dự án"
            className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-luxury-taupe/30 pt-8 font-sans text-xs text-luxury-stone"
          >
            <p>
              Trang <strong className="text-luxury-ink">{meta.page}</strong> /{" "}
              <strong className="text-luxury-ink">{totalPages}</strong> ·{" "}
              {meta.total} dự án
            </p>
            <div className="flex items-center gap-3">
              {meta.page > 1 ? (
                <Link
                  href={buildProjectsHref({
                    search: activeSearch,
                    salesStatus: activeSalesStatus,
                    featured: activeFeatured,
                    page: meta.page - 1,
                  })}
                  className="inline-flex items-center gap-1.5 border border-luxury-taupe px-4 py-2 text-[11px] uppercase tracking-widest text-luxury-ink hover:border-luxury-bronze"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Trang trước
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex items-center gap-1.5 border border-luxury-taupe/30 px-4 py-2 text-[11px] uppercase tracking-widest text-luxury-stone/40"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Trang trước
                </span>
              )}
              {meta.page < totalPages ? (
                <Link
                  href={buildProjectsHref({
                    search: activeSearch,
                    salesStatus: activeSalesStatus,
                    featured: activeFeatured,
                    page: meta.page + 1,
                  })}
                  className="inline-flex items-center gap-1.5 border border-luxury-taupe px-4 py-2 text-[11px] uppercase tracking-widest text-luxury-ink hover:border-luxury-bronze"
                >
                  Trang sau
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex items-center gap-1.5 border border-luxury-taupe/30 px-4 py-2 text-[11px] uppercase tracking-widest text-luxury-stone/40"
                >
                  Trang sau
                  <ChevronRight size={14} aria-hidden="true" />
                </span>
              )}
            </div>
          </nav>
        )}
      </div>
    </main>
  );
}
