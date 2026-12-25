"use client";

import { Calculator, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import {
  MetaList,
  MetricRow,
  ScrollRail,
} from "@/components/ui/layout-primitives";
import { VndCurrencyInput } from "@/components/ui/vnd-currency-input";
import {
  formatVND,
  type ProjectPaymentComparisonResult,
  type ProjectPaymentOptionKey,
} from "@/features/investment/calculator";
import type { EvaluatedPaymentScheme } from "@/features/investment/policy-engine";
import type { FinancialLabLoanEvaluationMode } from "@/features/investment/share-params";
import {
  PrivateContactFormClient,
  type LeadInterestPrimitive,
} from "@/features/leads/components/PrivateContactFormClient";
import {
  FinancialLabPaymentAssumptionsGrid,
  FinancialLabPaymentSidebarControls,
} from "@/features/projects/blocks/financial-lab/FinancialLabPaymentTabControls";
import { FinancialLabStressTabControls } from "@/features/projects/blocks/financial-lab/FinancialLabStressTabControls";
import { PAYMENT_OPTION_LABELS } from "@/features/projects/blocks/financial-lab/useFinancialLabState";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type { FinancialLabBlockData } from "@/features/projects/schemas";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export { PAYMENT_OPTION_LABELS };

const FIELD_LABEL_CLASS =
  "block font-sans text-xs font-medium leading-snug text-tlc-muted";
const FIELD_LABEL_ROW_CLASS = "flex items-end sm:min-h-[1.75rem]";
const NUMBER_INPUT_CLASS =
  "mt-1.5 h-[38px] w-full rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 py-2 font-sans text-sm tabular-nums text-tlc-ink transition-colors focus:border-tlc-pine focus:outline-none";
const SELECTED_PINE_TINT_CLASS =
  "border-tlc-pine bg-tlc-pine-tint font-semibold text-tlc-pine";

interface NumberInputFieldProps {
  id: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
}

function NumberInputField({
  id,
  label,
  min,
  max,
  step,
  value,
  onChange,
}: NumberInputFieldProps) {
  return (
    <div className="flex min-w-0 flex-col">
      <label
        htmlFor={id}
        className={cn(FIELD_LABEL_CLASS, FIELD_LABEL_ROW_CLASS)}
      >
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className={NUMBER_INPUT_CLASS}
      />
    </div>
  );
}

interface FinancialLabControlsPanelProps {
  mode: "payment" | "stress";
  layout?: "bar" | "sidebar";
  hasOfficialSalesPolicy?: boolean;
  includeRentOffset: boolean;
  onIncludeRentOffsetChange: (next: boolean) => void;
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
  evaluatedSchemes?: readonly EvaluatedPaymentScheme[];
  selectedSchemeCode?: string;
  lowestPvSchemeCode?: string | null;
  recommendedFeasibleSchemeCode?: string | null;
  opportunityRatePercent?: number;
  maxEquityBudget?: number | null;
  maxMonthlyPaymentBudget?: number | null;
  loanEvaluationMode?: FinancialLabLoanEvaluationMode;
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
  onSelectSchemeCode?: (code: string) => void;
  onOpportunityRateChange?: (value: number) => void;
  onMaxEquityBudgetChange?: (value: number | null) => void;
  onMaxMonthlyPaymentBudgetChange?: (value: number | null) => void;
  onLoanEvaluationModeChange?: (mode: FinancialLabLoanEvaluationMode) => void;
}

/** Interactive cashflow parameters (full-width workbench bar or stress-test sidebar). */
export function FinancialLabControlsPanel({
  mode,
  layout = "sidebar",
  hasOfficialSalesPolicy = false,
  includeRentOffset,
  onIncludeRentOffsetChange,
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
  evaluatedSchemes = [],
  selectedSchemeCode,
  lowestPvSchemeCode,
  recommendedFeasibleSchemeCode,
  opportunityRatePercent = 6,
  maxEquityBudget = null,
  maxMonthlyPaymentBudget = null,
  loanEvaluationMode = "EARLY_PAYOFF",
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
  onSelectSchemeCode,
  onOpportunityRateChange,
  onMaxEquityBudgetChange,
  onMaxMonthlyPaymentBudgetChange,
  onLoanEvaluationModeChange,
}: FinancialLabControlsPanelProps) {
  const [showAssumptions, setShowAssumptions] = useState(false);

  const defaultMaxLtv = data.paymentOptions.maxLtvPercent;
  const isExceedingProjectLtv = ltvPercent > defaultMaxLtv;
  const activeScheme =
    evaluatedSchemes.find((item) => item.schemeCode === selectedSchemeCode) ??
    null;
  const activeSchemeLabel =
    activeScheme?.schemeName ?? PAYMENT_OPTION_LABELS[selectedPaymentOption];

  const unitSelectField =
    units.length > 0 ? (
      <div className="flex min-w-0 flex-col">
        <label
          htmlFor="flab-unit-select"
          className={cn(FIELD_LABEL_CLASS, FIELD_LABEL_ROW_CLASS)}
        >
          Chọn căn / loại hình từ Mặt bằng
        </label>
        <div className="relative mt-1.5 min-w-0">
          <select
            id="flab-unit-select"
            value={selectedUnitId}
            onChange={(event) => onUnitChange(event.target.value)}
            className={cn(NUMBER_INPUT_CLASS, "mt-0 appearance-none pr-9")}
          >
            <option value="">
              Giả định mặc định dự án (
              {formatCompactVnd(data.defaultPropertyPrice)})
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
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tlc-muted"
            aria-hidden="true"
          />
        </div>
        {activeUnit && (
          <ScrollRail
            wrapFrom="sm"
            fadeBgClassName="from-tlc-elevated"
            role="region"
            aria-label="Thông số căn đang chọn"
            className="mt-2"
            railClassName="text-[12px] text-tlc-muted"
          >
            <MetaList
              showDotFrom="sm"
              className="shrink-0 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1"
              items={[activeUnit.zoneName, activeUnit.towerName]}
            />
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1">
              <span>DT thông thủy:</span>
              <span className="metric-value font-mono font-medium text-tlc-ink">
                {activeUnit.areaNet}
              </span>
            </span>
            {typeof activeUnit.pricePerSqm === "number" && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1">
                <span>Đơn giá:</span>
                <span className="metric-value font-mono font-medium text-tlc-ink">
                  {formatVND(activeUnit.pricePerSqm)}/m²
                </span>
              </span>
            )}
          </ScrollRail>
        )}
      </div>
    ) : null;

  const propertyPriceField = (
    <div className="flex min-w-0 flex-col">
      <label
        htmlFor="flab-price"
        className={cn(FIELD_LABEL_CLASS, FIELD_LABEL_ROW_CLASS)}
      >
        Giá trị căn (VNĐ)
      </label>
      <VndCurrencyInput
        id="flab-price"
        value={propertyPrice}
        min={0}
        onChange={(next) => onPropertyPriceChange(Math.max(0, next ?? 0))}
        compactHint={propertyPrice > 0 ? formatCompactVnd(propertyPrice) : null}
        ariaLabel="Giá trị căn (VNĐ)"
        className="mt-1.5"
      />
    </div>
  );

  const ltvField = (
    <div className="flex min-w-0 flex-col">
      <MetricRow
        align="baseline"
        className="sm:min-h-[1.75rem] sm:items-end"
        label={
          <label htmlFor="flab-ltv" className={FIELD_LABEL_CLASS}>
            Tỷ lệ vay HTLS
          </label>
        }
        value={`${ltvPercent}%`}
        valueClassName="text-xs font-bold text-tlc-pine"
      />
      <div className="mt-1.5 flex h-[38px] items-center">
        <input
          id="flab-ltv"
          type="range"
          min={0}
          max={100}
          step={5}
          value={ltvPercent}
          onChange={(event) =>
            onLtvPercentChange(Number(event.target.value) || 0)
          }
          className="w-full cursor-pointer accent-tlc-pine"
        />
      </div>
      <MetricRow
        label="Khoản vay"
        value={formatVND(Math.round(result.htlsLoan.loanAmount))}
        labelClassName="text-[12px] text-tlc-muted"
        valueClassName="text-[12px] font-semibold text-tlc-ink"
        className="mt-1.5"
      />
      {isExceedingProjectLtv && (
        <p className="mt-1.5 inline-flex w-fit items-center rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-2 py-0.5 text-[12px] font-medium text-tlc-bronze">
          Vượt mức chuẩn dự án ({defaultMaxLtv}%)
        </p>
      )}
    </div>
  );

  const gracePeriodField = (
    <NumberInputField
      id="flab-grace"
      label="Ân hạn & HTLS (tháng)"
      min={0}
      max={60}
      step={6}
      value={gracePeriodMonths}
      onChange={(next) => onGracePeriodChange(Math.max(0, next || 0))}
    />
  );

  const earlyDiscountField = (
    <NumberInputField
      id="flab-discount"
      label="CK TT sớm (%)"
      min={0}
      max={40}
      step={0.5}
      value={earlyDiscountPercent}
      onChange={(next) => onEarlyDiscountPercentChange(Math.max(0, next || 0))}
    />
  );

  const floatingRateField = (
    <NumberInputField
      id="flab-float"
      label="LS thả nổi (%)"
      min={0}
      max={25}
      step={0.5}
      value={floatingInterestRate}
      onChange={(next) => onFloatingInterestRateChange(Math.max(0, next || 0))}
    />
  );

  const loanTermField = (
    <NumberInputField
      id="flab-term"
      label="Kỳ hạn (năm)"
      min={1}
      max={35}
      value={loanTermYears}
      onChange={(next) => onLoanTermYearsChange(Math.max(1, next || 1))}
    />
  );

  const oppRateField = (
    <NumberInputField
      id="flab-opp-rate"
      label="Chi phí cơ hội vốn r (%/năm)"
      min={0}
      max={30}
      step={0.5}
      value={opportunityRatePercent}
      onChange={(next) =>
        onOpportunityRateChange?.(Math.max(0, Math.min(30, next || 0)))
      }
    />
  );

  const loanModeField = (
    <div className="flex min-w-0 flex-col">
      <label
        htmlFor="flab-loan-mode"
        className={cn(FIELD_LABEL_CLASS, FIELD_LABEL_ROW_CLASS)}
      >
        Chế độ đánh giá vay HTLS
      </label>
      <div className="relative mt-1.5 min-w-0">
        <select
          id="flab-loan-mode"
          value={loanEvaluationMode}
          onChange={(event) =>
            onLoanEvaluationModeChange?.(
              event.target.value === "FULL_TERM" ? "FULL_TERM" : "EARLY_PAYOFF",
            )
          }
          className={cn(NUMBER_INPUT_CLASS, "mt-0 appearance-none pr-9")}
        >
          <option value="EARLY_PAYOFF">Tất toán cuối HTLS</option>
          <option value="FULL_TERM">Giữ vay hết kỳ</option>
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tlc-muted"
          aria-hidden="true"
        />
      </div>
    </div>
  );

  const maxEquityField = (
    <div className="flex min-w-0 flex-col">
      <label
        htmlFor="flab-max-equity"
        className={cn(FIELD_LABEL_CLASS, FIELD_LABEL_ROW_CLASS)}
      >
        Vốn tự có tối đa (gồm KPBT &amp; 5% sổ)
      </label>
      <VndCurrencyInput
        id="flab-max-equity"
        value={maxEquityBudget}
        allowEmpty
        min={0}
        placeholder="Không giới hạn"
        onChange={(next) =>
          onMaxEquityBudgetChange?.(next === null ? null : Math.max(0, next))
        }
        compactHint={
          maxEquityBudget !== null && maxEquityBudget > 0
            ? formatCompactVnd(maxEquityBudget)
            : null
        }
        ariaLabel="Vốn tự có tối đa (VNĐ)"
        className="mt-1.5"
      />
    </div>
  );

  const maxMonthlyField = (
    <div className="flex min-w-0 flex-col">
      <label
        htmlFor="flab-max-monthly"
        className={cn(FIELD_LABEL_CLASS, FIELD_LABEL_ROW_CLASS)}
      >
        Trả góp / tháng tối đa (VNĐ)
      </label>
      <VndCurrencyInput
        id="flab-max-monthly"
        value={maxMonthlyPaymentBudget}
        allowEmpty
        min={0}
        placeholder="Không giới hạn"
        onChange={(next) =>
          onMaxMonthlyPaymentBudgetChange?.(
            next === null ? null : Math.max(0, next),
          )
        }
        compactHint={
          maxMonthlyPaymentBudget !== null && maxMonthlyPaymentBudget > 0
            ? `${formatCompactVnd(maxMonthlyPaymentBudget)}/tháng`
            : null
        }
        ariaLabel="Trả góp / tháng tối đa (VNĐ)"
        className="mt-1.5"
      />
    </div>
  );

  if (layout === "bar" && mode === "payment") {
    return (
      <div className="min-w-0 space-y-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-6 dark:bg-tlc-canvas">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {unitSelectField && (
            <div className="min-w-0 lg:col-span-4">{unitSelectField}</div>
          )}
          <div
            className={cn(
              "min-w-0",
              unitSelectField ? "lg:col-span-4" : "lg:col-span-6",
            )}
          >
            {propertyPriceField}
          </div>
          <div
            className={cn(
              "min-w-0",
              unitSelectField ? "lg:col-span-4" : "lg:col-span-6",
            )}
          >
            {ltvField}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-tlc-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            aria-expanded={showAssumptions}
            aria-controls="flab-assumptions-panel"
            onClick={() => setShowAssumptions((prev) => !prev)}
            className={cn(
              "inline-flex w-fit shrink-0 cursor-pointer items-center gap-2 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
              showAssumptions
                ? "border-tlc-pine bg-tlc-pine-tint text-tlc-pine"
                : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
            )}
          >
            <SlidersHorizontal
              className="h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span>Tùy chỉnh giả định</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 transition-transform",
                showAssumptions && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          <p className="min-w-0 font-sans text-[12px] text-tlc-muted">
            Ân hạn {gracePeriodMonths}T · Thả nổi {floatingInterestRate}% · Kỳ
            hạn {loanTermYears} năm · r = {opportunityRatePercent.toFixed(1)}%
          </p>
        </div>

        {showAssumptions && (
          <FinancialLabPaymentAssumptionsGrid
            hasOfficialSalesPolicy={hasOfficialSalesPolicy}
            gracePeriodField={gracePeriodField}
            earlyDiscountField={earlyDiscountField}
            floatingRateField={floatingRateField}
            loanTermField={loanTermField}
            oppRateField={oppRateField}
            loanModeField={loanModeField}
            maxEquityField={maxEquityField}
            maxMonthlyField={maxMonthlyField}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 md:p-8 lg:col-span-5 dark:bg-tlc-canvas">
      <div className="flex items-center gap-2 border-b border-tlc-border pb-4">
        <Calculator className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
        <h3 className="font-heading text-xl font-medium text-tlc-ink">
          {mode === "payment"
            ? "Tham số dòng tiền thanh toán"
            : "Tham số vay & stress-test"}
        </h3>
      </div>

      {unitSelectField}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {propertyPriceField}
        {ltvField}
      </div>

      <div
        className={cn(
          "grid grid-cols-1 gap-4 sm:items-end",
          mode === "payment" ? "sm:grid-cols-2" : "sm:grid-cols-3",
        )}
      >
        {(mode === "stress" || !hasOfficialSalesPolicy) && gracePeriodField}
        {floatingRateField}
        {loanTermField}
        {mode === "payment" && !hasOfficialSalesPolicy && earlyDiscountField}
      </div>

      {mode === "stress" && (
        <FinancialLabStressTabControls
          includeRentOffset={includeRentOffset}
          onIncludeRentOffsetChange={onIncludeRentOffsetChange}
          monthlyRent={monthlyRent}
          onMonthlyRentChange={onMonthlyRentChange}
          opexPercent={opexPercent}
          onOpexPercentChange={onOpexPercentChange}
          netMonthlyRent={result.netMonthlyRent}
          fieldLabelClass={FIELD_LABEL_CLASS}
          fieldLabelRowClass={FIELD_LABEL_ROW_CLASS}
        />
      )}

      {mode === "payment" && (
        <FinancialLabPaymentSidebarControls
          fieldLabelClass={FIELD_LABEL_CLASS}
          opportunityRatePercent={opportunityRatePercent}
          evaluatedSchemes={evaluatedSchemes}
          selectedSchemeCode={selectedSchemeCode}
          selectedPaymentOption={selectedPaymentOption}
          lowestPvSchemeCode={lowestPvSchemeCode}
          recommendedFeasibleSchemeCode={recommendedFeasibleSchemeCode}
          selectedOptionClassName={SELECTED_PINE_TINT_CLASS}
          oppRateField={oppRateField}
          loanModeField={loanModeField}
          maxEquityField={maxEquityField}
          maxMonthlyField={maxMonthlyField}
          onSelectPaymentOption={onSelectPaymentOption}
          onSelectSchemeCode={onSelectSchemeCode}
        />
      )}

      <div className="pt-2">
        {leadContext?.preview ? (
          <p className="rounded-[4px] border border-tlc-border bg-tlc-surface p-3 text-center text-xs text-tlc-muted">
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
            defaultMessage={
              mode === "payment"
                ? `Tôi muốn cố vấn thẩm định chi tiết phương án "${activeSchemeLabel}" cho ${unitDescriptor}.`
                : `Tôi muốn cố vấn thẩm định kịch bản stress-test lãi suất (${floatingInterestRate.toFixed(1)}%/năm, vay ${ltvPercent}%) cho ${unitDescriptor}.`
            }
            triggerLabel="Gửi kịch bản cho cố vấn"
            triggerVariant="primary"
            triggerFit="truncate"
            triggerClassName="w-full"
          />
        )}
      </div>
    </div>
  );
}
