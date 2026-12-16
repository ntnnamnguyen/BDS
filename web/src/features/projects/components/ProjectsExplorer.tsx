"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { ProjectMapLocator } from "@/features/projects/components/ProjectMapLocator";
import { ProjectsFilterForm } from "@/features/projects/components/ProjectsFilterForm";
import {
  ProjectsExplorerInteractive,
  type ProjectsViewMode,
} from "@/features/projects/components/ProjectsExplorerInteractive";
import { buildMappableProjects } from "@/features/projects/components/map/map-markers";
import { SalesStatusSelect } from "@/features/projects/components/SalesStatusSelect";
import {
  BUDGET_FILTER_OPTIONS,
  LEGAL_MILESTONE_FILTER_OPTIONS,
  PRODUCT_TYPE_FILTER_OPTIONS,
  TAY_HO_AREA_CHIPS,
} from "@/features/projects/filters";
import {
  isCoordinateInBounds,
  TAY_HO_AREA_VIEWPORTS,
  type MapBounds,
} from "@/features/projects/location";
import { normalizeProjectTagKey } from "@/features/projects/tags";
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

const QUICK_LIFESTYLE_TAGS = [
  "Ven hồ Tây",
  "Không gian sống xanh",
  "Mật độ thấp",
  "Compound khép kín",
  "Cộng đồng Expat",
  "Gần trường quốc tế",
] as const;

export function ProjectsExplorer({
  projects,
  meta,
  initialView = "split",
  filters,
  showMockData = false,
}: ProjectsExplorerProps) {
  const [prevInitialView, setPrevInitialView] =
    useState<ProjectsViewMode>(initialView);
  const [activeView, setActiveView] = useState<ProjectsViewMode>(initialView);
  const [prevProjects, setPrevProjects] = useState<ProjectSummary[]>(projects);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const [boundsFilter, setBoundsFilter] = useState<MapBounds | null>(null);
  const listSectionRef = useRef<HTMLDivElement>(null);

  if (initialView !== prevInitialView) {
    setPrevInitialView(initialView);
    setActiveView(initialView);
  }

  if (projects !== prevProjects) {
    setPrevProjects(projects);
    setBoundsFilter(null);
    setSelectedProjectId(null);
  }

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
  const isSplitView = activeView === "split";
  const desktopFormKey = [
    activeSearch ?? "",
    activeProductType ?? "",
    activeBudget ?? "",
    activeMinLegal ?? "",
    activeSalesStatus ?? "",
  ].join("|");
  const totalPages = Math.max(1, meta.totalPages);

  const areaFocusViewport = useMemo(() => {
    if (!activeSearch) return null;
    const matchEntry = Object.entries(TAY_HO_AREA_VIEWPORTS).find(
      ([area]) =>
        area.toLocaleLowerCase("vi") === activeSearch.toLocaleLowerCase("vi"),
    );
    return matchEntry ? matchEntry[1] : null;
  }, [activeSearch]);

  const displayCoordsById = useMemo(() => {
    const mappable = buildMappableProjects(projects);
    return new Map(
      mappable.map((item) => [
        item.project.id,
        { lat: item.displayCoords[1], lng: item.displayCoords[0] },
      ]),
    );
  }, [projects]);

  const visibleProjects = useMemo(() => {
    if (!boundsFilter) return projects;
    return projects.filter((project) => {
      const displayCoord = displayCoordsById.get(project.id);
      if (!displayCoord) return false;
      return isCoordinateInBounds(displayCoord, boundsFilter);
    });
  }, [projects, boundsFilter, displayCoordsById]);

  const handleSelectFromMap = (projectId: string | null) => {
    setSelectedProjectId(projectId);
    if (!projectId || activeView !== "split" || !listSectionRef.current) return;

    const cardEl = listSectionRef.current.querySelector<HTMLElement>(
      `[data-project-id="${CSS.escape(projectId)}"]`,
    );
    if (!cardEl) return;

    const rect = cardEl.getBoundingClientRect();
    const outOfView = rect.top < 96 || rect.bottom > window.innerHeight - 40;
    if (outOfView) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleSwitchViewFromMap = (nextMode: ProjectsViewMode) => {
    setActiveView(nextMode);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (nextMode === "split") {
      url.searchParams.delete("view");
    } else {
      url.searchParams.set("view", nextMode);
    }
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  };

  return (
    <main className="min-h-screen bg-tlc-canvas pt-3 pb-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={cn(
            "mb-4 sm:mb-5 lg:mb-6",
            isSplitView &&
              "lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-7",
          )}
        >
          <div
            className={cn(
              "min-w-0",
              isSplitView && "lg:col-span-6 lg:flex lg:flex-col",
            )}
          >
            <div>
              <SectionHeading
                as="h1"
                subtitle="Hồ sơ thẩm định · Thực địa Tây Hồ & Hà Nội"
                title="Danh mục Dự án đã Kiểm chứng"
                badge={
                  showMockData ? (
                    <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
                  ) : null
                }
                description="Dữ liệu thẩm định thực địa công khai giá thực tế, pháp lý và điểm trừ."
                descriptionClassName="hidden sm:block"
                className={cn("mb-2.5 sm:mb-4", !isSplitView && "lg:mb-5")}
              />

              <div className="mb-2.5 min-w-0 rounded-[10px] border border-tlc-border bg-tlc-surface p-2.5 sm:mb-3 sm:p-3.5">
                <div className="mb-2 hidden items-center justify-between gap-2 md:flex">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    Lọc nhanh trên bản đồ &amp; hồ sơ
                  </p>
                  <span className="text-[11px] font-semibold tabular-nums text-tlc-pine">
                    {meta.total} hồ sơ{hasFilters ? " khớp" : " đã kiểm chứng"}
                  </span>
                </div>

                <ProjectsFilterForm
                  activeSearch={activeSearch}
                  activeTag={activeTag}
                  activeProductType={activeProductType}
                  activeBudget={activeBudget}
                  activeMinLegal={activeMinLegal}
                  activeSalesStatus={activeSalesStatus}
                  activeFeatured={activeFeatured}
                  activeView={activeView}
                />

                <form
                  key={desktopFormKey}
                  action="/projects"
                  method="GET"
                  className="hidden md:grid md:grid-cols-12 md:items-center md:gap-2.5"
                >
                  {activeTag && (
                    <input type="hidden" name="tag" value={activeTag} />
                  )}
                  {activeFeatured && (
                    <input type="hidden" name="featured" value="true" />
                  )}
                  {activeView !== "split" && (
                    <input type="hidden" name="view" value={activeView} />
                  )}

                  <div
                    className={cn(
                      "relative md:col-span-4",
                      isSplitView ? "lg:order-1 lg:col-span-8" : "lg:col-span-3",
                    )}
                  >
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

                  <div
                    className={cn(
                      "md:col-span-4",
                      isSplitView ? "lg:order-3 lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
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

                  <div
                    className={cn(
                      "md:col-span-4",
                      isSplitView ? "lg:order-4 lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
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

                  <div
                    className={cn(
                      "md:col-span-5",
                      isSplitView ? "lg:order-5 lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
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

                  <div
                    className={cn(
                      "md:col-span-5",
                      isSplitView ? "lg:order-6 lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
                    <SalesStatusSelect
                      defaultValue={activeSalesStatus ?? ""}
                      options={SALES_STATUSES.map((status) => ({
                        value: status,
                        label: getSalesStatusLabel(status),
                      }))}
                    />
                  </div>

                  <div
                    className={cn(
                      "flex items-center gap-2 md:col-span-2",
                      isSplitView ? "lg:order-2 lg:col-span-4" : "lg:col-span-1",
                    )}
                  >
                    <button
                      type="submit"
                      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-tlc-pine px-4 font-sans text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                    >
                      <span>{isSplitView ? "Tìm hồ sơ" : "Lọc"}</span>
                      {isSplitView && (
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </form>

                {hasFilters && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-tlc-border pt-2 text-xs text-tlc-muted sm:mt-3 sm:pt-3">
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
                            view: activeView,
                          })}
                          aria-label={`Bỏ lọc tag ${activeTag}`}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-tlc-bronze-border bg-tlc-bronze-tint px-3 text-xs font-semibold text-tlc-bronze transition-colors hover:border-tlc-pine hover:text-tlc-pine sm:h-7 sm:px-2.5 sm:text-[11px]"
                        >
                          <span>#{activeTag}</span>
                          <X
                            className="h-3.5 w-3.5 sm:h-3 sm:w-3"
                            aria-hidden="true"
                          />
                        </Link>
                      )}
                    </div>
                    <Link
                      href={buildProjectsHref({ view: activeView })}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-xs font-semibold text-tlc-body transition-colors hover:border-tlc-pine hover:text-tlc-pine sm:h-8"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Đặt lại bộ lọc
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Chip tiểu khu Tây Hồ: cuộn ngang 1 dòng trên mobile kèm fade cue mép phải */}
            <div
              className={cn(
                "relative min-w-0 border-b border-tlc-border pb-2.5 sm:pb-4",
                isSplitView ? "lg:border-b-0 lg:pb-0" : "lg:pb-5",
              )}
            >
              <nav
                aria-label="Lọc nhanh theo tiểu khu Tây Hồ"
                className="flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto pr-8 sm:flex-wrap sm:overflow-visible sm:pr-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                    view: activeView,
                  })}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-xs font-medium transition-colors sm:h-9 sm:px-3 lg:h-8",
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
                        view: activeView,
                      })}
                      className={cn(
                        "inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-xs font-medium transition-colors sm:h-9 sm:px-3 lg:h-8",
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
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 bottom-2.5 w-10 bg-gradient-to-l from-tlc-canvas to-transparent sm:hidden"
              />
            </div>

            {/* Gợi ý Tag phong cách sống trên lg+ để lấp nhịp cột trái đúng ngữ cảnh /projects */}
            <nav
              aria-label="Lọc nhanh theo phong cách sống"
              className="mt-2.5 hidden flex-wrap items-center gap-1.5 lg:flex"
            >
              <span className="mr-1 shrink-0 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                Nhu cầu:
              </span>
              {QUICK_LIFESTYLE_TAGS.map((tag) => {
                const isTagActive = Boolean(
                  activeTag &&
                    normalizeProjectTagKey(activeTag) ===
                      normalizeProjectTagKey(tag),
                );
                return (
                  <Link
                    key={tag}
                    href={buildProjectsHref({
                      search: activeSearch,
                      tag: isTagActive ? undefined : tag,
                      productType: activeProductType,
                      budget: activeBudget,
                      minLegalMilestones: activeMinLegal,
                      salesStatus: activeSalesStatus,
                      featured: activeFeatured,
                      view: activeView,
                    })}
                    className={cn(
                      "inline-flex h-7 items-center whitespace-nowrap rounded-full border px-2.5 text-[11px] font-medium transition-colors",
                      isTagActive
                        ? "border-tlc-bronze-border bg-tlc-bronze-tint font-semibold text-tlc-bronze"
                        : "border-tlc-border bg-tlc-canvas text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                    )}
                  >
                    #{tag}
                  </Link>
                );
              })}
            </nav>
          </div>

          {isSplitView && (
            <div className="hidden min-w-0 lg:col-span-6 lg:flex lg:flex-col lg:gap-1.5">
              <ProjectMapLocator
                projects={projects}
                visibleProjectCount={visibleProjects.length}
                mode="split"
                hoveredProjectId={hoveredProjectId}
                selectedProjectId={selectedProjectId}
                onHoverProject={setHoveredProjectId}
                onSelectProject={handleSelectFromMap}
                focusViewport={areaFocusViewport}
                activeBoundsFilter={boundsFilter}
                onApplyBoundsFilter={setBoundsFilter}
                onClearBoundsFilter={() => setBoundsFilter(null)}
                className="lg:flex-1"
              />
              <p className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-tlc-muted">
                <span>
                  Chạm ghim giá để xem nhanh hoặc kéo bản đồ để lọc theo vùng.
                </span>
                <button
                  type="button"
                  onClick={() => handleSwitchViewFromMap("map")}
                  className="cursor-pointer font-semibold text-tlc-pine hover:underline"
                >
                  Mở bản đồ toàn màn hình →
                </button>
              </p>
            </div>
          )}
        </div>

        <div
          className={cn(
            isSplitView && "lg:border-t lg:border-tlc-border lg:pt-5",
          )}
        >
          <ProjectsExplorerInteractive
            projects={projects}
            visibleProjects={visibleProjects}
            initialView={initialView}
            viewMode={activeView}
            onViewModeChange={setActiveView}
            hoveredProjectId={hoveredProjectId}
            onHoverProject={setHoveredProjectId}
            selectedProjectId={selectedProjectId}
            onSelectProject={handleSelectFromMap}
            boundsFilter={boundsFilter}
            onApplyBoundsFilter={setBoundsFilter}
            onClearBoundsFilter={() => setBoundsFilter(null)}
            listSectionRef={listSectionRef}
            showInlineSplitMap={false}
            activeSearch={activeSearch}
            hasFilters={hasFilters}
            enableCompare
          />
        </div>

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
                    view: activeView,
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
                    view: activeView,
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
