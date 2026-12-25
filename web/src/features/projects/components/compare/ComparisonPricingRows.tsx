"use client";

import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import type {
  ComparePaymentMode,
  ProjectComparisonCashflowResult,
  ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import { ComparisonCashflowRows } from "@/features/projects/components/compare/ComparisonCashflowRows";
import {
  ComparisonDataRow,
  formatMillionPerSqm,
  hasRowDifference,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { formatViDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ComparisonPricingRowsProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  onlyDifferences: boolean;
  isUnitFiltered: boolean;
  activeUnitLabel: string | null;
  isCashflowActive: boolean;
  paymentMode: ComparePaymentMode;
  cashflowBySlug?: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners?: ProjectComparisonCashflowWinners;
  isColumnHiddenOnMobile: (index: number) => boolean;
  onSelectUnit?: (slug: string, unitId: string) => void;
  onSelectScheme?: (slug: string, schemeCode: string) => void;
}

/** Group 1 rows covering pricing breakdown, optional cashflow rows, sales policy, and rental yield. */
export function ComparisonPricingRows({
  items,
  benchmark,
  onlyDifferences,
  isUnitFiltered,
  activeUnitLabel,
  isCashflowActive,
  paymentMode,
  cashflowBySlug,
  cashflowWinners,
  isColumnHiddenOnMobile,
  onSelectUnit,
  onSelectScheme,
}: ComparisonPricingRowsProps) {
  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);

  return (
    <>
      {isUnitFiltered &&
        showRow(
          items.map((item) => item.activeUnitBreakdown?.totalPriceLabel ?? ""),
        ) && (
          <ComparisonDataRow
            label={`Tổng tiền ước tính (${activeUnitLabel})`}
            labelClassName="md:font-semibold text-tlc-ink"
            cellClassName="align-top bg-tlc-pine/5"
            items={items}
            isColumnHiddenOnMobile={isColumnHiddenOnMobile}
            renderCell={(item) => {
              const breakdown = item.activeUnitBreakdown;
              if (!breakdown) {
                return (
                  <span className="italic text-tlc-muted">
                    Không có loại căn {activeUnitLabel}
                  </span>
                );
              }
              return (
                <div className="space-y-1">
                  <p className="font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:text-[15px]">
                    {breakdown.totalPriceLabel || "Chưa có giá theo căn"}
                  </p>
                  {breakdown.estimatedEquityLabel && (
                    <p className="text-[11px] text-tlc-muted">
                      Vốn ban đầu{" "}
                      {breakdown.equitySource === "ACTIVE_POLICY"
                        ? `(${breakdown.equityRatioPercent}%)`
                        : `(tham khảo ${breakdown.equityRatioPercent}%)`}
                      :{" "}
                      <span className="metric-value font-mono font-medium text-tlc-body">
                        {breakdown.estimatedEquityLabel}
                      </span>
                    </p>
                  )}
                  <p className="text-[11px] text-tlc-muted">
                    {breakdown.source === "PRICING_TABLE"
                      ? "Theo bảng giá công bố"
                      : `${breakdown.matchedCount} mẫu căn phù hợp`}
                  </p>
                </div>
              );
            }}
          />
        )}

      {isCashflowActive && cashflowBySlug && (
        <ComparisonCashflowRows
          items={items}
          activeUnitLabel={activeUnitLabel}
          paymentMode={paymentMode}
          cashflowBySlug={cashflowBySlug}
          cashflowWinners={cashflowWinners}
          onlyDifferences={onlyDifferences}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          onSelectUnit={onSelectUnit}
          onSelectScheme={onSelectScheme}
        />
      )}

      {showRow(items.map((item) => item.priceRange)) && (
        <ComparisonDataRow
          label="Khoảng giá công bố"
          labelClassName="md:font-medium text-tlc-muted"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => (
            <>
              <p className="font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:text-[15px]">
                {item.priceRange || "Chưa đủ dữ liệu"}
              </p>
              <p className="mt-1 text-[11px] text-tlc-muted">
                Cập nhật: {formatViDate(item.priceAsOf)}
              </p>
            </>
          )}
        />
      )}

      {showRow(
        items.map((item) =>
          item.referencePricePerSqm ? String(item.referencePricePerSqm) : "",
        ),
      ) && (
        <ComparisonDataRow
          label="Đơn giá tham chiếu (Mặt bằng)"
          labelClassName="md:font-medium text-tlc-muted"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => {
            const maxRef = benchmark.maxPricePerSqm ?? 0;
            const barWidth =
              item.referencePricePerSqm && maxRef > 0
                ? Math.max(
                    18,
                    Math.round((item.referencePricePerSqm / maxRef) * 100),
                  )
                : 0;
            const deltaPct =
              item.referencePricePerSqm && benchmark.averagePricePerSqm
                ? Math.round(
                    ((item.referencePricePerSqm -
                      benchmark.averagePricePerSqm) /
                      benchmark.averagePricePerSqm) *
                      100,
                  )
                : null;

            const isBestPrice = item.slug === benchmark.bestPriceSlug;

            return item.referencePricePerSqm ? (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="metric-value whitespace-nowrap font-bold tabular-nums text-tlc-ink">
                    {formatMillionPerSqm(item.referencePricePerSqm)}
                  </span>
                  {deltaPct !== null && (
                    <span
                      className={cn(
                        "shrink-0 whitespace-nowrap text-[11px] font-semibold tabular-nums",
                        deltaPct > 0
                          ? "text-tlc-warn"
                          : deltaPct < 0
                            ? "text-tlc-safe"
                            : "text-tlc-muted",
                      )}
                    >
                      {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`} vs TB
                    </span>
                  )}
                </div>
                <div className="h-[3px] w-full overflow-hidden rounded-none bg-tlc-subtle">
                  <div
                    className="h-full rounded-none bg-tlc-pine"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                {(isBestPrice ||
                  (item.pricePerSqmRange &&
                    item.pricePerSqmRange.min !==
                      item.pricePerSqmRange.max)) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {isBestPrice && (
                      <span className="inline-block rounded-[4px] border border-tlc-safe/30 bg-tlc-safe-bg px-1.5 py-0.5 text-[10px] font-semibold text-tlc-safe">
                        Mềm nhất nhóm
                      </span>
                    )}
                    {item.pricePerSqmRange &&
                      item.pricePerSqmRange.min !==
                        item.pricePerSqmRange.max && (
                        <p className="text-[11px] tabular-nums text-tlc-muted">
                          Biên độ:{" "}
                          {formatMillionPerSqm(item.pricePerSqmRange.min)} –{" "}
                          {formatMillionPerSqm(item.pricePerSqmRange.max)}
                        </p>
                      )}
                  </div>
                )}
              </div>
            ) : (
              <span className="italic text-tlc-muted">
                {isUnitFiltered && !item.activeUnitBreakdown
                  ? `Không có loại căn ${activeUnitLabel}`
                  : "Chưa gán đơn giá theo căn"}
              </span>
            );
          }}
        />
      )}

      {showRow(
        items.map(
          (item) => item.salesPolicySummary?.highlights.join("|") ?? "",
        ),
      ) && (
        <ComparisonDataRow
          label="Chính sách bán hàng"
          labelClassName="md:font-medium text-tlc-muted"
          cellClassName="align-top"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => {
            const summary = item.salesPolicySummary;
            const isBestPolicy =
              item.slug === benchmark.bestDiscountSlug ||
              item.slug === benchmark.bestHtlsSlug;

            if (!summary || summary.highlights.length === 0) {
              return (
                <span className="italic text-tlc-muted">
                  Chưa cập nhật CSBH
                </span>
              );
            }

            return (
              <div className="space-y-2">
                <ul className="space-y-1 text-tlc-body">
                  {summary.highlights.map((bullet) => (
                    <li key={bullet}>• {bullet}</li>
                  ))}
                </ul>
                {(isBestPolicy ||
                  (summary.source === "ACTIVE_POLICY" &&
                    summary.versionLabel)) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {isBestPolicy && (
                      <span className="inline-block rounded-[4px] border border-tlc-safe/30 bg-tlc-safe-bg px-1.5 py-0.5 text-[10px] font-semibold text-tlc-safe">
                        Ưu đãi nổi bật
                      </span>
                    )}
                    {summary.source === "ACTIVE_POLICY" &&
                      summary.versionLabel && (
                        <p className="text-[11px] text-tlc-muted">
                          CSBH: {summary.versionLabel}
                        </p>
                      )}
                  </div>
                )}
              </div>
            );
          }}
        />
      )}

      {showRow(items.map((item) => item.expectedYield)) && (
        <ComparisonDataRow
          label="Lợi suất thuê dự kiến"
          labelClassName="md:font-medium text-tlc-muted"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => (
            <>
              <p className="font-semibold text-tlc-ink">
                {item.expectedYield || "Chưa đủ dữ liệu"}
              </p>
              {item.yieldAssumptions && (
                <p className="mt-1 text-[11px] leading-relaxed text-tlc-muted">
                  {item.yieldAssumptions}
                </p>
              )}
            </>
          )}
        />
      )}
    </>
  );
}
