import {
  calculateMaxAmortizingLoan,
  calculateMonthlyAmortizingPayment,
  clampFinite,
} from "@/features/investment/amortization";
import { formatCompactVnd } from "@/lib/format";

export const REVERSE_SAFETY_DEFAULTS = {
  reserveMonths: 12,
  hiddenCostPercent: 2,
  cautiousLtvPercent: 50,
  standardBankLtvPercent: 70,
  maxBankLtvPercent: 80,
} as const;

export type BankLtvCapOption = 70 | 80;

export type ReverseBudgetLimitingFactor =
  | "cashflow"
  | "ltv_cap"
  | "cash_only";

export interface ReverseSafeBudgetInput {
  equity: number;
  maxMonthlyPayment: number;
  stressInterestRate?: number;
  loanTermYears: number;
  estimatedRent?: number;
  /** Emergency reserve months tied to actual mortgage payment PMT(L). Defaults to 0 for backward compatibility. */
  reserveMonths?: number;
  /** Upfront KPBT/closing cost percentage reserved from cash (e.g. 2 for 2% KPBT). Defaults to 0. */
  hiddenCostPercent?: number;
  /** Maximum bank LTV ceiling (e.g. 70 or 80). Defaults to 70%. */
  maxBankLtvPercent?: number;
}

export interface ReverseSafeBudgetResult {
  equity: number;
  maxMonthlyPayment: number;
  stressInterestRate: number;
  loanTermYears: number;
  estimatedRent: number;
  effectiveMonthlyCapacity: number;
  reserveMonths: number;
  hiddenCostPercent: number;
  maxBankLtvPercent: number;
  reserveAtMin: number;
  reserveAtMax: number;
  reserveAmount: number;
  usableEquityForMin: number;
  usableEquityForMax: number;
  hiddenCostMin: number;
  hiddenCostMax: number;
  maxSafeLoan: number;
  recommendedLoan: number;
  safeBudgetMin: number;
  safeBudgetMax: number;
  recommendedLtvPercent: number;
  effectiveLtvPercent: number;
  monthlyPaymentAtMin: number;
  monthlyPaymentAtMax: number;
  decliningFirstMonthAtRecommended: number;
  decliningFirstMonthAtMax: number;
  monthlySurplusAtMax: number;
  unlockedEquityIn12Months: number;
  unlockedBudgetIn12Months: number;
  limitingFactor: ReverseBudgetLimitingFactor;
}

/** Formats a safe budget range into a compact Vietnamese range label. */
export function formatBudgetRangeLabel(min: number, max: number): string {
  return max - min >= 50_000_000
    ? `${formatCompactVnd(min)} – ${formatCompactVnd(max)}`
    : formatCompactVnd(max);
}

interface CoupledTierOutcome {
  loan: number;
  budget: number;
  usableEquity: number;
  reserve: number;
  hiddenCost: number;
  monthlyPayment: number;
  decliningFirstMonth: number;
  ltvPercent: number;
  cappedByEquityLtv: boolean;
}

function solveCoupledTier(params: {
  equity: number;
  rawCashflowLoan: number;
  targetLtvRatio: number;
  reserveMonths: number;
  costRate: number;
  unitAnnuityFactor: number;
  decliningFirstMonthFactor: number;
}): CoupledTierOutcome {
  const {
    equity,
    rawCashflowLoan,
    targetLtvRatio,
    reserveMonths,
    costRate,
    unitAnnuityFactor,
    decliningFirstMonthFactor,
  } = params;

  const denominator =
    (1 + costRate) / targetLtvRatio - (1 - reserveMonths * unitAnnuityFactor);
  const maxLoanByEquityAndLtv = denominator > 0 ? equity / denominator : 0;
  const cappedByEquityLtv = rawCashflowLoan > maxLoanByEquityAndLtv;
  const loan = Math.max(0, Math.min(rawCashflowLoan, maxLoanByEquityAndLtv));

  const reserve = reserveMonths * unitAnnuityFactor * loan;
  const budget = Math.max(
    0,
    (equity + (1 - reserveMonths * unitAnnuityFactor) * loan) / (1 + costRate),
  );
  const hiddenCost = budget * costRate;
  const usableEquity = Math.max(0, budget - loan);
  const monthlyPayment = unitAnnuityFactor * loan;
  const decliningFirstMonth = decliningFirstMonthFactor * loan;
  const ltvPercent = budget > 0 ? (loan / budget) * 100 : 0;

  return {
    loan,
    budget,
    usableEquity,
    reserve,
    hiddenCost,
    monthlyPayment,
    decliningFirstMonth,
    ltvPercent,
    cappedByEquityLtv,
  };
}

export function calculateReverseSafeBudget(
  input: Readonly<ReverseSafeBudgetInput>,
): ReverseSafeBudgetResult {
  const equity = Math.max(0, Number.isFinite(input.equity) ? input.equity : 0);
  const maxMonthlyPayment = Math.max(
    0,
    Number.isFinite(input.maxMonthlyPayment) ? input.maxMonthlyPayment : 0,
  );
  const stressInterestRate = clampFinite(
    input.stressInterestRate ?? 11,
    0,
    30,
  );
  const loanTermYears = Math.round(clampFinite(input.loanTermYears, 1, 40));
  const estimatedRent = Math.max(
    0,
    Number.isFinite(input.estimatedRent ?? 0) ? (input.estimatedRent ?? 0) : 0,
  );
  const reserveMonths = clampFinite(input.reserveMonths ?? 0, 0, 36);
  const hiddenCostPercent = clampFinite(input.hiddenCostPercent ?? 0, 0, 20);
  const maxBankLtvPercent = clampFinite(
    input.maxBankLtvPercent ?? REVERSE_SAFETY_DEFAULTS.standardBankLtvPercent,
    REVERSE_SAFETY_DEFAULTS.cautiousLtvPercent,
    90,
  );

  const costRate = hiddenCostPercent / 100;
  const effectiveMonthlyCapacity = maxMonthlyPayment + estimatedRent * 0.9;
  const totalMonths = loanTermYears * 12;

  const rawCashflowLoan = calculateMaxAmortizingLoan(
    effectiveMonthlyCapacity,
    stressInterestRate,
    totalMonths,
  );
  const unitAnnuityFactor = calculateMonthlyAmortizingPayment(
    1,
    stressInterestRate,
    totalMonths,
  );
  const decliningFirstMonthFactor =
    totalMonths > 0
      ? 1 / totalMonths + stressInterestRate / 100 / 12
      : 0;

  const minTier = solveCoupledTier({
    equity,
    rawCashflowLoan,
    targetLtvRatio: REVERSE_SAFETY_DEFAULTS.cautiousLtvPercent / 100,
    reserveMonths,
    costRate,
    unitAnnuityFactor,
    decliningFirstMonthFactor,
  });

  const maxTier = solveCoupledTier({
    equity,
    rawCashflowLoan,
    targetLtvRatio: maxBankLtvPercent / 100,
    reserveMonths,
    costRate,
    unitAnnuityFactor,
    decliningFirstMonthFactor,
  });

  const limitingFactor: ReverseBudgetLimitingFactor =
    rawCashflowLoan <= 0
      ? "cash_only"
      : maxTier.cappedByEquityLtv
        ? "ltv_cap"
        : "cashflow";

  const monthlySurplusAtMax = Math.max(
    0,
    effectiveMonthlyCapacity - maxTier.monthlyPayment,
  );
  const unlockedEquityIn12Months = equity + monthlySurplusAtMax * 12;
  const unlockedTier12m =
    limitingFactor === "ltv_cap" && monthlySurplusAtMax > 0
      ? solveCoupledTier({
          equity: unlockedEquityIn12Months,
          rawCashflowLoan,
          targetLtvRatio: maxBankLtvPercent / 100,
          reserveMonths,
          costRate,
          unitAnnuityFactor,
          decliningFirstMonthFactor,
        })
      : maxTier;

  return {
    equity,
    maxMonthlyPayment,
    stressInterestRate,
    loanTermYears,
    estimatedRent,
    effectiveMonthlyCapacity,
    reserveMonths,
    hiddenCostPercent,
    maxBankLtvPercent,
    reserveAtMin: minTier.reserve,
    reserveAtMax: maxTier.reserve,
    reserveAmount: maxTier.reserve,
    usableEquityForMin: minTier.usableEquity,
    usableEquityForMax: maxTier.usableEquity,
    hiddenCostMin: minTier.hiddenCost,
    hiddenCostMax: maxTier.hiddenCost,
    maxSafeLoan: maxTier.loan,
    recommendedLoan: minTier.loan,
    safeBudgetMin: minTier.budget,
    safeBudgetMax: maxTier.budget,
    recommendedLtvPercent: minTier.ltvPercent,
    effectiveLtvPercent: maxTier.ltvPercent,
    monthlyPaymentAtMin: minTier.monthlyPayment,
    monthlyPaymentAtMax: maxTier.monthlyPayment,
    decliningFirstMonthAtRecommended: minTier.decliningFirstMonth,
    decliningFirstMonthAtMax: maxTier.decliningFirstMonth,
    monthlySurplusAtMax,
    unlockedEquityIn12Months,
    unlockedBudgetIn12Months: unlockedTier12m.budget,
    limitingFactor,
  };
}
