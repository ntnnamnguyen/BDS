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
  formatFutureValue: string;
  formatCapitalGain: string;
  formatAccumulatedRent: string;
  formatTotalProfit: string;
}

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function formatVND(value: number): string {
  return vndFormatter.format(value);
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
    formatFutureValue: formatVND(calculation.futureValue),
    formatCapitalGain: formatVND(calculation.totalCapitalGain),
    formatAccumulatedRent: formatVND(calculation.totalNetRentAccumulated),
    formatTotalProfit: formatVND(calculation.totalProfit),
  };
}

export type ProjectPaymentOptionKey =
  | "early_payment"
  | "installment"
  | "htls_loan";

export interface ProjectPaymentInstallmentMilestone {
  label: string;
  monthOffset: number;
  percent: number;
}

export interface ProjectPaymentComparisonInput {
  propertyPrice: number;
  monthlyRent: number;
  opexPercent?: number;
  earlyDiscountPercent: number;
  gracePeriodMonths: number;
  ltvPercent: number;
  promoInterestRate: number;
  floatingInterestRate: number;
  loanTermYears: number;
  opportunityCostRate?: number;
  installmentMilestones?: readonly ProjectPaymentInstallmentMilestone[];
}

export interface StressTestScenarioResult {
  key: "base" | "plus2" | "plus4";
  label: string;
  interestRate: number;
  monthlyPayment: number;
  netMonthlyCashflow: number;
  monthlyOutOfPocket: number;
  pressureLevel: "positive" | "moderate" | "high";
}

export interface InstallmentMilestoneBreakdown {
  label: string;
  monthOffset: number;
  percent: number;
  amount: number;
  cumulativePercent: number;
  cumulativeAmount: number;
}

export interface ProjectPaymentComparisonResult {
  propertyPrice: number;
  grossMonthlyRent: number;
  netMonthlyRent: number;
  earlyPayment: {
    discountPercent: number;
    discountAmount: number;
    effectivePrice: number;
    capitalRequired: number;
    opportunityCostAnnual: number;
    netMonthlyCashflow: number;
    paybackYears: number | null;
  };
  installment: {
    milestones: InstallmentMilestoneBreakdown[];
    totalScheduledPercent: number;
    capitalRequiredUntilHandover: number;
    handoverMonthOffset: number;
    netMonthlyCashflowAfterHandover: number;
  };
  htlsLoan: {
    ltvPercent: number;
    loanAmount: number;
    equityRequired: number;
    gracePeriodMonths: number;
    promoInterestRate: number;
    promoMonthlyPayment: number;
    promoNetMonthlyCashflow: number;
    postGraceBase: StressTestScenarioResult;
    postGracePlus2: StressTestScenarioResult;
    postGracePlus4: StressTestScenarioResult;
    paymentJumpAmount: number;
    hasHighStressWarning: boolean;
    warningMessage: string | null;
  };
}

const DEFAULT_INSTALLMENT_MILESTONES: readonly ProjectPaymentInstallmentMilestone[] =
  [
    { label: "Đặt cọc & Ký HĐMB", monthOffset: 0, percent: 25 },
    { label: "Đợt 2 — Thi công phần thân", monthOffset: 6, percent: 20 },
    { label: "Đợt 3 — Cất nóc dự án", monthOffset: 12, percent: 25 },
    { label: "Đợt 4 — Bàn giao căn hộ", monthOffset: 24, percent: 25 },
    { label: "Đợt 5 — Nhận Sổ hồng", monthOffset: 30, percent: 5 },
  ];

function clampFinite(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function calculateMonthlyAmortizingPayment(
  principal: number,
  annualRatePercent: number,
  months: number,
): number {
  if (principal <= 0 || months <= 0) return 0;
  if (annualRatePercent <= 0) return principal / months;

  const monthlyRate = annualRatePercent / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);
  if (!Number.isFinite(factor) || factor <= 1) {
    return principal / months;
  }
  return (principal * monthlyRate * factor) / (factor - 1);
}

function calculateRemainingLoanBalance(
  principal: number,
  annualRatePercent: number,
  totalMonths: number,
  paidMonths: number,
): number {
  if (principal <= 0 || totalMonths <= 0 || paidMonths >= totalMonths) return 0;
  if (paidMonths <= 0) return principal;
  if (annualRatePercent <= 0) {
    return principal * (1 - paidMonths / totalMonths);
  }

  const monthlyRate = annualRatePercent / 100 / 12;
  const totalFactor = Math.pow(1 + monthlyRate, totalMonths);
  const paidFactor = Math.pow(1 + monthlyRate, paidMonths);
  if (!Number.isFinite(totalFactor) || !Number.isFinite(paidFactor) || totalFactor <= 1) {
    return principal * (1 - paidMonths / totalMonths);
  }
  return Math.max(0, principal * ((totalFactor - paidFactor) / (totalFactor - 1)));
}

function buildStressScenario(
  key: StressTestScenarioResult["key"],
  label: string,
  interestRate: number,
  loanAmount: number,
  remainingMonths: number,
  netMonthlyRent: number,
): StressTestScenarioResult {
  const monthlyPayment = calculateMonthlyAmortizingPayment(
    loanAmount,
    interestRate,
    remainingMonths,
  );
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

export interface RateStressCardScenario {
  key: "promo_8_5" | "float_11" | "stress_12_5";
  title: string;
  rate: number;
  monthlyPayment: number;
  netMonthlyCashflow: number;
  monthlyGap: number;
  safetyLevel: "SAFE" | "CAUTION" | "RISK";
  badgeLabel: string;
}

export function calculateInterestStressScenarios(input: {
  loanAmount: number;
  loanTermYears: number;
  netMonthlyRent: number;
}): RateStressCardScenario[] {
  const { loanAmount, loanTermYears, netMonthlyRent } = input;
  const totalMonths = Math.max(1, Math.round(loanTermYears) * 12);

  const specs = [
    { key: "promo_8_5" as const, title: "Kịch bản 1 · Ưu đãi", rate: 8.5 },
    { key: "float_11" as const, title: "Kịch bản 2 · Thả nổi", rate: 11.0 },
    { key: "stress_12_5" as const, title: "Kịch bản 3 · Căng thẳng", rate: 12.5 },
  ];

  return specs.map((spec) => {
    const monthlyPayment = calculateMonthlyAmortizingPayment(
      Math.max(0, loanAmount),
      spec.rate,
      totalMonths,
    );
    const netMonthlyCashflow = netMonthlyRent - monthlyPayment;
    const monthlyGap = Math.max(0, monthlyPayment - netMonthlyRent);

    let safetyLevel: RateStressCardScenario["safetyLevel"] = "SAFE";
    let badgeLabel = "AN TOÀN";
    if (monthlyGap > 0) {
      if (netMonthlyRent <= 0 || monthlyGap > netMonthlyRent * 0.85 || spec.rate >= 12) {
        safetyLevel = "RISK";
        badgeLabel = "RỦI RO ÁP LỰC";
      } else if (monthlyGap > netMonthlyRent * 0.45 || spec.rate >= 10.5) {
        safetyLevel = "CAUTION";
        badgeLabel = "NGƯỠNG LƯU Ý";
      }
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
    };
  });
}

export function calculateProjectPaymentComparison(
  input: Readonly<ProjectPaymentComparisonInput>,
): ProjectPaymentComparisonResult {
  const propertyPrice = Math.max(0, Number.isFinite(input.propertyPrice) ? input.propertyPrice : 0);
  const grossMonthlyRent = Math.max(0, Number.isFinite(input.monthlyRent) ? input.monthlyRent : 0);
  const opexPercent = clampFinite(input.opexPercent ?? 0, 0, 80);
  const netMonthlyRent = grossMonthlyRent * (1 - opexPercent / 100);

  const earlyDiscountPercent = clampFinite(input.earlyDiscountPercent, 0, 50);
  const ltvPercent = clampFinite(input.ltvPercent, 0, 95);
  const loanTermYears = Math.round(clampFinite(input.loanTermYears, 1, 40));
  const totalLoanMonths = loanTermYears * 12;
  const gracePeriodMonths = Math.round(
    clampFinite(input.gracePeriodMonths, 0, totalLoanMonths),
  );
  const promoInterestRate = clampFinite(input.promoInterestRate, 0, 30);
  const floatingInterestRate = clampFinite(input.floatingInterestRate, 0, 30);
  const opportunityCostRate = clampFinite(input.opportunityCostRate ?? 6, 0, 30);

  // Phương án 1: Thanh toán sớm (chiết khấu trực tiếp vào giá bán)
  const discountAmount = propertyPrice * (earlyDiscountPercent / 100);
  const effectivePrice = Math.max(0, propertyPrice - discountAmount);
  const opportunityCostAnnual = effectivePrice * (opportunityCostRate / 100);
  const netAnnualRent = netMonthlyRent * 12;
  const paybackYears =
    effectivePrice > 0 && netAnnualRent > 0 ? effectivePrice / netAnnualRent : null;

  // Phương án 2: Thanh toán theo tiến độ
  const sourceMilestones =
    input.installmentMilestones && input.installmentMilestones.length > 0
      ? input.installmentMilestones
      : DEFAULT_INSTALLMENT_MILESTONES;

  let cumulativePercent = 0;
  let cumulativeAmount = 0;
  let maxMonthOffset = 0;
  const milestones: InstallmentMilestoneBreakdown[] = sourceMilestones.map((item) => {
    const percent = clampFinite(item.percent, 0, 100);
    const monthOffset = Math.max(0, Math.round(item.monthOffset));
    const amount = propertyPrice * (percent / 100);
    cumulativePercent += percent;
    cumulativeAmount += amount;
    if (monthOffset > maxMonthOffset) maxMonthOffset = monthOffset;

    return {
      label: item.label,
      monthOffset,
      percent,
      amount,
      cumulativePercent,
      cumulativeAmount,
    };
  });

  // Phương án 3: Vay ngân hàng có HTLS (2 giai đoạn: trong ân hạn -> thả nổi)
  const loanAmount = propertyPrice * (ltvPercent / 100);
  const equityRequired = Math.max(0, propertyPrice - loanAmount);
  const promoMonthlyPayment =
    gracePeriodMonths > 0 && loanAmount > 0
      ? loanAmount * (promoInterestRate / 100 / 12)
      : 0;
  const promoNetMonthlyCashflow = netMonthlyRent - promoMonthlyPayment;
  const remainingMonths = Math.max(1, totalLoanMonths - gracePeriodMonths);

  const postGraceBase = buildStressScenario(
    "base",
    `Thả nổi cơ sở (${floatingInterestRate.toFixed(1)}%)`,
    floatingInterestRate,
    loanAmount,
    remainingMonths,
    netMonthlyRent,
  );
  const postGracePlus2 = buildStressScenario(
    "plus2",
    `Thận trọng (+2%: ${(floatingInterestRate + 2).toFixed(1)}%)`,
    floatingInterestRate + 2,
    loanAmount,
    remainingMonths,
    netMonthlyRent,
  );
  const postGracePlus4 = buildStressScenario(
    "plus4",
    `Áp lực (+4%: ${(floatingInterestRate + 4).toFixed(1)}%)`,
    floatingInterestRate + 4,
    loanAmount,
    remainingMonths,
    netMonthlyRent,
  );

  const paymentJumpAmount = Math.max(
    0,
    postGraceBase.monthlyPayment - promoMonthlyPayment,
  );
  const hasHighStressWarning =
    loanAmount > 0 &&
    (postGracePlus2.pressureLevel === "high" || postGracePlus4.pressureLevel === "high");

  let warningMessage: string | null = null;
  if (loanAmount > 0 && postGracePlus2.monthlyOutOfPocket > 0) {
    warningMessage =
      postGracePlus2.pressureLevel === "high"
        ? `Áp lực bù tiền cao: khi lãi suất lên ${(floatingInterestRate + 2).toFixed(1)}%/năm, anh/chị cần bù thêm ${formatVND(Math.round(postGracePlus2.monthlyOutOfPocket))}/tháng sau tiền thuê.`
        : `Sau hết ân hạn, nếu lãi suất tăng +2%, dòng tiền cần bù khoảng ${formatVND(Math.round(postGracePlus2.monthlyOutOfPocket))}/tháng.`;
  }

  return {
    propertyPrice,
    grossMonthlyRent,
    netMonthlyRent,
    earlyPayment: {
      discountPercent: earlyDiscountPercent,
      discountAmount,
      effectivePrice,
      capitalRequired: effectivePrice,
      opportunityCostAnnual,
      netMonthlyCashflow: netMonthlyRent,
      paybackYears,
    },
    installment: {
      milestones,
      totalScheduledPercent: cumulativePercent,
      capitalRequiredUntilHandover: cumulativeAmount,
      handoverMonthOffset: maxMonthOffset,
      netMonthlyCashflowAfterHandover: netMonthlyRent,
    },
    htlsLoan: {
      ltvPercent,
      loanAmount,
      equityRequired,
      gracePeriodMonths,
      promoInterestRate,
      promoMonthlyPayment,
      promoNetMonthlyCashflow,
      postGraceBase,
      postGracePlus2,
      postGracePlus4,
      paymentJumpAmount,
      hasHighStressWarning,
      warningMessage,
    },
  };
}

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

function calculateMaxAmortizingLoan(
  monthlyPaymentCapacity: number,
  annualRatePercent: number,
  months: number,
): number {
  if (monthlyPaymentCapacity <= 0 || months <= 0) return 0;
  if (annualRatePercent <= 0) return monthlyPaymentCapacity * months;

  const monthlyRate = annualRatePercent / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, months);
  if (!Number.isFinite(factor) || factor <= 1) {
    return monthlyPaymentCapacity * months;
  }
  return (monthlyPaymentCapacity * (factor - 1)) / (monthlyRate * factor);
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

export type AnalysisMode = "forward" | "reverse";

export interface AnalysisShareState {
  mode: AnalysisMode;
  price: number;
  loan: number;
  rate: number;
  term: number;
  rent: number;
  equity: number;
  cap: number;
  ref?: string;
}

export type AnalysisSearchParamsInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>
  | null
  | undefined;

export const ANALYSIS_PARAM_BOUNDS = {
  price: { min: 1_500_000_000, max: 150_000_000_000, default: 18_000_000_000 },
  loan: { min: 0, max: 80, default: 50 },
  rate: { min: 5, max: 15, defaultForward: 8.5, defaultReverse: 11 },
  term: { min: 5, max: 35, default: 20 },
  rent: { min: 0, max: 250_000_000, defaultReverse: 0 },
  equity: { min: 500_000_000, max: 50_000_000_000, default: 6_000_000_000 },
  cap: { min: 0, max: 200_000_000, default: 40_000_000 },
  refMaxLength: 80,
} as const;

export function resolveDefaultRentForPrice(price: number): number {
  if (price >= 45_000_000_000) return 115_000_000;
  if (price >= 15_000_000_000) return 55_000_000;
  if (price >= 9_000_000_000) return 40_000_000;
  if (price >= 6_000_000_000) return 26_000_000;
  return 16_000_000;
}

function readSearchParamValue(
  params: AnalysisSearchParamsInput,
  key: string,
): string | undefined {
  if (!params) return undefined;
  if (params instanceof URLSearchParams) {
    return params.get(key) ?? undefined;
  }
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function parseClampedParamNumber(
  raw: string | undefined,
  min: number,
  max: number,
  fallback: number,
  decimals?: number,
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  const clamped = Math.min(max, Math.max(min, parsed));
  if (decimals === undefined) return clamped;
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

function sanitizeAnalysisRef(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (!normalized) return undefined;
  return normalized.slice(0, ANALYSIS_PARAM_BOUNDS.refMaxLength);
}

export function parseAnalysisSearchParams(
  params: AnalysisSearchParamsInput,
): AnalysisShareState {
  const rawMode = readSearchParamValue(params, "mode");
  const mode: AnalysisMode = rawMode === "reverse" ? "reverse" : "forward";

  const price = parseClampedParamNumber(
    readSearchParamValue(params, "price"),
    ANALYSIS_PARAM_BOUNDS.price.min,
    ANALYSIS_PARAM_BOUNDS.price.max,
    ANALYSIS_PARAM_BOUNDS.price.default,
    0,
  );
  const loan = parseClampedParamNumber(
    readSearchParamValue(params, "loan"),
    ANALYSIS_PARAM_BOUNDS.loan.min,
    ANALYSIS_PARAM_BOUNDS.loan.max,
    ANALYSIS_PARAM_BOUNDS.loan.default,
    0,
  );
  const rate = parseClampedParamNumber(
    readSearchParamValue(params, "rate"),
    ANALYSIS_PARAM_BOUNDS.rate.min,
    ANALYSIS_PARAM_BOUNDS.rate.max,
    mode === "reverse"
      ? ANALYSIS_PARAM_BOUNDS.rate.defaultReverse
      : ANALYSIS_PARAM_BOUNDS.rate.defaultForward,
    1,
  );
  const term = parseClampedParamNumber(
    readSearchParamValue(params, "term"),
    ANALYSIS_PARAM_BOUNDS.term.min,
    ANALYSIS_PARAM_BOUNDS.term.max,
    ANALYSIS_PARAM_BOUNDS.term.default,
    0,
  );
  const defaultRent =
    mode === "reverse"
      ? ANALYSIS_PARAM_BOUNDS.rent.defaultReverse
      : resolveDefaultRentForPrice(price);
  const rent = parseClampedParamNumber(
    readSearchParamValue(params, "rent"),
    ANALYSIS_PARAM_BOUNDS.rent.min,
    ANALYSIS_PARAM_BOUNDS.rent.max,
    defaultRent,
    0,
  );
  const equity = parseClampedParamNumber(
    readSearchParamValue(params, "equity"),
    ANALYSIS_PARAM_BOUNDS.equity.min,
    ANALYSIS_PARAM_BOUNDS.equity.max,
    ANALYSIS_PARAM_BOUNDS.equity.default,
    0,
  );
  const cap = parseClampedParamNumber(
    readSearchParamValue(params, "cap"),
    ANALYSIS_PARAM_BOUNDS.cap.min,
    ANALYSIS_PARAM_BOUNDS.cap.max,
    ANALYSIS_PARAM_BOUNDS.cap.default,
    0,
  );
  const ref = sanitizeAnalysisRef(readSearchParamValue(params, "ref"));

  return {
    mode,
    price,
    loan,
    rate,
    term,
    rent,
    equity,
    cap,
    ...(ref ? { ref } : {}),
  };
}

export function buildAnalysisSharePath(
  state: Readonly<Partial<AnalysisShareState>>,
): string {
  const mode: AnalysisMode = state.mode === "reverse" ? "reverse" : "forward";
  const search = new URLSearchParams();
  search.set("mode", mode);

  const term = Math.round(
    clampFinite(
      state.term ?? ANALYSIS_PARAM_BOUNDS.term.default,
      ANALYSIS_PARAM_BOUNDS.term.min,
      ANALYSIS_PARAM_BOUNDS.term.max,
    ),
  );
  const rate =
    Math.round(
      clampFinite(
        state.rate ??
          (mode === "reverse"
            ? ANALYSIS_PARAM_BOUNDS.rate.defaultReverse
            : ANALYSIS_PARAM_BOUNDS.rate.defaultForward),
        ANALYSIS_PARAM_BOUNDS.rate.min,
        ANALYSIS_PARAM_BOUNDS.rate.max,
      ) * 10,
    ) / 10;

  if (mode === "reverse") {
    const equity = Math.round(
      clampFinite(
        state.equity ?? ANALYSIS_PARAM_BOUNDS.equity.default,
        ANALYSIS_PARAM_BOUNDS.equity.min,
        ANALYSIS_PARAM_BOUNDS.equity.max,
      ),
    );
    const cap = Math.round(
      clampFinite(
        state.cap ?? ANALYSIS_PARAM_BOUNDS.cap.default,
        ANALYSIS_PARAM_BOUNDS.cap.min,
        ANALYSIS_PARAM_BOUNDS.cap.max,
      ),
    );
    const rent = Math.round(
      clampFinite(
        state.rent ?? ANALYSIS_PARAM_BOUNDS.rent.defaultReverse,
        ANALYSIS_PARAM_BOUNDS.rent.min,
        ANALYSIS_PARAM_BOUNDS.rent.max,
      ),
    );
    search.set("equity", String(equity));
    search.set("cap", String(cap));
    search.set("rate", String(rate));
    search.set("term", String(term));
    if (rent > 0) {
      search.set("rent", String(rent));
    }
  } else {
    const price = Math.round(
      clampFinite(
        state.price ?? ANALYSIS_PARAM_BOUNDS.price.default,
        ANALYSIS_PARAM_BOUNDS.price.min,
        ANALYSIS_PARAM_BOUNDS.price.max,
      ),
    );
    const loan = Math.round(
      clampFinite(
        state.loan ?? ANALYSIS_PARAM_BOUNDS.loan.default,
        ANALYSIS_PARAM_BOUNDS.loan.min,
        ANALYSIS_PARAM_BOUNDS.loan.max,
      ),
    );
    const rent = Math.round(
      clampFinite(
        state.rent ?? resolveDefaultRentForPrice(price),
        ANALYSIS_PARAM_BOUNDS.rent.min,
        ANALYSIS_PARAM_BOUNDS.rent.max,
      ),
    );
    search.set("price", String(price));
    search.set("loan", String(loan));
    search.set("rate", String(rate));
    search.set("term", String(term));
    search.set("rent", String(rent));
  }

  const ref = sanitizeAnalysisRef(state.ref);
  if (ref) {
    search.set("ref", ref);
  }

  return `/analysis?${search.toString()}`;
}
