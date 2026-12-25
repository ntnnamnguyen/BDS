import {
  calculateMonthlyAmortizingPayment,
  calculateRemainingLoanBalance,
  clampFinite,
} from "@/features/investment/amortization";
import type { StressTestScenarioResult } from "@/features/investment/payment-comparison";
import type {
  ContractSigningMilestoneSource,
  DiscountBase,
  DiscountKind,
  KpbtBase,
  PaymentInstallment,
  PaymentScheme,
  PaymentSchemeCategory,
  ProjectSalesPolicyVersion,
} from "@/features/investment/policy-schema";
import { projectSalesPolicyVersionSchema } from "@/features/investment/policy-schema";
import { isUnitTypeMatchingApplicable } from "@/features/investment/unit-type-match";
import type { FinancialLabBlockData } from "@/features/projects/schemas";

export type { ContractSigningMilestoneSource } from "@/features/investment/policy-schema";

export const EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET = 2;

const CONTRACT_SIGNING_LABEL_REGEX =
  /hđmb|hdmb|hợp\s*đồng\s*mua\s*bán|hop\s*dong\s*mua\s*ban/i;

export interface PolicyCashflowPoint {
  monthOffset: number;
  amount: number;
  label?: string;
}

export interface AppliedDiscountDetail {
  order: number;
  label: string;
  kind: DiscountKind;
  base: DiscountBase;
  value: number;
  amountBeforeVat: number;
  amountWithVat: number;
}

export interface PolicyPricingBreakdown {
  listedPriceWithVat: number;
  listedPriceBeforeVat: number;
  isKpbtEstimated: boolean;
  vatRate: number;
  discounts: AppliedDiscountDetail[];
  totalDiscountBeforeVat: number;
  totalDiscountWithVat: number;
  effectivePriceBeforeVat: number;
  effectivePriceWithVat: number;
  kpbtPercent: number;
  kpbtBase: KpbtBase;
  kpbtAmount: number;
  totalPayableWithKpbt: number;
}

export interface ComputedInstallmentRow {
  order: number;
  label: string;
  timingLabel: string;
  monthOffset: number;
  calendarYear: number | null;
  buyerPercent: number;
  bankPercent: number;
  buyerAmount: number;
  bankAmount: number;
  kpbtAmount: number;
  totalAmount: number;
  cumulativeBuyerAmount: number;
  cumulativeTotalPercent: number;
  isDeposit?: boolean;
}

export interface YearlyPaymentSummary {
  yearKey: string;
  calendarYear: number | null;
  relativeYear: number;
  label: string;
  buyerAmount: number;
  bankAmount: number;
  kpbtAmount: number;
  totalAmount: number;
  totalPercent: number;
}

export interface PolicyLoanBreakdown {
  maxLtvPercent: number;
  htlsLtvPercent: number;
  selectedLtvPercent: number;
  htlsLoanAmount: number;
  nonHtlsLoanAmount: number;
  totalLoanAmount: number;
  equityRequired: number;
  htlsStartMonthOffset: number;
  htlsEndMonthOffset: number;
  htlsMonths: number;
  htlsRate: number;
  nonHtlsInterestRate: number;
  floatingInterestRate: number;
  loanTermYears: number;
  prepaymentFeePercent: number;
  promoMonthlyPayment: number;
  postGraceBase: StressTestScenarioResult;
  postGracePlus2: StressTestScenarioResult;
  postGracePlus4: StressTestScenarioResult;
  paymentJumpAmount: number;
}

export interface EvaluatePaymentSchemeInput {
  scheme: PaymentScheme;
  listedPriceWithVat: number;
  priceBeforeVatOverride?: number | null;
  referenceDate?: string | null;
  unitType?: string | null;
  opportunityRatePercent?: number;
  selectedLtvPercent?: number | null;
  monthlyRent?: number;
  opexPercent?: number;
  maxEquityBudget?: number | null;
  maxMonthlyPaymentBudget?: number | null;
  loanEvaluationMode?: "EARLY_PAYOFF" | "FULL_TERM";
}

export interface EvaluatedPaymentScheme {
  schemeCode: string;
  schemeName: string;
  category: PaymentSchemeCategory;
  isEligible: boolean;
  ineligibleReason: string | null;
  isFeasible: boolean;
  infeasibleReasons: string[];
  pricing: PolicyPricingBreakdown;
  schedule: ComputedInstallmentRow[];
  yearlySummary: YearlyPaymentSummary[];
  totalBuyerEquity: number;
  equityRequiredUntilHandover: number;
  equityRequiredUntilContract?: number;
  contractSigningBuyerPercent?: number;
  contractSigningMilestoneSource?: ContractSigningMilestoneSource;
  earlyPaymentUpfrontEquity?: number | null;
  earlyPaymentUpfrontPercent?: number | null;
  earlyPaymentIncludesKpbt?: boolean;
  loan: PolicyLoanBreakdown | null;
  buyerCashflows: PolicyCashflowPoint[];
  earlyPayoffCashflows: PolicyCashflowPoint[] | null;
  fullTermCashflows: PolicyCashflowPoint[] | null;
  pvCost: number;
  pvCostEarlyPayoff: number | null;
  pvCostFullTerm: number | null;
}

export interface ComparePolicySchemesInput {
  schemes: readonly PaymentScheme[];
  listedPriceWithVat: number;
  priceBeforeVatOverride?: number | null;
  referenceDate?: string | null;
  unitType?: string | null;
  opportunityRatePercent?: number;
  selectedLtvPercent?: number | null;
  monthlyRent?: number;
  opexPercent?: number;
  maxEquityBudget?: number | null;
  maxMonthlyPaymentBudget?: number | null;
  loanEvaluationMode?: "EARLY_PAYOFF" | "FULL_TERM";
  breakEvenBaselineSchemeCode?: string | null;
}

export interface PolicyComparisonResult {
  opportunityRatePercent: number;
  schemes: EvaluatedPaymentScheme[];
  rankedFeasibleSchemeCodes: string[];
  lowestPvSchemeCode: string | null;
  recommendedFeasibleSchemeCode: string | null;
  breakEvenBaselineSchemeCode: string | null;
  breakEvenRates: Record<string, number | null>;
}

const DEFAULT_LEGACY_INSTALLMENT_MILESTONES = [
  { label: "Đặt cọc & Ký HĐMB", monthOffset: 0, percent: 25 },
  { label: "Đợt 2 — Thi công phần thân", monthOffset: 6, percent: 20 },
  { label: "Đợt 3 — Cất nóc dự án", monthOffset: 12, percent: 25 },
  { label: "Đợt 4 — Bàn giao căn hộ", monthOffset: 24, percent: 25 },
  { label: "Đợt 5 — Nhận Sổ hồng", monthOffset: 30, percent: 5 },
] as const;

function parseIsoDateParts(
  value?: string | null,
): { year: number; month: number; day: number } | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  return { year, month, day };
}

function monthsBetweenDates(
  start: { year: number; month: number; day: number },
  end: { year: number; month: number; day: number },
): number {
  const diff = (end.year - start.year) * 12 + (end.month - start.month);
  const dayFraction = (end.day - start.day) / 30;
  return Math.max(0, Math.round((diff + dayFraction) * 100) / 100);
}

function resolveCalendarYear(
  referenceParts: { year: number; month: number; day: number } | null,
  monthOffset: number,
  explicitYear?: number | null,
): number | null {
  if (typeof explicitYear === "number" && Number.isInteger(explicitYear)) {
    return explicitYear;
  }
  if (!referenceParts) return null;
  const totalMonths =
    referenceParts.year * 12 +
    (referenceParts.month - 1) +
    Math.round(monthOffset);
  return Math.floor(totalMonths / 12);
}

function buildStressScenario(
  key: StressTestScenarioResult["key"],
  label: string,
  interestRate: number,
  monthlyPayment: number,
  netMonthlyRent: number,
): StressTestScenarioResult {
  const netMonthlyCashflow = netMonthlyRent - monthlyPayment;
  const monthlyOutOfPocket = Math.max(0, monthlyPayment - netMonthlyRent);

  let pressureLevel: StressTestScenarioResult["pressureLevel"] = "positive";
  if (netMonthlyCashflow < 0) {
    pressureLevel =
      netMonthlyRent > 0
        ? monthlyOutOfPocket > netMonthlyRent * 0.75
          ? "high"
          : "moderate"
        : monthlyOutOfPocket > 0
          ? "high"
          : "positive";
  }

  return {
    key,
    label,
    interestRate,
    monthlyPayment,
    netMonthlyCashflow,
    monthlyOutOfPocket,
    pressureLevel,
  };
}

/**
 * Calculates ordered pricing breakdown (before/with VAT, chained discounts, KPBT estimation flag).
 */
export function calculateSchemePricing(
  scheme: Readonly<PaymentScheme>,
  listedPriceWithVatInput: number,
  priceBeforeVatOverride?: number | null,
): PolicyPricingBreakdown {
  const listedPriceWithVat = Math.max(
    0,
    Number.isFinite(listedPriceWithVatInput) ? listedPriceWithVatInput : 0,
  );
  const vatRate = clampFinite(scheme.vatRate, 0, 0.5);
  const vatFactor = 1 + vatRate;

  const hasValidOverride =
    typeof priceBeforeVatOverride === "number" &&
    Number.isFinite(priceBeforeVatOverride) &&
    priceBeforeVatOverride > 0;
  const isKpbtEstimated = !hasValidOverride;
  const listedPriceBeforeVat = hasValidOverride
    ? priceBeforeVatOverride
    : listedPriceWithVat / vatFactor;

  const orderedDiscounts = scheme.discounts
    .map((discount, index) => ({ discount, index }))
    .sort((a, b) => a.discount.order - b.discount.order || a.index - b.index);

  let currentBeforeVat = listedPriceBeforeVat;
  let currentWithVat = listedPriceWithVat;
  let totalDiscountBeforeVat = 0;
  let totalDiscountWithVat = 0;

  const appliedDiscounts: AppliedDiscountDetail[] = orderedDiscounts.map(
    ({ discount }) => {
      const safeValue = Math.max(0, discount.value);
      let rawBeforeVat = 0;
      let rawWithVat = 0;

      if (discount.base === "BEFORE_VAT") {
        rawBeforeVat =
          discount.kind === "PERCENT"
            ? listedPriceBeforeVat * (safeValue / 100)
            : safeValue;
        rawWithVat = rawBeforeVat * vatFactor;
      } else if (discount.base === "WITH_VAT") {
        rawWithVat =
          discount.kind === "PERCENT"
            ? listedPriceWithVat * (safeValue / 100)
            : safeValue;
        rawBeforeVat = rawWithVat / vatFactor;
      } else {
        rawWithVat =
          discount.kind === "PERCENT"
            ? currentWithVat * (safeValue / 100)
            : safeValue;
        rawBeforeVat = rawWithVat / vatFactor;
      }

      const appliedWithVat = Math.min(currentWithVat, Math.max(0, rawWithVat));
      const appliedBeforeVat = Math.min(
        currentBeforeVat,
        Math.max(0, rawBeforeVat),
      );

      currentWithVat = Math.max(0, currentWithVat - appliedWithVat);
      currentBeforeVat = Math.max(0, currentBeforeVat - appliedBeforeVat);
      totalDiscountWithVat += appliedWithVat;
      totalDiscountBeforeVat += appliedBeforeVat;

      return {
        order: discount.order,
        label: discount.label,
        kind: discount.kind,
        base: discount.base,
        value: discount.value,
        amountBeforeVat: Math.round(appliedBeforeVat),
        amountWithVat: Math.round(appliedWithVat),
      };
    },
  );

  const kpbtPercent = clampFinite(scheme.kpbtPercent, 0, 10);
  const kpbtBasis =
    scheme.kpbtBase === "BEFORE_VAT_AFTER_DISCOUNT"
      ? currentBeforeVat
      : listedPriceBeforeVat;
  const kpbtAmount = Math.round(kpbtBasis * (kpbtPercent / 100));
  const effectivePriceWithVat = Math.round(currentWithVat);

  return {
    listedPriceWithVat: Math.round(listedPriceWithVat),
    listedPriceBeforeVat: Math.round(listedPriceBeforeVat),
    isKpbtEstimated,
    vatRate,
    discounts: appliedDiscounts,
    totalDiscountBeforeVat: Math.round(totalDiscountBeforeVat),
    totalDiscountWithVat: Math.round(totalDiscountWithVat),
    effectivePriceBeforeVat: Math.round(currentBeforeVat),
    effectivePriceWithVat,
    kpbtPercent,
    kpbtBase: scheme.kpbtBase,
    kpbtAmount,
    totalPayableWithKpbt: effectivePriceWithVat + kpbtAmount,
  };
}

/**
 * Calculates present value of buyer out-of-pocket cashflows using compound annual discounting.
 */
export function calculatePresentValueCost(
  cashflows: readonly PolicyCashflowPoint[],
  annualOpportunityRatePercent: number,
): number {
  const rate = annualOpportunityRatePercent / 100;
  if (!Number.isFinite(rate) || 1 + rate <= 0) {
    return cashflows.reduce((sum, cf) => sum + cf.amount, 0);
  }
  const base = 1 + rate;
  return cashflows.reduce((sum, cf) => {
    const t = Math.max(0, Number.isFinite(cf.monthOffset) ? cf.monthOffset : 0);
    return sum + cf.amount / Math.pow(base, t / 12);
  }, 0);
}

/**
 * Solves the annual break-even opportunity rate r* (%) where PV(B, r*) = PV(A, r*)
 * using deterministic bisection on [-50, 200]. Returns null if no sign change exists.
 */
export function calculateBreakEvenRatePercent(
  schemeACashflows: readonly PolicyCashflowPoint[],
  schemeBCashflows: readonly PolicyCashflowPoint[],
): number | null {
  const diff = (ratePercent: number) =>
    calculatePresentValueCost(schemeBCashflows, ratePercent) -
    calculatePresentValueCost(schemeACashflows, ratePercent);

  const MIN_RATE = -50;
  const MAX_RATE = 200;
  const EPS = 1e-3;

  let lo = MIN_RATE;
  let hi = MAX_RATE;
  let fLo = diff(lo);
  let fHi = diff(hi);

  if (!Number.isFinite(fLo) || !Number.isFinite(fHi)) return null;
  if (Math.abs(fLo) <= EPS) return Math.round(lo * 100) / 100;
  if (Math.abs(fHi) <= EPS) return Math.round(hi * 100) / 100;

  // If endpoints share the same sign, scan a coarse grid to locate a sign-change bracket.
  if (fLo * fHi > 0) {
    let foundBracket = false;
    let prevRate = MIN_RATE;
    let prevVal = fLo;
    const step = 5;
    for (let r = MIN_RATE + step; r <= MAX_RATE; r += step) {
      const val = diff(r);
      if (!Number.isFinite(val)) continue;
      if (Math.abs(val) <= EPS) {
        return Math.round(r * 100) / 100;
      }
      if (prevVal * val < 0) {
        lo = prevRate;
        hi = r;
        fLo = prevVal;
        fHi = val;
        foundBracket = true;
        break;
      }
      prevRate = r;
      prevVal = val;
    }
    if (!foundBracket) return null;
  }

  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const fMid = diff(mid);
    if (!Number.isFinite(fMid)) return null;
    if (Math.abs(fMid) <= EPS || hi - lo < 1e-4) {
      return Math.round(mid * 100) / 100;
    }
    if (fLo * fMid <= 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }

  return Math.round(((lo + hi) / 2) * 100) / 100;
}

function adjustInstallmentPercentagesForLtv(
  installments: readonly PaymentInstallment[],
  targetBankPercent: number,
): Array<{ buyerPercent: number; bankPercent: number }> {
  const base = installments.map((item) => ({
    buyerPercent: item.buyerPercent,
    bankPercent: item.bankPercent,
  }));
  const currentBankSum = base.reduce((sum, row) => sum + row.bankPercent, 0);
  const delta = targetBankPercent - currentBankSum;

  if (Math.abs(delta) < 1e-6) {
    return base;
  }

  if (delta > 0) {
    // Pass 1: shift additional bank financing from non-final buyer-funded installments backwards
    // to preserve the final milestone (e.g., 5% Sổ hồng).
    let remainingToShift = delta;
    for (let i = base.length - 2; i >= 0 && remainingToShift > 1e-6; i--) {
      const row = base[i];
      if (!row || row.buyerPercent <= 0) continue;
      const shift = Math.min(row.buyerPercent, remainingToShift);
      row.buyerPercent -= shift;
      row.bankPercent += shift;
      remainingToShift -= shift;
    }

    // Pass 2: only draw from the final installment if Pass 1 was insufficient.
    if (remainingToShift > 1e-6 && base.length > 0) {
      const lastRow = base[base.length - 1];
      if (lastRow && lastRow.buyerPercent > 0) {
        const shift = Math.min(lastRow.buyerPercent, remainingToShift);
        lastRow.buyerPercent -= shift;
        lastRow.bankPercent += shift;
        remainingToShift -= shift;
      }
    }
  } else {
    // Reduce bank share and transfer back to buyer share.
    let remainingToReduce = -delta;
    for (let i = base.length - 1; i >= 0 && remainingToReduce > 1e-6; i--) {
      const row = base[i];
      if (!row || row.bankPercent <= 0) continue;
      const shift = Math.min(row.bankPercent, remainingToReduce);
      row.bankPercent -= shift;
      row.buyerPercent += shift;
      remainingToReduce -= shift;
    }
  }

  return base;
}

function resolveInstallmentTiming(
  item: PaymentInstallment,
  prevMonthOffset: number,
  referenceParts: { year: number; month: number; day: number } | null,
): { monthOffset: number; calendarYear: number | null; timingLabel: string } {
  const timing = item.timing;
  const fallbackRef = referenceParts ?? { year: 2026, month: 1, day: 1 };
  let monthOffset = prevMonthOffset;
  let explicitYear: number | null = null;
  let timingLabel = timing.label?.trim() || "";

  if (typeof timing.monthOffset === "number" && Number.isFinite(timing.monthOffset)) {
    monthOffset = Math.max(0, timing.monthOffset);
  } else if (timing.kind === "DAYS_AFTER_PREV") {
    const days = Math.max(0, timing.daysAfterPrev ?? 0);
    monthOffset = Math.round((prevMonthOffset + days / 30) * 100) / 100;
  } else if (timing.kind === "FIXED_DATE") {
    const fixedParts = parseIsoDateParts(timing.fixedDate);
    if (fixedParts) {
      explicitYear = fixedParts.year;
      monthOffset = monthsBetweenDates(fallbackRef, fixedParts);
    }
  } else if (timing.kind === "QUARTER") {
    if (typeof timing.year === "number") {
      explicitYear = timing.year;
      const qMonth = (timing.quarter ?? 1) * 3;
      monthOffset = monthsBetweenDates(fallbackRef, {
        year: timing.year,
        month: qMonth,
        day: 1,
      });
    }
  }

  if (explicitYear === null && timing.kind === "FIXED_DATE") {
    explicitYear = parseIsoDateParts(timing.fixedDate)?.year ?? null;
  }
  if (explicitYear === null && timing.kind === "QUARTER" && timing.year) {
    explicitYear = timing.year;
  }

  if (!timingLabel) {
    if (timing.kind === "FIXED_DATE" && timing.fixedDate) {
      timingLabel = timing.fixedDate;
    } else if (timing.kind === "QUARTER" && timing.quarter && timing.year) {
      timingLabel = `Q${timing.quarter}/${timing.year}`;
    } else if (timing.kind === "DAYS_AFTER_PREV" && timing.daysAfterPrev != null) {
      timingLabel = `+${timing.daysAfterPrev} ngày`;
    } else if (timing.kind === "MILESTONE_EVENT" && timing.milestoneEvent) {
      timingLabel = timing.milestoneEvent;
    } else {
      timingLabel = `Tháng ${monthOffset}`;
    }
  }

  const calendarYear = resolveCalendarYear(
    referenceParts,
    monthOffset,
    explicitYear,
  );
  return { monthOffset, calendarYear, timingLabel };
}

function buildYearlySummary(
  rows: readonly ComputedInstallmentRow[],
): YearlyPaymentSummary[] {
  const buckets = new Map<string, YearlyPaymentSummary>();

  for (const row of rows) {
    const relativeYear = Math.floor(Math.max(0, row.monthOffset) / 12) + 1;
    const yearKey =
      row.calendarYear !== null
        ? String(row.calendarYear)
        : `Y${relativeYear}`;
    const label =
      row.calendarYear !== null
        ? `Năm ${row.calendarYear}`
        : `Năm thứ ${relativeYear}`;

    const existing = buckets.get(yearKey);
    if (existing) {
      existing.buyerAmount += row.buyerAmount;
      existing.bankAmount += row.bankAmount;
      existing.kpbtAmount += row.kpbtAmount;
      existing.totalAmount += row.totalAmount;
      existing.totalPercent =
        Math.round((existing.totalPercent + row.buyerPercent + row.bankPercent) * 100) /
        100;
    } else {
      buckets.set(yearKey, {
        yearKey,
        calendarYear: row.calendarYear,
        relativeYear,
        label,
        buyerAmount: row.buyerAmount,
        bankAmount: row.bankAmount,
        kpbtAmount: row.kpbtAmount,
        totalAmount: row.totalAmount,
        totalPercent:
          Math.round((row.buyerPercent + row.bankPercent) * 100) / 100,
      });
    }
  }

  return Array.from(buckets.values()).sort((a, b) => {
    if (a.calendarYear !== null && b.calendarYear !== null) {
      return a.calendarYear - b.calendarYear;
    }
    return a.relativeYear - b.relativeYear;
  });
}

function isUnitTypeEligible(
  applicableUnitTypes: readonly string[],
  unitType?: string | null,
): { isEligible: boolean; reason: string | null } {
  return isUnitTypeMatchingApplicable(applicableUnitTypes, unitType);
}

function resolveContractSigningInstallmentIndex(
  orderedInstallments: readonly PaymentInstallment[],
): { index: number; source: ContractSigningMilestoneSource } {
  const explicitIndex = orderedInstallments.findIndex(
    (item) => item.isContractSigningMilestone === true,
  );
  if (explicitIndex >= 0) {
    return { index: explicitIndex, source: "EXPLICIT" };
  }

  const inferredIndex = orderedInstallments.findIndex((item) =>
    [item.label, item.timing.milestoneEvent, item.timing.label].some(
      (candidate) =>
        typeof candidate === "string" &&
        CONTRACT_SIGNING_LABEL_REGEX.test(candidate),
    ),
  );
  if (inferredIndex >= 0) {
    return { index: inferredIndex, source: "INFERRED_LABEL" };
  }

  return { index: 0, source: "FIRST_INSTALLMENT" };
}

/**
 * Evaluates a single payment scheme: pricing, payment schedule with deposit deduction,
 * two-tier LTV loan stress test, PV_cost (early payoff & full term), and Feasibility Gate.
 */
export function evaluatePaymentScheme(
  input: Readonly<EvaluatePaymentSchemeInput>,
): EvaluatedPaymentScheme {
  const { scheme } = input;
  const opportunityRatePercent = clampFinite(
    input.opportunityRatePercent ?? 6,
    0,
    50,
  );
  const opexPercent = clampFinite(input.opexPercent ?? 0, 0, 80);
  const grossMonthlyRent = Math.max(
    0,
    Number.isFinite(input.monthlyRent ?? 0) ? (input.monthlyRent ?? 0) : 0,
  );
  const netMonthlyRent = grossMonthlyRent * (1 - opexPercent / 100);
  const referenceParts = parseIsoDateParts(input.referenceDate);

  const eligibility = isUnitTypeEligible(
    scheme.applicableUnitTypes,
    input.unitType,
  );
  const pricing = calculateSchemePricing(
    scheme,
    input.listedPriceWithVat,
    input.priceBeforeVatOverride,
  );

  const orderedInstallments = [...scheme.installments].sort(
    (a, b) => a.order - b.order,
  );

  const loanConfig = scheme.loanConfig ?? null;
  const defaultBankSum = orderedInstallments.reduce(
    (sum, item) => sum + item.bankPercent,
    0,
  );
  const selectedLtvPercent = loanConfig
    ? clampFinite(
        input.selectedLtvPercent ??
          Math.min(
            defaultBankSum > 0 ? defaultBankSum : loanConfig.htlsLtvPercent,
            loanConfig.maxLtvPercent,
          ),
        0,
        loanConfig.maxLtvPercent,
      )
    : 0;

  const adjustedPercents = loanConfig
    ? adjustInstallmentPercentagesForLtv(orderedInstallments, selectedLtvPercent)
    : orderedInstallments.map((item) => ({
        buyerPercent: item.buyerPercent,
        bankPercent: item.bankPercent,
      }));

  const schedule: ComputedInstallmentRow[] = [];
  const depositRounded = Math.round(Math.max(0, scheme.depositAmount));
  const shouldDeductDeposit =
    depositRounded > 0 && scheme.deductDepositFromFirstInstallment;

  let cumulativeBuyerAmount = 0;
  let cumulativeTotalPercent = 0;
  let prevMonthOffset = 0;
  let handoverMonthOffset: number | null = null;
  let firstBankDisbursementMonthOffset: number | null = null;

  if (shouldDeductDeposit) {
    cumulativeBuyerAmount += depositRounded;
    schedule.push({
      order: 0,
      label: "Đặt cọc",
      timingLabel: "Ký thỏa thuận đặt cọc",
      monthOffset: 0,
      calendarYear: resolveCalendarYear(referenceParts, 0),
      buyerPercent: 0,
      bankPercent: 0,
      buyerAmount: depositRounded,
      bankAmount: 0,
      kpbtAmount: 0,
      totalAmount: depositRounded,
      cumulativeBuyerAmount,
      cumulativeTotalPercent: 0,
      isDeposit: true,
    });
  }

  let depositRemainingToDeduct = shouldDeductDeposit ? depositRounded : 0;

  orderedInstallments.forEach((item, index) => {
    const percents = adjustedPercents[index] ?? {
      buyerPercent: item.buyerPercent,
      bankPercent: item.bankPercent,
    };
    const { monthOffset, calendarYear, timingLabel } = resolveInstallmentTiming(
      item,
      prevMonthOffset,
      referenceParts,
    );
    prevMonthOffset = monthOffset;

    if (item.isHandoverMilestone && handoverMonthOffset === null) {
      handoverMonthOffset = monthOffset;
    }
    if (percents.bankPercent > 0 && firstBankDisbursementMonthOffset === null) {
      firstBankDisbursementMonthOffset = monthOffset;
    }

    const rawBuyerAmount = Math.round(
      pricing.effectivePriceWithVat * (percents.buyerPercent / 100),
    );
    const deducted = Math.min(rawBuyerAmount, depositRemainingToDeduct);
    const buyerAmount = Math.max(0, rawBuyerAmount - deducted);
    depositRemainingToDeduct = Math.max(0, depositRemainingToDeduct - deducted);

    const bankAmount = Math.round(
      pricing.effectivePriceWithVat * (percents.bankPercent / 100),
    );
    const kpbtAmount = item.includeKpbt ? pricing.kpbtAmount : 0;
    const totalAmount = buyerAmount + bankAmount + kpbtAmount;

    cumulativeBuyerAmount += buyerAmount + kpbtAmount;
    cumulativeTotalPercent =
      Math.round(
        (cumulativeTotalPercent + percents.buyerPercent + percents.bankPercent) *
          100,
      ) / 100;

    schedule.push({
      order: item.order,
      label: item.label,
      timingLabel,
      monthOffset,
      calendarYear,
      buyerPercent: Math.round(percents.buyerPercent * 100) / 100,
      bankPercent: Math.round(percents.bankPercent * 100) / 100,
      buyerAmount,
      bankAmount,
      kpbtAmount,
      totalAmount,
      cumulativeBuyerAmount,
      cumulativeTotalPercent,
    });
  });

  if (
    shouldDeductDeposit &&
    schedule[0]?.isDeposit &&
    schedule[0].calendarYear === null &&
    schedule[1] &&
    schedule[1].calendarYear !== null
  ) {
    schedule[0].calendarYear = schedule[1].calendarYear;
  }

  const resolvedHandoverOffset =
    handoverMonthOffset ??
    schedule.reduce((max, row) => Math.max(max, row.monthOffset), 0);

  const buyerCashflows: PolicyCashflowPoint[] = schedule
    .filter((row) => row.buyerAmount + row.kpbtAmount > 0)
    .map((row) => ({
      monthOffset: row.monthOffset,
      amount: row.buyerAmount + row.kpbtAmount,
      label: row.label,
    }));

  const totalBuyerEquity = schedule.reduce(
    (sum, row) => sum + row.buyerAmount + row.kpbtAmount,
    0,
  );
  const equityRequiredUntilHandover = schedule
    .filter((row) => row.monthOffset <= resolvedHandoverOffset)
    .reduce((sum, row) => sum + row.buyerAmount + row.kpbtAmount, 0);

  const depositRowOffset = shouldDeductDeposit ? 1 : 0;
  const contractSigning =
    resolveContractSigningInstallmentIndex(orderedInstallments);
  const contractScheduleEndIndex = Math.min(
    schedule.length - 1,
    contractSigning.index + depositRowOffset,
  );
  const contractRows =
    contractScheduleEndIndex >= 0
      ? schedule.slice(0, contractScheduleEndIndex + 1)
      : [];
  const equityRequiredUntilContract = contractRows.reduce(
    (sum, row) => sum + row.buyerAmount + row.kpbtAmount,
    0,
  );
  const contractSigningBuyerPercent =
    Math.round(
      contractRows.reduce((sum, row) => sum + row.buyerPercent, 0) * 100,
    ) / 100;
  const contractSigningMilestoneSource = contractSigning.source;

  let earlyPaymentUpfrontEquity: number | null = null;
  let earlyPaymentUpfrontPercent: number | null = null;
  let earlyPaymentIncludesKpbt = false;
  if (scheme.category === "EARLY_PAYMENT") {
    const firstNonDepositRow = schedule.find((row) => !row.isDeposit);
    const upfrontCutoffOffset =
      (firstNonDepositRow?.monthOffset ?? 0) +
      EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET;
    const upfrontRows = schedule.filter(
      (row) => row.isDeposit || row.monthOffset <= upfrontCutoffOffset,
    );
    const hasNonDepositUpfront = upfrontRows.some((row) => !row.isDeposit);
    if (hasNonDepositUpfront) {
      earlyPaymentUpfrontEquity = upfrontRows.reduce(
        (sum, row) => sum + row.buyerAmount + row.kpbtAmount,
        0,
      );
      earlyPaymentUpfrontPercent =
        Math.round(
          upfrontRows.reduce((sum, row) => sum + row.buyerPercent, 0) * 100,
        ) / 100;
      earlyPaymentIncludesKpbt = upfrontRows.some((row) => row.kpbtAmount > 0);
    } else {
      const handoverRows = schedule.filter(
        (row) => row.monthOffset <= resolvedHandoverOffset,
      );
      earlyPaymentUpfrontEquity = equityRequiredUntilHandover;
      earlyPaymentUpfrontPercent =
        Math.round(
          handoverRows.reduce((sum, row) => sum + row.buyerPercent, 0) * 100,
        ) / 100;
      earlyPaymentIncludesKpbt = handoverRows.some((row) => row.kpbtAmount > 0);
    }
  }

  let loan: PolicyLoanBreakdown | null = null;
  let earlyPayoffCashflows: PolicyCashflowPoint[] | null = null;
  let fullTermCashflows: PolicyCashflowPoint[] | null = null;
  let pvCostEarlyPayoff: number | null = null;
  let pvCostFullTerm: number | null = null;

  if (loanConfig && selectedLtvPercent > 0) {
    const htlsLtvApplied = Math.min(
      selectedLtvPercent,
      loanConfig.htlsLtvPercent,
    );
    const nonHtlsLtvApplied = Math.max(
      0,
      selectedLtvPercent - loanConfig.htlsLtvPercent,
    );
    const htlsLoanAmount = Math.round(
      pricing.effectivePriceWithVat * (htlsLtvApplied / 100),
    );
    const nonHtlsLoanAmount = Math.round(
      pricing.effectivePriceWithVat * (nonHtlsLtvApplied / 100),
    );
    const totalLoanAmount = htlsLoanAmount + nonHtlsLoanAmount;
    const equityRequired = Math.max(
      0,
      pricing.effectivePriceWithVat - totalLoanAmount,
    );

    const htlsStartMonthOffset =
      loanConfig.htlsStartMonthOffset ?? firstBankDisbursementMonthOffset ?? 0;
    const htlsEndMonthOffset =
      loanConfig.htlsEndMonthOffset ??
      htlsStartMonthOffset + loanConfig.htlsMonths;
    const totalLoanMonths = Math.max(1, Math.round(loanConfig.loanTermYears * 12));
    const effectiveHtlsMonths = Math.min(
      Math.max(0, Math.round(htlsEndMonthOffset - htlsStartMonthOffset)),
      totalLoanMonths,
    );
    const principalGraceMonths = Math.min(
      Math.max(0, loanConfig.principalGraceMonths ?? effectiveHtlsMonths),
      totalLoanMonths,
    );
    const effectiveGraceInHtls = Math.min(
      principalGraceMonths,
      effectiveHtlsMonths,
    );
    const amortizingInHtlsMonths = Math.max(
      0,
      effectiveHtlsMonths - effectiveGraceInHtls,
    );
    const htlsAmortizingTotalMonths = Math.max(
      1,
      totalLoanMonths - effectiveGraceInHtls,
    );
    const nonHtlsInterestRate =
      loanConfig.nonHtlsInterestRate ?? loanConfig.floatingInterestRate;

    const htlsInterestOnlyMonthly =
      htlsLoanAmount > 0
        ? htlsLoanAmount * (loanConfig.htlsRate / 100 / 12)
        : 0;
    const htlsAmortizingInHtlsMonthly =
      htlsLoanAmount > 0 && amortizingInHtlsMonths > 0
        ? calculateMonthlyAmortizingPayment(
            htlsLoanAmount,
            loanConfig.htlsRate,
            htlsAmortizingTotalMonths,
          )
        : 0;
    const htlsPromoMonthly =
      htlsLoanAmount > 0 && effectiveHtlsMonths > 0
        ? effectiveGraceInHtls > 0
          ? htlsInterestOnlyMonthly
          : htlsAmortizingInHtlsMonthly
        : 0;
    const nonHtlsPromoMonthly =
      nonHtlsLoanAmount > 0
        ? calculateMonthlyAmortizingPayment(
            nonHtlsLoanAmount,
            nonHtlsInterestRate,
            totalLoanMonths,
          )
        : 0;
    const promoMonthlyPayment = htlsPromoMonthly + nonHtlsPromoMonthly;

    const htlsRemainingMonths = Math.max(
      1,
      totalLoanMonths - effectiveHtlsMonths,
    );
    const nonHtlsRemainingMonths = Math.max(
      1,
      totalLoanMonths - effectiveHtlsMonths,
    );
    const nonHtlsRemainingBalance =
      nonHtlsLoanAmount > 0
        ? calculateRemainingLoanBalance(
            nonHtlsLoanAmount,
            nonHtlsInterestRate,
            totalLoanMonths,
            effectiveHtlsMonths,
          )
        : 0;
    const htlsRemainingBalance =
      htlsLoanAmount > 0
        ? amortizingInHtlsMonths > 0
          ? calculateRemainingLoanBalance(
              htlsLoanAmount,
              loanConfig.htlsRate,
              htlsAmortizingTotalMonths,
              amortizingInHtlsMonths,
            )
          : htlsLoanAmount
        : 0;

    const computeStressedPayment = (rate: number) =>
      calculateMonthlyAmortizingPayment(
        htlsRemainingBalance,
        rate,
        htlsRemainingMonths,
      ) +
      calculateMonthlyAmortizingPayment(
        nonHtlsRemainingBalance,
        rate,
        nonHtlsRemainingMonths,
      );

    const floatingRate = loanConfig.floatingInterestRate;
    const postGraceBase = buildStressScenario(
      "base",
      `Thả nổi cơ sở (${floatingRate.toFixed(1)}%)`,
      floatingRate,
      computeStressedPayment(floatingRate),
      netMonthlyRent,
    );
    const postGracePlus2 = buildStressScenario(
      "plus2",
      `Thận trọng (+2%: ${(floatingRate + 2).toFixed(1)}%)`,
      floatingRate + 2,
      computeStressedPayment(floatingRate + 2),
      netMonthlyRent,
    );
    const postGracePlus4 = buildStressScenario(
      "plus4",
      `Áp lực (+4%: ${(floatingRate + 4).toFixed(1)}%)`,
      floatingRate + 4,
      computeStressedPayment(floatingRate + 4),
      netMonthlyRent,
    );

    const paymentJumpAmount = Math.max(
      0,
      postGraceBase.monthlyPayment - promoMonthlyPayment,
    );

    loan = {
      maxLtvPercent: loanConfig.maxLtvPercent,
      htlsLtvPercent: loanConfig.htlsLtvPercent,
      selectedLtvPercent,
      htlsLoanAmount,
      nonHtlsLoanAmount,
      totalLoanAmount,
      equityRequired,
      htlsStartMonthOffset,
      htlsEndMonthOffset,
      htlsMonths: effectiveHtlsMonths,
      htlsRate: loanConfig.htlsRate,
      nonHtlsInterestRate,
      floatingInterestRate: floatingRate,
      loanTermYears: loanConfig.loanTermYears,
      prepaymentFeePercent: loanConfig.prepaymentFeePercent,
      promoMonthlyPayment,
      postGraceBase,
      postGracePlus2,
      postGracePlus4,
      paymentJumpAmount,
    };

    if (totalLoanAmount > 0) {
      const promoPoints: PolicyCashflowPoint[] = [];
      for (let m = 1; m <= effectiveHtlsMonths; m++) {
        const htlsMonthlyForMonth =
          htlsLoanAmount > 0
            ? m <= effectiveGraceInHtls
              ? htlsInterestOnlyMonthly
              : htlsAmortizingInHtlsMonthly
            : 0;
        const monthlyTotal = htlsMonthlyForMonth + nonHtlsPromoMonthly;
        if (monthlyTotal > 0) {
          promoPoints.push({
            monthOffset: htlsStartMonthOffset + m,
            amount: monthlyTotal,
            label: `Trả nợ giai đoạn ưu đãi T${htlsStartMonthOffset + m}`,
          });
        }
      }

      const prepaymentMultiplier = 1 + loanConfig.prepaymentFeePercent / 100;
      const payoffAmount =
        (htlsRemainingBalance + nonHtlsRemainingBalance) * prepaymentMultiplier;
      earlyPayoffCashflows = [
        ...buyerCashflows,
        ...promoPoints,
        {
          monthOffset: htlsEndMonthOffset,
          amount: payoffAmount,
          label: "Tất toán gốc cuối HTLS",
        },
      ];
      pvCostEarlyPayoff = calculatePresentValueCost(
        earlyPayoffCashflows,
        opportunityRatePercent,
      );

      const postGracePoints: PolicyCashflowPoint[] = [];
      const htlsPostPayment = calculateMonthlyAmortizingPayment(
        htlsRemainingBalance,
        floatingRate,
        htlsRemainingMonths,
      );
      const nonHtlsPostPayment = calculateMonthlyAmortizingPayment(
        nonHtlsRemainingBalance,
        floatingRate,
        nonHtlsRemainingMonths,
      );
      const maxPostMonths = Math.max(
        htlsRemainingMonths,
        nonHtlsRemainingMonths,
      );
      for (let m = 1; m <= maxPostMonths; m++) {
        const payment =
          (m <= htlsRemainingMonths ? htlsPostPayment : 0) +
          (m <= nonHtlsRemainingMonths ? nonHtlsPostPayment : 0);
        if (payment > 0) {
          postGracePoints.push({
            monthOffset: htlsEndMonthOffset + m,
            amount: payment,
          });
        }
      }
      fullTermCashflows = [...buyerCashflows, ...promoPoints, ...postGracePoints];
      pvCostFullTerm = calculatePresentValueCost(
        fullTermCashflows,
        opportunityRatePercent,
      );
    }
  }

  const loanMode = input.loanEvaluationMode ?? "EARLY_PAYOFF";
  const pvCost =
    loan && pvCostEarlyPayoff !== null && pvCostFullTerm !== null
      ? loanMode === "FULL_TERM"
        ? pvCostFullTerm
        : pvCostEarlyPayoff
      : calculatePresentValueCost(buyerCashflows, opportunityRatePercent);

  const infeasibleReasons: string[] = [];
  if (!eligibility.isEligible && eligibility.reason) {
    infeasibleReasons.push(eligibility.reason);
  }
  if (
    typeof input.maxEquityBudget === "number" &&
    Number.isFinite(input.maxEquityBudget) &&
    input.maxEquityBudget >= 0
  ) {
    if (
      equityRequiredUntilHandover > input.maxEquityBudget ||
      totalBuyerEquity > input.maxEquityBudget
    ) {
      infeasibleReasons.push(
        "Vốn tự có yêu cầu vượt quá ngân sách vốn tự có tối đa.",
      );
    }
  }
  if (
    typeof input.maxMonthlyPaymentBudget === "number" &&
    Number.isFinite(input.maxMonthlyPaymentBudget) &&
    input.maxMonthlyPaymentBudget >= 0 &&
    loan
  ) {
    if (
      loan.promoMonthlyPayment > input.maxMonthlyPaymentBudget ||
      loan.postGraceBase.monthlyPayment > input.maxMonthlyPaymentBudget
    ) {
      infeasibleReasons.push(
        "Khoản trả góp hàng tháng vượt quá ngân sách trả nợ tối đa.",
      );
    }
  }

  return {
    schemeCode: scheme.code,
    schemeName: scheme.name,
    category: scheme.category,
    isEligible: eligibility.isEligible,
    ineligibleReason: eligibility.reason,
    isFeasible: eligibility.isEligible && infeasibleReasons.length === 0,
    infeasibleReasons,
    pricing,
    schedule,
    yearlySummary: buildYearlySummary(schedule),
    totalBuyerEquity,
    equityRequiredUntilHandover,
    equityRequiredUntilContract,
    contractSigningBuyerPercent,
    contractSigningMilestoneSource,
    earlyPaymentUpfrontEquity,
    earlyPaymentUpfrontPercent,
    earlyPaymentIncludesKpbt,
    loan,
    buyerCashflows,
    earlyPayoffCashflows,
    fullTermCashflows,
    pvCost,
    pvCostEarlyPayoff,
    pvCostFullTerm,
  };
}

/**
 * Compares N payment schemes on equal footing (PV_cost, break-even rate r*, and Feasibility Gate).
 */
export function comparePolicySchemes(
  input: Readonly<ComparePolicySchemesInput>,
): PolicyComparisonResult {
  const opportunityRatePercent = clampFinite(
    input.opportunityRatePercent ?? 6,
    0,
    50,
  );
  const loanMode = input.loanEvaluationMode ?? "EARLY_PAYOFF";

  const evaluated = input.schemes.map((scheme) =>
    evaluatePaymentScheme({
      scheme,
      listedPriceWithVat: input.listedPriceWithVat,
      priceBeforeVatOverride: input.priceBeforeVatOverride,
      referenceDate: input.referenceDate,
      unitType: input.unitType,
      opportunityRatePercent,
      selectedLtvPercent: input.selectedLtvPercent,
      monthlyRent: input.monthlyRent,
      opexPercent: input.opexPercent,
      maxEquityBudget: input.maxEquityBudget,
      maxMonthlyPaymentBudget: input.maxMonthlyPaymentBudget,
      loanEvaluationMode: loanMode,
    }),
  );

  const eligibleSorted = evaluated
    .filter((item) => item.isEligible)
    .sort((a, b) => a.pvCost - b.pvCost);
  const feasibleSorted = evaluated
    .filter((item) => item.isFeasible)
    .sort((a, b) => a.pvCost - b.pvCost);

  const lowestPvSchemeCode = eligibleSorted[0]?.schemeCode ?? null;
  const recommendedFeasibleSchemeCode = feasibleSorted[0]?.schemeCode ?? null;
  const baselineCode =
    input.breakEvenBaselineSchemeCode ?? lowestPvSchemeCode ?? null;
  const baseline = baselineCode
    ? evaluated.find((item) => item.schemeCode === baselineCode) ?? null
    : null;

  const getActiveCashflows = (item: EvaluatedPaymentScheme) => {
    if (item.loan) {
      if (loanMode === "FULL_TERM" && item.fullTermCashflows) {
        return item.fullTermCashflows;
      }
      if (item.earlyPayoffCashflows) {
        return item.earlyPayoffCashflows;
      }
    }
    return item.buyerCashflows;
  };

  const breakEvenRates: Record<string, number | null> = {};
  if (baseline) {
    const baselineCashflows = getActiveCashflows(baseline);
    for (const item of evaluated) {
      breakEvenRates[item.schemeCode] =
        item.schemeCode === baseline.schemeCode
          ? 0
          : calculateBreakEvenRatePercent(
              baselineCashflows,
              getActiveCashflows(item),
            );
    }
  }

  return {
    opportunityRatePercent,
    schemes: evaluated,
    rankedFeasibleSchemeCodes: feasibleSorted.map((item) => item.schemeCode),
    lowestPvSchemeCode,
    recommendedFeasibleSchemeCode,
    breakEvenBaselineSchemeCode: baseline?.schemeCode ?? null,
    breakEvenRates,
  };
}

export interface LegacySalesPolicyOverrides {
  earlyDiscountPercent?: number;
  gracePeriodMonths?: number;
  maxLtvPercent?: number;
  floatingInterestRate?: number;
  loanTermYears?: number;
}

/**
 * Backward-compatibility adapter converting legacy FinancialLabBlockData into a 3-scheme policy version.
 */
export function buildLegacySalesPolicyFromFinancialLab(
  data: Readonly<FinancialLabBlockData>,
  overrides?: Readonly<LegacySalesPolicyOverrides>,
): ProjectSalesPolicyVersion {
  const opts = data.paymentOptions;
  const earlyDiscountPercent = clampFinite(
    typeof overrides?.earlyDiscountPercent === "number" &&
      Number.isFinite(overrides.earlyDiscountPercent)
      ? overrides.earlyDiscountPercent
      : opts.earlyDiscountPercent,
    0,
    50,
  );
  const gracePeriodMonths = Math.round(
    clampFinite(
      typeof overrides?.gracePeriodMonths === "number" &&
        Number.isFinite(overrides.gracePeriodMonths)
        ? overrides.gracePeriodMonths
        : opts.gracePeriodMonths,
      0,
      120,
    ),
  );
  const htlsLtv = clampFinite(
    typeof overrides?.maxLtvPercent === "number" &&
      Number.isFinite(overrides.maxLtvPercent)
      ? overrides.maxLtvPercent
      : opts.maxLtvPercent,
    0,
    100,
  );
  const floatingInterestRate = clampFinite(
    typeof overrides?.floatingInterestRate === "number" &&
      Number.isFinite(overrides.floatingInterestRate)
      ? overrides.floatingInterestRate
      : opts.floatingInterestRate,
    0,
    30,
  );
  const loanTermYears = Math.round(
    clampFinite(
      typeof overrides?.loanTermYears === "number" &&
        Number.isFinite(overrides.loanTermYears)
        ? overrides.loanTermYears
        : opts.loanTermYears,
      1,
      40,
    ),
  );
  const milestones =
    opts.installmentMilestones && opts.installmentMilestones.length > 0
      ? opts.installmentMilestones
      : DEFAULT_LEGACY_INSTALLMENT_MILESTONES;
  const maxMonthOffset = milestones.reduce(
    (max, item) => Math.max(max, item.monthOffset),
    24,
  );
  const equityAfterLoan = Math.max(0, 100 - htlsLtv);
  const firstEquity = Math.round(Math.min(15, equityAfterLoan) * 100) / 100;
  const secondEquity = Math.round(Math.max(0, equityAfterLoan - firstEquity) * 100) / 100;

  return projectSalesPolicyVersionSchema.parse({
    versionCode: "LEGACY_DEFAULT",
    title: "Chính sách thanh toán mặc định (tương thích Financial Lab cũ)",
    status: "ACTIVE",
    defaultParams: {
      defaultOpportunityRatePercent: 6,
      defaultPropertyPrice: data.defaultPropertyPrice,
      defaultMonthlyRent: data.defaultMonthlyRent,
    },
    schemes: [
      {
        code: "early_payment",
        name: "Thanh toán sớm 95%",
        shortLabel: "TTS 95%",
        category: "EARLY_PAYMENT",
        applicableUnitTypes: [],
        depositAmount: 0,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts:
          earlyDiscountPercent > 0
            ? [
                {
                  order: 1,
                  label: "Chiết khấu thanh toán sớm",
                  kind: "PERCENT",
                  value: earlyDiscountPercent,
                  base: "WITH_VAT",
                },
              ]
            : [],
        loanConfig: null,
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB & Thanh toán sớm",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "Ký HĐMB" },
            buyerPercent: 95,
            bankPercent: 0,
            includeKpbt: false,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Nhận Sổ hồng",
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: maxMonthOffset,
              milestoneEvent: "Nhận Sổ hồng",
            },
            buyerPercent: 5,
            bankPercent: 0,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
        ],
        notes: [],
      },
      {
        code: "installment",
        name: "Thanh toán theo tiến độ",
        shortLabel: "Tiến độ",
        category: "INSTALLMENT",
        applicableUnitTypes: [],
        depositAmount: 0,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [],
        loanConfig: null,
        installments: milestones.map((item, idx) => {
          const customTimingLabel =
            "timingLabel" in item && typeof item.timingLabel === "string"
              ? item.timingLabel.trim()
              : "";
          return {
            order: idx + 1,
            label: item.label,
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: item.monthOffset,
              label:
                customTimingLabel ||
                (item.monthOffset === 0
                  ? "Ký HĐMB"
                  : `Tháng ${item.monthOffset}`),
            },
            buyerPercent: item.percent,
            bankPercent: 0,
            includeKpbt: idx === milestones.length - 1,
            isContractSigningMilestone: idx === 0,
            isHandoverMilestone: idx === milestones.length - 1,
          };
        }),
        notes: [],
      },
      {
        code: "htls_loan",
        name: `Vay ngân hàng HTLS ${opts.promoInterestRate}%`,
        shortLabel: `Vay ${Math.round(htlsLtv)}%`,
        category: "HTLS_LOAN",
        applicableUnitTypes: [],
        depositAmount: 0,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [],
        loanConfig: {
          maxLtvPercent: htlsLtv,
          htlsLtvPercent: htlsLtv,
          htlsMonths: gracePeriodMonths,
          htlsRate: opts.promoInterestRate,
          floatingInterestRate,
          loanTermYears,
          prepaymentFeePercent: 0,
        },
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Vốn tự có ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "Ký HĐMB" },
            buyerPercent: firstEquity,
            bankPercent: 0,
            includeKpbt: false,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Giải ngân ngân hàng",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 1, milestoneEvent: "Giải ngân NH" },
            buyerPercent: 0,
            bankPercent: htlsLtv,
            includeKpbt: false,
          },
          {
            order: 3,
            label: "Đợt 3 — Nhận bàn giao & Sổ hồng",
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: maxMonthOffset,
              milestoneEvent: "Bàn giao",
            },
            buyerPercent: secondEquity,
            bankPercent: 0,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
        ],
        notes: [],
      },
    ],
  });
}
