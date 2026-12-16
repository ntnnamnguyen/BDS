"use client";

import Link from "next/link";
import { ArrowRight, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";

import { ProjectMapLocator } from "@/features/projects/components/ProjectMapLocator";
import {
  BUDGET_FILTER_OPTIONS,
  matchesProjectQueryFilters,
  PRODUCT_TYPE_FILTER_OPTIONS,
  TAY_HO_AREA_CHIPS,
} from "@/features/projects/filters";
import {
  TAY_HO_AREA_VIEWPORTS,
  type MapViewport,
} from "@/features/projects/location";
import {
  projectBudgetBucketSchema,
  projectProductTypeSchema,
  type ProjectBudgetBucket,
  type ProjectProductType,
  type ProjectSummary,
} from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface HomeHeroSectionProps {
  projects: ProjectSummary[];
  showcaseCount: number;
  spotlightDate: string;
}

export function HomeHeroSection({
  projects,
  showcaseCount,
  spotlightDate,
}: HomeHeroSectionProps) {
  const [productType, setProductType] = useState<ProjectProductType | "">("");
  const [search, setSearch] = useState("");
  const [budget, setBudget] = useState<ProjectBudgetBucket | "">("");
  const [focusViewport, setFocusViewport] = useState<MapViewport | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const parsedProductType = useMemo(() => {
    const parsed = projectProductTypeSchema.safeParse(productType);
    return parsed.success ? parsed.data : undefined;
  }, [productType]);

  const parsedBudget = useMemo(() => {
    const parsed = projectBudgetBucketSchema.safeParse(budget);
    return parsed.success ? parsed.data : undefined;
  }, [budget]);

  const activeFilterCount = [parsedProductType, parsedBudget].filter(
    Boolean,
  ).length;

  const filteredProjects = useMemo(() => {
    return projects.filter((project) =>
      matchesProjectQueryFilters(project, {
        search: search.trim() || undefined,
        productType: parsedProductType,
        budget: parsedBudget,
      }),
    );
  }, [projects, search, parsedProductType, parsedBudget]);

  const expandMapHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set("view", "map");
    if (search.trim()) params.set("search", search.trim());
    if (parsedProductType) params.set("productType", parsedProductType);
    if (parsedBudget) params.set("budget", parsedBudget);
    return `/projects?${params.toString()}`;
  }, [search, parsedProductType, parsedBudget]);

  const handleAreaChipClick = (area: string) => {
    const isSame =
      search.trim().toLocaleLowerCase("vi") === area.toLocaleLowerCase("vi");
    if (isSame) {
      setSearch("");
      setFocusViewport(null);
      return;
    }
    setSearch(area);
    setFocusViewport(TAY_HO_AREA_VIEWPORTS[area] ?? null);
  };

  return (
    <section
      className="border-b border-tlc-border bg-tlc-canvas py-5 sm:py-10 lg:py-14"
      aria-label="Giới thiệu, lọc nhanh và bản đồ dự án"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          {/* Left Column (5/12): Title, Quick-Filter Form & Trust Metrics */}
          <div className="flex flex-col justify-between gap-3.5 sm:gap-5 lg:col-span-5">
            <div className="space-y-3 sm:space-y-4">
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-tlc-pine-border bg-tlc-pine-tint px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Thẩm định độc lập · BĐS hạng sang Tây Hồ
              </p>

              <h1 className="font-heading text-[26px] font-bold leading-[1.15] tracking-tight text-tlc-ink sm:text-4xl lg:text-[36px]">
                Thẩm định dự án BĐS Tây Hồ bằng dữ liệu và minh chứng xác thực.
              </h1>

              {/* Embedded Quick-Filter Form -> /projects (also filters Mapbox live) */}
              <form
                action="/projects"
                method="GET"
                className="rounded-[10px] border border-tlc-border bg-tlc-surface p-3 sm:p-4"
              >
                <div className="mb-2 flex items-center justify-between gap-2 sm:mb-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    Lọc nhanh trên bản đồ &amp; hồ sơ
                  </p>
                  <span className="text-[11px] font-semibold tabular-nums text-tlc-pine">
                    {filteredProjects.length}/{projects.length} dự án khớp
                  </span>
                </div>
                {/* 1-row compact bar on < md; search bar + always-visible selects on md+ */}
                <div className="flex items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <label htmlFor="hero-search" className="sr-only">
                      Tìm khu vực hoặc dự án
                    </label>
                    <Search
                      size={15}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tlc-muted"
                    />
                    <input
                      id="hero-search"
                      type="search"
                      name="search"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        if (!event.target.value.trim()) {
                          setFocusViewport(null);
                        }
                      }}
                      placeholder="Tìm Starlake, Ciputra, Quảng An..."
                      className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas pl-8 pr-2.5 font-sans text-xs font-medium text-tlc-ink placeholder:text-tlc-muted focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20 md:h-11"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen((prev) => !prev)}
                    aria-expanded={mobileFiltersOpen}
                    aria-controls="hero-advanced-filters"
                    aria-label="Mở bộ lọc loại hình và tầm tài chính"
                    className={cn(
                      "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 font-sans text-xs font-semibold transition-colors md:hidden",
                      mobileFiltersOpen || activeFilterCount > 0
                        ? "border-tlc-pine bg-tlc-pine-tint text-tlc-pine"
                        : "border-tlc-border bg-tlc-canvas text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
                    )}
                  >
                    <SlidersHorizontal size={14} aria-hidden="true" />
                    <span>Lọc</span>
                    {activeFilterCount > 0 && (
                      <span className="inline-flex size-4 items-center justify-center rounded-full bg-tlc-pine text-[10px] font-bold tabular-nums text-tlc-pine-on">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="submit"
                    className="h-10 shrink-0 cursor-pointer rounded-[6px] bg-tlc-pine px-3.5 font-sans text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover md:hidden"
                  >
                    Tìm
                  </button>
                </div>

                {/* Collapsible advanced filters on < md, always visible on md+ */}
                <div
                  id="hero-advanced-filters"
                  className={cn(
                    "mt-2.5 grid-cols-2 gap-2.5",
                    mobileFiltersOpen ? "grid" : "hidden md:grid",
                  )}
                >
                  <div>
                    <select
                      id="hero-product-type"
                      name="productType"
                      aria-label="Loại hình"
                      value={productType}
                      onChange={(event) =>
                        setProductType(
                          event.target.value as ProjectProductType | "",
                        )
                      }
                      className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-2.5 text-xs font-medium leading-5 text-tlc-ink focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20 md:min-h-11 md:px-3"
                    >
                      {PRODUCT_TYPE_FILTER_OPTIONS.map((option) => (
                        <option key={option.value || "all"} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <select
                      id="hero-budget"
                      name="budget"
                      aria-label="Tầm tài chính"
                      value={budget}
                      onChange={(event) =>
                        setBudget(
                          event.target.value as ProjectBudgetBucket | "",
                        )
                      }
                      className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-2.5 text-xs font-medium leading-5 text-tlc-ink focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20 md:min-h-11 md:px-3"
                    >
                      {BUDGET_FILTER_OPTIONS.map((option) => (
                        <option key={option.value || "all"} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Horizontal scrollable area chips with right-edge fade on < md */}
                <div className="relative mt-2.5">
                  <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pr-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible md:pr-0">
                    <span className="shrink-0 whitespace-nowrap text-xs text-tlc-muted">
                      Phổ biến:
                    </span>
                    {TAY_HO_AREA_CHIPS.slice(0, 4).map((area) => {
                      const isActive =
                        search.trim().toLocaleLowerCase("vi") ===
                        area.toLocaleLowerCase("vi");
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => handleAreaChipClick(area)}
                          aria-pressed={isActive}
                          className={cn(
                            "shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                            isActive
                              ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                              : "border-tlc-border bg-tlc-canvas text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                          )}
                        >
                          {area}
                        </button>
                      );
                    })}
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-tlc-surface to-transparent md:hidden"
                  />
                </div>

                <button
                  type="submit"
                  className="mt-3 hidden h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-tlc-pine px-4 text-sm font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover md:inline-flex"
                >
                  Tìm hồ sơ
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>
            {/* 3 Trust Metrics + Chuẩn 6 mốc pháp lý: gộp gọn liền mạch trên < sm, giữ 3 thẻ từ sm trở lên */}
            <div className="space-y-1.5 sm:hidden">
              <div className="flex items-center justify-between gap-1.5 rounded-[8px] border border-tlc-border bg-tlc-surface px-3 py-2 text-[11px]">
                <span className="truncate font-heading font-bold tabular-nums text-tlc-ink">
                  {showcaseCount} hồ sơ
                </span>
                <span aria-hidden="true" className="text-tlc-border">
                  •
                </span>
                <span className="truncate font-heading font-bold text-tlc-pine">
                  100% giá thật
                </span>
                <span aria-hidden="true" className="text-tlc-border">
                  •
                </span>
                <span className="truncate font-heading font-bold tabular-nums text-tlc-ink">
                  {spotlightDate}
                </span>
                <span aria-hidden="true" className="text-tlc-border">
                  •
                </span>
                <Link
                  href="/methodology"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-tlc-pine hover:underline"
                >
                  <span>6 mốc</span>
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="hidden sm:block sm:space-y-2.5">
              <div className="sm:grid sm:grid-cols-3 sm:gap-2.5">
                <div className="rounded-[8px] border border-tlc-border bg-tlc-surface px-3 py-2.5">
                  <p className="font-heading text-base font-bold tabular-nums text-tlc-ink sm:text-lg">
                    {showcaseCount} hồ sơ
                  </p>
                  <p className="text-[11px] leading-snug text-tlc-muted">
                    Căn hộ &amp; Thấp tầng trọng điểm
                  </p>
                </div>
                <div className="rounded-[8px] border border-tlc-border bg-tlc-surface px-3 py-2.5">
                  <p className="font-heading text-base font-bold text-tlc-pine sm:text-lg">
                    100% giá thật
                  </p>
                  <p className="text-[11px] leading-snug text-tlc-muted">
                    Không để trống &quot;Liên hệ&quot;
                  </p>
                </div>
                <div className="rounded-[8px] border border-tlc-border bg-tlc-surface px-3 py-2.5">
                  <p className="font-heading text-base font-bold text-tlc-ink sm:text-lg">
                    {spotlightDate}
                  </p>
                  <p className="text-[11px] leading-snug text-tlc-muted">
                    Đối chiếu thực địa mới nhất
                  </p>
                </div>
              </div>
              <div className="flex items-center px-0.5">
                <Link
                  href="/methodology"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-tlc-pine hover:underline"
                >
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Chuẩn 6 mốc pháp lý</span>
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column (7/12): Interactive Mapbox Product Locator */}
          <div className="flex flex-col gap-2 lg:col-span-7">
            <ProjectMapLocator
              projects={filteredProjects}
              mode="hero"
              focusViewport={focusViewport}
              expandMapHref={expandMapHref}
              hideExpandButton
              className="lg:h-full lg:min-h-[530px]"
            />
            <p className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-tlc-muted">
              <span>
                Chạm vào ghim giá để xem nhanh thông số, mở hồ sơ hoặc thêm so
                sánh.
              </span>
              <Link
                href={expandMapHref}
                className="font-semibold text-tlc-pine hover:underline"
              >
                Mở bản đồ toàn danh mục →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
