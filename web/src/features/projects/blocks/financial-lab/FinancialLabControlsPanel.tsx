"use client";

import { Calculator, CheckCircle2 } from "lucide-react";

import {
  MetaList,
  MetricRow,
  ScrollRail,
} from "@/components/ui/layout-primitives";
import {
  formatVND,
  type ProjectPaymentComparisonResult,
  type ProjectPaymentOptionKey,
} from "@/features/investment/calculator";
import {
  PrivateContactFormClient,
  type LeadInterestPrimitive,
} from "@/features/leads/components/PrivateContactFormClient";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type { FinancialLabBlockData } from "@/features/projects/schemas";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export const PAYMENT_OPTION_LABELS: Record<ProjectPaymentOptionKey, string> = {
  htls_loan: "Vay ngân hàng có HTLS",
  installment: "Thanh toán theo tiến độ",
  early_payment: "Thanh toán sớm (chiết khấu)",
};

const FIELD_LABEL_CLASS =
  "block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted";
const NUMBER_INPUT_CLASS =
  "mt-1.5 w-full border border-tlc-border bg-tlc-elevated px-3 py-2 font-sans text-sm text-tlc-ink focus:border-tlc-pine focus:outline-none";

interface FinancialLabControlsPanelProps {
  data: FinancialLabBlockData;
  units: readonly FloorPlanSelectableUnit[];
  selectedUnitId: string;
  activeUnit: FloorPlanSelectableUnit | null;
  propertyPrice: number;
  monthlyRent: number;
  opexPercent: number;
  ltvPercent: number;
  gracePeriodMonths: number;
  floatingInterestRate: number;
  loanTermYears: number;
  earlyDiscountPercent: number;
  selectedPaymentOption: ProjectPaymentOptionKey;
  result: ProjectPaymentComparisonResult;
  leadContext?: ProjectBlockLeadContext;
  interestData: Record<string, LeadInterestPrimitive>;
  scenarioSummary: string;
  unitDescriptor: string;
  onUnitChange: (nextUnitId: string) => void;
  onPropertyPriceChange: (value: number) => void;
  onMonthlyRentChange: (value: number) => void;
  onLtvPercentChange: (value: number) => void;
  onGracePeriodChange: (value: number) => void;
  onFloatingInterestRateChange: (value: number) => void;
  onLoanTermYearsChange: (value: number) => void;
  onEarlyDiscountPercentChange: (value: number) => void;
  onOpexPercentChange: (value: number) => void;
  onSelectPaymentOption: (option: ProjectPaymentOptionKey) => void;
}

/** Interactive cashflow parameters and advisor consultation form trigger. */
export function FinancialLabControlsPanel({
  data,
  units,
  selectedUnitId,
  activeUnit,
  propertyPrice,
  monthlyRent,
  opexPercent,
  ltvPercent,
  gracePeriodMonths,
  floatingInterestRate,
  loanTermYears,
  earlyDiscountPercent,
  selectedPaymentOption,
  result,
  leadContext,
  interestData,
  scenarioSummary,
  unitDescriptor,
  onUnitChange,
  onPropertyPriceChange,
  onMonthlyRentChange,
  onLtvPercentChange,
  onGracePeriodChange,
  onFloatingInterestRateChange,
  onLoanTermYearsChange,
  onEarlyDiscountPercentChange,
  onOpexPercentChange,
  onSelectPaymentOption,
}: FinancialLabControlsPanelProps) {
  return (
    <div className="min-w-0 space-y-6 border border-tlc-border bg-tlc-elevated p-6 md:p-8 lg:col-span-5">
      <div className="flex items-center gap-2 border-b border-tlc-border pb-4">
        <Calculator className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
        <h3 className="font-serif text-xl text-tlc-ink">
          Tham số bài toán dòng tiền
        </h3>
      </div>

      {units.length > 0 && (
        <div>
          <label htmlFor="flab-unit-select" className={FIELD_LABEL_CLASS}>
            Chọn căn / loại hình từ Mặt bằng
          </label>
          <select
            id="flab-unit-select"
            value={selectedUnitId}
            onChange={(event) => onUnitChange(event.target.value)}
            className={NUMBER_INPUT_CLASS}
          >
            <option value="">
              Giả định mặc định dự án ({formatCompactVnd(data.defaultPropertyPrice)})
            </option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.towerShortCode || unit.towerName} ·{" "}
                {unit.unitCode ? `${unit.unitCode} · ` : ""}
                {unit.unitTitle} ({unit.areaNet})
                {typeof unit.estimatedPrice === "number"
                  ? ` — ${formatCompactVnd(unit.estimatedPrice)}`
                  : ""}
              </option>
            ))}
          </select>
          {activeUnit && (
            <ScrollRail
              wrapFrom="sm"
              fadeBgClassName="from-tlc-elevated"
              role="region"
              aria-label="Thông số căn đang chọn"
              className="mt-2.5"
              railClassName="text-[11px] text-tlc-muted"
            >
              <MetaList
                showDotFrom="sm"
                className="shrink-0 whitespace-nowrap border border-tlc-border bg-tlc-surface px-2.5 py-1"
                items={[activeUnit.zoneName, activeUnit.towerName]}
              />
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap border border-tlc-border bg-tlc-surface px-2.5 py-1">
                <span>DT thông thủy:</span>
                <span className="metric-value font-mono font-medium text-tlc-ink">
                  {activeUnit.areaNet}
                </span>
              </span>
              {typeof activeUnit.pricePerSqm === "number" && (
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap border border-tlc-border bg-tlc-surface px-2.5 py-1">
                  <span>Đơn giá tham khảo:</span>
                  <span className="metric-value font-mono font-medium text-tlc-ink">
                    {formatVND(activeUnit.pricePerSqm)}/m²
                  </span>
                </span>
              )}
            </ScrollRail>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="flab-price" className={FIELD_LABEL_CLASS}>
            Giá trị căn ước tính (VNĐ)
          </label>
          <input
            id="flab-price"
            type="number"
            min={0}
            step={100_000_000}
            value={propertyPrice}
            onChange={(event) =>
              onPropertyPriceChange(Math.max(0, Number(event.target.value) || 0))
            }
            className={NUMBER_INPUT_CLASS}
          />
          <p className="metric-value mt-1 font-mono text-[11px] text-tlc-muted">
            {formatVND(propertyPrice)}
          </p>
        </div>
        <div className="min-w-0">
          <label htmlFor="flab-rent" className={FIELD_LABEL_CLASS}>
            Giá thuê dự kiến / tháng (VNĐ)
          </label>
          <input
            id="flab-rent"
            type="number"
            min={0}
            step={1_000_000}
            value={monthlyRent}
            onChange={(event) =>
              onMonthlyRentChange(Math.max(0, Number(event.target.value) || 0))
            }
            className={NUMBER_INPUT_CLASS}
          />
          <MetricRow
            label={`Thuê ròng sau ${opexPercent}% vận hành`}
            value={formatVND(Math.round(result.netMonthlyRent))}
            labelClassName="text-[11px] text-tlc-muted"
            valueClassName="text-[11px] font-semibold text-tlc-ink"
            className="mt-1"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <MetricRow
            label={
              <label htmlFor="flab-ltv" className={FIELD_LABEL_CLASS}>
                Tỷ lệ vay HTLS
              </label>
            }
            value={`${ltvPercent}%`}
            valueClassName="text-xs font-bold text-tlc-pine"
          />
          <input
            id="flab-ltv"
            type="range"
            min={0}
            max={data.paymentOptions.maxLtvPercent}
            step={5}
            value={ltvPercent}
            onChange={(event) =>
              onLtvPercentChange(Number(event.target.value) || 0)
            }
            className="mt-2.5 w-full accent-tlc-pine"
          />
          <MetricRow
            label="Khoản vay"
            value={formatVND(Math.round(result.htlsLoan.loanAmount))}
            labelClassName="text-[11px] text-tlc-muted"
            valueClassName="text-[11px] font-semibold text-tlc-ink"
            className="mt-1"
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="flab-grace" className={FIELD_LABEL_CLASS}>
            Thời gian ân hạn &amp; HTLS (tháng)
          </label>
          <input
            id="flab-grace"
            type="number"
            min={0}
            max={60}
            step={6}
            value={gracePeriodMonths}
            onChange={(event) =>
              onGracePeriodChange(Math.max(0, Number(event.target.value) || 0))
            }
            className={NUMBER_INPUT_CLASS}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="min-w-0">
          <label htmlFor="flab-float" className={FIELD_LABEL_CLASS}>
            LS thả nổi (%/năm)
          </label>
          <input
            id="flab-float"
            type="number"
            min={0}
            max={25}
            step={0.5}
            value={floatingInterestRate}
            onChange={(event) =>
              onFloatingInterestRateChange(
                Math.max(0, Number(event.target.value) || 0),
              )
            }
            className={NUMBER_INPUT_CLASS}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="flab-term" className={FIELD_LABEL_CLASS}>
            Kỳ hạn vay (năm)
          </label>
          <input
            id="flab-term"
            type="number"
            min={1}
            max={35}
            value={loanTermYears}
            onChange={(event) =>
              onLoanTermYearsChange(Math.max(1, Number(event.target.value) || 1))
            }
            className={NUMBER_INPUT_CLASS}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="flab-discount" className={FIELD_LABEL_CLASS}>
            CK TT sớm (%)
          </label>
          <input
            id="flab-discount"
            type="number"
            min={0}
            max={40}
            step={0.5}
            value={earlyDiscountPercent}
            onChange={(event) =>
              onEarlyDiscountPercentChange(
                Math.max(0, Number(event.target.value) || 0),
              )
            }
            className={NUMBER_INPUT_CLASS}
          />
        </div>
      </div>

      <div className="min-w-0">
        <MetricRow
          label={
            <label htmlFor="flab-opex" className={FIELD_LABEL_CLASS}>
              Dự phòng phí quản lý / trống phòng
            </label>
          }
          value={`${opexPercent}%`}
          valueClassName="text-xs font-bold text-tlc-ink"
        />
        <input
          id="flab-opex"
          type="range"
          min={0}
          max={30}
          step={2}
          value={opexPercent}
          onChange={(event) =>
            onOpexPercentChange(Number(event.target.value) || 0)
          }
          className="mt-2 w-full accent-tlc-pine"
        />
      </div>

      <div className="border-t border-tlc-border pt-4">
        <p className={FIELD_LABEL_CLASS}>Phương án muốn thẩm định sâu</p>
        <div className="mt-2.5 grid gap-2">
          {(["htls_loan", "installment", "early_payment"] as const).map(
            (optionKey) => (
              <button
                key={optionKey}
                type="button"
                onClick={() => onSelectPaymentOption(optionKey)}
                className={cn(
                  "flex cursor-pointer items-center justify-between border px-3.5 py-2.5 text-left text-xs transition-colors",
                  selectedPaymentOption === optionKey
                    ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                    : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine",
                )}
              >
                <span>{PAYMENT_OPTION_LABELS[optionKey]}</span>
                {selectedPaymentOption === optionKey && (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="pt-2">
        {leadContext?.preview ? (
          <p className="border border-tlc-border bg-tlc-surface p-3 text-center text-xs text-tlc-muted">
            Biểu mẫu gửi kịch bản bị tắt trong chế độ xem trước.
          </p>
        ) : (
          <PrivateContactFormClient
            mockConfig={
              leadContext?.leadMockConfig ?? {
                enabled: false,
                defaultOutcome: "success",
              }
            }
            projectId={leadContext?.projectId}
            sourcePath={leadContext?.sourcePath}
            interestData={interestData}
            scenarioSummary={scenarioSummary}
            defaultMessage={`Tôi muốn cố vấn thẩm định chi tiết phương án "${PAYMENT_OPTION_LABELS[selectedPaymentOption]}" cho ${unitDescriptor}.`}
            triggerLabel="Gửi kịch bản căn này cho cố vấn thẩm định"
            triggerVariant="primary"
            triggerClassName="w-full"
          />
        )}
      </div>
    </div>
  );
}
