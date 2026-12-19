"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import {
  calculateProjectPaymentComparison,
  formatVND,
  type ProjectPaymentOptionKey,
} from "@/features/investment/calculator";
import {
  buildFinancialLabSharePath,
  buildFinancialLabZaloSummary,
  parseFinancialLabSearchParams,
  type FinancialLabShareScenario,
} from "@/features/investment/share-params";
import type { LeadInterestPrimitive } from "@/features/leads/components/PrivateContactFormClient";
import {
  FinancialLabControlsPanel,
  PAYMENT_OPTION_LABELS,
} from "@/features/projects/blocks/financial-lab/FinancialLabControlsPanel";
import { FinancialLabResultsPanel } from "@/features/projects/blocks/financial-lab/FinancialLabResultsPanel";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type { FinancialLabBlockData } from "@/features/projects/schemas";

interface FinancialLabBlockProps {
  data: FinancialLabBlockData;
  units?: readonly FloorPlanSelectableUnit[];
  initialUnitId?: string;
  leadContext?: ProjectBlockLeadContext;
}

export function FinancialLabBlock({
  data,
  units = [],
  initialUnitId,
  leadContext,
}: FinancialLabBlockProps) {
  const pathname = usePathname();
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

  const resolvedInitialUnitId =
    initialScenario.unitId &&
    units.some((unit) => unit.id === initialScenario.unitId)
      ? initialScenario.unitId
      : "";

  const [prevInitialUnitId, setPrevInitialUnitId] = useState(initialUnitId);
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

  // Sync external unit selection from FloorPlanBlock without resetting user slider state
  if (initialUnitId !== prevInitialUnitId) {
    setPrevInitialUnitId(initialUnitId);
    applySelectedUnit(initialUnitId ?? "");
  }

  const activeUnit = useMemo(
    () => units.find((unit) => unit.id === selectedUnitId) ?? null,
    [units, selectedUnitId],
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
    selectedPaymentOption: PAYMENT_OPTION_LABELS[selectedPaymentOption],
    estimatedPrice: Math.round(propertyPrice),
    equity: Math.round(result.htlsLoan.equityRequired),
    floatingInterestRate,
    postGraceMonthlyPayment: Math.round(
      result.htlsLoan.postGraceBase.monthlyPayment,
    ),
    stressMonthlyPaymentPlus2: Math.round(
      result.htlsLoan.postGracePlus2.monthlyPayment,
    ),
  };

  const unitDescriptor = activeUnit
    ? `${activeUnit.towerShortCode || activeUnit.towerName} · ${activeUnit.unitCode || activeUnit.unitTitle} (${activeUnit.areaNet})`
    : "Giả định tiêu chuẩn dự án";

  const scenarioSummary = `${unitDescriptor} · Phương án: ${PAYMENT_OPTION_LABELS[selectedPaymentOption]} · Giá ${formatVND(propertyPrice)} · Vốn tự có vay HTLS ${formatVND(result.htlsLoan.equityRequired)} · Trả sau ân hạn ${formatVND(Math.round(result.htlsLoan.postGraceBase.monthlyPayment))}/tháng`;

  const shareBasePath = pathname || leadContext?.sourcePath || "/";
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
    ],
  );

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
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-tlc-pine">
              {data.tagline}
            </p>
          )}
          <h2
            id="financial-lab-heading"
            className="font-serif text-3xl font-light text-tlc-ink md:text-5xl"
          >
            {data.heading}
          </h2>
          <p className="font-sans text-sm leading-relaxed text-tlc-muted">
            {data.description}
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <FinancialLabControlsPanel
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
          />

          <FinancialLabResultsPanel
            result={result}
            ltvPercent={ltvPercent}
            floatingInterestRate={floatingInterestRate}
            earlyDiscountPercent={earlyDiscountPercent}
            riskNotes={data.riskNotes}
            sharePath={sharePath}
            zaloText={buildZaloText}
          />
        </div>
      </div>
    </section>
  );
}
