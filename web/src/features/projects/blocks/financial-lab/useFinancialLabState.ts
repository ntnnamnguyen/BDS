"use client";

import { useMemo, useState } from "react";

import {
  buildLegacySalesPolicyFromFinancialLab,
  calculateProjectPaymentComparison,
  comparePolicySchemes,
  formatVND,
  type ProjectPaymentOptionKey,
} from "@/features/investment/calculator";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import type {
  FinancialLabLoanEvaluationMode,
  FinancialLabMode,
  FinancialLabShareScenario,
} from "@/features/investment/share-params";
import type { LeadInterestPrimitive } from "@/features/leads/components/PrivateContactFormClient";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type { FinancialLabBlockData } from "@/features/projects/schemas";

export const PAYMENT_OPTION_LABELS: Record<ProjectPaymentOptionKey, string> = {
  htls_loan: "Vay ngân hàng có HTLS",
  installment: "Thanh toán theo tiến độ",
  early_payment: "Thanh toán sớm (chiết khấu)",
};

export const FINANCIAL_LAB_MODE_TABS: readonly {
  id: FinancialLabMode;
  label: string;
}[] = [
  { id: "payment", label: "1. Dòng tiền thanh toán" },
  { id: "stress", label: "2. Stress-test lãi suất" },
  { id: "living", label: "3. Chi phí khi ở" },
];

interface UseFinancialLabStateArgs {
  data: FinancialLabBlockData;
  units: readonly FloorPlanSelectableUnit[];
  initialUnitId?: string;
  unitSelectionNonce: number;
  leadContext?: ProjectBlockLeadContext;
  salesPolicy: ProjectSalesPolicyVersion | null;
  activePolicyVersionCode: string | null;
  initialScenario: FinancialLabShareScenario;
}

export function useFinancialLabState({
  data,
  units,
  initialUnitId,
  unitSelectionNonce,
  leadContext,
  salesPolicy,
  activePolicyVersionCode,
  initialScenario,
}: UseFinancialLabStateArgs) {
  const defaultOppRate =
    salesPolicy?.defaultParams?.defaultOpportunityRatePercent ?? 6;
  const isStalePolicyVersion = Boolean(
    salesPolicy &&
      activePolicyVersionCode &&
      salesPolicy.versionCode !== activePolicyVersionCode,
  );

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
  const [maxEquityBudget, setMaxEquityBudget] = useState<number | null>(
    typeof initialScenario.maxEquityBudget === "number" &&
      initialScenario.maxEquityBudget > 0
      ? initialScenario.maxEquityBudget
      : null,
  );
  const [maxMonthlyPaymentBudget, setMaxMonthlyPaymentBudget] = useState<
    number | null
  >(
    typeof initialScenario.maxMonthlyPaymentBudget === "number" &&
      initialScenario.maxMonthlyPaymentBudget > 0
      ? initialScenario.maxMonthlyPaymentBudget
      : null,
  );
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
    // Sync external unit selection from FloorPlanBlock without resetting URL-loaded price/rent on mount
    if (initialUnitId !== prevInitialUnitId) {
      setPrevInitialUnitId(initialUnitId);
      if ((initialUnitId ?? "") !== selectedUnitId) {
        applySelectedUnit(initialUnitId ?? "");
      }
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

  const stressLoan = useMemo(
    () =>
      activeEvaluatedScheme?.loan ??
      policyComparison.schemes.find((item) => item.loan !== null)?.loan ??
      null,
    [activeEvaluatedScheme, policyComparison.schemes],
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
    floatingInterestRate:
      stressLoan?.floatingInterestRate ?? floatingInterestRate,
    postGraceMonthlyPayment: Math.round(
      stressLoan
        ? stressLoan.postGraceBase.monthlyPayment
        : result.htlsLoan.postGraceBase.monthlyPayment,
    ),
    stressMonthlyPaymentPlus2: Math.round(
      stressLoan
        ? stressLoan.postGracePlus2.monthlyPayment
        : result.htlsLoan.postGracePlus2.monthlyPayment,
    ),
  };

  const unitDescriptor = activeUnit
    ? `${activeUnit.towerShortCode || activeUnit.towerName} · ${activeUnit.unitCode || activeUnit.unitTitle} (${activeUnit.areaNet})`
    : "Giả định tiêu chuẩn dự án";

  const activePostGracePayment = stressLoan
    ? stressLoan.postGraceBase.monthlyPayment
    : result.htlsLoan.postGraceBase.monthlyPayment;

  const scenarioSummary = `${unitDescriptor} · Phương án: ${activeEvaluatedScheme?.schemeName ?? PAYMENT_OPTION_LABELS[selectedPaymentOption]} · Giá ${formatVND(propertyPrice)} · Vốn tự có ${formatVND(Math.round(activeEvaluatedScheme?.equityRequiredUntilHandover ?? result.htlsLoan.equityRequired))} · Trả sau ân hạn ${formatVND(Math.round(activePostGracePayment))}/tháng`;

  const handleSelectSchemeCode = (code: string) => {
    setSelectedSchemeCode(code);
    if (
      code === "htls_loan" ||
      code === "installment" ||
      code === "early_payment"
    ) {
      setSelectedPaymentOption(code);
    }
  };

  return {
    isStalePolicyVersion,
    activeMode,
    setActiveMode,
    includeRentOffset,
    setIncludeRentOffset,
    selectedUnitId,
    activeUnit,
    propertyPrice,
    setPropertyPrice,
    monthlyRent,
    setMonthlyRent,
    opexPercent,
    setOpexPercent,
    ltvPercent,
    setLtvPercent,
    gracePeriodMonths,
    setGracePeriodMonths,
    floatingInterestRate,
    setFloatingInterestRate,
    loanTermYears,
    setLoanTermYears,
    earlyDiscountPercent,
    setEarlyDiscountPercent,
    selectedPaymentOption,
    setSelectedPaymentOption,
    selectedSchemeCode,
    opportunityRatePercent,
    setOpportunityRatePercent,
    maxEquityBudget,
    setMaxEquityBudget,
    maxMonthlyPaymentBudget,
    setMaxMonthlyPaymentBudget,
    loanEvaluationMode,
    setLoanEvaluationMode,
    applySelectedUnit,
    policyComparison,
    activeEvaluatedScheme,
    stressLoan,
    result,
    interestData,
    unitDescriptor,
    scenarioSummary,
    handleSelectSchemeCode,
  };
}
