"use client";

import { ChevronDown } from "lucide-react";

import type { ProjectComparisonItem } from "@/features/projects/compare";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  formatCashflowPercent,
  type CompareBudgetFitStatus,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import {
  detectAreaMismatchWarning,
  summarizeCashflowByYear,
} from "@/features/projects/compare-decision";
import {
  ComparisonDataRow,
  hasRowDifference,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";

function getBudgetBadgeClassName(status: CompareBudgetFitStatus): string {
  if (status === "fit") {
    return "border-tlc-safe-border bg-tlc-safe-bg text-tlc-safe";
  }
  if (status === "tight") {
    return "border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn";
  }
  return "border-tlc-risk-border bg-tlc-risk-bg text-tlc-risk";
}

interface ComparisonCashflowRowsProps {
  items: readonly ProjectComparisonItem[];
  activeUnitLabel: string | null;
  paymentMode: ComparePaymentMode;
  cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners?: ProjectComparisonCashflowWinners;
  onlyDifferences: boolean;
  isColumnHiddenOnMobile: (index: number) => boolean;
  onSelectUnit?: (slug: string, unitId: string) => void;
  onSelectScheme?: (slug: string, schemeCode: string) => void;
}

/** Four cashflow comparison rows plus the /q/[code] reference disclaimer. */
export function ComparisonCashflowRows({
  items,
  activeUnitLabel,
  paymentMode,
  cashflowBySlug,
  cashflowWinners,
  onlyDifferences,
  isColumnHiddenOnMobile,
  onSelectUnit,
  onSelectScheme,
}: ComparisonCashflowRowsProps) {
  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);
  const areaMismatchWarning = detectAreaMismatchWarning(
    items,
    cashflowBySlug,
    15,
  );

  return (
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
                <p className="text-[11px] text-tlc-body">{cf.schemeName}</p>
              ) : null}

              {cf?.crossPaymentRecommendation?.isDifferentFromCurrent && (
                <p className="text-[11px] font-medium text-tlc-pine">
                  Gợi ý hợp túi tiền hơn:{" "}
                  {cf.crossPaymentRecommendation.recommendedModeLabel}
                </p>
              )}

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
                  {isBest && areaMismatchWarning && (
                    <p className="text-[11px] font-medium leading-snug text-tlc-warn">
                      {areaMismatchWarning}
                    </p>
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
                  {cf.budgetAssessment &&
                    cf.budgetAssessment.status !== "unassessed" &&
                    cf.budgetAssessment.summaryLabel && (
                      <div>
                        <span
                          className={`inline-block rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold ${getBudgetBadgeClassName(cf.budgetAssessment.status)}`}
                        >
                          {cf.budgetAssessment.summaryLabel}
                        </span>
                      </div>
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
            String(cashflowBySlug[item.slug]?.postGraceMonthlyPayment ?? ""),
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
                item.slug === cashflowWinners?.bestMonthlyPaymentSlug;
              return (
                <div className="space-y-1.5">
                  <p className="metric-value font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:text-[15px]">
                    {formatCashflowMonthlyMillions(cf.postGraceMonthlyPayment)}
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

      {/* Row 5 — Dòng tiền tự có theo năm (chỉ khi installment hoặc htls_loan) */}
      {(paymentMode === "installment" || paymentMode === "htls_loan") &&
        showRow(
          items.map(
            (item) =>
              summarizeCashflowByYear(
                cashflowBySlug[item.slug]?.yearlyEquitySummary ?? [],
              ) ?? "",
          ),
        ) && (
          <ComparisonDataRow
            label="Dòng tiền tự có theo năm"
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
              if (!cf || cf.unavailableReason) {
                return (
                  <span className="italic text-tlc-muted">
                    {cf?.unavailableReason || "Chưa đủ dữ liệu"}
                  </span>
                );
              }
              const summary = summarizeCashflowByYear(cf.yearlyEquitySummary);
              if (!summary) {
                return <span className="italic text-tlc-muted">—</span>;
              }
              return (
                <p className="tabular-nums text-[11px] leading-snug text-tlc-body">
                  {summary}
                </p>
              );
            }}
          />
        )}

      {/* Disclaimer row */}
      <tr role="row" className="block bg-tlc-surface/50 md:table-row">
        <td
          role="cell"
          colSpan={items.length + 1}
          className="block w-full px-3.5 py-2 text-[11px] italic text-tlc-muted md:table-cell"
        >
          {!cashflowWinners?.bestEffectivePriceSlug && areaMismatchWarning && (
            <span className="mr-2 font-medium not-italic text-tlc-warn">
              {areaMismatchWarning}.
            </span>
          )}
          Số liệu dòng tiền mô phỏng tham khảo theo căn mẫu và CSBH đang chọn,
          không thay thế Phiếu tính giá chính thức (
          <span className="font-mono not-italic">/q/[code]</span>).
        </td>
      </tr>
    </>
  );
}
