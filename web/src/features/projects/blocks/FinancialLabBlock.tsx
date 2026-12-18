"use client";

import { useMemo, useState } from "react";

import {
  calculateProjectPaymentComparison,
  formatVND,
  type ProjectPaymentOptionKey,
} from "@/features/investment/calculator";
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
  const initialUnit =
    (initialUnitId
      ? units.find((unit) => unit.id === initialUnitId)
      : undefined) ?? null;

  const [prevInitialUnitId, setPrevInitialUnitId] = useState(initialUnitId);
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    initialUnit?.id ?? "",
  );
  const [propertyPrice, setPropertyPrice] = useState<number>(
    initialUnit?.estimatedPrice ?? data.defaultPropertyPrice,
  );
  const [monthlyRent, setMonthlyRent] = useState<number>(
    initialUnit?.estimatedRentMonthly ?? data.defaultMonthlyRent,
  );
  const [opexPercent, setOpexPercent] = useState<number>(10);
  const [ltvPercent, setLtvPercent] = useState<number>(
    data.paymentOptions.maxLtvPercent,
  );
  const [gracePeriodMonths, setGracePeriodMonths] = useState<number>(
    data.paymentOptions.gracePeriodMonths,
  );
  const [floatingInterestRate, setFloatingInterestRate] = useState<number>(
    data.paymentOptions.floatingInterestRate,
  );
  const [loanTermYears, setLoanTermYears] = useState<number>(
    data.paymentOptions.loanTermYears,
  );
  const [earlyDiscountPercent, setEarlyDiscountPercent] = useState<number>(
    data.paymentOptions.earlyDiscountPercent,
  );
  const [selectedPaymentOption, setSelectedPaymentOption] =
    useState<ProjectPaymentOptionKey>("htls_loan");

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
          />
        </div>
      </div>
    </section>
  );
}
