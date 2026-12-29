import { clampFinite } from "@/features/investment/amortization";
import {
  buildLegacySalesPolicyFromFinancialLab,
  type LegacySalesPolicyOverrides,
} from "@/features/investment/policy-legacy";
import {
  computeLoanBreakdownAndCashflows,
  type PolicyLoanBreakdown,
} from "@/features/investment/policy-loan";
import {
  type AppliedDiscountDetail,
  calculateSchemePricing,
  type PolicyPricingBreakdown,
} from "@/features/investment/policy-pricing";
import {
  adjustInstallmentPercentagesForLtv,
  buildPaymentSchedule,
  type ComputedInstallmentRow,
  EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET,
  parseIsoDateParts,
  type PolicyCashflowPoint,
  type YearlyPaymentSummary,
} from "@/features/investment/policy-schedule";
import type {
  ContractSigningMilestoneSource,
  PaymentScheme,
  PaymentSchemeCategory,
} from "@/features/investment/policy-schema";
import { isUnitTypeMatchingApplicable } from "@/features/investment/unit-type-match";

export type {
  AppliedDiscountDetail,
  ComputedInstallmentRow,
  ContractSigningMilestoneSource,
  LegacySalesPolicyOverrides,
  PolicyCashflowPoint,
  PolicyLoanBreakdown,
  PolicyPricingBreakdown,
  YearlyPaymentSummary,
};
export {
  buildLegacySalesPolicyFromFinancialLab,
  calculateSchemePricing,
  EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET,
};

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

function collectInfeasibleReasons(params: {
  eligibility: { isEligible: boolean; reason: string | null };
  category: PaymentSchemeCategory;
  maxEquityBudget?: number | null;
  maxMonthlyPaymentBudget?: number | null;
  earlyPaymentUpfrontEquity: number | null;
  equityRequiredUntilContract: number;
  equityRequiredUntilHandover: number;
  loan: PolicyLoanBreakdown | null;
}): string[] {
  const {
    eligibility,
    category,
    maxEquityBudget,
    maxMonthlyPaymentBudget,
    earlyPaymentUpfrontEquity,
    equityRequiredUntilContract,
    equityRequiredUntilHandover,
    loan,
  } = params;
  const reasons: string[] = [];

  if (!eligibility.isEligible && eligibility.reason) {
    reasons.push(eligibility.reason);
  }
  if (
    typeof maxEquityBudget === "number" &&
    Number.isFinite(maxEquityBudget) &&
    maxEquityBudget >= 0
  ) {
    if (category === "EARLY_PAYMENT") {
      const upfrontRequired =
        earlyPaymentUpfrontEquity ?? equityRequiredUntilHandover;
      if (upfrontRequired > maxEquityBudget) {
        reasons.push(
          "Vốn TTS cần sẵn (≤ 60 ngày) vượt ngân sách vốn sẵn có.",
        );
      }
    } else if (equityRequiredUntilContract > maxEquityBudget) {
      reasons.push("Vốn đến ký HĐMB vượt ngân sách vốn sẵn có.");
    } else if (equityRequiredUntilHandover > maxEquityBudget) {
      reasons.push(
        "Tổng vốn tự có đến bàn giao vượt ngân sách hiện có (cần tích lũy thêm).",
      );
    }
  }
  if (
    typeof maxMonthlyPaymentBudget === "number" &&
    Number.isFinite(maxMonthlyPaymentBudget) &&
    maxMonthlyPaymentBudget >= 0 &&
    loan &&
    (loan.promoMonthlyPayment > maxMonthlyPaymentBudget ||
      loan.postGraceBase.monthlyPayment > maxMonthlyPaymentBudget)
  ) {
    reasons.push(
      "Khoản trả góp hàng tháng vượt quá ngân sách trả nợ tối đa.",
    );
  }

  return reasons;
}

function resolveLtvAllocation(
  orderedInstallments: PaymentScheme["installments"],
  loanConfig: NonNullable<PaymentScheme["loanConfig"]> | null,
  requestedLtvPercent?: number | null,
): {
  selectedLtvPercent: number;
  adjustedPercents: Array<{ buyerPercent: number; bankPercent: number }>;
} {
  if (!loanConfig) {
    return {
      selectedLtvPercent: 0,
      adjustedPercents: orderedInstallments.map((item) => ({
        buyerPercent: item.buyerPercent,
        bankPercent: item.bankPercent,
      })),
    };
  }
  const defaultBankSum = orderedInstallments.reduce(
    (sum, item) => sum + item.bankPercent,
    0,
  );
  const selectedLtvPercent = clampFinite(
    requestedLtvPercent ??
      Math.min(
        defaultBankSum > 0 ? defaultBankSum : loanConfig.htlsLtvPercent,
        loanConfig.maxLtvPercent,
      ),
    0,
    loanConfig.maxLtvPercent,
  );
  return {
    selectedLtvPercent,
    adjustedPercents: adjustInstallmentPercentagesForLtv(
      orderedInstallments,
      selectedLtvPercent,
    ),
  };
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

  const eligibility = isUnitTypeMatchingApplicable(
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
  const { selectedLtvPercent, adjustedPercents } = resolveLtvAllocation(
    orderedInstallments,
    loanConfig,
    input.selectedLtvPercent,
  );

  const { firstBankDisbursementMonthOffset, ...scheduleFields } =
    buildPaymentSchedule({
      scheme,
      orderedInstallments,
      adjustedPercents,
      pricing,
      referenceParts,
    });
  const loanResult = computeLoanBreakdownAndCashflows({
    loanConfig,
    selectedLtvPercent,
    effectivePriceWithVat: pricing.effectivePriceWithVat,
    firstBankDisbursementMonthOffset,
    netMonthlyRent,
    maxMonthlyPaymentBudget: input.maxMonthlyPaymentBudget ?? null,
    opportunityRatePercent,
    buyerCashflows: scheduleFields.buyerCashflows,
    calculatePvCost: calculatePresentValueCost,
  });

  const loanMode = input.loanEvaluationMode ?? "FULL_TERM";
  const pvCost =
    loanResult.loan &&
    loanResult.pvCostEarlyPayoff !== null &&
    loanResult.pvCostFullTerm !== null
      ? loanMode === "FULL_TERM"
        ? loanResult.pvCostFullTerm
        : loanResult.pvCostEarlyPayoff
      : calculatePresentValueCost(
          scheduleFields.buyerCashflows,
          opportunityRatePercent,
        );

  const infeasibleReasons = collectInfeasibleReasons({
    eligibility,
    category: scheme.category,
    maxEquityBudget: input.maxEquityBudget,
    maxMonthlyPaymentBudget: input.maxMonthlyPaymentBudget,
    earlyPaymentUpfrontEquity: scheduleFields.earlyPaymentUpfrontEquity,
    equityRequiredUntilContract: scheduleFields.equityRequiredUntilContract,
    equityRequiredUntilHandover: scheduleFields.equityRequiredUntilHandover,
    loan: loanResult.loan,
  });

  return {
    schemeCode: scheme.code,
    schemeName: scheme.name,
    category: scheme.category,
    isEligible: eligibility.isEligible,
    ineligibleReason: eligibility.reason,
    isFeasible: eligibility.isEligible && infeasibleReasons.length === 0,
    infeasibleReasons,
    pricing,
    ...scheduleFields,
    ...loanResult,
    pvCost,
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
  const loanMode = input.loanEvaluationMode ?? "FULL_TERM";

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
