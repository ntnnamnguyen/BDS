export interface InvestmentCalculatorInput {
  price: number;
  loanPcnt: number;
  interest: number;
  loanTerm: number;
  rent: number;
  appreciation: number;
  opexPcnt: number;
  forecastYears: number;
}

export interface InvestmentCalculation {
  loanAmount: number;
  equity: number;
  monthlyOpex: number;
  netRentMonthly: number;
  totalMonthlyPayment: number;
  netCashflow: number;
  futureValue: number;
  totalCapitalGain: number;
  totalNetRentAccumulated: number;
  totalProfit: number;
  annualYield: number;
  roe: number;
  totalCashOutOfPocket: number;
  effectiveRoeOnTotalCash: number;
}

export interface InvestmentReportData {
  formatPrice: string;
  formatEquity: string;
  loanPcnt: number;
  formatLoan: string;
  interest: number;
  loanTerm: number;
  formatRent: string;
  opexPcnt: number;
  formatOpex: string;
  formatMonthlyPayment: string;
  formatNetCashflow: string;
  forecastYears: number;
  roe: number;
  effectiveRoeOnTotalCash?: number;
  formatTotalCashOutOfPocket?: string;
  formatFutureValue: string;
  formatCapitalGain: string;
  formatAccumulatedRent: string;
  formatTotalProfit: string;
}

export interface RateStressCardScenario {
  key: "promo_8_5" | "float_11" | "stress_12_5";
  title: string;
  rate: number;
  monthlyPayment: number;
  netMonthlyCashflow: number;
  monthlyGap: number;
  safetyLevel: "SAFE" | "CAUTION" | "RISK";
  badgeLabel: string;
  assessmentMode: "RENTAL" | "OWNER_OCCUPIER";
}

export const DEFAULT_FORWARD_ASSUMPTIONS = {
  appreciation: 6,
  opexPcnt: 10,
  forecastYears: 5,
} as const;

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function formatVND(value: number): string {
  return vndFormatter.format(value);
}

export function clampFinite(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Clamps a finite number to `[min, max]` and rounds it to `decimals` decimal places. */
export function clampRounded(
  value: number,
  min: number,
  max: number,
  decimals = 0,
): number {
  const clamped = clampFinite(value, min, max);
  if (decimals <= 0) return Math.round(clamped);
  const scale = Math.pow(10, decimals);
  return Math.round(clamped * scale) / scale;
}

/** Computes monthly interest rate and compound growth factor for amortization formulas. */
export function toMonthlyRateFactor(
  annualRatePercent: number,
  months: number,
): { monthlyRate: number; factor: number } | null {
  if (
    !Number.isFinite(annualRatePercent) ||
    !Number.isFinite(months) ||
    annualRatePercent <= 0 ||
    months <= 0
  ) {
    return null;
  }
  const monthlyRate = annualRatePercent / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);
  if (factor <= 1 || Number.isNaN(factor)) return null;
  return { monthlyRate, factor };
}

export function calculateMonthlyAmortizingPayment(
  principal: number,
  annualRatePercent: number,
  months: number,
): number {
  if (
    !Number.isFinite(principal) ||
    !Number.isFinite(months) ||
    principal <= 0 ||
    months <= 0
  ) {
    return 0;
  }
  const compound = toMonthlyRateFactor(annualRatePercent, months);
  if (!compound) return principal / months;
  if (!Number.isFinite(compound.factor)) {
    return principal * compound.monthlyRate;
  }
  return (principal * compound.monthlyRate * compound.factor) / (compound.factor - 1);
}

export function calculateRemainingLoanBalance(
  principal: number,
  annualRatePercent: number,
  totalMonths: number,
  paidMonths: number,
): number {
  if (principal <= 0 || totalMonths <= 0 || paidMonths >= totalMonths) return 0;
  if (paidMonths <= 0) return principal;

  const totalCompound = toMonthlyRateFactor(annualRatePercent, totalMonths);
  const paidCompound = toMonthlyRateFactor(annualRatePercent, paidMonths);
  if (!totalCompound || !paidCompound) {
    return principal * (1 - paidMonths / totalMonths);
  }
  return Math.max(
    0,
    principal *
      ((totalCompound.factor - paidCompound.factor) / (totalCompound.factor - 1)),
  );
}

export function calculateMaxAmortizingLoan(
  monthlyPaymentCapacity: number,
  annualRatePercent: number,
  months: number,
): number {
  if (monthlyPaymentCapacity <= 0 || months <= 0) return 0;
  const compound = toMonthlyRateFactor(annualRatePercent, months);
  if (!compound) return monthlyPaymentCapacity * months;
  return (
    (monthlyPaymentCapacity * (compound.factor - 1)) /
    (compound.monthlyRate * compound.factor)
  );
}

export function calculateInvestment(
  input: Readonly<InvestmentCalculatorInput>,
): InvestmentCalculation {
  const {
    price,
    loanPcnt,
    interest,
    loanTerm,
    rent,
    appreciation,
    opexPcnt,
    forecastYears,
  } = input;

  const loanAmount = (price * loanPcnt) / 100;
  const equity = price - loanAmount;
  const monthlyOpex = rent * (opexPcnt / 100);
  const netRentMonthly = rent - monthlyOpex;
  const loanMonths = Math.max(0, Math.round(loanTerm * 12));
  const totalMonthlyPayment = calculateMonthlyAmortizingPayment(
    loanAmount,
    interest,
    loanMonths,
  );
  const netCashflow = netRentMonthly - totalMonthlyPayment;
  const futureValue = price * Math.pow(1 + appreciation / 100, forecastYears);
  const totalCapitalGain = futureValue - price;
  const forecastMonths = Math.max(0, Math.round(forecastYears * 12));
  const paidMonths = Math.min(forecastMonths, loanMonths);
  const remainingLoanBalance = calculateRemainingLoanBalance(
    loanAmount,
    interest,
    loanMonths,
    paidMonths,
  );
  const principalPaid = Math.max(0, loanAmount - remainingLoanBalance);
  const totalInterestPaid = Math.max(
    0,
    totalMonthlyPayment * paidMonths - principalPaid,
  );
  const totalNetRentAccumulated =
    netRentMonthly * forecastMonths - totalInterestPaid;
  const totalProfit = totalCapitalGain + totalNetRentAccumulated;
  const annualYield = price > 0 ? ((netRentMonthly * 12) / price) * 100 : 0;
  const roe =
    equity > 0 && forecastYears > 0
      ? (totalProfit / forecastYears / equity) * 100
      : 0;
  const totalCashOutOfPocket =
    equity + (netCashflow < 0 ? Math.abs(netCashflow) * forecastMonths : 0);
  const effectiveRoeOnTotalCash =
    totalCashOutOfPocket > 0 && forecastYears > 0
      ? (totalProfit / forecastYears / totalCashOutOfPocket) * 100
      : 0;

  return {
    loanAmount,
    equity,
    monthlyOpex,
    netRentMonthly,
    totalMonthlyPayment,
    netCashflow,
    futureValue,
    totalCapitalGain,
    totalNetRentAccumulated,
    totalProfit,
    annualYield,
    roe,
    totalCashOutOfPocket,
    effectiveRoeOnTotalCash,
  };
}

export function createInvestmentReportData(
  input: Readonly<InvestmentCalculatorInput>,
  calculation: Readonly<InvestmentCalculation>,
): InvestmentReportData {
  return {
    formatPrice: formatVND(input.price),
    formatEquity: formatVND(calculation.equity),
    loanPcnt: input.loanPcnt,
    formatLoan: formatVND(calculation.loanAmount),
    interest: input.interest,
    loanTerm: input.loanTerm,
    formatRent: formatVND(input.rent),
    opexPcnt: input.opexPcnt,
    formatOpex: formatVND(calculation.monthlyOpex),
    formatMonthlyPayment: formatVND(calculation.totalMonthlyPayment),
    formatNetCashflow: formatVND(calculation.netCashflow),
    forecastYears: input.forecastYears,
    roe: Number(calculation.roe.toFixed(2)),
    effectiveRoeOnTotalCash: Number(
      calculation.effectiveRoeOnTotalCash.toFixed(2),
    ),
    formatTotalCashOutOfPocket: formatVND(calculation.totalCashOutOfPocket),
    formatFutureValue: formatVND(calculation.futureValue),
    formatCapitalGain: formatVND(calculation.totalCapitalGain),
    formatAccumulatedRent: formatVND(calculation.totalNetRentAccumulated),
    formatTotalProfit: formatVND(calculation.totalProfit),
  };
}

const STRESS_RATE_SPECS = [
  { key: "promo_8_5" as const, title: "Kịch bản 1 · Ưu đãi", rate: 8.5 },
  { key: "float_11" as const, title: "Kịch bản 2 · Thả nổi", rate: 11.0 },
  { key: "stress_12_5" as const, title: "Kịch bản 3 · Căng thẳng", rate: 12.5 },
] as const;

export function calculateInterestStressScenarios(input: {
  loanAmount: number;
  loanTermYears: number;
  netMonthlyRent: number;
}): RateStressCardScenario[] {
  const { loanAmount, loanTermYears, netMonthlyRent } = input;
  const totalMonths = Math.max(1, Math.round(loanTermYears) * 12);

  return STRESS_RATE_SPECS.map((spec) => {
    const monthlyPayment = calculateMonthlyAmortizingPayment(
      Math.max(0, loanAmount),
      spec.rate,
      totalMonths,
    );
    const netMonthlyCashflow = netMonthlyRent - monthlyPayment;
    const monthlyGap = Math.max(0, monthlyPayment - netMonthlyRent);

    const assessmentMode: RateStressCardScenario["assessmentMode"] =
      netMonthlyRent > 0 ? "RENTAL" : "OWNER_OCCUPIER";

    let safetyLevel: RateStressCardScenario["safetyLevel"] = "SAFE";
    let badgeLabel = "AN TOÀN";
    if (assessmentMode === "RENTAL") {
      if (monthlyGap > 0) {
        if (monthlyGap > netMonthlyRent * 0.85 || spec.rate >= 12) {
          safetyLevel = "RISK";
          badgeLabel = "RỦI RO ÁP LỰC";
        } else if (monthlyGap > netMonthlyRent * 0.45 || spec.rate >= 10.5) {
          safetyLevel = "CAUTION";
          badgeLabel = "NGƯỠNG LƯU Ý";
        }
      }
    } else if (monthlyPayment <= 0) {
      safetyLevel = "SAFE";
      badgeLabel = "KHÔNG VAY";
    } else if (spec.rate >= 12) {
      safetyLevel = "RISK";
      badgeLabel = "SỐC LÃI SUẤT";
    } else if (spec.rate >= 10.5) {
      safetyLevel = "CAUTION";
      badgeLabel = "THẢ NỔI CƠ SỞ";
    } else {
      safetyLevel = "SAFE";
      badgeLabel = "MỨC ƯU ĐÃI";
    }

    return {
      key: spec.key,
      title: spec.title,
      rate: spec.rate,
      monthlyPayment,
      netMonthlyCashflow,
      monthlyGap,
      safetyLevel,
      badgeLabel,
      assessmentMode,
    };
  });
}
