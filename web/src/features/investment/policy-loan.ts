import {
  calculateMonthlyAmortizingPayment,
  calculateRemainingLoanBalance,
} from "@/features/investment/amortization";
import type { PolicyCashflowPoint } from "@/features/investment/policy-schedule";
import type { PaymentScheme } from "@/features/investment/policy-schema";

export interface StressTestScenarioResult {
  key: "base" | "plus2" | "plus4";
  label: string;
  interestRate: number;
  monthlyPayment: number;
  netMonthlyCashflow: number;
  monthlyOutOfPocket: number;
  pressureLevel: "positive" | "moderate" | "high";
}

export interface BuildStressScenarioInput {
  key: StressTestScenarioResult["key"];
  label: string;
  interestRate: number;
  monthlyPayment: number;
  netMonthlyRent: number;
  maxMonthlyPaymentBudget?: number | null;
}

export function buildStressScenario(
  input: Readonly<BuildStressScenarioInput>,
): StressTestScenarioResult {
  const {
    key,
    label,
    interestRate,
    monthlyPayment,
    netMonthlyRent,
    maxMonthlyPaymentBudget,
  } = input;
  const netMonthlyCashflow = netMonthlyRent - monthlyPayment;
  const monthlyOutOfPocket = Math.max(0, monthlyPayment - netMonthlyRent);

  let pressureLevel: StressTestScenarioResult["pressureLevel"] = "positive";
  if (netMonthlyRent > 0) {
    if (netMonthlyCashflow < 0) {
      pressureLevel =
        monthlyOutOfPocket > netMonthlyRent * 0.75 ? "high" : "moderate";
    }
  } else if (
    typeof maxMonthlyPaymentBudget === "number" &&
    Number.isFinite(maxMonthlyPaymentBudget) &&
    maxMonthlyPaymentBudget > 0
  ) {
    if (monthlyPayment <= maxMonthlyPaymentBudget * 0.85) {
      pressureLevel = "positive";
    } else if (monthlyPayment <= maxMonthlyPaymentBudget) {
      pressureLevel = "moderate";
    } else {
      pressureLevel = "high";
    }
  } else if (monthlyPayment <= 0) {
    pressureLevel = "positive";
  } else if (key === "base") {
    pressureLevel = "positive";
  } else if (key === "plus2") {
    pressureLevel = "moderate";
  } else {
    pressureLevel = "high";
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
  principalGraceMonths?: number;
  postHtlsGraceMonths?: number;
  postHtlsGraceMonthlyPayment?: number;
  amortizingStartMonthOffset?: number;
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

export interface ComputeLoanBreakdownInput {
  loanConfig: NonNullable<PaymentScheme["loanConfig"]> | null;
  selectedLtvPercent: number;
  effectivePriceWithVat: number;
  firstBankDisbursementMonthOffset: number | null;
  netMonthlyRent: number;
  maxMonthlyPaymentBudget?: number | null;
  opportunityRatePercent: number;
  buyerCashflows: readonly PolicyCashflowPoint[];
  calculatePvCost: (
    cashflows: readonly PolicyCashflowPoint[],
    annualOpportunityRatePercent: number,
  ) => number;
}

export interface ComputeLoanBreakdownResult {
  loan: PolicyLoanBreakdown | null;
  earlyPayoffCashflows: PolicyCashflowPoint[] | null;
  fullTermCashflows: PolicyCashflowPoint[] | null;
  pvCostEarlyPayoff: number | null;
  pvCostFullTerm: number | null;
}

function buildLoanCashflowStreams(params: {
  buyerCashflows: readonly PolicyCashflowPoint[];
  htlsStartMonthOffset: number;
  htlsEndMonthOffset: number;
  amortizingStartMonthOffset: number;
  effectiveHtlsMonths: number;
  effectiveGraceInHtls: number;
  postHtlsGraceMonths: number;
  htlsLoanAmount: number;
  htlsInterestOnlyMonthly: number;
  htlsAmortizingInHtlsMonthly: number;
  nonHtlsPromoMonthly: number;
  postHtlsGraceMonthlyPayment: number;
  htlsRemainingBalanceAtHtlsEnd: number;
  nonHtlsRemainingBalanceAtHtlsEnd: number;
  htlsBalanceAtAmortizingStart: number;
  nonHtlsBalanceAtAmortizingStart: number;
  htlsRemainingMonths: number;
  nonHtlsRemainingMonths: number;
  floatingRate: number;
  prepaymentFeePercent: number;
  opportunityRatePercent: number;
  calculatePvCost: ComputeLoanBreakdownInput["calculatePvCost"];
}): Pick<
  ComputeLoanBreakdownResult,
  | "earlyPayoffCashflows"
  | "fullTermCashflows"
  | "pvCostEarlyPayoff"
  | "pvCostFullTerm"
> {
  const {
    buyerCashflows,
    htlsStartMonthOffset,
    htlsEndMonthOffset,
    amortizingStartMonthOffset,
    effectiveHtlsMonths,
    effectiveGraceInHtls,
    postHtlsGraceMonths,
    htlsLoanAmount,
    htlsInterestOnlyMonthly,
    htlsAmortizingInHtlsMonthly,
    nonHtlsPromoMonthly,
    postHtlsGraceMonthlyPayment,
    htlsRemainingBalanceAtHtlsEnd,
    nonHtlsRemainingBalanceAtHtlsEnd,
    htlsBalanceAtAmortizingStart,
    nonHtlsBalanceAtAmortizingStart,
    htlsRemainingMonths,
    nonHtlsRemainingMonths,
    floatingRate,
    prepaymentFeePercent,
    opportunityRatePercent,
    calculatePvCost,
  } = params;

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

  // Keep EARLY_PAYOFF anchored at htlsEndMonthOffset per SPEC A 2.1.1.
  const prepaymentMultiplier = 1 + prepaymentFeePercent / 100;
  const payoffAmount =
    (htlsRemainingBalanceAtHtlsEnd + nonHtlsRemainingBalanceAtHtlsEnd) *
    prepaymentMultiplier;
  const earlyPayoffCashflows: PolicyCashflowPoint[] = [
    ...buyerCashflows,
    ...promoPoints,
    {
      monthOffset: htlsEndMonthOffset,
      amount: payoffAmount,
      label: "Tất toán gốc cuối HTLS",
    },
  ];
  const pvCostEarlyPayoff = calculatePvCost(
    earlyPayoffCashflows,
    opportunityRatePercent,
  );

  // Phase 2 (only when principalGraceMonths > effectiveHtlsMonths) goes exclusively into fullTermCashflows.
  const postHtlsGracePoints: PolicyCashflowPoint[] = [];
  if (postHtlsGraceMonths > 0 && postHtlsGraceMonthlyPayment > 0) {
    for (let m = 1; m <= postHtlsGraceMonths; m++) {
      postHtlsGracePoints.push({
        monthOffset: htlsEndMonthOffset + m,
        amount: postHtlsGraceMonthlyPayment,
        label: `Trả lãi thả nổi (còn ân hạn gốc) T${htlsEndMonthOffset + m}`,
      });
    }
  }

  const postGracePoints: PolicyCashflowPoint[] = [];
  const htlsPostPayment = calculateMonthlyAmortizingPayment(
    htlsBalanceAtAmortizingStart,
    floatingRate,
    htlsRemainingMonths,
  );
  const nonHtlsPostPayment = calculateMonthlyAmortizingPayment(
    nonHtlsBalanceAtAmortizingStart,
    floatingRate,
    nonHtlsRemainingMonths,
  );
  const maxPostMonths = Math.max(htlsRemainingMonths, nonHtlsRemainingMonths);
  for (let m = 1; m <= maxPostMonths; m++) {
    const payment =
      (m <= htlsRemainingMonths ? htlsPostPayment : 0) +
      (m <= nonHtlsRemainingMonths ? nonHtlsPostPayment : 0);
    if (payment > 0) {
      postGracePoints.push({
        monthOffset: amortizingStartMonthOffset + m,
        amount: payment,
      });
    }
  }
  const fullTermCashflows: PolicyCashflowPoint[] = [
    ...buyerCashflows,
    ...promoPoints,
    ...postHtlsGracePoints,
    ...postGracePoints,
  ];
  const pvCostFullTerm = calculatePvCost(
    fullTermCashflows,
    opportunityRatePercent,
  );

  return {
    earlyPayoffCashflows,
    fullTermCashflows,
    pvCostEarlyPayoff,
    pvCostFullTerm,
  };
}

/**
 * Computes 2-tier LTV loan breakdown, partial principal grace schedule,
 * floating rate stress tests (+2% / +4%), and early-payoff vs full-term cashflows.
 */
export function computeLoanBreakdownAndCashflows(
  input: Readonly<ComputeLoanBreakdownInput>,
): ComputeLoanBreakdownResult {
  const {
    loanConfig,
    selectedLtvPercent,
    effectivePriceWithVat,
    firstBankDisbursementMonthOffset,
    netMonthlyRent,
    maxMonthlyPaymentBudget = null,
    opportunityRatePercent,
    buyerCashflows,
    calculatePvCost,
  } = input;

  if (!loanConfig || selectedLtvPercent <= 0) {
    return {
      loan: null,
      earlyPayoffCashflows: null,
      fullTermCashflows: null,
      pvCostEarlyPayoff: null,
      pvCostFullTerm: null,
    };
  }

  const htlsLtvApplied = Math.min(selectedLtvPercent, loanConfig.htlsLtvPercent);
  const nonHtlsLtvApplied = Math.max(
    0,
    selectedLtvPercent - loanConfig.htlsLtvPercent,
  );
  const htlsLoanAmount = Math.round(
    effectivePriceWithVat * (htlsLtvApplied / 100),
  );
  const nonHtlsLoanAmount = Math.round(
    effectivePriceWithVat * (nonHtlsLtvApplied / 100),
  );
  const totalLoanAmount = htlsLoanAmount + nonHtlsLoanAmount;
  const equityRequired = Math.max(0, effectivePriceWithVat - totalLoanAmount);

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
    htlsLoanAmount > 0 ? htlsLoanAmount * (loanConfig.htlsRate / 100 / 12) : 0;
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

  const floatingRate = loanConfig.floatingInterestRate;
  const postHtlsGraceMonths = Math.max(
    0,
    principalGraceMonths - effectiveHtlsMonths,
  );
  const amortizingStartMonthOffset =
    htlsStartMonthOffset + Math.max(effectiveHtlsMonths, principalGraceMonths);

  const nonHtlsRemainingMonthsAtHtlsEnd = Math.max(
    1,
    totalLoanMonths - effectiveHtlsMonths,
  );
  const nonHtlsRemainingBalanceAtHtlsEnd =
    nonHtlsLoanAmount > 0
      ? calculateRemainingLoanBalance(
          nonHtlsLoanAmount,
          nonHtlsInterestRate,
          totalLoanMonths,
          effectiveHtlsMonths,
        )
      : 0;
  const htlsRemainingBalanceAtHtlsEnd =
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

  // Phase 2: HTLS expired, principal grace still active -> HTLS interest-only at floating rate,
  // non-HTLS tranche keeps amortizing at floating rate.
  const htlsPostHtlsGraceMonthly =
    htlsRemainingBalanceAtHtlsEnd > 0
      ? htlsRemainingBalanceAtHtlsEnd * (floatingRate / 100 / 12)
      : 0;
  const nonHtlsPostHtlsGraceMonthly =
    nonHtlsRemainingBalanceAtHtlsEnd > 0
      ? calculateMonthlyAmortizingPayment(
          nonHtlsRemainingBalanceAtHtlsEnd,
          floatingRate,
          nonHtlsRemainingMonthsAtHtlsEnd,
        )
      : 0;
  const postHtlsGraceMonthlyPayment =
    postHtlsGraceMonths > 0
      ? htlsPostHtlsGraceMonthly + nonHtlsPostHtlsGraceMonthly
      : 0;

  // Phase 3 entry balances and remaining term after any Phase 2 period.
  const htlsBalanceAtAmortizingStart = htlsRemainingBalanceAtHtlsEnd;
  const nonHtlsBalanceAtAmortizingStart =
    nonHtlsRemainingBalanceAtHtlsEnd > 0 && postHtlsGraceMonths > 0
      ? calculateRemainingLoanBalance(
          nonHtlsRemainingBalanceAtHtlsEnd,
          floatingRate,
          nonHtlsRemainingMonthsAtHtlsEnd,
          postHtlsGraceMonths,
        )
      : nonHtlsRemainingBalanceAtHtlsEnd;
  const htlsRemainingMonths = Math.max(
    1,
    totalLoanMonths - Math.max(effectiveHtlsMonths, principalGraceMonths),
  );
  const nonHtlsRemainingMonths = Math.max(
    1,
    totalLoanMonths - Math.max(effectiveHtlsMonths, principalGraceMonths),
  );

  const computeStressedPayment = (rate: number) =>
    calculateMonthlyAmortizingPayment(
      htlsBalanceAtAmortizingStart,
      rate,
      htlsRemainingMonths,
    ) +
    calculateMonthlyAmortizingPayment(
      nonHtlsBalanceAtAmortizingStart,
      rate,
      nonHtlsRemainingMonths,
    );

  const postGraceBase = buildStressScenario({
    key: "base",
    label: `Thả nổi cơ sở (${floatingRate.toFixed(1)}%)`,
    interestRate: floatingRate,
    monthlyPayment: computeStressedPayment(floatingRate),
    netMonthlyRent,
    maxMonthlyPaymentBudget,
  });
  const postGracePlus2 = buildStressScenario({
    key: "plus2",
    label: `Thận trọng (+2%: ${(floatingRate + 2).toFixed(1)}%)`,
    interestRate: floatingRate + 2,
    monthlyPayment: computeStressedPayment(floatingRate + 2),
    netMonthlyRent,
    maxMonthlyPaymentBudget,
  });
  const postGracePlus4 = buildStressScenario({
    key: "plus4",
    label: `Áp lực (+4%: ${(floatingRate + 4).toFixed(1)}%)`,
    interestRate: floatingRate + 4,
    monthlyPayment: computeStressedPayment(floatingRate + 4),
    netMonthlyRent,
    maxMonthlyPaymentBudget,
  });

  const paymentJumpAmount = Math.max(
    0,
    postGraceBase.monthlyPayment - promoMonthlyPayment,
  );

  const loan: PolicyLoanBreakdown = {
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
    principalGraceMonths,
    postHtlsGraceMonths,
    postHtlsGraceMonthlyPayment,
    amortizingStartMonthOffset,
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

  if (totalLoanAmount <= 0) {
    return {
      loan,
      earlyPayoffCashflows: null,
      fullTermCashflows: null,
      pvCostEarlyPayoff: null,
      pvCostFullTerm: null,
    };
  }

  return {
    loan,
    ...buildLoanCashflowStreams({
      buyerCashflows,
      htlsStartMonthOffset,
      htlsEndMonthOffset,
      amortizingStartMonthOffset,
      effectiveHtlsMonths,
      effectiveGraceInHtls,
      postHtlsGraceMonths,
      htlsLoanAmount,
      htlsInterestOnlyMonthly,
      htlsAmortizingInHtlsMonthly,
      nonHtlsPromoMonthly,
      postHtlsGraceMonthlyPayment,
      htlsRemainingBalanceAtHtlsEnd,
      nonHtlsRemainingBalanceAtHtlsEnd,
      htlsBalanceAtAmortizingStart,
      nonHtlsBalanceAtAmortizingStart,
      htlsRemainingMonths,
      nonHtlsRemainingMonths,
      floatingRate,
      prepaymentFeePercent: loanConfig.prepaymentFeePercent,
      opportunityRatePercent,
      calculatePvCost,
    }),
  };
}
