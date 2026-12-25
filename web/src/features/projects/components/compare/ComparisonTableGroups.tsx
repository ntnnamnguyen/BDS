"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import type {
  CompareUnitCategory,
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import type {
  ComparePaymentMode,
  ProjectComparisonCashflowResult,
  ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import { ProductTypeBadge } from "@/features/projects/components/ProductTypeBadge";
import { ComparisonPricingRows } from "@/features/projects/components/compare/ComparisonPricingRows";
import {
  ComparisonAdvisorRows,
  ComparisonDensityRows,
  ComparisonLegalRows,
} from "@/features/projects/components/compare/ComparisonSecondaryRows";
import {
  ComparisonGroupHeaderRow,
  type AvailableCompareOption,
  type GroupKey,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { ComparisonTagsRow } from "@/features/projects/components/compare/ComparisonTagsRow";
import { getProjectImageSource } from "@/features/projects/image";
import { cn } from "@/lib/utils";

interface ComparisonTableGroupsProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  availableProjects: readonly AvailableCompareOption[];
  openGroups: Record<GroupKey, boolean>;
  onlyDifferences: boolean;
  activeUnitCategory?: CompareUnitCategory;
  activeUnitLabel?: string | null;
  paymentMode?: ComparePaymentMode;
  cashflowBySlug?: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners?: ProjectComparisonCashflowWinners;
  isColumnHiddenOnMobile: (index: number) => boolean;
  onToggleGroup: (key: GroupKey) => void;
  onReplaceSlug: (oldSlug: string, newSlug: string) => void;
  onSelectUnit?: (slug: string, unitId: string) => void;
  onSelectScheme?: (slug: string, schemeCode: string) => void;
}

/** Side-by-side comparison matrix table covering pricing, legal, density, and advisor notes. */
export function ComparisonTableGroups({
  items,
  benchmark,
  availableProjects,
  openGroups,
  onlyDifferences,
  activeUnitCategory = "all",
  activeUnitLabel = null,
  paymentMode = "none",
  cashflowBySlug,
  cashflowWinners,
  isColumnHiddenOnMobile,
  onToggleGroup,
  onReplaceSlug,
  onSelectUnit,
  onSelectScheme,
}: ComparisonTableGroupsProps) {
  const isUnitFiltered = activeUnitCategory !== "all" && Boolean(activeUnitLabel);
  const isCashflowActive =
    isUnitFiltered && paymentMode !== "none" && Boolean(cashflowBySlug);
  const mobileGridColsClass =
    items.length === 1 ? "grid-cols-1" : "grid-cols-2";

  return (
    <div className="overflow-x-clip rounded-none border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">
      <table
        role="table"
        className="block w-full border-collapse text-left md:table md:table-fixed"
      >
        <thead
          role="rowgroup"
          className="sticky top-[68px] z-20 block border-b border-tlc-border bg-tlc-surface/95 backdrop-blur-md md:table-header-group lg:z-30"
        >
          <tr
            role="row"
            className={cn("grid md:table-row", mobileGridColsClass)}
          >
            <th
              role="columnheader"
              scope="col"
              className="hidden w-36 border-r border-tlc-border bg-tlc-surface/95 p-3.5 align-bottom md:table-cell md:w-44 lg:w-52"
            >
              <span className="font-sans text-xs font-semibold text-tlc-pine">
                Tiêu chí thẩm định
              </span>
            </th>
            {items.map((item, columnIndex) => {
              const switchOptions = availableProjects.filter(
                (option) =>
                  option.slug === item.slug ||
                  !items.some((other) => other.slug === option.slug),
              );
              return (
                <th
                  key={item.slug}
                  role="columnheader"
                  scope="col"
                  className={cn(
                    "block min-w-0 border-r border-tlc-border p-2.5 align-top last:border-r-0 md:table-cell md:h-px md:p-3.5",
                    isColumnHiddenOnMobile(columnIndex) &&
                      "hidden md:table-cell",
                  )}
                >
                  <div className="flex h-full flex-col justify-between gap-2 md:gap-2.5">
                    <div className="flex items-start gap-2.5">
                      <div className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-none bg-tlc-media sm:block">
                        <ResponsiveImage
                          src={getProjectImageSource(item.thumbnailUrl)}
                          alt={item.name}
                          preset="thumb"
                          fill
                          sizes="44px"
                          className="rounded-none object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ProductTypeBadge
                            productType={item.productType}
                            className="px-2 py-0.5"
                          />
                          <span className="min-w-0 break-words text-[11px] text-tlc-muted">
                            {item.salesStatusLabel}
                          </span>
                        </div>
                        <Link
                          href={`/projects/${item.slug}`}
                          className="block min-w-0 break-words font-heading text-sm font-medium text-tlc-ink hover:text-tlc-pine sm:text-base"
                        >
                          {item.name}
                        </Link>
                      </div>
                    </div>

                    {switchOptions.length > 1 && (
                      <div className="relative min-w-0">
                        <select
                          aria-label={`Đổi dự án ở cột ${item.name}`}
                          value={item.slug}
                          onChange={(event) =>
                            onReplaceSlug(item.slug, event.target.value)
                          }
                          className="min-h-8 w-full min-w-0 appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas py-1.5 pl-2 pr-8 text-[11px] font-medium leading-4 text-tlc-body focus:border-tlc-pine focus:outline-none"
                        >
                          {switchOptions.map((option) => (
                            <option key={option.slug} value={option.slug}>
                              {option.slug === item.slug
                                ? `Đổi dự án: ${option.name}`
                                : `→ Chuyển sang: ${option.name}`}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-tlc-muted"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody
          role="rowgroup"
          className="block divide-y divide-tlc-border text-xs text-tlc-ink md:table-row-group"
        >
          <ComparisonTagsRow
            items={items}
            onlyDifferences={onlyDifferences}
            isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          />

          <ComparisonGroupHeaderRow
            id="compare-pricing"
            title="1. Định giá & Chính sách bán hàng"
            colSpan={items.length + 1}
            isOpen={openGroups.pricing}
            onToggle={() => onToggleGroup("pricing")}
          />
          {openGroups.pricing && (
            <ComparisonPricingRows
              items={items}
              benchmark={benchmark}
              onlyDifferences={onlyDifferences}
              isUnitFiltered={isUnitFiltered}
              activeUnitLabel={activeUnitLabel}
              isCashflowActive={isCashflowActive}
              paymentMode={paymentMode}
              cashflowBySlug={cashflowBySlug}
              cashflowWinners={cashflowWinners}
              isColumnHiddenOnMobile={isColumnHiddenOnMobile}
              onSelectUnit={onSelectUnit}
              onSelectScheme={onSelectScheme}
            />
          )}

          <ComparisonGroupHeaderRow
            id="compare-legal"
            title="2. Pháp lý & Tiến độ"
            colSpan={items.length + 1}
            isOpen={openGroups.legal}
            onToggle={() => onToggleGroup("legal")}
          />
          {openGroups.legal && (
            <ComparisonLegalRows
              items={items}
              benchmark={benchmark}
              onlyDifferences={onlyDifferences}
              isColumnHiddenOnMobile={isColumnHiddenOnMobile}
            />
          )}

          <ComparisonGroupHeaderRow
            id="compare-density"
            title="3. Vị trí & Mật độ sống"
            colSpan={items.length + 1}
            isOpen={openGroups.density}
            onToggle={() => onToggleGroup("density")}
          />
          {openGroups.density && (
            <ComparisonDensityRows
              items={items}
              onlyDifferences={onlyDifferences}
              isUnitFiltered={isUnitFiltered}
              activeUnitLabel={activeUnitLabel}
              isColumnHiddenOnMobile={isColumnHiddenOnMobile}
            />
          )}

          <ComparisonGroupHeaderRow
            id="compare-advisor"
            title="4. Ưu điểm, Rủi ro & Đối tượng không phù hợp"
            colSpan={items.length + 1}
            isOpen={openGroups.advisor}
            onToggle={() => onToggleGroup("advisor")}
          />
          {openGroups.advisor && (
            <ComparisonAdvisorRows
              items={items}
              onlyDifferences={onlyDifferences}
              isUnitFiltered={isUnitFiltered}
              activeUnitLabel={activeUnitLabel}
              isCashflowActive={isCashflowActive}
              cashflowBySlug={cashflowBySlug}
              isColumnHiddenOnMobile={isColumnHiddenOnMobile}
            />
          )}
        </tbody>
      </table>
    </div>
  );
}
