"use client";

import { CheckCircle2, ChevronDown, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";

import type { ProjectPaymentOptionKey } from "@/features/investment/calculator";
import type { EvaluatedPaymentScheme } from "@/features/investment/policy-engine";
import { PAYMENT_OPTION_LABELS } from "@/features/projects/blocks/financial-lab/useFinancialLabState";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

interface FinancialLabPaymentAssumptionsGridProps {
  hasOfficialSalesPolicy: boolean;
  gracePeriodField: ReactNode;
  earlyDiscountField: ReactNode;
  floatingRateField: ReactNode;
  loanTermField: ReactNode;
  oppRateField: ReactNode;
  loanModeField: ReactNode;
  maxEquityField: ReactNode;
  maxMonthlyField: ReactNode;
}

export function FinancialLabPaymentAssumptionsGrid({
  hasOfficialSalesPolicy,
  gracePeriodField,
  earlyDiscountField,
  floatingRateField,
  loanTermField,
  oppRateField,
  loanModeField,
  maxEquityField,
  maxMonthlyField,
}: FinancialLabPaymentAssumptionsGridProps) {
  return (
    <div
      id="flab-assumptions-panel"
      className={cn(
        "grid grid-cols-1 gap-4 border-t border-tlc-border pt-4 sm:grid-cols-2 sm:items-end",
        hasOfficialSalesPolicy ? "lg:grid-cols-3" : "lg:grid-cols-4",
      )}
    >
      {!hasOfficialSalesPolicy && gracePeriodField}
      {!hasOfficialSalesPolicy && earlyDiscountField}
      {floatingRateField}
      {loanTermField}
      {oppRateField}
      {loanModeField}
      {maxEquityField}
      {maxMonthlyField}
    </div>
  );
}

interface FinancialLabPaymentSidebarControlsProps {
  fieldLabelClass: string;
  opportunityRatePercent: number;
  evaluatedSchemes: readonly EvaluatedPaymentScheme[];
  selectedSchemeCode?: string;
  selectedPaymentOption: ProjectPaymentOptionKey;
  lowestPvSchemeCode?: string | null;
  recommendedFeasibleSchemeCode?: string | null;
  selectedOptionClassName: string;
  oppRateField: ReactNode;
  loanModeField: ReactNode;
  maxEquityField: ReactNode;
  maxMonthlyField: ReactNode;
  onSelectPaymentOption: (option: ProjectPaymentOptionKey) => void;
  onSelectSchemeCode?: (code: string) => void;
}

export function FinancialLabPaymentSidebarControls({
  fieldLabelClass,
  opportunityRatePercent,
  evaluatedSchemes,
  selectedSchemeCode,
  selectedPaymentOption,
  lowestPvSchemeCode,
  recommendedFeasibleSchemeCode,
  selectedOptionClassName,
  oppRateField,
  loanModeField,
  maxEquityField,
  maxMonthlyField,
  onSelectPaymentOption,
  onSelectSchemeCode,
}: FinancialLabPaymentSidebarControlsProps) {
  return (
    <>
      <details className="group rounded-[4px] border border-tlc-border bg-tlc-surface">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-tlc-ink transition-colors hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine">
          <span className="flex min-w-0 items-center gap-2">
            <SlidersHorizontal
              className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
              aria-hidden="true"
            />
            <span className="truncate">
              Tham số nâng cao (Chi phí vốn{" "}
              {opportunityRatePercent.toFixed(1)}% · Ngân sách)
            </span>
          </span>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-tlc-muted transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-4 border-t border-tlc-border px-3.5 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
            {oppRateField}
            {loanModeField}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
            {maxEquityField}
            {maxMonthlyField}
          </div>
        </div>
      </details>

      <div className="border-t border-tlc-border pt-4">
        <p className={fieldLabelClass}>Phương án muốn thẩm định sâu</p>
        <div className="mt-2.5 grid gap-2">
          {evaluatedSchemes.length > 0 && onSelectSchemeCode
            ? evaluatedSchemes.map((scheme) => {
                const isSelected = selectedSchemeCode === scheme.schemeCode;
                const isRecommended =
                  scheme.schemeCode === recommendedFeasibleSchemeCode;
                const isLowestPv = scheme.schemeCode === lowestPvSchemeCode;
                return (
                  <button
                    key={scheme.schemeCode}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectSchemeCode(scheme.schemeCode)}
                    className={cn(
                      "flex cursor-pointer flex-col gap-1 rounded-[4px] border px-3.5 py-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                      isSelected
                        ? selectedOptionClassName
                        : scheme.isEligible
                          ? "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-ink"
                          : "border-tlc-border bg-tlc-surface/60 text-tlc-muted opacity-80 hover:opacity-100",
                    )}
                  >
                    <span className="flex w-full items-center justify-between gap-2">
                      <span className="min-w-0 truncate">
                        {scheme.schemeName}
                      </span>
                      {isSelected && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5 text-[12px] font-normal">
                      {!scheme.isEligible ? (
                        <span className="whitespace-nowrap rounded-[4px] border border-tlc-border px-1.5 py-0.5 text-tlc-muted">
                          Không áp dụng
                        </span>
                      ) : !scheme.isFeasible ? (
                        <span className="whitespace-nowrap rounded-[4px] border border-tlc-warn-border bg-tlc-warn-bg px-1.5 py-0.5 text-tlc-warn">
                          Vượt ngân sách
                        </span>
                      ) : isRecommended ? (
                        <span className="whitespace-nowrap rounded-[4px] border border-tlc-safe-border bg-tlc-safe-bg px-1.5 py-0.5 text-tlc-safe">
                          Khuyến nghị phù hợp
                        </span>
                      ) : isLowestPv ? (
                        <span className="whitespace-nowrap rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-1.5 py-0.5 text-tlc-bronze">
                          Tối ưu chi phí vốn
                        </span>
                      ) : null}
                      <span className="metric-value font-mono text-tlc-muted">
                        PV {formatCompactVnd(scheme.pvCost)}
                      </span>
                    </span>
                  </button>
                );
              })
            : (["htls_loan", "installment", "early_payment"] as const).map(
                (optionKey) => {
                  const isSelected = selectedPaymentOption === optionKey;
                  return (
                    <button
                      key={optionKey}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectPaymentOption(optionKey)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-2 rounded-[4px] border px-3.5 py-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                        isSelected
                          ? selectedOptionClassName
                          : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-ink",
                      )}
                    >
                      <span className="min-w-0">
                        {PAYMENT_OPTION_LABELS[optionKey]}
                      </span>
                      {isSelected && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                },
              )}
        </div>
      </div>
    </>
  );
}
