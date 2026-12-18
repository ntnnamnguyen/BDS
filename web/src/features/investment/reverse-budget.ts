import {
  calculateMaxAmortizingLoan,
  clampFinite,
} from "@/features/investment/amortization";
import { formatCompactVnd } from "@/lib/format";

export interface ReverseSafeBudgetInput {
  equity: number;
  maxMonthlyPayment: number;
  stressInterestRate?: number;
  loanTermYears: number;
  estimatedRent?: number;
}

export interface ReverseSafeBudgetResult {
  equity: number;
  maxMonthlyPayment: number;
  stressInterestRate: number;
  loanTermYears: number;
  estimatedRent: number;
  effectiveMonthlyCapacity: number;
  maxSafeLoan: number;
  recommendedLoan: number;
  safeBudgetMin: number;
  safeBudgetMax: number;
  effectiveLtvPercent: number;
}

/** Formats a safe budget range into a compact Vietnamese range label. */
export function formatBudgetRangeLabel(min: number, max: number): string {
  return max - min >= 50_000_000
    ? `${formatCompactVnd(min)} – ${formatCompactVnd(max)}`
    : formatCompactVnd(max);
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

  const effectiveMonthlyCapacity = maxMonthlyPayment + estimatedRent * 0.9;
  const totalMonths = loanTermYears * 12;
  const maxSafeLoan = calculateMaxAmortizingLoan(
    effectiveMonthlyCapacity,
    stressInterestRate,
    totalMonths,
  );
  const recommendedLoan = Math.min(maxSafeLoan, equity);
  const safeBudgetMin = equity + recommendedLoan;
  const safeBudgetMax = equity + maxSafeLoan;
  const effectiveLtvPercent =
    safeBudgetMax > 0 ? (maxSafeLoan / safeBudgetMax) * 100 : 0;

  return {
    equity,
    maxMonthlyPayment,
    stressInterestRate,
    loanTermYears,
    estimatedRent,
    effectiveMonthlyCapacity,
    maxSafeLoan,
    recommendedLoan,
    safeBudgetMin,
    safeBudgetMax,
    effectiveLtvPercent,
  };
}
