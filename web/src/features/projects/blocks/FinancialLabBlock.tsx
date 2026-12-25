"use client";

import { AlertTriangle, ArrowUpRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { SplitPane } from "@/components/ui/layout-compositions";
import { ScrollRail } from "@/components/ui/layout-primitives";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import {
  buildFinancialLabSharePath,
  buildFinancialLabZaloSummary,
  parseFinancialLabSearchParams,
  type FinancialLabShareScenario,
} from "@/features/investment/share-params";
import { FinancialLabControlsPanel } from "@/features/projects/blocks/financial-lab/FinancialLabControlsPanel";
import { FinancialLabLivingPanel } from "@/features/projects/blocks/financial-lab/FinancialLabLivingPanel";
import { FinancialLabResultsPanel } from "@/features/projects/blocks/financial-lab/FinancialLabResultsPanel";
import {
  FINANCIAL_LAB_MODE_TABS,
  useFinancialLabState,
} from "@/features/projects/blocks/financial-lab/useFinancialLabState";
import { parseAreaSqmValue } from "@/features/projects/compare-format";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type { FinancialLabBlockData } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface FinancialLabBlockProps {
  data: FinancialLabBlockData;
  units?: readonly FloorPlanSelectableUnit[];
  initialUnitId?: string;
  unitSelectionNonce?: number;
  leadContext?: ProjectBlockLeadContext;
  salesPolicy?: ProjectSalesPolicyVersion | null;
  activePolicyVersionCode?: string | null;
}

export function FinancialLabBlock({
  data,
  units = [],
  initialUnitId,
  unitSelectionNonce = 0,
  leadContext,
  salesPolicy = null,
  activePolicyVersionCode = null,
}: FinancialLabBlockProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialScenario = useMemo<FinancialLabShareScenario>(() => {
    const urlParams = new URLSearchParams(searchParams?.toString() ?? "");
    const candidateUnitId = initialUnitId || urlParams.get("unitId") || "";
    const matchedUnit =
      (candidateUnitId
        ? units.find((unit) => unit.id === candidateUnitId)
        : undefined) ?? null;

    const defaults: FinancialLabShareScenario = {
      propertyPrice: matchedUnit?.estimatedPrice ?? data.defaultPropertyPrice,
      monthlyRent: matchedUnit?.estimatedRentMonthly ?? data.defaultMonthlyRent,
      ltvPercent: data.paymentOptions.maxLtvPercent,
      gracePeriodMonths: data.paymentOptions.gracePeriodMonths,
      floatingInterestRate: data.paymentOptions.floatingInterestRate,
      loanTermYears: data.paymentOptions.loanTermYears,
      earlyDiscountPercent: data.paymentOptions.earlyDiscountPercent,
      operatingCostPercent: 10,
      selectedOption: "htls_loan",
      ...(matchedUnit ? { unitId: matchedUnit.id } : {}),
    };

    return parseFinancialLabSearchParams(urlParams, defaults);
  }, [data, initialUnitId, searchParams, units]);

  const state = useFinancialLabState({
    data,
    units,
    initialUnitId,
    unitSelectionNonce,
    leadContext,
    salesPolicy,
    activePolicyVersionCode,
    initialScenario,
  });

  const shareBasePath = pathname || leadContext?.sourcePath || "/";
  const salesPolicyVersionCode = salesPolicy?.versionCode ?? null;
  const activeSchemeCode = state.activeEvaluatedScheme?.schemeCode ?? null;
  const sharePath = useMemo(
    () =>
      buildFinancialLabSharePath(shareBasePath, {
        propertyPrice: state.propertyPrice,
        monthlyRent: state.monthlyRent,
        ltvPercent: state.ltvPercent,
        gracePeriodMonths: state.gracePeriodMonths,
        floatingInterestRate: state.floatingInterestRate,
        loanTermYears: state.loanTermYears,
        earlyDiscountPercent: state.earlyDiscountPercent,
        operatingCostPercent: state.opexPercent,
        selectedOption: state.selectedPaymentOption,
        ...(state.selectedUnitId ? { unitId: state.selectedUnitId } : {}),
        ...(salesPolicyVersionCode
          ? { policyVersion: salesPolicyVersionCode }
          : {}),
        ...(activeSchemeCode ? { schemeCode: activeSchemeCode } : {}),
        opportunityRatePercent: state.opportunityRatePercent,
        loanEvaluationMode: state.loanEvaluationMode,
        labMode: state.activeMode,
        ...(state.maxEquityBudget !== null && state.maxEquityBudget > 0
          ? { maxEquityBudget: state.maxEquityBudget }
          : {}),
        ...(state.maxMonthlyPaymentBudget !== null &&
        state.maxMonthlyPaymentBudget > 0
          ? { maxMonthlyPaymentBudget: state.maxMonthlyPaymentBudget }
          : {}),
      }),
    [
      shareBasePath,
      state.propertyPrice,
      state.monthlyRent,
      state.ltvPercent,
      state.gracePeriodMonths,
      state.floatingInterestRate,
      state.loanTermYears,
      state.earlyDiscountPercent,
      state.opexPercent,
      state.selectedPaymentOption,
      state.selectedUnitId,
      salesPolicyVersionCode,
      activeSchemeCode,
      state.opportunityRatePercent,
      state.loanEvaluationMode,
      state.activeMode,
      state.maxEquityBudget,
      state.maxMonthlyPaymentBudget,
    ],
  );

  const handleSwitchToLatestPolicy = () => {
    const nextParams = new URLSearchParams(searchParams?.toString() ?? "");
    nextParams.delete("pv");
    const query = nextParams.toString();
    router.replace(query ? `${shareBasePath}?${query}` : shareBasePath, {
      scroll: false,
    });
  };

  const buildZaloText = (absoluteUrl: string) =>
    buildFinancialLabZaloSummary({
      projectName: leadContext?.projectName,
      unitLabel: state.activeUnit ? state.unitDescriptor : undefined,
      propertyPrice: state.stressLoan
        ? state.stressLoan.totalLoanAmount + state.stressLoan.equityRequired
        : state.propertyPrice,
      ltvPercent: state.stressLoan
        ? state.stressLoan.selectedLtvPercent
        : state.ltvPercent,
      gracePeriodMonths: state.stressLoan
        ? (state.stressLoan.principalGraceMonths ??
          state.stressLoan.htlsMonths)
        : state.gracePeriodMonths,
      floatingInterestRate: state.stressLoan
        ? state.stressLoan.floatingInterestRate
        : state.floatingInterestRate,
      loanTermYears: state.stressLoan
        ? state.stressLoan.loanTermYears
        : state.loanTermYears,
      postGraceMonthlyPayment: state.stressLoan
        ? state.stressLoan.postGraceBase.monthlyPayment
        : state.result.htlsLoan.postGraceBase.monthlyPayment,
      stress2MonthlyNet: state.stressLoan
        ? state.stressLoan.postGracePlus2.netMonthlyCashflow
        : state.result.htlsLoan.postGracePlus2.netMonthlyCashflow,
      stress2MonthlyPayment: state.stressLoan
        ? state.stressLoan.postGracePlus2.monthlyPayment
        : state.result.htlsLoan.postGracePlus2.monthlyPayment,
      includeRentOffset:
        state.activeMode !== "stress" || state.includeRentOffset,
      shareUrl: absoluteUrl,
    });

  const sharedControlsProps = {
    hasOfficialSalesPolicy: Boolean(salesPolicy),
    includeRentOffset: state.includeRentOffset,
    onIncludeRentOffsetChange: state.setIncludeRentOffset,
    data,
    units,
    selectedUnitId: state.selectedUnitId,
    activeUnit: state.activeUnit,
    propertyPrice: state.propertyPrice,
    monthlyRent: state.monthlyRent,
    opexPercent: state.opexPercent,
    ltvPercent: state.ltvPercent,
    gracePeriodMonths: state.gracePeriodMonths,
    floatingInterestRate: state.floatingInterestRate,
    loanTermYears: state.loanTermYears,
    earlyDiscountPercent: state.earlyDiscountPercent,
    selectedPaymentOption: state.selectedPaymentOption,
    evaluatedSchemes: state.policyComparison.schemes,
    selectedSchemeCode:
      state.activeEvaluatedScheme?.schemeCode ?? state.selectedSchemeCode,
    lowestPvSchemeCode: state.policyComparison.lowestPvSchemeCode,
    recommendedFeasibleSchemeCode:
      state.policyComparison.recommendedFeasibleSchemeCode,
    opportunityRatePercent: state.opportunityRatePercent,
    maxEquityBudget: state.maxEquityBudget,
    maxMonthlyPaymentBudget: state.maxMonthlyPaymentBudget,
    loanEvaluationMode: state.loanEvaluationMode,
    result: state.result,
    leadContext,
    interestData: state.interestData,
    scenarioSummary: state.scenarioSummary,
    unitDescriptor: state.unitDescriptor,
    onUnitChange: state.applySelectedUnit,
    onPropertyPriceChange: state.setPropertyPrice,
    onMonthlyRentChange: state.setMonthlyRent,
    onLtvPercentChange: state.setLtvPercent,
    onGracePeriodChange: state.setGracePeriodMonths,
    onFloatingInterestRateChange: state.setFloatingInterestRate,
    onLoanTermYearsChange: state.setLoanTermYears,
    onEarlyDiscountPercentChange: state.setEarlyDiscountPercent,
    onOpexPercentChange: state.setOpexPercent,
    onSelectPaymentOption: state.setSelectedPaymentOption,
    onSelectSchemeCode: state.handleSelectSchemeCode,
    onOpportunityRateChange: state.setOpportunityRatePercent,
    onMaxEquityBudgetChange: state.setMaxEquityBudget,
    onMaxMonthlyPaymentBudgetChange: state.setMaxMonthlyPaymentBudget,
    onLoanEvaluationModeChange: state.setLoanEvaluationMode,
  };

  const sharedResultsProps = {
    includeRentOffset: state.includeRentOffset,
    onSwitchMode: state.setActiveMode,
    result: state.result,
    comparison: state.policyComparison,
    activeScheme: state.activeEvaluatedScheme,
    policyVersionCode: salesPolicy?.versionCode ?? null,
    hasOfficialSalesPolicy: Boolean(salesPolicy),
    requestedLtvPercent: state.ltvPercent,
    projectName: leadContext?.projectName,
    unitLabel: state.activeUnit ? state.unitDescriptor : undefined,
    floatingInterestRate: state.floatingInterestRate,
    riskNotes: data.riskNotes,
    sharePath,
    zaloText: buildZaloText,
    leadContext,
    interestData: state.interestData,
    scenarioSummary: state.scenarioSummary,
    unitDescriptor: state.unitDescriptor,
    onSelectSchemeCode: state.handleSelectSchemeCode,
  };

  const livingPropertyPrice =
    state.activeEvaluatedScheme?.pricing.effectivePriceWithVat ??
    state.propertyPrice;
  const livingAreaSqm = parseAreaSqmValue(state.activeUnit?.areaNet) ?? 75;
  const livingEquityUntilHandover =
    state.activeEvaluatedScheme?.equityRequiredUntilHandover ??
    state.result.htlsLoan.equityRequired;
  const livingKpbtAmount =
    state.activeEvaluatedScheme?.pricing.kpbtAmount ??
    Math.round((livingPropertyPrice / 1.1) * 0.02);
  const livingPostGraceMonthlyPayment = state.activeEvaluatedScheme
    ? (state.activeEvaluatedScheme.loan?.postGraceBase.monthlyPayment ?? 0)
    : state.result.htlsLoan.postGraceBase.monthlyPayment;

  return (
    <section
      aria-labelledby="financial-lab-heading"
      className="border-t border-tlc-border bg-tlc-surface py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="max-w-3xl space-y-3">
          {data.tagline && (
            <p className="font-sans text-xs font-medium text-tlc-pine">
              {data.tagline}
            </p>
          )}
          <h2
            id="financial-lab-heading"
            className="font-heading text-3xl font-normal text-tlc-ink md:text-5xl"
          >
            {data.heading}
          </h2>
          <p className="font-sans text-sm leading-relaxed text-tlc-body">
            {data.description}
          </p>
        </div>

        {state.isStalePolicyVersion &&
          salesPolicy &&
          activePolicyVersionCode && (
            <div className="mt-6 flex flex-col gap-3 rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-4 py-3 text-xs text-tlc-ink sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-tlc-bronze sm:mt-0"
                  aria-hidden="true"
                />
                <p className="min-w-0 leading-relaxed">
                  Đang xem CSBH phiên bản{" "}
                  <span className="font-semibold text-tlc-bronze">
                    {salesPolicy.versionCode}
                  </span>{" "}
                  — CĐT đã cập nhật{" "}
                  <span className="font-semibold text-tlc-pine">
                    {activePolicyVersionCode}
                  </span>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={handleSwitchToLatestPolicy}
                className="inline-flex w-fit shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] bg-tlc-pine px-3 py-1.5 text-xs font-medium text-tlc-pine-on transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
              >
                Chuyển sang CSBH mới nhất
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

        <ScrollRail
          wrapFrom="md"
          fadeBgClassName="from-tlc-surface"
          role="tablist"
          aria-label="Chế độ tính toán tài chính"
          className="mt-8 border-b border-tlc-border"
          railClassName="gap-5 pb-0 sm:gap-7"
        >
          {FINANCIAL_LAB_MODE_TABS.map((tab) => {
            const isSelected = state.activeMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => state.setActiveMode(tab.id)}
                className={cn(
                  "cursor-pointer rounded-none border-b-2 px-0.5 py-3 font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-tlc-pine",
                  isSelected
                    ? "border-tlc-pine font-semibold text-tlc-ink"
                    : "border-transparent font-medium text-tlc-muted hover:border-tlc-border-strong hover:text-tlc-ink",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </ScrollRail>

        {state.activeMode === "living" ? (
          <div className="mt-8">
            <FinancialLabLivingPanel
              propertyPrice={livingPropertyPrice}
              areaSqm={livingAreaSqm}
              equityUntilHandover={livingEquityUntilHandover}
              kpbtAmount={livingKpbtAmount}
              equityIncludesKpbt={Boolean(state.activeEvaluatedScheme)}
              postGraceMonthlyPayment={livingPostGraceMonthlyPayment}
              projectName={leadContext?.projectName}
              unitLabel={state.activeUnit ? state.unitDescriptor : undefined}
              schemeName={state.activeEvaluatedScheme?.schemeName}
              onSwitchMode={state.setActiveMode}
            />
          </div>
        ) : state.activeMode === "payment" ? (
          <div className="mt-8 space-y-6">
            <FinancialLabControlsPanel
              layout="bar"
              mode={state.activeMode}
              {...sharedControlsProps}
            />
            <FinancialLabResultsPanel
              mode={state.activeMode}
              {...sharedResultsProps}
            />
          </div>
        ) : (
          <SplitPane
            ratio="5-7"
            splitAt="lg"
            gap="lg"
            className="mt-8"
            primary={
              <FinancialLabControlsPanel
                layout="sidebar"
                mode={state.activeMode}
                {...sharedControlsProps}
              />
            }
            secondary={
              <FinancialLabResultsPanel
                mode={state.activeMode}
                {...sharedResultsProps}
              />
            }
          />
        )}
      </div>
    </section>
  );
}
