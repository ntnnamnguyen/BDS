"use client";

import { useState } from "react";
import Link from "next/link";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SalesStatusSelect } from "@/features/projects/components/SalesStatusSelect";
import type { ProjectsViewMode } from "@/features/projects/components/ProjectsExplorerInteractive";
import {
  BUDGET_FILTER_OPTIONS,
  LEGAL_MILESTONE_FILTER_OPTIONS,
  PRODUCT_TYPE_FILTER_OPTIONS,
} from "@/features/projects/filters";
import {
  getSalesStatusLabel,
  SALES_STATUSES,
  type ProjectBudgetBucket,
  type ProjectProductType,
  type SalesStatus,
} from "@/features/projects/schemas";

interface ProjectsFilterFormProps {
  activeSearch?: string;
  activeProductType?: ProjectProductType;
  activeBudget?: ProjectBudgetBucket;
  activeMinLegal?: number;
  activeSalesStatus?: SalesStatus;
  activeFeatured?: boolean;
  activeView?: ProjectsViewMode;
}

const selectClassName =
  "min-h-11 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2.5 font-sans text-xs font-medium leading-5 text-tlc-ink transition-colors focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20";

export function ProjectsFilterForm({
  activeSearch,
  activeProductType,
  activeBudget,
  activeMinLegal,
  activeSalesStatus,
  activeFeatured,
  activeView,
}: ProjectsFilterFormProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(activeSearch ?? "");
  const resetHref =
    activeView && activeView !== "split"
      ? `/projects?view=${activeView}`
      : "/projects";

  const activeSheetFilterCount = [
    activeProductType,
    activeBudget,
    activeMinLegal,
    activeSalesStatus,
  ].filter(Boolean).length;

  const salesStatusOptions = SALES_STATUSES.map((status) => ({
    value: status,
    label: getSalesStatusLabel(status),
  }));

  return (
    <form
      action="/projects"
      method="GET"
      className="flex items-center gap-2 md:hidden"
    >
      {activeFeatured && <input type="hidden" name="featured" value="true" />}
      {activeView && activeView !== "split" && (
        <input type="hidden" name="view" value={activeView} />
      )}
      {activeProductType && (
        <input type="hidden" name="productType" value={activeProductType} />
      )}
      {activeBudget && (
        <input type="hidden" name="budget" value={activeBudget} />
      )}
      {activeMinLegal && (
        <input
          type="hidden"
          name="minLegalMilestones"
          value={String(activeMinLegal)}
        />
      )}
      {activeSalesStatus && (
        <input type="hidden" name="salesStatus" value={activeSalesStatus} />
      )}

      <div className="relative min-w-0 flex-1">
        <Search
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tlc-muted"
        />
        <input
          type="search"
          name="search"
          aria-label="Tìm dự án theo tên, tiểu khu hoặc tuyến đường"
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder="Tìm Starlake K8, Ciputra..."
          className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas pl-8 pr-2.5 font-sans text-xs font-medium text-tlc-ink placeholder:text-tlc-muted focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20"
        />
      </div>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            aria-label="Mở bộ lọc chi tiết"
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 font-sans text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>Lọc</span>
            {activeSheetFilterCount > 0 && (
              <span className="inline-flex size-4 items-center justify-center rounded-full bg-tlc-pine text-[10px] font-bold tabular-nums text-tlc-pine-on">
                {activeSheetFilterCount}
              </span>
            )}
          </button>
        </DialogTrigger>

        <DialogContent className="inset-x-0 bottom-0 top-auto left-0 max-w-none translate-x-0 translate-y-0 rounded-t-[16px] rounded-b-none border-t border-tlc-border bg-tlc-canvas p-5 pb-6 ring-0 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[12px] sm:border">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-bold text-tlc-ink">
              Lọc hồ sơ dự án
            </DialogTitle>
            <DialogDescription className="text-xs text-tlc-muted">
              Chọn loại hình, ngân sách, pháp lý và trạng thái mở bán.
            </DialogDescription>
          </DialogHeader>

          <form action="/projects" method="GET" className="space-y-3">
            {activeFeatured && (
              <input type="hidden" name="featured" value="true" />
            )}
            {activeView && activeView !== "split" && (
              <input type="hidden" name="view" value={activeView} />
            )}
            {searchValue.trim() && (
              <input type="hidden" name="search" value={searchValue.trim()} />
            )}

            <div>
              <label
                htmlFor="mobile-filter-product-type"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Loại hình sản phẩm
              </label>
              <select
                id="mobile-filter-product-type"
                name="productType"
                defaultValue={activeProductType ?? ""}
                className={selectClassName}
              >
                {PRODUCT_TYPE_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mobile-filter-budget"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Tầm ngân sách
              </label>
              <select
                id="mobile-filter-budget"
                name="budget"
                defaultValue={activeBudget ?? ""}
                className={selectClassName}
              >
                {BUDGET_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mobile-filter-legal"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Mốc pháp lý đã xác minh
              </label>
              <select
                id="mobile-filter-legal"
                name="minLegalMilestones"
                defaultValue={activeMinLegal ? String(activeMinLegal) : ""}
                className={selectClassName}
              >
                {LEGAL_MILESTONE_FILTER_OPTIONS.map((option) => (
                  <option key={option.value || "all"} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mobile-filter-status"
                className="mb-1 block text-xs font-medium text-tlc-muted"
              >
                Trạng thái mở bán
              </label>
              <SalesStatusSelect
                id="mobile-filter-status"
                defaultValue={activeSalesStatus ?? ""}
                options={salesStatusOptions}
              />
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <Link
                href={resetHref}
                onClick={() => setSheetOpen(false)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-surface px-3 text-xs font-semibold text-tlc-body transition-colors hover:border-tlc-pine hover:text-tlc-pine"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Đặt lại
              </Link>
              <button
                type="submit"
                className="inline-flex h-11 flex-[1.5] cursor-pointer items-center justify-center rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
              >
                Áp dụng bộ lọc
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <button
        type="submit"
        className="h-10 shrink-0 cursor-pointer rounded-[6px] bg-tlc-pine px-3.5 font-sans text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
      >
        Tìm
      </button>
    </form>
  );
}
