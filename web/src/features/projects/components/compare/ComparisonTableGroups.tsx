"use client";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import Link from "next/link";
import { ChevronDown, ShieldAlert } from "lucide-react";

import type {
  CompareUnitCategory,
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  formatCashflowPercent,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import { ProductTypeBadge } from "@/features/projects/components/ProductTypeBadge";
import {
  ComparisonDataRow,
  ComparisonGroupHeaderRow,
  formatMillionPerSqm,
  hasRowDifference,
  type AvailableCompareOption,
  type GroupKey,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { getProjectImageSource } from "@/features/projects/image";
import { getSalesStatusLabel } from "@/features/projects/schemas";
import { formatViDate } from "@/lib/format";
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
  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);
  const isUnitFiltered = activeUnitCategory !== "all" && Boolean(activeUnitLabel);
  const isCashflowActive = isUnitFiltered && paymentMode !== "none" && Boolean(cashflowBySlug);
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
          <ComparisonGroupHeaderRow
            id="compare-pricing"
            title="1. Định giá & Chính sách bán hàng"
            colSpan={items.length + 1}
            isOpen={openGroups.pricing}
            onToggle={() => onToggleGroup("pricing")}
          />
          {openGroups.pricing && (
            <>
              {isUnitFiltered &&
                showRow(
                  items.map(
                    (item) => item.activeUnitBreakdown?.totalPriceLabel ?? "",
                  ),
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
                            {breakdown.totalPriceLabel ||
                              "Chưa có giá theo căn"}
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
                <>
                  {/* Row 1 — Căn & gói đang mô phỏng (luôn hiển thị, không lọc qua showRow) */}
                  <ComparisonDataRow
                    label="Căn & gói đang mô phỏng"
                    labelClassName="md:font-semibold text-tlc-pine"
                    cellClassName="align-top bg-tlc-pine/5"
                    items={items}
                    isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                    renderCell={(item) => {
                      const breakdown = item.activeUnitBreakdown;
                      const cf = cashflowBySlug[item.slug];
                      if (!breakdown) {
                        return (
                          <span className="italic text-tlc-muted">
                            Không có loại căn {activeUnitLabel}
                          </span>
                        );
                      }
                      const selectableUnits = breakdown.selectableUnits ?? [];
                      const availableSchemes = cf?.availableSchemes ?? [];
                      return (
                        <div className="space-y-2">
                          {selectableUnits.length >= 2 && onSelectUnit ? (
                            <div className="relative min-w-0">
                              <select
                                aria-label={`Chọn căn mẫu tại ${item.name}`}
                                value={cf?.unit?.id ?? selectableUnits[0]?.id ?? ""}
                                onChange={(event) =>
                                  onSelectUnit(item.slug, event.target.value)
                                }
                                className="min-h-8 w-full min-w-0 appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas py-1.5 pl-2 pr-8 text-[11px] font-medium leading-4 text-tlc-body focus:border-tlc-pine focus:outline-none"
                              >
                                {selectableUnits.map((unit) => (
                                  <option key={unit.id} value={unit.id}>
                                    {unit.label}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown
                                className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-tlc-muted"
                                aria-hidden="true"
                              />
                            </div>
                          ) : (
                            <p className="text-[11px] font-medium text-tlc-ink">
                              {cf?.unit?.label ||
                                `${breakdown.matchedCount} mẫu căn ${activeUnitLabel}`}
                            </p>
                          )}

                          {availableSchemes.length >= 2 && onSelectScheme ? (
                            <div className="relative min-w-0">
                              <select
                                aria-label={`Chọn gói ${COMPARE_PAYMENT_MODE_LABELS[paymentMode]} tại ${item.name}`}
                                value={cf?.schemeCode ?? availableSchemes[0]?.code ?? ""}
                                onChange={(event) =>
                                  onSelectScheme(item.slug, event.target.value)
                                }
                                className="min-h-8 w-full min-w-0 appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas py-1.5 pl-2 pr-8 text-[11px] font-medium leading-4 text-tlc-body focus:border-tlc-pine focus:outline-none"
                              >
                                {availableSchemes.map((scheme) => (
                                  <option key={scheme.code} value={scheme.code}>
                                    {scheme.shortLabel?.trim() || scheme.name}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown
                                className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-tlc-muted"
                                aria-hidden="true"
                              />
                            </div>
                          ) : cf?.schemeName ? (
                            <p className="text-[11px] text-tlc-body">
                              {cf.schemeName}
                            </p>
                          ) : null}

                          {cf?.policyLabel && (
                            <p className="text-[10px] font-medium text-tlc-muted">
                              {cf.policyLabel}
                            </p>
                          )}
                          {cf?.unavailableReason && (
                            <p className="text-[11px] italic text-tlc-muted">
                              {cf.unavailableReason}
                            </p>
                          )}
                        </div>
                      );
                    }}
                  />

                  {/* Row 2 — Giá thực trả sau CK (+ KPBT) */}
                  {showRow(
                    items.map((item) =>
                      String(cashflowBySlug[item.slug]?.totalPayableWithKpbt ?? ""),
                    ),
                  ) && (
                    <ComparisonDataRow
                      label="Giá thực trả sau CK (+ KPBT)"
                      labelClassName="md:font-medium text-tlc-muted"
                      cellClassName="align-top bg-tlc-pine/5"
                      items={items}
                      isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                      renderCell={(item) => {
                        const cf = cashflowBySlug[item.slug];
                        if (!item.activeUnitBreakdown) {
                          return (
                            <span className="italic text-tlc-muted">
                              Không có loại căn {activeUnitLabel}
                            </span>
                          );
                        }
                        if (
                          !cf ||
                          cf.unavailableReason ||
                          cf.totalPayableWithKpbt === null
                        ) {
                          return (
                            <span className="italic text-tlc-muted">
                              {cf?.unavailableReason || "Chưa đủ dữ liệu"}
                            </span>
                          );
                        }
                        const isBest =
                          item.slug === cashflowWinners?.bestEffectivePriceSlug;
                        return (
                          <div className="space-y-1.5">
                            <p className="metric-value font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:text-[15px]">
                              {formatCashflowBillion(cf.totalPayableWithKpbt)}
                            </p>
                            <div className="space-y-1">
                              {cf.listedPriceWithVat !== null && (
                                <p className="text-[11px] tabular-nums text-tlc-muted">
                                  Niêm yết {formatCashflowBillion(cf.listedPriceWithVat)}
                                  {cf.discountPercentLabel
                                    ? ` · ${cf.discountPercentLabel}`
                                    : ""}
                                </p>
                              )}
                              {isBest && (
                                <span className="inline-block rounded-[4px] border border-tlc-safe/30 bg-tlc-safe-bg px-1.5 py-0.5 text-[10px] font-semibold text-tlc-safe">
                                  Thực trả thấp nhất
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      }}
                    />
                  )}

                  {/* Row 3 — Vốn tự có theo bản chất gói */}
                  {showRow(
                    items.map((item) =>
                      String(cashflowBySlug[item.slug]?.primaryEquityRequired ?? ""),
                    ),
                  ) && (
                    <ComparisonDataRow
                      label={
                        paymentMode === "early_payment"
                          ? "Vốn TTS cần sẵn (≤ 60 ngày)"
                          : "Vốn tự có đến ký HĐMB"
                      }
                      labelClassName="md:font-medium text-tlc-muted"
                      cellClassName="align-top bg-tlc-pine/5"
                      items={items}
                      isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                      renderCell={(item) => {
                        const cf = cashflowBySlug[item.slug];
                        if (!item.activeUnitBreakdown) {
                          return (
                            <span className="italic text-tlc-muted">
                              Không có loại căn {activeUnitLabel}
                            </span>
                          );
                        }
                        if (
                          !cf ||
                          cf.unavailableReason ||
                          cf.primaryEquityRequired === null
                        ) {
                          return (
                            <span className="italic text-tlc-muted">
                              {cf?.unavailableReason || "Chưa đủ dữ liệu"}
                            </span>
                          );
                        }
                        const isBestEquity =
                          paymentMode !== "early_payment" &&
                          item.slug === cashflowWinners?.bestEquitySlug;
                        return (
                          <div className="space-y-1.5">
                            <p className="metric-value font-mono text-sm font-semibold tabular-nums text-tlc-pine sm:text-[15px]">
                              {formatCashflowBillion(cf.primaryEquityRequired)}
                            </p>
                            <div className="space-y-1">
                              {cf.equityNote && (
                                <p className="text-[11px] leading-snug text-tlc-muted">
                                  {cf.equityNote}
                                </p>
                              )}
                              {paymentMode === "htls_loan" &&
                                cf.htlsMonths !== null &&
                                cf.htlsLtvPercent !== null && (
                                  <p className="text-[11px] tabular-nums text-tlc-body">
                                    Vay {formatCashflowPercent(cf.htlsLtvPercent)}% · HTLS{" "}
                                    {formatCashflowPercent(cf.htlsRate ?? 0)}% ({cf.htlsMonths} tháng)
                                  </p>
                                )}
                              {isBestEquity && (
                                <span className="inline-block rounded-[4px] border border-tlc-safe/30 bg-tlc-safe-bg px-1.5 py-0.5 text-[10px] font-semibold text-tlc-safe">
                                  Vốn ký HĐMB thấp nhất
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      }}
                    />
                  )}

                  {/* Row 4 — Áp lực trả góp / tháng (chỉ khi htls_loan) */}
                  {paymentMode === "htls_loan" &&
                    showRow(
                      items.map((item) =>
                        String(
                          cashflowBySlug[item.slug]?.postGraceMonthlyPayment ?? "",
                        ),
                      ),
                    ) && (
                      <ComparisonDataRow
                        label="Áp lực trả góp / tháng"
                        labelClassName="md:font-medium text-tlc-muted"
                        cellClassName="align-top bg-tlc-pine/5"
                        items={items}
                        isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                        renderCell={(item) => {
                          const cf = cashflowBySlug[item.slug];
                          if (!item.activeUnitBreakdown) {
                            return (
                              <span className="italic text-tlc-muted">
                                Không có loại căn {activeUnitLabel}
                              </span>
                            );
                          }
                          if (
                            !cf ||
                            cf.unavailableReason ||
                            cf.postGraceMonthlyPayment === null
                          ) {
                            return (
                              <span className="italic text-tlc-muted">
                                {cf?.unavailableReason || "Chưa có dữ liệu vay"}
                              </span>
                            );
                          }
                          const isBestMonthly =
                            item.slug ===
                            cashflowWinners?.bestMonthlyPaymentSlug;
                          return (
                            <div className="space-y-1.5">
                              <p className="metric-value font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:text-[15px]">
                                {formatCashflowMonthlyMillions(
                                  cf.postGraceMonthlyPayment,
                                )}
                              </p>
                              <div className="space-y-1">
                                {cf.stressPlus2MonthlyPayment !== null && (
                                  <p className="text-[11px] tabular-nums text-tlc-warn">
                                    Stress-test (+2%):{" "}
                                    {formatCashflowMonthlyMillions(
                                      cf.stressPlus2MonthlyPayment,
                                    )}
                                  </p>
                                )}
                                {cf.estimatedRentMonthly !== null &&
                                  cf.netMonthlyRent !== null &&
                                  cf.netMonthlyCashflowBase !== null && (
                                    <p className="text-[11px] tabular-nums text-tlc-muted">
                                      Thuê ròng{" "}
                                      {formatCashflowMonthlyMillions(
                                        cf.netMonthlyRent,
                                        true,
                                      )}{" "}
                                      (−10% VH) ·{" "}
                                      {cf.netMonthlyCashflowBase < 0
                                        ? `Bù ${formatCashflowMonthlyMillions(Math.abs(cf.netMonthlyCashflowBase), true)}`
                                        : `Dư ${formatCashflowMonthlyMillions(cf.netMonthlyCashflowBase, true)}`}
                                    </p>
                                  )}
                                {isBestMonthly && (
                                  <span className="inline-block rounded-[4px] border border-tlc-safe/30 bg-tlc-safe-bg px-1.5 py-0.5 text-[10px] font-semibold text-tlc-safe">
                                    Trả góp nhẹ nhất
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        }}
                      />
                    )}

                  {/* Disclaimer row */}
                  <tr
                    role="row"
                    className="block bg-tlc-surface/50 md:table-row"
                  >
                    <td
                      role="cell"
                      colSpan={items.length + 1}
                      className="block w-full px-3.5 py-2 text-[11px] italic text-tlc-muted md:table-cell"
                    >
                      Số liệu dòng tiền mô phỏng tham khảo theo căn mẫu và CSBH
                      đang chọn, không thay thế Phiếu tính giá chính thức (
                      <span className="font-mono not-italic">/q/[code]</span>).
                    </td>
                  </tr>
                </>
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
                  item.referencePricePerSqm
                    ? String(item.referencePricePerSqm)
                    : "",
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
                            Math.round(
                              (item.referencePricePerSqm / maxRef) * 100,
                            ),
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
                              {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}{" "}
                              vs TB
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
                                  {formatMillionPerSqm(
                                    item.pricePerSqmRange.min,
                                  )}{" "}
                                  –{" "}
                                  {formatMillionPerSqm(
                                    item.pricePerSqmRange.max,
                                  )}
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
          )}

          <ComparisonGroupHeaderRow
            id="compare-legal"
            title="2. Pháp lý & Tiến độ"
            colSpan={items.length + 1}
            isOpen={openGroups.legal}
            onToggle={() => onToggleGroup("legal")}
          />
          {openGroups.legal && (
            <>
              {showRow(items.map((item) => item.salesStatusLabel)) && (
                <ComparisonDataRow
                  label="Tiến độ & Bàn giao"
                  labelClassName="md:font-medium text-tlc-muted"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) => {
                    const statusLabel = getSalesStatusLabel(item.salesStatus);
                    const distinctHandover =
                      item.handoverLabel && item.handoverLabel !== statusLabel
                        ? item.handoverLabel
                        : null;
                    return (
                      <>
                        <p className="font-semibold text-tlc-ink">
                          {statusLabel}
                        </p>
                        {distinctHandover && (
                          <p className="mt-1 text-[11px] text-tlc-muted">
                            {distinctHandover}
                          </p>
                        )}
                      </>
                    );
                  }}
                />
              )}
              {showRow(
                items.map(
                  (item) =>
                    `${item.legalVerifiedCount ?? ""}-${item.legalStatus ?? ""}`,
                ),
              ) && (
                <ComparisonDataRow
                  label="Hồ sơ 6 cột mốc pháp lý"
                  labelClassName="md:font-medium text-tlc-muted"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) => {
                    const isBestLegal = item.slug === benchmark.bestLegalSlug;
                    return (
                      <>
                        {item.legalVerifiedCount !== null &&
                        item.legalApplicableCount !== null ? (
                          <div className="space-y-2">
                            <p className="font-semibold tabular-nums text-tlc-safe">
                              {item.legalVerifiedCount}/
                              {item.legalApplicableCount} cột mốc đã xác minh
                            </p>
                            <div className="h-[3px] w-full overflow-hidden rounded-none bg-tlc-subtle">
                              <div
                                className="h-full rounded-none bg-tlc-safe"
                                style={{
                                  width: `${item.legalCompletionPercent ?? 0}%`,
                                }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="inline-block rounded-[4px] border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[11px] font-medium text-tlc-muted">
                            Đang chuẩn hóa 6 mốc
                          </span>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {isBestLegal && (
                            <span className="inline-block rounded-[4px] border border-tlc-safe/30 bg-tlc-safe-bg px-1.5 py-0.5 text-[10px] font-semibold text-tlc-safe">
                              Xác minh cao nhất
                            </span>
                          )}
                          <p className="text-[11px] text-tlc-body">
                            {item.legalStatus || "Chưa xác minh"}
                          </p>
                        </div>
                      </>
                    );
                  }}
                />
              )}
              {showRow(
                items.map((item) => formatViDate(item.legalCheckedAt)),
              ) && (
                <ComparisonDataRow
                  label="Ngày kiểm tra pháp lý"
                  labelClassName="md:font-medium text-tlc-muted"
                  cellClassName="tabular-nums text-tlc-body"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) => formatViDate(item.legalCheckedAt)}
                />
              )}
            </>
          )}

          <ComparisonGroupHeaderRow
            id="compare-density"
            title="3. Vị trí & Mật độ sống"
            colSpan={items.length + 1}
            isOpen={openGroups.density}
            onToggle={() => onToggleGroup("density")}
          />
          {openGroups.density && (
            <>
              {showRow(items.map((item) => item.location)) && (
                <ComparisonDataRow
                  label="Vị trí / Khu vực"
                  labelClassName="md:font-medium text-tlc-muted"
                  cellClassName="font-medium text-tlc-ink"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) => item.location || "Đang cập nhật"}
                />
              )}
              {showRow(
                items.map(
                  (item) =>
                    `${item.zoneCount}-${item.towerCount}-${item.floorsSummary ?? ""}`,
                ),
              ) && (
                <ComparisonDataRow
                  label="Phân khu & Quy mô"
                  labelClassName="md:font-medium text-tlc-muted"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) =>
                    item.towerCount > 0 ? (
                      <div>
                        <p className="font-semibold text-tlc-ink">
                          {item.zoneCount} phân khu · {item.towerCount}{" "}
                          tòa/tiểu khu
                        </p>
                        {item.floorsSummary && (
                          <p className="mt-1 text-[11px] text-tlc-muted">
                            {item.floorsSummary}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="italic text-tlc-muted">
                        Chưa có dữ liệu mặt bằng
                      </span>
                    )
                  }
                />
              )}
              {showRow(
                items.map(
                  (item) =>
                    `${item.unitDensitySummary ?? ""}-${item.elevatorSummary ?? ""}`,
                ),
              ) && (
                <ComparisonDataRow
                  label="Mật độ & Thang máy"
                  labelClassName="md:font-medium text-tlc-muted"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) => (
                    <>
                      <p className="font-medium text-tlc-ink">
                        {item.unitDensitySummary || "Chưa công bố mật độ"}
                      </p>
                      <p className="mt-1 text-[11px] text-tlc-muted">
                        {item.elevatorSummary || "Chưa có thông số thang"}
                      </p>
                    </>
                  )}
                />
              )}
              {showRow(items.map((item) => item.areaRangeLabel)) && (
                <ComparisonDataRow
                  label="Dải diện tích & Loại hình"
                  labelClassName="md:font-medium text-tlc-muted"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) =>
                    isUnitFiltered && !item.activeUnitBreakdown ? (
                      <span className="italic text-tlc-muted">
                        Không có loại căn {activeUnitLabel}
                      </span>
                    ) : (
                      <>
                        <p className="font-semibold text-tlc-ink">
                          {item.areaRangeLabel || "Chưa cập nhật"}
                        </p>
                        {item.unitTypes.length > 0 && (
                          <p className="mt-1 text-[11px] text-tlc-muted">
                            {item.unitTypes.join(" · ")}
                          </p>
                        )}
                      </>
                    )
                  }
                />
              )}
            </>
          )}

          <ComparisonGroupHeaderRow
            id="compare-advisor"
            title="4. Ưu điểm, Rủi ro & Đối tượng không phù hợp"
            colSpan={items.length + 1}
            isOpen={openGroups.advisor}
            onToggle={() => onToggleGroup("advisor")}
          />
          {openGroups.advisor && (
            <>
              {showRow(items.map((item) => item.investmentTarget)) && (
                <ComparisonDataRow
                  label="Mục tiêu phù hợp"
                  labelClassName="md:font-medium text-tlc-muted"
                  cellClassName="text-tlc-body"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) =>
                    item.investmentTarget || "Đang cập nhật"
                  }
                />
              )}
              {showRow(items.map((item) => item.pros.join("|"))) && (
                <ComparisonDataRow
                  label="Ưu điểm nổi bật"
                  labelClassName="font-semibold text-tlc-safe"
                  cellClassName="align-top"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) =>
                    item.pros.length > 0 ? (
                      <ul className="space-y-1.5 text-tlc-body">
                        {item.pros.map((pro) => (
                          <li key={pro}>• {pro}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="italic text-tlc-muted">
                        Chưa có dữ liệu
                      </span>
                    )
                  }
                />
              )}
              {showRow(items.map((item) => item.cons.join("|"))) && (
                <ComparisonDataRow
                  label="Lưu ý rủi ro"
                  labelClassName="font-semibold text-tlc-warn"
                  cellClassName="align-top"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) =>
                    item.cons.length > 0 ? (
                      <ul className="space-y-1.5 text-tlc-body">
                        {item.cons.map((con) => (
                          <li key={con}>• {con}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="italic text-tlc-muted">
                        Chưa có dữ liệu
                      </span>
                    )
                  }
                />
              )}
              {showRow(items.map((item) => item.notSuitableFor.join("|"))) && (
                <ComparisonDataRow
                  label={
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      Không phù hợp nếu
                    </span>
                  }
                  labelClassName="font-semibold text-tlc-risk"
                  cellClassName="bg-tlc-risk-bg/60 align-top"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) =>
                    item.notSuitableFor.length > 0 ? (
                      <ul className="space-y-1.5 text-tlc-ink">
                        {item.notSuitableFor.map((note) => (
                          <li key={note}>• {note}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="italic text-tlc-muted">
                        Chưa bổ sung tiêu chí loại trừ
                      </span>
                    )
                  }
                />
              )}
              <ComparisonDataRow
                label="Hồ sơ chi tiết"
                labelClassName="md:font-medium text-tlc-muted"
                items={items}
                isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                renderCell={(item) => {
                  const cf = isCashflowActive
                    ? cashflowBySlug?.[item.slug]
                    : undefined;
                  const unitId =
                    cf?.unit?.id ??
                    item.activeUnitBreakdown?.representativeUnitId;
                  if (isUnitFiltered && unitId && item.hasFinancialLab) {
                    const params = new URLSearchParams({
                      tab: "financial-lab",
                      unitId,
                    });
                    if (isCashflowActive && cf?.schemeCode) {
                      params.set("flScheme", cf.schemeCode);
                    }
                    const linkLabel =
                      isCashflowActive && cf?.schemeCode
                        ? "Mở lịch đóng tiền chi tiết →"
                        : `Tính dòng tiền căn ${activeUnitLabel} →`;
                    return (
                      <div className="space-y-1.5">
                        <Link
                          href={`/projects/${item.slug}?${params.toString()}`}
                          className="block font-semibold text-tlc-pine hover:underline"
                        >
                          {linkLabel}
                        </Link>
                        <Link
                          href={`/projects/${item.slug}`}
                          className="block text-[11px] text-tlc-muted hover:text-tlc-ink hover:underline"
                        >
                          Xem hồ sơ dự án
                        </Link>
                      </div>
                    );
                  }
                  return (
                    <Link
                      href={`/projects/${item.slug}`}
                      className="font-semibold text-tlc-pine hover:underline"
                    >
                      Xem phân tích &amp; dòng tiền →
                    </Link>
                  );
                }}
              />
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}
