"use client";

import { AlertTriangle, ArrowUpRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { SplitPane } from "@/components/ui/layout-compositions";
import { ScrollRail } from "@/components/ui/layout-primitives";
import {
  buildLegacySalesPolicyFromFinancialLab,
  calculateProjectPaymentComparison,
  comparePolicySchemes,
  formatVND,
  type ProjectPaymentOptionKey,
} from "@/features/investment/calculator";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import {
  buildFinancialLabSharePath,
  buildFinancialLabZaloSummary,
  parseFinancialLabSearchParams,
  type FinancialLabLoanEvaluationMode,
  type FinancialLabMode,
  type FinancialLabShareScenario,
} from "@/features/investment/share-params";
import type { LeadInterestPrimitive } from "@/features/leads/components/PrivateContactFormClient";
import {
  FinancialLabControlsPanel,
  PAYMENT_OPTION_LABELS,
} from "@/features/projects/blocks/financial-lab/FinancialLabControlsPanel";
import { FinancialLabLivingPlaceholder } from "@/features/projects/blocks/financial-lab/FinancialLabLivingPlaceholder";
import { FinancialLabResultsPanel } from "@/features/projects/blocks/financial-lab/FinancialLabResultsPanel";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type { FinancialLabBlockData } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

const FINANCIAL_LAB_MODE_TABS: readonly {
  id: FinancialLabMode;
  label: string;
}[] = [
  { id: "payment", label: "1. Dòng tiền thanh toán" },
  { id: "stress", label: "2. Stress-test lãi suất" },
  { id: "living", label: "3. Chi phí khi ở" },
];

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

  const defaultOppRate =
    salesPolicy?.defaultParams?.defaultOpportunityRatePercent ?? 6;
  const isStalePolicyVersion = Boolean(
    salesPolicy &&
      activePolicyVersionCode &&
      salesPolicy.versionCode !== activePolicyVersionCode,
  );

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

  const resolvedInitialUnitId =
    initialScenario.unitId &&
    units.some((unit) => unit.id === initialScenario.unitId)
      ? initialScenario.unitId
      : "";

  const [prevInitialUnitId, setPrevInitialUnitId] = useState(initialUnitId);
  const [prevUnitSelectionNonce, setPrevUnitSelectionNonce] =
    useState(unitSelectionNonce);
  const [prevUrlLabMode, setPrevUrlLabMode] = useState(initialScenario.labMode);
  const [activeMode, setActiveMode] = useState<FinancialLabMode>(
    initialScenario.labMode ?? "payment",
  );
  const [includeRentOffset, setIncludeRentOffset] = useState<boolean>(false);
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    resolvedInitialUnitId,
  );
  const [propertyPrice, setPropertyPrice] = useState<number>(
    initialScenario.propertyPrice,
  );
  const [monthlyRent, setMonthlyRent] = useState<number>(
    initialScenario.monthlyRent,
  );
  const [opexPercent, setOpexPercent] = useState<number>(
    initialScenario.operatingCostPercent,
  );
  const [ltvPercent, setLtvPercent] = useState<number>(
    initialScenario.ltvPercent,
  );
  const [gracePeriodMonths, setGracePeriodMonths] = useState<number>(
    initialScenario.gracePeriodMonths,
  );
  const [floatingInterestRate, setFloatingInterestRate] = useState<number>(
    initialScenario.floatingInterestRate,
  );
  const [loanTermYears, setLoanTermYears] = useState<number>(
    initialScenario.loanTermYears,
  );
  const [earlyDiscountPercent, setEarlyDiscountPercent] = useState<number>(
    initialScenario.earlyDiscountPercent,
  );
  const [selectedPaymentOption, setSelectedPaymentOption] =
    useState<ProjectPaymentOptionKey>(initialScenario.selectedOption);
  const [selectedSchemeCode, setSelectedSchemeCode] = useState<string>(
    initialScenario.schemeCode ??
      salesPolicy?.schemes[0]?.code ??
      "htls_loan",
  );
  const [opportunityRatePercent, setOpportunityRatePercent] = useState<number>(
    initialScenario.opportunityRatePercent ?? defaultOppRate,
  );
  const [maxEquityBudget, setMaxEquityBudget] = useState<number | null>(null);
  const [maxMonthlyPaymentBudget, setMaxMonthlyPaymentBudget] = useState<
    number | null
  >(null);
  const [loanEvaluationMode, setLoanEvaluationMode] =
    useState<FinancialLabLoanEvaluationMode>(
      initialScenario.loanEvaluationMode ?? "EARLY_PAYOFF",
    );

  const applySelectedUnit = (nextUnitId: string) => {
    setSelectedUnitId(nextUnitId);
    if (!nextUnitId) {
      setPropertyPrice(data.defaultPropertyPrice);
      setMonthlyRent(data.defaultMonthlyRent);
      return;
    }
    const found = units.find((unit) => unit.id === nextUnitId);
    if (found) {
      setPropertyPrice(
        typeof found.estimatedPrice === "number"
          ? found.estimatedPrice
          : data.defaultPropertyPrice,
      );
      setMonthlyRent(
        typeof found.estimatedRentMonthly === "number"
          ? found.estimatedRentMonthly
          : data.defaultMonthlyRent,
      );
    }
  };

  // Re-sync mode and unit whenever FloorPlanBlock / event triggers a jump to Financial Lab
  if (unitSelectionNonce !== prevUnitSelectionNonce) {
    setPrevUnitSelectionNonce(unitSelectionNonce);
    setPrevInitialUnitId(initialUnitId);
    setPrevUrlLabMode(initialScenario.labMode);
    setActiveMode("payment");
    applySelectedUnit(initialUnitId ?? "");
  } else {
    // Sync external unit selection from FloorPlanBlock without resetting user slider state
    if (initialUnitId !== prevInitialUnitId) {
      setPrevInitialUnitId(initialUnitId);
      applySelectedUnit(initialUnitId ?? "");
    }

    // Sync URL flTab changes without resetting user state inside an effect
    if (initialScenario.labMode !== prevUrlLabMode) {
      setPrevUrlLabMode(initialScenario.labMode);
      setActiveMode(initialScenario.labMode ?? "payment");
    }
  }

  const resolvedPolicy = useMemo<ProjectSalesPolicyVersion>(
    () =>
      salesPolicy ??
      buildLegacySalesPolicyFromFinancialLab(data, {
        earlyDiscountPercent,
        gracePeriodMonths,
        maxLtvPercent: ltvPercent,
        floatingInterestRate,
        loanTermYears,
      }),
    [
      salesPolicy,
      data,
      earlyDiscountPercent,
      gracePeriodMonths,
      ltvPercent,
      floatingInterestRate,
      loanTermYears,
    ],
  );

  const activeUnit = useMemo(
    () => units.find((unit) => unit.id === selectedUnitId) ?? null,
    [units, selectedUnitId],
  );

  const syncedSchemes = useMemo(
    () =>
      resolvedPolicy.schemes.map((scheme) => {
        if (!scheme.loanConfig) return scheme;
        return {
          ...scheme,
          loanConfig: {
            ...scheme.loanConfig,
            floatingInterestRate,
            loanTermYears,
          },
        };
      }),
    [resolvedPolicy.schemes, floatingInterestRate, loanTermYears],
  );

  const policyComparison = useMemo(
    () =>
      comparePolicySchemes({
        schemes: syncedSchemes,
        listedPriceWithVat: propertyPrice,
        referenceDate: resolvedPolicy.defaultParams?.defaultReferenceDate ?? null,
        unitType: activeUnit?.unitType ?? null,
        opportunityRatePercent,
        selectedLtvPercent: ltvPercent,
        monthlyRent,
        opexPercent,
        maxEquityBudget,
        maxMonthlyPaymentBudget,
        loanEvaluationMode,
      }),
    [
      syncedSchemes,
      resolvedPolicy.defaultParams?.defaultReferenceDate,
      propertyPrice,
      activeUnit?.unitType,
      opportunityRatePercent,
      ltvPercent,
      monthlyRent,
      opexPercent,
      maxEquityBudget,
      maxMonthlyPaymentBudget,
      loanEvaluationMode,
    ],
  );

  const activeEvaluatedScheme = useMemo(
    () =>
      policyComparison.schemes.find(
        (item) => item.schemeCode === selectedSchemeCode,
      ) ??
      policyComparison.schemes[0] ??
      null,
    [policyComparison.schemes, selectedSchemeCode],
  );

  const result = useMemo(
    () =>
      calculateProjectPaymentComparison({
        propertyPrice,
        monthlyRent,
        opexPercent,
        earlyDiscountPercent,
        gracePeriodMonths,
        ltvPercent,
        promoInterestRate: data.paymentOptions.promoInterestRate,
        floatingInterestRate,
        loanTermYears,
        installmentMilestones: data.paymentOptions.installmentMilestones,
      }),
    [
      propertyPrice,
      monthlyRent,
      opexPercent,
      earlyDiscountPercent,
      gracePeriodMonths,
      ltvPercent,
      data.paymentOptions.promoInterestRate,
      data.paymentOptions.installmentMilestones,
      floatingInterestRate,
      loanTermYears,
    ],
  );

  const interestData: Record<string, LeadInterestPrimitive> = {
    kind: "project_unit_financial_scenario",
    projectId: leadContext?.projectId ?? null,
    zoneName: activeUnit?.zoneName ?? null,
    towerName: activeUnit?.towerName ?? null,
    unitCode: activeUnit?.unitCode ?? null,
    unitTitle: activeUnit?.unitTitle ?? null,
    areaNet: activeUnit?.areaNet ?? null,
    selectedPaymentOption:
      activeEvaluatedScheme?.schemeName ??
      PAYMENT_OPTION_LABELS[selectedPaymentOption],
    policyVersionCode: salesPolicy?.versionCode ?? null,
    estimatedPrice: Math.round(propertyPrice),
    equity: Math.round(
      activeEvaluatedScheme?.equityRequiredUntilHandover ??
        result.htlsLoan.equityRequired,
    ),
    floatingInterestRate,
    postGraceMonthlyPayment: Math.round(
      activeEvaluatedScheme
        ? (activeEvaluatedScheme.loan?.postGraceBase.monthlyPayment ?? 0)
        : result.htlsLoan.postGraceBase.monthlyPayment,
    ),
    stressMonthlyPaymentPlus2: Math.round(
      activeEvaluatedScheme
        ? (activeEvaluatedScheme.loan?.postGracePlus2.monthlyPayment ?? 0)
        : result.htlsLoan.postGracePlus2.monthlyPayment,
    ),
  };

  const unitDescriptor = activeUnit
    ? `${activeUnit.towerShortCode || activeUnit.towerName} · ${activeUnit.unitCode || activeUnit.unitTitle} (${activeUnit.areaNet})`
    : "Giả định tiêu chuẩn dự án";

  const activePostGracePayment = activeEvaluatedScheme
    ? (activeEvaluatedScheme.loan?.postGraceBase.monthlyPayment ?? 0)
    : result.htlsLoan.postGraceBase.monthlyPayment;

  const scenarioSummary = `${unitDescriptor} · Phương án: ${activeEvaluatedScheme?.schemeName ?? PAYMENT_OPTION_LABELS[selectedPaymentOption]} · Giá ${formatVND(propertyPrice)} · Vốn tự có ${formatVND(Math.round(activeEvaluatedScheme?.equityRequiredUntilHandover ?? result.htlsLoan.equityRequired))} · Trả sau ân hạn ${formatVND(Math.round(activePostGracePayment))}/tháng`;

  const shareBasePath = pathname || leadContext?.sourcePath || "/";
  const salesPolicyVersionCode = salesPolicy?.versionCode ?? null;
  const activeSchemeCode = activeEvaluatedScheme?.schemeCode ?? null;
  const sharePath = useMemo(
    () =>
      buildFinancialLabSharePath(shareBasePath, {
        propertyPrice,
        monthlyRent,
        ltvPercent,
        gracePeriodMonths,
        floatingInterestRate,
        loanTermYears,
        earlyDiscountPercent,
        operatingCostPercent: opexPercent,
        selectedOption: selectedPaymentOption,
        ...(selectedUnitId ? { unitId: selectedUnitId } : {}),
        ...(salesPolicyVersionCode
          ? { policyVersion: salesPolicyVersionCode }
          : {}),
        ...(activeSchemeCode ? { schemeCode: activeSchemeCode } : {}),
        opportunityRatePercent,
        loanEvaluationMode,
        labMode: activeMode,
      }),
    [
      shareBasePath,
      propertyPrice,
      monthlyRent,
      ltvPercent,
      gracePeriodMonths,
      floatingInterestRate,
      loanTermYears,
      earlyDiscountPercent,
      opexPercent,
      selectedPaymentOption,
      selectedUnitId,
      salesPolicyVersionCode,
      activeSchemeCode,
      opportunityRatePercent,
      loanEvaluationMode,
      activeMode,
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
      unitLabel: activeUnit ? unitDescriptor : undefined,
      propertyPrice,
      ltvPercent,
      gracePeriodMonths,
      floatingInterestRate,
      loanTermYears,
      postGraceMonthlyPayment: result.htlsLoan.postGraceBase.monthlyPayment,
      stress2MonthlyNet: result.htlsLoan.postGracePlus2.netMonthlyCashflow,
      stress2MonthlyPayment: result.htlsLoan.postGracePlus2.monthlyPayment,
      includeRentOffset: activeMode !== "stress" || includeRentOffset,
      shareUrl: absoluteUrl,
    });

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

        {isStalePolicyVersion && salesPolicy && activePolicyVersionCode && (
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
            const isSelected = activeMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveMode(tab.id)}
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

        {activeMode === "living" ? (
          <div className="mt-8">
            <FinancialLabLivingPlaceholder
              projectName={leadContext?.projectName}
              unitLabel={activeUnit ? unitDescriptor : undefined}
              onSwitchMode={setActiveMode}
            />
          </div>
        ) : activeMode === "payment" ? (
          <div className="mt-8 space-y-6">
            <FinancialLabControlsPanel
              layout="bar"
              hasOfficialSalesPolicy={Boolean(salesPolicy)}
              mode={activeMode}
              includeRentOffset={includeRentOffset}
              onIncludeRentOffsetChange={setIncludeRentOffset}
              data={data}
              units={units}
              selectedUnitId={selectedUnitId}
              activeUnit={activeUnit}
              propertyPrice={propertyPrice}
              monthlyRent={monthlyRent}
              opexPercent={opexPercent}
              ltvPercent={ltvPercent}
              gracePeriodMonths={gracePeriodMonths}
              floatingInterestRate={floatingInterestRate}
              loanTermYears={loanTermYears}
              earlyDiscountPercent={earlyDiscountPercent}
              selectedPaymentOption={selectedPaymentOption}
              evaluatedSchemes={policyComparison.schemes}
              selectedSchemeCode={
                activeEvaluatedScheme?.schemeCode ?? selectedSchemeCode
              }
              lowestPvSchemeCode={policyComparison.lowestPvSchemeCode}
              recommendedFeasibleSchemeCode={
                policyComparison.recommendedFeasibleSchemeCode
              }
              opportunityRatePercent={opportunityRatePercent}
              maxEquityBudget={maxEquityBudget}
              maxMonthlyPaymentBudget={maxMonthlyPaymentBudget}
              loanEvaluationMode={loanEvaluationMode}
              result={result}
              leadContext={leadContext}
              interestData={interestData}
              scenarioSummary={scenarioSummary}
              unitDescriptor={unitDescriptor}
              onUnitChange={applySelectedUnit}
              onPropertyPriceChange={setPropertyPrice}
              onMonthlyRentChange={setMonthlyRent}
              onLtvPercentChange={setLtvPercent}
              onGracePeriodChange={setGracePeriodMonths}
              onFloatingInterestRateChange={setFloatingInterestRate}
              onLoanTermYearsChange={setLoanTermYears}
              onEarlyDiscountPercentChange={setEarlyDiscountPercent}
              onOpexPercentChange={setOpexPercent}
              onSelectPaymentOption={setSelectedPaymentOption}
              onSelectSchemeCode={(code) => {
                setSelectedSchemeCode(code);
                if (
                  code === "htls_loan" ||
                  code === "installment" ||
                  code === "early_payment"
                ) {
                  setSelectedPaymentOption(code);
                }
              }}
              onOpportunityRateChange={setOpportunityRatePercent}
              onMaxEquityBudgetChange={setMaxEquityBudget}
              onMaxMonthlyPaymentBudgetChange={setMaxMonthlyPaymentBudget}
              onLoanEvaluationModeChange={setLoanEvaluationMode}
            />
            <FinancialLabResultsPanel
              mode={activeMode}
              includeRentOffset={includeRentOffset}
              onSwitchMode={setActiveMode}
              result={result}
              comparison={policyComparison}
              activeScheme={activeEvaluatedScheme}
              policyVersionCode={salesPolicy?.versionCode ?? null}
              projectName={leadContext?.projectName}
              unitLabel={activeUnit ? unitDescriptor : undefined}
              floatingInterestRate={floatingInterestRate}
              riskNotes={data.riskNotes}
              sharePath={sharePath}
              zaloText={buildZaloText}
              leadContext={leadContext}
              interestData={interestData}
              scenarioSummary={scenarioSummary}
              unitDescriptor={unitDescriptor}
              onSelectSchemeCode={(code) => {
                setSelectedSchemeCode(code);
                if (
                  code === "htls_loan" ||
                  code === "installment" ||
                  code === "early_payment"
                ) {
                  setSelectedPaymentOption(code);
                }
              }}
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
                hasOfficialSalesPolicy={Boolean(salesPolicy)}
                mode={activeMode}
                includeRentOffset={includeRentOffset}
                onIncludeRentOffsetChange={setIncludeRentOffset}
                data={data}
                units={units}
                selectedUnitId={selectedUnitId}
                activeUnit={activeUnit}
                propertyPrice={propertyPrice}
                monthlyRent={monthlyRent}
                opexPercent={opexPercent}
                ltvPercent={ltvPercent}
                gracePeriodMonths={gracePeriodMonths}
                floatingInterestRate={floatingInterestRate}
                loanTermYears={loanTermYears}
                earlyDiscountPercent={earlyDiscountPercent}
                selectedPaymentOption={selectedPaymentOption}
                evaluatedSchemes={policyComparison.schemes}
                selectedSchemeCode={
                  activeEvaluatedScheme?.schemeCode ?? selectedSchemeCode
                }
                lowestPvSchemeCode={policyComparison.lowestPvSchemeCode}
                recommendedFeasibleSchemeCode={
                  policyComparison.recommendedFeasibleSchemeCode
                }
                opportunityRatePercent={opportunityRatePercent}
                maxEquityBudget={maxEquityBudget}
                maxMonthlyPaymentBudget={maxMonthlyPaymentBudget}
                loanEvaluationMode={loanEvaluationMode}
                result={result}
                leadContext={leadContext}
                interestData={interestData}
                scenarioSummary={scenarioSummary}
                unitDescriptor={unitDescriptor}
                onUnitChange={applySelectedUnit}
                onPropertyPriceChange={setPropertyPrice}
                onMonthlyRentChange={setMonthlyRent}
                onLtvPercentChange={setLtvPercent}
                onGracePeriodChange={setGracePeriodMonths}
                onFloatingInterestRateChange={setFloatingInterestRate}
                onLoanTermYearsChange={setLoanTermYears}
                onEarlyDiscountPercentChange={setEarlyDiscountPercent}
                onOpexPercentChange={setOpexPercent}
                onSelectPaymentOption={setSelectedPaymentOption}
                onSelectSchemeCode={(code) => {
                  setSelectedSchemeCode(code);
                  if (
                    code === "htls_loan" ||
                    code === "installment" ||
                    code === "early_payment"
                  ) {
                    setSelectedPaymentOption(code);
                  }
                }}
                onOpportunityRateChange={setOpportunityRatePercent}
                onMaxEquityBudgetChange={setMaxEquityBudget}
                onMaxMonthlyPaymentBudgetChange={setMaxMonthlyPaymentBudget}
                onLoanEvaluationModeChange={setLoanEvaluationMode}
              />
            }
            secondary={
              <FinancialLabResultsPanel
                mode={activeMode}
                includeRentOffset={includeRentOffset}
                onSwitchMode={setActiveMode}
                result={result}
                comparison={policyComparison}
                activeScheme={activeEvaluatedScheme}
                policyVersionCode={salesPolicy?.versionCode ?? null}
                projectName={leadContext?.projectName}
                unitLabel={activeUnit ? unitDescriptor : undefined}
                floatingInterestRate={floatingInterestRate}
                riskNotes={data.riskNotes}
                sharePath={sharePath}
                zaloText={buildZaloText}
                leadContext={leadContext}
                interestData={interestData}
                scenarioSummary={scenarioSummary}
                unitDescriptor={unitDescriptor}
                onSelectSchemeCode={(code) => {
                  setSelectedSchemeCode(code);
                  if (
                    code === "htls_loan" ||
                    code === "installment" ||
                    code === "early_payment"
                  ) {
                    setSelectedPaymentOption(code);
                  }
                }}
              />
            }
          />
        )}
      </div>
    </section>
  );
}
