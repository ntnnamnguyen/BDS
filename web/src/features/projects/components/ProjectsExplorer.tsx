"use client";

import { useState } from "react";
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
import {
  ProjectAreaMultiSelect,
  ProjectFilterHiddenFields,
  ProjectFilterSelect,
  ProjectTagMultiSelect,
  SALES_STATUS_FILTER_OPTIONS,
} from "@/features/projects/components/ProjectFilterFields";
import { ProjectMapLocator } from "@/features/projects/components/ProjectMapLocator";
import { ProjectsFilterForm } from "@/features/projects/components/ProjectsFilterForm";
import {
  ProjectsExplorerInteractive,
  type ProjectsViewMode,
} from "@/features/projects/components/ProjectsExplorerInteractive";
import {
  syncViewModeToUrl,
  useProjectsMapSync,
} from "@/features/projects/components/useProjectsMapSync";
import { TAG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import {
  BUDGET_FILTER_OPTIONS,
  LEGAL_MILESTONE_FILTER_OPTIONS,
  normalizeProjectAreaKey,
  normalizeQueryAreaList,
  normalizeQueryTagList,
  orderAreaChipsWithActiveFirst,
  orderLifestyleTagsWithActiveFirst,
  PRODUCT_TYPE_FILTER_OPTIONS,
  QUICK_HANOI_AREA_CHIPS,
} from "@/features/projects/filters";
import type { MapBounds } from "@/features/projects/location";
import {
  normalizeProjectTagKey,
  QUICK_PROJECT_LIFESTYLE_TAGS,
} from "@/features/projects/tags";
import type {
  ProjectBudgetBucket,
  ProjectProductType,
  ProjectSummary,
  SalesStatus,
} from "@/features/projects/schemas";
import type { PaginationMeta } from "@/lib/api/schemas";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

interface ProjectsExplorerProps {
  projects: ProjectSummary[];
  meta: PaginationMeta;
  initialView?: ProjectsViewMode;
  filters?: {
    search?: string;
    area?: string;
    areas?: string[];
    tag?: string;
    tags?: string[];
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
  area?: string;
  areas?: readonly string[];
  tag?: string;
  tags?: readonly string[];
  productType?: ProjectProductType;
  budget?: ProjectBudgetBucket;
  minLegalMilestones?: number;
  salesStatus?: SalesStatus;
  featured?: boolean;
  view?: ProjectsViewMode;
  page?: number;
}): string {
  const query = new URLSearchParams();
  const setIfPresent = (
    key: string,
    rawValue: string | number | boolean | null | undefined,
  ) => {
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      return;
    }
    if (key === "page" && Number(rawValue) <= 1) {
      return;
    }
    query.set(key, String(rawValue));
  };

  setIfPresent("search", params.search);

  const normalizedAreas =
    params.areas !== undefined
      ? normalizeQueryAreaList({ areas: params.areas })
      : normalizeQueryAreaList({ area: params.area });
  for (const areaItem of normalizedAreas) {
    query.append("area", areaItem);
  }

  const normalizedTags =
    params.tags !== undefined
      ? normalizeQueryTagList({ tags: params.tags })
      : normalizeQueryTagList({ tag: params.tag });
  for (const tagItem of normalizedTags) {
    query.append("tag", tagItem);
  }

  setIfPresent("productType", params.productType);
  setIfPresent("budget", params.budget);
  setIfPresent("minLegalMilestones", params.minLegalMilestones);
  setIfPresent("salesStatus", params.salesStatus);
  setIfPresent("featured", params.featured ? "true" : undefined);
  setIfPresent(
    "view",
    params.view && params.view !== "split" ? params.view : undefined,
  );
  setIfPresent("page", params.page);

  const qs = query.toString();
  return qs ? `/projects?${qs}` : "/projects";
}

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
  const isDesktopViewport = useMediaQuery("(min-width: 1024px)");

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
  const activeAreas =
    filters?.areas !== undefined
      ? normalizeQueryAreaList({ areas: filters.areas })
      : normalizeQueryAreaList({ area: filters?.area });
  const activeAreaKeySet = new Set(
    activeAreas.map(normalizeProjectAreaKey),
  );
  const activeTags =
    filters?.tags !== undefined
      ? normalizeQueryTagList({ tags: filters.tags })
      : normalizeQueryTagList({ tag: filters?.tag });
  const activeTagKeySet = new Set(activeTags.map(normalizeProjectTagKey));
  const activeProductType = filters?.productType;
  const activeBudget = filters?.budget;
  const activeMinLegal = filters?.minLegalMilestones;
  const activeSalesStatus = filters?.salesStatus;
  const activeFeatured = filters?.featured;
  const hasFilters = Boolean(
    activeSearch ||
      activeAreas.length > 0 ||
      activeTags.length > 0 ||
      activeProductType ||
      activeBudget ||
      activeMinLegal ||
      activeSalesStatus ||
      activeFeatured,
  );
  const isSplitView = activeView === "split";
  const desktopFormKey = [
    activeSearch ?? "",
    activeAreas.join(","),
    activeTags.join(","),
    activeProductType ?? "",
    activeBudget ?? "",
    activeMinLegal ?? "",
    activeSalesStatus ?? "",
  ].join("|");
  const orderedAreaChips = orderAreaChipsWithActiveFirst(
    QUICK_HANOI_AREA_CHIPS,
    activeAreas,
  );
  const orderedLifestyleTags = orderLifestyleTagsWithActiveFirst(
    QUICK_PROJECT_LIFESTYLE_TAGS,
    activeTags,
  );
  const visibleDesktopTagCount = Math.max(
    TAG_DISPLAY_LIMITS.explorerQuickChips,
    activeTags.length,
  );
  const totalPages = Math.max(1, meta.totalPages);
  // Zoom directly when a single area is selected; clear focusViewport on multi-area so the map fits all matched pins.
  const mapFocusQuery =
    activeAreas.length === 1
      ? activeAreas[0]
      : activeAreas.length > 1
        ? undefined
        : activeSearch;

  const { areaFocusViewport, visibleProjects } = useProjectsMapSync({
    projects,
    activeSearch: mapFocusQuery,
    boundsFilter,
  });

  const handleSelectFromMap = (projectId: string | null) => {
    setSelectedProjectId(projectId);
  };

  const handleSwitchViewFromMap = (nextMode: ProjectsViewMode) => {
    setActiveView(nextMode);
    syncViewModeToUrl(nextMode);
  };

  return (
    <main className="min-h-screen bg-tlc-canvas pt-3 pb-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          as="h1"
          subtitle="Kiểm chứng độc lập · Pháp lý & Dòng tiền chung cư Hà Nội"
          title="Dự án đã Kiểm chứng"
          badge={
            showMockData ? (
              <MockDataBadge />
            ) : null
          }
          description="Hồ sơ đối chiếu công khai giá bán gồm VAT, 6 mốc pháp lý và điểm trừ."
          descriptionClassName="hidden sm:block"
          className="mb-4 border-b border-tlc-border pb-4 sm:mb-5 sm:pb-5"
        />

        <div
          className={cn(
            "mb-4 sm:mb-5 lg:mb-6",
            isSplitView &&
              "lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-6 xl:gap-8",
          )}
        >
          <div
            className={cn(
              "flex min-w-0 flex-col gap-3 sm:gap-4",
              isSplitView && "lg:col-span-5",
            )}
          >
            <div className="min-w-0 border-y border-tlc-border py-3.5 sm:py-4">
                <div className="mb-2.5 hidden min-h-7 items-center justify-between gap-2 md:flex">
                  <p className="text-xs font-medium text-tlc-muted">
                    Tra cứu hồ sơ &amp; lọc bổ trợ
                  </p>
                  <Link
                    href={buildProjectsHref({ view: activeView })}
                    aria-hidden={!hasFilters}
                    tabIndex={hasFilters ? undefined : -1}
                    className={cn(
                      "inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-2.5 text-xs font-medium text-tlc-body transition-[color,border-color,opacity] hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface",
                      hasFilters
                        ? "opacity-100"
                        : "pointer-events-none invisible opacity-0",
                    )}
                  >
                    <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                    Đặt lại
                  </Link>
                </div>

                {hasFilters && (
                  <div className="mb-2 flex items-center justify-between gap-2 md:hidden">
                    <p className="text-xs text-tlc-muted">
                      <strong className="font-semibold tabular-nums text-tlc-ink">
                        {visibleProjects.length}
                      </strong>{" "}
                      hồ sơ phù hợp
                    </p>
                    <Link
                      href={buildProjectsHref({ view: activeView })}
                      className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-2.5 text-xs font-medium text-tlc-body transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface"
                    >
                      <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Đặt lại
                    </Link>
                  </div>
                )}

                <ProjectsFilterForm
                  activeSearch={activeSearch}
                  activeAreas={activeAreas}
                  activeTags={activeTags}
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
                  <ProjectFilterHiddenFields
                    featured={activeFeatured}
                    view={activeView}
                  />

                  <div
                    className={cn(
                      "relative md:order-1 md:col-span-9",
                      isSplitView ? "lg:col-span-8" : "lg:col-span-10",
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
                      aria-label="Tìm dự án theo tên, khu vực hoặc tuyến đường"
                      defaultValue={activeSearch ?? ""}
                      placeholder="Tìm Starlake K8, Ciputra, quận..."
                      className="h-10 w-full rounded-[4px] border border-tlc-border bg-tlc-elevated pl-9 pr-3 font-sans text-xs font-normal text-tlc-ink placeholder:text-tlc-muted transition-colors hover:border-tlc-border-strong focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20 dark:bg-tlc-surface"
                    />
                  </div>

                  <div
                    className={cn(
                      "md:order-3 md:col-span-4",
                      isSplitView ? "lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
                    <ProjectAreaMultiSelect
                      name="area"
                      ariaLabel="Lọc theo khu vực"
                      defaultValue={activeAreas}
                    />
                  </div>

                  <div
                    className={cn(
                      "md:order-4 md:col-span-4",
                      isSplitView ? "lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
                    <ProjectTagMultiSelect
                      name="tag"
                      ariaLabel="Lọc theo nhu cầu"
                      defaultValue={activeTags}
                    />
                  </div>

                  <div
                    className={cn(
                      "md:order-5 md:col-span-4",
                      isSplitView ? "lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
                    <ProjectFilterSelect
                      name="productType"
                      ariaLabel="Lọc theo loại hình sản phẩm"
                      defaultValue={activeProductType ?? ""}
                      options={PRODUCT_TYPE_FILTER_OPTIONS}
                    />
                  </div>

                  <div
                    className={cn(
                      "md:order-6 md:col-span-4",
                      isSplitView ? "lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
                    <ProjectFilterSelect
                      name="budget"
                      ariaLabel="Lọc theo tầm ngân sách"
                      defaultValue={activeBudget ?? ""}
                      options={BUDGET_FILTER_OPTIONS}
                    />
                  </div>

                  <div
                    className={cn(
                      "md:order-7 md:col-span-4",
                      isSplitView ? "lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
                    <ProjectFilterSelect
                      name="minLegalMilestones"
                      ariaLabel="Lọc theo số mốc pháp lý đã xác minh"
                      defaultValue={activeMinLegal ? String(activeMinLegal) : ""}
                      options={LEGAL_MILESTONE_FILTER_OPTIONS}
                    />
                  </div>

                  <div
                    className={cn(
                      "md:order-8 md:col-span-4",
                      isSplitView ? "lg:col-span-6" : "lg:col-span-2",
                    )}
                  >
                    <ProjectFilterSelect
                      name="salesStatus"
                      ariaLabel="Lọc theo trạng thái bán hàng"
                      defaultValue={activeSalesStatus ?? ""}
                      options={SALES_STATUS_FILTER_OPTIONS}
                    />
                  </div>

                  <div
                    className={cn(
                      "flex items-center gap-2 md:order-2 md:col-span-3",
                      isSplitView ? "lg:col-span-4" : "lg:col-span-2",
                    )}
                  >
                    <button
                      type="submit"
                      className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint px-3.5 font-sans text-xs font-medium text-tlc-pine transition-colors hover:border-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                    >
                      <span>{isSplitView ? "Tìm hồ sơ" : "Lọc"}</span>
                      {isSplitView && (
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </form>
            </div>

            <div
              className={cn(
                "min-w-0 space-y-2.5 border-b border-tlc-border pt-0.5 pb-3.5 sm:pb-4",
                isSplitView ? "lg:border-b-0 lg:pb-0" : "lg:pb-5",
              )}
            >
              {/* Hàng 1: Gợi ý Khu vực — Editorial Tabs gạch chân Pine, 1 hàng cuộn ngang trên <lg, thẳng trục cột 2 trên lg+ */}
              <div className="grid min-w-0 grid-cols-[58px_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[64px_minmax(0,1fr)] lg:items-start">
                <span className="shrink-0 whitespace-nowrap font-sans text-xs font-medium text-tlc-muted lg:pt-1.5">
                  Khu vực
                </span>
                <div className="relative min-w-0">
                  <nav
                    aria-label="Lọc nhanh theo khu vực"
                    className="flex min-w-0 flex-nowrap items-center gap-x-4 overflow-x-auto border-b border-tlc-border pr-8 lg:flex-wrap lg:content-start lg:gap-x-3 lg:gap-y-1 lg:overflow-visible lg:pr-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    <Link
                      href={buildProjectsHref({
                        search: activeSearch,
                        tags: activeTags,
                        productType: activeProductType,
                        budget: activeBudget,
                        minLegalMilestones: activeMinLegal,
                        salesStatus: activeSalesStatus,
                        featured: activeFeatured,
                        view: activeView,
                      })}
                      aria-label={
                        activeAreas.length > 0
                          ? "Xóa lọc khu vực, xem tất cả"
                          : undefined
                      }
                      className={cn(
                        "-mb-px inline-flex h-8 shrink-0 items-center whitespace-nowrap border-b-[1.5px] text-xs transition-colors",
                        activeAreas.length === 0
                          ? "border-tlc-pine font-semibold text-tlc-pine"
                          : "border-transparent font-normal text-tlc-muted hover:text-tlc-ink",
                      )}
                    >
                      Tất cả
                    </Link>
                    {orderedAreaChips.map((chip) => {
                      const areaKey = normalizeProjectAreaKey(chip.value);
                      const isActive = activeAreaKeySet.has(areaKey);
                      const nextAreas = isActive
                        ? activeAreas.filter(
                            (item) => normalizeProjectAreaKey(item) !== areaKey,
                          )
                        : [...activeAreas, chip.value];
                      return (
                        <Link
                          key={chip.value}
                          href={buildProjectsHref({
                            search: activeSearch,
                            areas: nextAreas,
                            tags: activeTags,
                            productType: activeProductType,
                            budget: activeBudget,
                            minLegalMilestones: activeMinLegal,
                            salesStatus: activeSalesStatus,
                            featured: activeFeatured,
                            view: activeView,
                          })}
                          aria-label={
                            isActive
                              ? `Bỏ lọc khu vực ${chip.label}`
                              : undefined
                          }
                          className={cn(
                            "-mb-px inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap border-b-[1.5px] text-xs transition-colors",
                            isActive
                              ? "border-tlc-pine font-semibold text-tlc-pine"
                              : "border-transparent font-normal text-tlc-muted hover:text-tlc-ink",
                          )}
                        >
                          <span>{chip.label}</span>
                          {isActive && (
                            <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                        </Link>
                      );
                    })}
                  </nav>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-tlc-canvas to-transparent lg:hidden"
                  />
                </div>
              </div>

              {/* Hàng 2: Gợi ý Nhu cầu — Thẻ thoáng 4px, chữ thường Hanken Grotesk (không chấm vuông kỹ thuật) */}
              <div className="grid min-w-0 grid-cols-[58px_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[64px_minmax(0,1fr)] lg:items-start">
                <span className="shrink-0 whitespace-nowrap font-sans text-xs font-medium text-tlc-muted lg:pt-1.5">
                  Nhu cầu
                </span>
                <div className="relative min-w-0">
                  <nav
                    aria-label="Lọc nhanh theo phong cách sống"
                    className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto pr-8 lg:flex-wrap lg:content-start lg:overflow-visible lg:pr-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {orderedLifestyleTags.map((tagValue, index) => {
                      const tagKey = normalizeProjectTagKey(tagValue);
                      const isTagActive = activeTagKeySet.has(tagKey);
                      const nextTags = isTagActive
                        ? activeTags.filter(
                            (item) => normalizeProjectTagKey(item) !== tagKey,
                          )
                        : [...activeTags, tagValue];
                      const hideOnDesktop = index >= visibleDesktopTagCount;
                      return (
                        <Link
                          key={tagValue}
                          href={buildProjectsHref({
                            search: activeSearch,
                            areas: activeAreas,
                            tags: nextTags,
                            productType: activeProductType,
                            budget: activeBudget,
                            minLegalMilestones: activeMinLegal,
                            salesStatus: activeSalesStatus,
                            featured: activeFeatured,
                            view: activeView,
                          })}
                          aria-label={
                            isTagActive ? `Bỏ lọc nhu cầu ${tagValue}` : undefined
                          }
                          className={cn(
                            "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 text-xs leading-none transition-colors",
                            hideOnDesktop && "lg:hidden",
                            isTagActive
                              ? "border-tlc-bronze-active-border bg-tlc-bronze-active-bg font-medium text-tlc-bronze"
                              : "border-tlc-border bg-tlc-elevated font-normal text-tlc-body hover:border-tlc-bronze-active-border hover:bg-tlc-bronze-active-bg hover:text-tlc-bronze dark:bg-tlc-surface dark:hover:border-tlc-bronze-active-border dark:hover:bg-tlc-bronze-active-bg dark:hover:text-tlc-bronze",
                          )}
                        >
                          <span>{tagValue}</span>
                          {isTagActive && (
                            <X
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </Link>
                      );
                    })}
                  </nav>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-tlc-canvas to-transparent lg:hidden"
                  />
                </div>
              </div>
            </div>
          </div>

          {isSplitView && (
            <div className="hidden min-w-0 lg:col-span-7 lg:flex lg:flex-col lg:gap-1.5">
              {isDesktopViewport ? (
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
                  hasActiveFilters={hasFilters}
                  clearFiltersHref={buildProjectsHref({ view: activeView })}
                  onClearAllFilters={() => setBoundsFilter(null)}
                  className="lg:flex-1"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="min-h-[340px] rounded-none border border-tlc-border bg-tlc-surface lg:flex-1"
                />
              )}
              <p className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-tlc-muted">
                <span className="font-heading italic">
                  Chạm ghim giá để xem nhanh hoặc kéo bản đồ để lọc theo vùng.
                </span>
                <button
                  type="button"
                  onClick={() => handleSwitchViewFromMap("map")}
                  className="cursor-pointer font-medium text-tlc-pine hover:underline"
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
            showInlineSplitMap={false}
            activeSearch={mapFocusQuery}
            hasFilters={hasFilters}
            clearFiltersHref={buildProjectsHref({ view: activeView })}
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
                    areas: activeAreas,
                    tags: activeTags,
                    productType: activeProductType,
                    budget: activeBudget,
                    minLegalMilestones: activeMinLegal,
                    salesStatus: activeSalesStatus,
                    featured: activeFeatured,
                    view: activeView,
                    page: meta.page - 1,
                  })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated px-3 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine sm:px-4 dark:bg-tlc-surface"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Trang trước
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-tlc-border/60 px-3 text-xs text-tlc-muted/50 sm:px-4"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  Trang trước
                </span>
              )}
              {meta.page < totalPages ? (
                <Link
                  href={buildProjectsHref({
                    search: activeSearch,
                    areas: activeAreas,
                    tags: activeTags,
                    productType: activeProductType,
                    budget: activeBudget,
                    minLegalMilestones: activeMinLegal,
                    salesStatus: activeSalesStatus,
                    featured: activeFeatured,
                    view: activeView,
                    page: meta.page + 1,
                  })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated px-3 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine sm:px-4 dark:bg-tlc-surface"
                >
                  Trang sau
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-tlc-border/60 px-3 text-xs text-tlc-muted/50 sm:px-4"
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
