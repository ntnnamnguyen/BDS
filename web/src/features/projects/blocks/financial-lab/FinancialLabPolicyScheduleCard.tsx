"use client";

import { CalendarRange, Info } from "lucide-react";
import { useState } from "react";

import { DataTableShell } from "@/components/ui/data-table-shell";
import { ScrollRail } from "@/components/ui/layout-primitives";
import type { EvaluatedPaymentScheme } from "@/features/investment/policy-engine";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

type ScheduleViewMode = "installments" | "yearly";

interface FinancialLabPolicyScheduleCardProps {
  scheme: EvaluatedPaymentScheme;
  policyVersionCode?: string | null;
  schemes?: readonly EvaluatedPaymentScheme[];
  selectedSchemeCode?: string;
  onSelectSchemeCode?: (code: string) => void;
}

function resolveTimingLabel(
  row: EvaluatedPaymentScheme["schedule"][number],
): string {
  const trimmedTiming = row.timingLabel.trim();
  const trimmedLabel = row.label.trim();
  if (!trimmedTiming || trimmedTiming === trimmedLabel) {
    return row.monthOffset === 0 ? "Ký HĐMB" : `Tháng ${row.monthOffset}`;
  }
  return trimmedTiming;
}

/** 2-mode payment schedule breakdown ("Theo từng đợt" / "Gom theo năm") with dynamic bank/KPBT columns and expandable modal. */
export function FinancialLabPolicyScheduleCard({
  scheme,
  policyVersionCode,
  schemes,
  selectedSchemeCode,
  onSelectSchemeCode,
}: FinancialLabPolicyScheduleCardProps) {
  const [viewMode, setViewMode] = useState<ScheduleViewMode>("installments");

  const scheduleTotals = scheme.schedule.reduce(
    (acc, row) => ({
      buyerAmount: acc.buyerAmount + row.buyerAmount,
      bankAmount: acc.bankAmount + row.bankAmount,
      kpbtAmount: acc.kpbtAmount + row.kpbtAmount,
      totalAmount: acc.totalAmount + row.totalAmount,
    }),
    { buyerAmount: 0, bankAmount: 0, kpbtAmount: 0, totalAmount: 0 },
  );

  const hasBankDisbursement = scheduleTotals.bankAmount > 0;
  const kpbtInstallmentCount = scheme.schedule.filter(
    (row) => row.kpbtAmount > 0,
  ).length;
  const compactKpbt = kpbtInstallmentCount <= 1;

  const scheduleSubtitle = [
    scheme.schemeName,
    policyVersionCode && policyVersionCode !== "LEGACY_DEFAULT"
      ? policyVersionCode
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const viewModeToggle = (
    <div
      role="group"
      aria-label="Chế độ xem lịch thanh toán"
      className="inline-flex w-fit shrink-0 items-center rounded-[4px] border border-tlc-border bg-tlc-surface p-0.5"
    >
      <button
        type="button"
        aria-pressed={viewMode === "installments"}
        onClick={() => setViewMode("installments")}
        className={cn(
          "cursor-pointer whitespace-nowrap rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
          viewMode === "installments"
            ? "bg-tlc-pine text-tlc-pine-on"
            : "text-tlc-body hover:text-tlc-ink",
        )}
      >
        Theo từng đợt
      </button>
      <button
        type="button"
        aria-pressed={viewMode === "yearly"}
        onClick={() => setViewMode("yearly")}
        className={cn(
          "cursor-pointer whitespace-nowrap rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
          viewMode === "yearly"
            ? "bg-tlc-pine text-tlc-pine-on"
            : "text-tlc-body hover:text-tlc-ink",
        )}
      >
        Gom theo năm
      </button>
    </div>
  );

  const renderInstallmentsTable = (showSeparateKpbt: boolean) => (
    <table className="w-full min-w-[540px] border-collapse text-xs">
      <thead>
        <tr className="border-b border-tlc-border text-tlc-muted">
          <th className="min-w-[155px] px-3 py-2.5 text-left font-semibold">
            Đợt
          </th>
          <th className="whitespace-nowrap px-2.5 py-2.5 text-left font-semibold">
            Mốc thời gian
          </th>
          <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">
            Khách tự đóng
          </th>
          {hasBankDisbursement && (
            <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">
              NH giải ngân
            </th>
          )}
          {showSeparateKpbt && (
            <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">
              {scheme.pricing.kpbtPercent}% KPBT
            </th>
          )}
          <th className="whitespace-nowrap py-2.5 pl-2.5 pr-3 text-right font-semibold text-tlc-pine">
            Tổng đợt
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-tlc-border text-tlc-ink">
        {scheme.schedule.map((row) => (
          <tr key={`${row.order}-${row.label}-${row.monthOffset}`}>
            <td className="min-w-[155px] px-3 py-2.5 text-left align-top">
              <span className="font-medium text-tlc-ink">{row.label}</span>
            </td>
            <td className="whitespace-nowrap px-2.5 py-2.5 text-left align-top text-tlc-muted">
              {resolveTimingLabel(row)}
            </td>
            <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums">
              <span className="metric-value">
                {row.buyerAmount > 0 ? formatCompactVnd(row.buyerAmount) : "—"}
              </span>
              {row.buyerPercent > 0 && (
                <span className="ml-1 font-sans text-[12px] text-tlc-muted">
                  ({row.buyerPercent}%)
                </span>
              )}
            </td>
            {hasBankDisbursement && (
              <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums text-tlc-muted">
                <span className="metric-value">
                  {row.bankAmount > 0 ? formatCompactVnd(row.bankAmount) : "—"}
                </span>
                {row.bankPercent > 0 && (
                  <span className="ml-1 font-sans text-[12px] text-tlc-muted">
                    ({row.bankPercent}%)
                  </span>
                )}
              </td>
            )}
            {showSeparateKpbt && (
              <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums text-tlc-bronze">
                <span className="metric-value">
                  {row.kpbtAmount > 0 ? formatCompactVnd(row.kpbtAmount) : "—"}
                </span>
              </td>
            )}
            <td className="whitespace-nowrap py-2.5 pl-2.5 pr-3 text-right align-top font-mono font-semibold tabular-nums text-tlc-ink">
              <span className="metric-value">
                {formatCompactVnd(row.totalAmount)}
              </span>
              {!showSeparateKpbt && row.kpbtAmount > 0 && (
                <span className="block font-sans text-[12px] font-normal text-tlc-bronze">
                  gồm {formatCompactVnd(row.kpbtAmount)} KPBT
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t border-tlc-border-strong bg-tlc-surface font-semibold text-tlc-ink [--data-table-sticky-bg:var(--tlc-surface)]">
          <td className="px-3 py-2.5 align-top" colSpan={2}>
            Tổng cộng
          </td>
          <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums">
            <span className="metric-value">
              {scheduleTotals.buyerAmount > 0
                ? formatCompactVnd(scheduleTotals.buyerAmount)
                : "—"}
            </span>
          </td>
          {hasBankDisbursement && (
            <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums text-tlc-muted">
              <span className="metric-value">
                {scheduleTotals.bankAmount > 0
                  ? formatCompactVnd(scheduleTotals.bankAmount)
                  : "—"}
              </span>
            </td>
          )}
          {showSeparateKpbt && (
            <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums text-tlc-bronze">
              <span className="metric-value">
                {scheduleTotals.kpbtAmount > 0
                  ? formatCompactVnd(scheduleTotals.kpbtAmount)
                  : "—"}
              </span>
            </td>
          )}
          <td className="whitespace-nowrap py-2.5 pl-2.5 pr-3 text-right align-top font-mono tabular-nums text-tlc-pine">
            <span className="metric-value">
              {formatCompactVnd(scheduleTotals.totalAmount)}
            </span>
            {!showSeparateKpbt && scheduleTotals.kpbtAmount > 0 && (
              <span className="block font-sans text-[12px] font-normal text-tlc-bronze">
                gồm {formatCompactVnd(scheduleTotals.kpbtAmount)} KPBT
              </span>
            )}
          </td>
        </tr>
      </tfoot>
    </table>
  );

  const renderYearlyTable = (showSeparateKpbt: boolean) => (
    <table className="w-full min-w-[480px] border-collapse text-xs">
      <thead>
        <tr className="border-b border-tlc-border text-tlc-muted">
          <th className="px-3 py-2.5 text-left font-semibold">Năm</th>
          <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">
            Khách tự đóng
          </th>
          {hasBankDisbursement && (
            <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">
              NH giải ngân
            </th>
          )}
          {showSeparateKpbt && (
            <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold">
              {scheme.pricing.kpbtPercent}% KPBT
            </th>
          )}
          <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-semibold text-tlc-pine">
            Tổng năm
          </th>
          <th className="whitespace-nowrap py-2.5 pl-2.5 pr-3 text-right font-semibold">
            Tỷ trọng
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-tlc-border text-tlc-ink">
        {scheme.yearlySummary.map((row) => (
          <tr key={row.yearKey}>
            <td className="whitespace-nowrap px-3 py-2.5 text-left align-top font-medium text-tlc-ink">
              {row.label}
            </td>
            <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums">
              <span className="metric-value">
                {row.buyerAmount > 0 ? formatCompactVnd(row.buyerAmount) : "—"}
              </span>
            </td>
            {hasBankDisbursement && (
              <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums text-tlc-muted">
                <span className="metric-value">
                  {row.bankAmount > 0 ? formatCompactVnd(row.bankAmount) : "—"}
                </span>
              </td>
            )}
            {showSeparateKpbt && (
              <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono tabular-nums text-tlc-bronze">
                <span className="metric-value">
                  {row.kpbtAmount > 0 ? formatCompactVnd(row.kpbtAmount) : "—"}
                </span>
              </td>
            )}
            <td className="whitespace-nowrap px-2.5 py-2.5 text-right align-top font-mono font-semibold tabular-nums">
              <span className="metric-value">
                {formatCompactVnd(row.totalAmount)}
              </span>
              {!showSeparateKpbt && row.kpbtAmount > 0 && (
                <span className="block font-sans text-[12px] font-normal text-tlc-bronze">
                  gồm {formatCompactVnd(row.kpbtAmount)} KPBT
                </span>
              )}
            </td>
            <td className="whitespace-nowrap py-2.5 pl-2.5 pr-3 text-right align-top font-mono tabular-nums text-tlc-muted">
              <span className="metric-value">
                {row.totalPercent.toFixed(1)}%
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-6 dark:bg-tlc-canvas">
      <div className="flex flex-col gap-3 border-b border-tlc-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CalendarRange
              className="h-4 w-4 shrink-0 text-tlc-pine"
              aria-hidden="true"
            />
            <h4 className="font-heading text-lg font-medium text-tlc-ink">
              Lộ trình thanh toán tách nguồn
            </h4>
          </div>
          <p className="mt-1 text-xs text-tlc-muted">{scheduleSubtitle}</p>
        </div>

        {viewModeToggle}
      </div>

      {schemes && schemes.length > 1 && onSelectSchemeCode && (
        <ScrollRail
          wrapFrom="sm"
          fadeBgClassName="from-tlc-elevated dark:from-tlc-canvas"
          aria-label="Chọn nhanh phương án thanh toán"
          className="mt-3"
          railClassName="gap-1.5"
        >
          {schemes.map((item) => {
            const isSelected =
              (selectedSchemeCode ?? scheme.schemeCode) === item.schemeCode;
            return (
              <button
                key={item.schemeCode}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectSchemeCode(item.schemeCode)}
                className={cn(
                  "shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  isSelected
                    ? "border-tlc-pine bg-tlc-pine-tint font-semibold text-tlc-pine"
                    : "border-tlc-border bg-tlc-surface font-medium text-tlc-body hover:border-tlc-pine hover:text-tlc-ink",
                )}
              >
                {item.schemeName}
              </button>
            );
          })}
        </ScrollRail>
      )}

      <DataTableShell
        stickyFirstColumn
        alwaysShowExpand
        surface="elevated"
        darkSurface="canvas"
        expandTitle="Lộ trình thanh toán tách nguồn"
        expandSubtitle={scheduleSubtitle}
        renderExpanded={() => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-tlc-muted">
                Chế độ mở rộng tách riêng cột {scheme.pricing.kpbtPercent}% KPBT
                để đối chiếu đầy đủ.
              </p>
              {viewModeToggle}
            </div>
            <div className="overflow-x-auto rounded-[4px] border border-tlc-border bg-tlc-elevated dark:bg-tlc-canvas">
              {viewMode === "installments"
                ? renderInstallmentsTable(true)
                : renderYearlyTable(true)}
            </div>
          </div>
        )}
        className="mt-4"
      >
        {viewMode === "installments"
          ? renderInstallmentsTable(!compactKpbt)
          : renderYearlyTable(!compactKpbt)}
      </DataTableShell>

      {scheme.pricing.isKpbtEstimated && (
        <p className="mt-3 flex items-start gap-2 rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-3 py-2 text-[12px] leading-relaxed text-tlc-bronze">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {scheme.pricing.kpbtPercent}% KPBT tạm tính theo giá trước VAT ước
            tính (chưa có giá tách thuế từ bảng hàng gốc).
          </span>
        </p>
      )}
    </div>
  );
}
