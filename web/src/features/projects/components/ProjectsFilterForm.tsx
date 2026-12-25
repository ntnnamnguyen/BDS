"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ProjectFilterHiddenFields,
  ProjectFilterSelect,
  SALES_STATUS_FILTER_OPTIONS,
  type FilterMultiSelectGroup,
} from "@/features/projects/components/ProjectFilterFields";
import type { ProjectsViewMode } from "@/features/projects/components/ProjectsExplorerInteractive";
import { cn } from "@/lib/utils";
import {
  BUDGET_FILTER_OPTIONS,
  HANOI_AREA_GROUPS,
  LEGAL_MILESTONE_FILTER_OPTIONS,
  normalizeProjectAreaKey,
  normalizeQueryAreaList,
  normalizeQueryTagList,
  PRODUCT_TYPE_FILTER_OPTIONS,
} from "@/features/projects/filters";
import {
  normalizeProjectTagKey,
  PROJECT_LIFESTYLE_TAG_GROUPS,
} from "@/features/projects/tags";
import type {
  ProjectBudgetBucket,
  ProjectProductType,
  SalesStatus,
} from "@/features/projects/schemas";

interface ProjectsFilterFormProps {
  activeSearch?: string;
  activeArea?: string;
  activeAreas?: readonly string[];
  activeTag?: string;
  activeTags?: readonly string[];
  activeProductType?: ProjectProductType;
  activeBudget?: ProjectBudgetBucket;
  activeMinLegal?: number;
  activeSalesStatus?: SalesStatus;
  activeFeatured?: boolean;
  activeView?: ProjectsViewMode;
}

const AREA_CHECKLIST_GROUPS: readonly FilterMultiSelectGroup[] =
  HANOI_AREA_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    options: group.areas.map((area) => area.label),
  }));

const TAG_CHECKLIST_GROUPS: readonly FilterMultiSelectGroup[] =
  PROJECT_LIFESTYLE_TAG_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    options: group.tags,
  }));

function resolveInitialAreas(
  activeAreas: readonly string[] | undefined,
  activeArea: string | undefined,
): string[] {
  return activeAreas !== undefined
    ? normalizeQueryAreaList({ areas: activeAreas })
    : normalizeQueryAreaList({ area: activeArea });
}

function resolveInitialTags(
  activeTags: readonly string[] | undefined,
  activeTag: string | undefined,
): string[] {
  return activeTags !== undefined
    ? normalizeQueryTagList({ tags: activeTags })
    : normalizeQueryTagList({ tag: activeTag });
}

function toggleFilterValue(
  prev: readonly string[],
  value: string,
  normalizeKey: (item: string) => string,
): string[] {
  const key = normalizeKey(value);
  if (prev.some((item) => normalizeKey(item) === key)) {
    return prev.filter((item) => normalizeKey(item) !== key);
  }
  return [...prev, value];
}

interface MobileFilterChecklistProps {
  legend: string;
  selectedValues: readonly string[];
  groups: readonly FilterMultiSelectGroup[];
  normalizeKey: (value: string) => string;
  onToggle: (value: string) => void;
  onClear: () => void;
  tone?: "pine" | "bronze";
}

function MobileFilterChecklist({
  legend,
  selectedValues,
  groups,
  normalizeKey,
  onToggle,
  onClear,
  tone = "pine",
}: MobileFilterChecklistProps) {
  const selectedKeys = new Set(selectedValues.map(normalizeKey));
  const presetKeys = new Set(
    groups.flatMap((group) => group.options.map(normalizeKey)),
  );
  const customSelectedValues = selectedValues.filter(
    (item) => !presetKeys.has(normalizeKey(item)),
  );
  const activeChipClass =
    tone === "bronze"
      ? "border-tlc-bronze-active-border bg-tlc-bronze-active-bg font-medium text-tlc-bronze"
      : "border-tlc-pine bg-tlc-pine-tint font-semibold text-tlc-pine";
  const inactiveChipClass =
    tone === "bronze"
      ? "border-tlc-border bg-tlc-elevated text-tlc-body hover:border-tlc-bronze-active-border hover:bg-tlc-bronze-active-bg hover:text-tlc-bronze dark:bg-tlc-surface dark:hover:border-tlc-bronze-active-border dark:hover:bg-tlc-bronze-active-bg dark:hover:text-tlc-bronze"
      : "border-tlc-border bg-tlc-elevated text-tlc-body hover:border-tlc-pine hover:bg-tlc-pine-tint hover:text-tlc-pine dark:bg-tlc-surface dark:hover:border-tlc-pine dark:hover:bg-tlc-pine-tint dark:hover:text-tlc-pine";

  return (
    <fieldset className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <legend className="text-xs font-medium text-tlc-muted">
          {legend}
          {selectedValues.length > 0 && (
            <span className="ml-1 font-semibold tabular-nums text-tlc-pine">
              ({selectedValues.length})
            </span>
          )}
        </legend>
        {selectedValues.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer text-[11px] font-semibold text-tlc-pine hover:underline"
          >
            Bỏ chọn
          </button>
        )}
      </div>

      <div className="space-y-2.5 rounded-[4px] border border-tlc-border bg-tlc-surface/60 p-2.5">
        {customSelectedValues.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-tlc-muted">
              Đang lọc khác
            </p>
            <div className="flex flex-wrap gap-1.5">
              {customSelectedValues.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed="true"
                  onClick={() => onToggle(item)}
                  className={cn(
                    "inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[4px] border px-2.5 py-1 text-xs transition-colors",
                    activeChipClass,
                  )}
                >
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {groups.map((group) => (
          <div key={group.id}>
            {group.label && (
              <p className="mb-1.5 text-[11px] font-medium text-tlc-muted">
                {group.label}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {group.options.map((optionValue) => {
                const isSelected = selectedKeys.has(normalizeKey(optionValue));
                return (
                  <button
                    key={optionValue}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggle(optionValue)}
                    className={cn(
                      "inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[4px] border px-2.5 py-1 text-xs font-normal transition-colors",
                      isSelected
                        ? activeChipClass
                        : inactiveChipClass,
                    )}
                  >
                    {isSelected && (
                      <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                    <span>{optionValue}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function ProjectsFilterForm(props: ProjectsFilterFormProps) {
  const normalizedAreas = resolveInitialAreas(
    props.activeAreas,
    props.activeArea,
  );
  const normalizedTags = resolveInitialTags(props.activeTags, props.activeTag);
  const filterKey = [
    props.activeSearch ?? "",
    normalizedAreas.join(","),
    normalizedTags.join(","),
    props.activeProductType ?? "",
    props.activeBudget ?? "",
    props.activeMinLegal ?? "",
    props.activeSalesStatus ?? "",
    props.activeFeatured ? "1" : "",
  ].join("|");

  return <ProjectsFilterFormInner key={filterKey} {...props} />;
}

function ProjectsFilterFormInner({
  activeSearch,
  activeArea,
  activeAreas,
  activeTag,
  activeTags,
  activeProductType,
  activeBudget,
  activeMinLegal,
  activeSalesStatus,
  activeFeatured,
  activeView,
}: ProjectsFilterFormProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(activeSearch ?? "");
  const [selectedAreas, setSelectedAreas] = useState<string[]>(() =>
    resolveInitialAreas(activeAreas, activeArea),
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(() =>
    resolveInitialTags(activeTags, activeTag),
  );
  const [productType, setProductType] = useState<string>(
    activeProductType ?? "",
  );
  const [budget, setBudget] = useState<string>(activeBudget ?? "");
  const [minLegalMilestones, setMinLegalMilestones] = useState<string>(
    activeMinLegal ? String(activeMinLegal) : "",
  );
  const [salesStatus, setSalesStatus] = useState<string>(
    activeSalesStatus ?? "",
  );

  const resetHref =
    activeView && activeView !== "split"
      ? `/projects?view=${activeView}`
      : "/projects";

  const activeSheetFilterCount =
    [productType, budget, minLegalMilestones, salesStatus].filter(Boolean)
      .length +
    (selectedAreas.length > 0 ? 1 : 0) +
    (selectedTags.length > 0 ? 1 : 0);

  const handleResetFilters = () => {
    setSearchValue("");
    setSelectedAreas([]);
    setSelectedTags([]);
    setProductType("");
    setBudget("");
    setMinLegalMilestones("");
    setSalesStatus("");
    setSheetOpen(false);
  };

  return (
    <>
      <form
        action="/projects"
        method="GET"
        className="flex min-w-0 items-center gap-2 md:hidden"
      >
        <ProjectFilterHiddenFields
          areas={selectedAreas}
          tags={selectedTags}
          featured={activeFeatured}
          view={activeView}
          productType={productType}
          budget={budget}
          minLegalMilestones={minLegalMilestones}
          salesStatus={salesStatus}
        />

        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tlc-muted"
          />
          <input
            type="search"
            name="search"
            aria-label="Tìm dự án theo tên, khu vực hoặc tuyến đường"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Tìm Starlake K8, Ciputra..."
            className="h-10 w-full rounded-[4px] border border-tlc-border bg-tlc-elevated pl-8 pr-2.5 font-sans text-xs font-normal text-tlc-ink placeholder:text-tlc-muted focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20 dark:bg-tlc-surface"
          />
        </div>

        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="Mở bộ lọc chi tiết"
          aria-haspopup="dialog"
          aria-expanded={sheetOpen}
          className={cn(
            "inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] border px-3 font-sans text-xs font-medium transition-colors",
            sheetOpen || activeSheetFilterCount > 0
              ? "border-tlc-pine bg-tlc-pine-tint text-tlc-pine"
              : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface",
          )}
        >
          <SlidersHorizontal size={14} aria-hidden="true" />
          <span>Lọc</span>
          {activeSheetFilterCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-tlc-pine px-1 text-[10px] font-semibold tabular-nums text-tlc-pine-on">
              {activeSheetFilterCount}
            </span>
          )}
        </button>

        <button
          type="submit"
          className="h-10 shrink-0 cursor-pointer rounded-[4px] border border-tlc-pine bg-tlc-pine px-3.5 font-sans text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover dark:border-tlc-pine-border dark:bg-tlc-surface dark:text-tlc-pine dark:hover:border-tlc-pine dark:hover:bg-tlc-pine-tint"
        >
          Tìm
        </button>
      </form>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent className="inset-x-0 bottom-0 top-auto left-0 max-h-[85vh] max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-t-[4px] rounded-b-none border-t border-tlc-border bg-tlc-canvas p-5 pb-6 ring-0 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[4px] sm:border">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-medium text-tlc-ink">
              Lọc hồ sơ dự án
            </DialogTitle>
            <DialogDescription className="text-xs text-tlc-muted">
              Chọn khu vực, nhu cầu, loại hình, ngân sách, pháp lý và trạng thái.
            </DialogDescription>
          </DialogHeader>

          <form action="/projects" method="GET" className="space-y-3">
            <ProjectFilterHiddenFields
              areas={selectedAreas}
              tags={selectedTags}
              featured={activeFeatured}
              view={activeView}
              search={searchValue.trim()}
            />

            <MobileFilterChecklist
              legend="Khu vực"
              selectedValues={selectedAreas}
              groups={AREA_CHECKLIST_GROUPS}
              normalizeKey={normalizeProjectAreaKey}
              onToggle={(value) =>
                setSelectedAreas((prev) =>
                  toggleFilterValue(prev, value, normalizeProjectAreaKey),
                )
              }
              onClear={() => setSelectedAreas([])}
              tone="pine"
            />

            <MobileFilterChecklist
              legend="Nhu cầu"
              selectedValues={selectedTags}
              groups={TAG_CHECKLIST_GROUPS}
              normalizeKey={normalizeProjectTagKey}
              onToggle={(value) =>
                setSelectedTags((prev) =>
                  toggleFilterValue(prev, value, normalizeProjectTagKey),
                )
              }
              onClear={() => setSelectedTags([])}
              tone="bronze"
            />

            <div>
              <label
                htmlFor="mobile-filter-product-type"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Loại hình sản phẩm
              </label>
              <ProjectFilterSelect
                id="mobile-filter-product-type"
                name="productType"
                ariaLabel="Loại hình sản phẩm"
                value={productType}
                onChange={setProductType}
                options={PRODUCT_TYPE_FILTER_OPTIONS}
              />
            </div>

            <div>
              <label
                htmlFor="mobile-filter-budget"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Tầm ngân sách
              </label>
              <ProjectFilterSelect
                id="mobile-filter-budget"
                name="budget"
                ariaLabel="Tầm ngân sách"
                value={budget}
                onChange={setBudget}
                options={BUDGET_FILTER_OPTIONS}
              />
            </div>

            <div>
              <label
                htmlFor="mobile-filter-legal"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Mốc pháp lý đã xác minh
              </label>
              <ProjectFilterSelect
                id="mobile-filter-legal"
                name="minLegalMilestones"
                ariaLabel="Mốc pháp lý đã xác minh"
                value={minLegalMilestones}
                onChange={setMinLegalMilestones}
                options={LEGAL_MILESTONE_FILTER_OPTIONS}
              />
            </div>

            <div>
              <label
                htmlFor="mobile-filter-status"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Trạng thái mở bán
              </label>
              <ProjectFilterSelect
                id="mobile-filter-status"
                name="salesStatus"
                ariaLabel="Lọc theo trạng thái bán hàng"
                value={salesStatus}
                onChange={setSalesStatus}
                options={SALES_STATUS_FILTER_OPTIONS}
              />
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <Link
                href={resetHref}
                onClick={handleResetFilters}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-surface px-3 text-xs font-medium text-tlc-body transition-colors hover:border-tlc-pine hover:text-tlc-pine"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Đặt lại
              </Link>
              <button
                type="submit"
                className="inline-flex h-11 flex-[1.5] cursor-pointer items-center justify-center rounded-[4px] bg-tlc-pine px-4 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
              >
                Áp dụng bộ lọc
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
