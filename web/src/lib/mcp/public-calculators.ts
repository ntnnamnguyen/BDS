import { absoluteUrl, siteConfig } from "@/config/site";
import {
  calculateInterestStressScenarios,
  calculateInvestment,
} from "@/features/investment/amortization";
import { calculateLivingCostBreakdown } from "@/features/investment/living-cost";
import {
  calculateReverseSafeBudget,
  formatBudgetRangeLabel,
  REVERSE_SAFETY_DEFAULTS,
} from "@/features/investment/reverse-budget";
import { buildAnalysisSharePath } from "@/features/investment/share-params";
import type {
  CalculateLivingCostsInput,
  CalculateMortgageStressTestInput,
  CalculateSafeBudgetInput,
} from "@/lib/mcp/public-tool-schemas";
import { GEO_REFERENCE_DISCLAIMER } from "@/lib/seo/geo-markdown";

export function runMortgageStressTestTool(
  input: CalculateMortgageStressTestInput,
) {
  const calc = calculateInvestment({
    price: input.priceVnd,
    loanPcnt: input.loanPercent,
    interest: input.interestRatePercent,
    loanTerm: input.loanTermYears,
    rent: input.monthlyRentVnd,
    appreciation: input.appreciationPercent,
    opexPcnt: input.opexPercent,
    forecastYears: input.forecastYears,
  });

  const stressScenarios = calculateInterestStressScenarios({
    loanAmount: calc.loanAmount,
    loanTermYears: input.loanTermYears,
    netMonthlyRent: calc.netRentMonthly,
  });

  const analysisUrl = absoluteUrl(
    buildAnalysisSharePath({
      mode: "forward",
      price: input.priceVnd,
      loan: input.loanPercent,
      rate: input.interestRatePercent,
      term: input.loanTermYears,
      rent: input.monthlyRentVnd,
      ref: input.projectName,
    }),
  );

  return {
    inputs: input,
    summary: {
      equityVnd: Math.round(calc.equity),
      loanAmountVnd: Math.round(calc.loanAmount),
      monthlyOpexVnd: Math.round(calc.monthlyOpex),
      netRentMonthlyVnd: Math.round(calc.netRentMonthly),
      totalMonthlyPaymentVnd: Math.round(calc.totalMonthlyPayment),
      netMonthlyCashflowVnd: Math.round(calc.netCashflow),
      annualYieldPercent: Number(calc.annualYield.toFixed(2)),
      roePercent: Number(calc.roe.toFixed(2)),
      futureValueVnd: Math.round(calc.futureValue),
      totalCapitalGainVnd: Math.round(calc.totalCapitalGain),
      totalNetRentAccumulatedVnd: Math.round(calc.totalNetRentAccumulated),
      totalProfitVnd: Math.round(calc.totalProfit),
    },
    stressScenarios,
    source: {
      name: siteConfig.name,
      url: absoluteUrl("/analysis"),
    },
    disclaimer: GEO_REFERENCE_DISCLAIMER,
    deepLinks: {
      analysisUrl,
    },
  };
}

export function runSafeBudgetTool(input: CalculateSafeBudgetInput) {
  const reserveMonths = input.includeSafetyBuffer
    ? REVERSE_SAFETY_DEFAULTS.reserveMonths
    : 0;
  const hiddenCostPercent = input.includeSafetyBuffer
    ? REVERSE_SAFETY_DEFAULTS.hiddenCostPercent
    : 0;

  const result = calculateReverseSafeBudget({
    equity: input.equityVnd,
    maxMonthlyPayment: input.maxMonthlyPaymentVnd,
    stressInterestRate: input.stressInterestRatePercent,
    loanTermYears: input.loanTermYears,
    estimatedRent: input.estimatedRentVnd,
    reserveMonths,
    hiddenCostPercent,
    maxBankLtvPercent: input.maxBankLtvPercent,
  });

  const safeBudgetLabel = formatBudgetRangeLabel(
    result.safeBudgetMin,
    result.safeBudgetMax,
  );

  const analysisUrl = absoluteUrl(
    buildAnalysisSharePath({
      mode: "reverse",
      equity: input.equityVnd,
      cap: input.maxMonthlyPaymentVnd,
      rate: input.stressInterestRatePercent,
      term: input.loanTermYears,
      rent: input.estimatedRentVnd,
      buffer: input.includeSafetyBuffer,
      maxLtv: input.maxBankLtvPercent,
    }),
  );

  return {
    inputs: input,
    safeBudgetMin: result.safeBudgetMin,
    safeBudgetMax: result.safeBudgetMax,
    safeBudgetLabel,
    recommendedLoan: result.recommendedLoan,
    maxSafeLoan: result.maxSafeLoan,
    recommendedLtvPercent: result.recommendedLtvPercent,
    effectiveLtvPercent: result.effectiveLtvPercent,
    limitingFactor: result.limitingFactor,
    reserveAmount: result.reserveAmount,
    reserveMonths: result.reserveMonths,
    hiddenCostPercent: result.hiddenCostPercent,
    usableEquityForMin: result.usableEquityForMin,
    usableEquityForMax: result.usableEquityForMax,
    monthlyPaymentAtMin: result.monthlyPaymentAtMin,
    monthlyPaymentAtMax: result.monthlyPaymentAtMax,
    source: {
      name: siteConfig.name,
      url: absoluteUrl("/analysis?mode=reverse"),
    },
    disclaimer: GEO_REFERENCE_DISCLAIMER,
    deepLinks: {
      analysisUrl,
    },
  };
}

export function runLivingCostsTool(input: CalculateLivingCostsInput) {
  const kpbtEstimated = input.kpbtAmountVnd === undefined;
  const kpbtAmountVnd =
    input.kpbtAmountVnd ?? Math.round((input.propertyPriceVnd / 1.1) * 0.02);

  const result = calculateLivingCostBreakdown({
    propertyPrice: input.propertyPriceVnd,
    areaSqm: input.areaSqm,
    equityUntilHandover: input.equityUntilHandoverVnd,
    kpbtAmount: kpbtAmountVnd,
    equityIncludesKpbt: input.equityIncludesKpbt,
    postGraceMonthlyPayment: input.postGraceMonthlyPaymentVnd,
    finishTier: input.finishTier,
    customFinishCostPerSqm: input.customFinishCostPerSqmVnd ?? null,
    managementFeePerSqm: input.managementFeePerSqmVnd,
    carSlots: input.carSlots,
    motorbikeSlots: input.motorbikeSlots,
    registrationFeeRatePercent: input.registrationFeeRatePercent,
  });

  const analysisUrl = absoluteUrl(
    buildAnalysisSharePath({
      mode: "forward",
      price: input.propertyPriceVnd,
    }),
  );

  return {
    inputs: {
      ...input,
      kpbtAmountVnd,
      kpbtEstimated,
    },
    moveInOneTime: result.moveInOneTime,
    monthlyOngoing: result.monthlyOngoing,
    source: {
      name: siteConfig.name,
      url: absoluteUrl("/analysis"),
    },
    disclaimer: GEO_REFERENCE_DISCLAIMER,
    deepLinks: {
      analysisUrl,
    },
  };
}
