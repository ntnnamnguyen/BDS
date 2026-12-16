import Link from "next/link";
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { ProjectsFilterForm } from "@/features/projects/components/ProjectsFilterForm";
import {
  ProjectsExplorerInteractive,
  type ProjectsViewMode,
} from "@/features/projects/components/ProjectsExplorerInteractive";
import { SalesStatusSelect } from "@/features/projects/components/SalesStatusSelect";
import {
  BUDGET_FILTER_OPTIONS,
  LEGAL_MILESTONE_FILTER_OPTIONS,
  PRODUCT_TYPE_FILTER_OPTIONS,
  TAY_HO_AREA_CHIPS,
} from "@/features/projects/filters";
import {
  getSalesStatusLabel,
  SALES_STATUSES,
  type ProjectBudgetBucket,
  type ProjectProductType,
  type ProjectSummary,
  type SalesStatus,
} from "@/features/projects/schemas";
import type { PaginationMeta } from "@/lib/api/schemas";
import { buildQueryHref } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ProjectsExplorerProps {
  projects: ProjectSummary[];
  meta: PaginationMeta;
  initialView?: ProjectsViewMode;
  filters?: {
    search?: string;
    tag?: string;
    productType?: ProjectProductType;
    budget?: ProjectBudgetBucket;
    minLegalMilestones?: number;
    salesStatus?: SalesStatus;
    featured?: boolean;
  };
  showMockData?: boolean;
}

export function buildProjectsHref(params: {
  search?: string;
  tag?: string;
  productType?: ProjectProductType;
  budget?: ProjectBudgetBucket;
  minLegalMilestones?: number;
  salesStatus?: SalesStatus;
  featured?: boolean;
  view?: ProjectsViewMode;
  page?: number;
}): string {
  return buildQueryHref("/projects", {
    search: params.search,
    tag: params.tag,
    productType: params.productType,
    budget: params.budget,
    minLegalMilestones: params.minLegalMilestones,
    salesStatus: params.salesStatus,
    featured: params.featured ? "true" : undefined,
    view: params.view && params.view !== "split" ? params.view : undefined,
    page: params.page,
  });
}

const desktopSelectClassName =
  "min-h-11 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2.5 font-sans text-xs font-medium leading-5 text-tlc-ink transition-colors focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20";

export function ProjectsExplorer({
  projects,
  meta,
  initialView = "split",
  filters,
  showMockData = false,
}: ProjectsExplorerProps) {
  const activeSearch = filters?.search;
  const activeTag = filters?.tag;
  const activeProductType = filters?.productType;
  const activeBudget = filters?.budget;
  const activeMinLegal = filters?.minLegalMilestones;
  const activeSalesStatus = filters?.salesStatus;
  const activeFeatured = filters?.featured;
  const hasFilters = Boolean(
    activeSearch ||
      activeTag ||
      activeProductType ||
      activeBudget ||
      activeMinLegal ||
      activeSalesStatus ||
      activeFeatured,
  );
  const totalPages = Math.max(1, meta.totalPages);

  return (
    <main className="min-h-screen bg-tlc-canvas pt-6 pb-14 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          as="h1"
          subtitle="Hồ sơ thẩm định · Thực địa Tây Hồ & Hà Nội"
          title="Danh mục Dự án đã Kiểm chứng"
          badge={
            showMockData ? (
              <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
            ) : null
          }
          description="Tất cả dự án đều công khai khoảng giá thực tế, tiến độ 6 mốc pháp lý gốc, ảnh hiện trường có tem thời gian và cảnh báo điểm trừ trước khi liên hệ."
          descriptionClassName="hidden sm:block"
          className="mb-4 sm:mb-8"
        />

        <div className="mb-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-3 sm:mb-6 sm:p-5">
          <ProjectsFilterForm
            activeSearch={activeSearch}
            activeTag={activeTag}
            activeProductType={activeProductType}
            activeBudget={activeBudget}
            activeMinLegal={activeMinLegal}
            activeSalesStatus={activeSalesStatus}
            activeFeatured={activeFeatured}
            activeView={initialView}
          />

          <form
            action="/projects"
            method="GET"
            className="hidden md:grid md:grid-cols-12 md:items-center md:gap-3"
          >
            {activeTag && <input type="hidden" name="tag" value={activeTag} />}
            {activeFeatured && (
              <input type="hidden" name="featured" value="true" />
            )}
            {initialView !== "split" && (
              <input type="hidden" name="view" value={initialView} />
            )}

            <div className="relative md:col-span-4 lg:col-span-3">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tlc-muted"
              />
              <input
                type="search"
                name="search"
                aria-label="Tìm dự án theo tên, tiểu khu hoặc tuyến đường"
                defaultValue={activeSearch ?? ""}
                placeholder="Tìm Starlake K8, Ciputra, quận..."
                className="h-11 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas pl-9 pr-3 font-sans text-xs font-medium text-tlc-ink placeholder:text-tlc-muted focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20"
              />
            </div>

            <div className="md:col-span-4 lg:col-span-2">
              <select
                name="productType"
                aria-label="Lọc theo loại hình sản phẩm"
                defaultValue={activeProductType ?? ""}
                className={desktopSelectClassName}
              >
                {PRODUCT_TYPE_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 lg:col-span-2">
              <select
                name="budget"
                aria-label="Lọc theo tầm ngân sách"
                defaultValue={activeBudget ?? ""}
                className={desktopSelectClassName}
              >
                {BUDGET_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5 lg:col-span-2">
              <select
                name="minLegalMilestones"
                aria-label="Lọc theo số mốc pháp lý đã xác minh"
                defaultValue={activeMinLegal ? String(activeMinLegal) : ""}
                className={desktopSelectClassName}
              >
                {LEGAL_MILESTONE_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5 lg:col-span-2">
              <SalesStatusSelect
                defaultValue={activeSalesStatus ?? ""}
                options={SALES_STATUSES.map((status) => ({
                  value: status,
                  label: getSalesStatusLabel(status),
                }))}
              />
            </div>

            <div className="flex items-center gap-2 md:col-span-2 lg:col-span-1">
              <button
                type="submit"
                className="h-11 w-full cursor-pointer rounded-[6px] bg-tlc-pine px-4 font-sans text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
              >
                Lọc
              </button>
            </div>
          </form>

          {hasFilters && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-tlc-border pt-2.5 text-xs text-tlc-muted sm:mt-3 sm:pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <p>
                  Tìm thấy{" "}
                  <strong className="tabular-nums text-tlc-ink">
                    {meta.total}
                  </strong>{" "}
                  hồ sơ phù hợp tiêu chí đang chọn.
                </p>
                {activeTag && (
                  <Link
                    href={buildProjectsHref({
                      search: activeSearch,
                      productType: activeProductType,
                      budget: activeBudget,
                      minLegalMilestones: activeMinLegal,
                      salesStatus: activeSalesStatus,
                      featured: activeFeatured,
                      view: initialView,
                    })}
                    aria-label={`Bỏ lọc tag ${activeTag}`}
                    className="inline-flex items-center gap-1 rounded-full border border-tlc-bronze-border bg-tlc-bronze-tint px-2.5 py-0.5 text-[11px] font-semibold text-tlc-bronze transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                  >
                    <span>#{activeTag}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
              <Link
                href={buildProjectsHref({ view: initialView })}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-canvas px-2.5 py-1 text-xs font-semibold text-tlc-body transition-colors hover:border-tlc-pine hover:text-tlc-pine sm:px-3 sm:py-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Đặt lại bộ lọc
              </Link>
            </div>
          )}
        </div>

        {/* Chip tiểu khu Tây Hồ: cuộn ngang 1 dòng trên mobile */}
        <nav
          aria-label="Lọc nhanh theo tiểu khu Tây Hồ"
          className="mb-6 flex flex-nowrap items-center gap-2 overflow-x-auto border-b border-tlc-border pb-3.5 sm:mb-10 sm:flex-wrap sm:overflow-visible sm:pb-5"
        >
          <span className="mr-1 shrink-0 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
            Tiểu khu:
          </span>
          <Link
            href={buildProjectsHref({
              tag: activeTag,
              productType: activeProductType,
              budget: activeBudget,
              minLegalMilestones: activeMinLegal,
              salesStatus: activeSalesStatus,
              featured: activeFeatured,
              view: initialView,
            })}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              !activeSearch
                ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                : "border-tlc-border bg-tlc-canvas text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
            )}
          >
            Tất cả khu vực
          </Link>
          {TAY_HO_AREA_CHIPS.map((area) => {
            const isActive =
              activeSearch?.toLocaleLowerCase("vi") ===
              area.toLocaleLowerCase("vi");
            return (
              <Link
                key={area}
                href={buildProjectsHref({
                  search: area,
                  tag: activeTag,
                  productType: activeProductType,
                  budget: activeBudget,
                  minLegalMilestones: activeMinLegal,
                  salesStatus: activeSalesStatus,
                  featured: activeFeatured,
                  view: initialView,
                })}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  isActive
                    ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                    : "border-tlc-border bg-tlc-canvas text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                )}
              >
                {area}
              </Link>
            );
          })}
        </nav>

        <ProjectsExplorerInteractive
          projects={projects}
          initialView={initialView}
          activeSearch={activeSearch}
          hasFilters={hasFilters}
          enableCompare
        />

        {meta.total > 0 && totalPages > 1 && (
          <nav
            aria-label="Phân trang danh mục dự án"
            className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-tlc-border pt-4 font-sans text-xs text-tlc-muted sm:mt-14 sm:gap-4 sm:pt-6"
          >
            <p className="tabular-nums">
              Trang <strong className="text-tlc-ink">{meta.page}</strong> /{" "}
              <strong className="text-tlc-ink">{totalPages}</strong> ·{" "}
              {meta.total} dự án
            </p>
            <div className="flex items-center gap-2 sm:gap-2.5">
              {meta.page > 1 ? (
                <Link
                  href={buildProjectsHref({
                    search: activeSearch,
                    tag: activeTag,
                    productType: activeProductType,
                    budget: activeBudget,
                    minLegalMilestones: activeMinLegal,
                    salesStatus: activeSalesStatus,
                    featured: activeFeatured,
                    view: initialView,
                    page: meta.page - 1,
                  })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine sm:px-4"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Trang trước
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-tlc-border/60 px-3 text-xs text-tlc-muted/50 sm:px-4"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Trang trước
                </span>
              )}
              {meta.page < totalPages ? (
                <Link
                  href={buildProjectsHref({
                    search: activeSearch,
                    tag: activeTag,
                    productType: activeProductType,
                    budget: activeBudget,
                    minLegalMilestones: activeMinLegal,
                    salesStatus: activeSalesStatus,
                    featured: activeFeatured,
                    view: initialView,
                    page: meta.page + 1,
                  })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine sm:px-4"
                >
                  Trang sau
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-tlc-border/60 px-3 text-xs text-tlc-muted/50 sm:px-4"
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
