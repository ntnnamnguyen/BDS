import {
  calculateMonthlyAmortizingPayment,
  clampFinite,
  formatVND,
} from "@/features/investment/amortization";

export type ProjectPaymentOptionKey =
  | "early_payment"
  | "installment"
  | "htls_loan";

export interface ProjectPaymentInstallmentMilestone {
  label: string;
  monthOffset: number;
  percent: number;
  timingLabel?: string;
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

export interface BuildStressScenarioInput {
  key: StressTestScenarioResult["key"];
  label: string;
  interestRate: number;
  monthlyPayment: number;
  netMonthlyRent: number;
}

export function buildStressScenario(
  input: Readonly<BuildStressScenarioInput>,
): StressTestScenarioResult {
  const { key, label, interestRate, monthlyPayment, netMonthlyRent } = input;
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

function buildAmortizedStressScenario(
  key: StressTestScenarioResult["key"],
  label: string,
  interestRate: number,
  loanAmount: number,
  remainingMonths: number,
  netMonthlyRent: number,
): StressTestScenarioResult {
  return buildStressScenario({
    key,
    label,
    interestRate,
    monthlyPayment: calculateMonthlyAmortizingPayment(
      loanAmount,
      interestRate,
      remainingMonths,
    ),
    netMonthlyRent,
  });
}

export function calculateProjectPaymentComparison(
  input: Readonly<ProjectPaymentComparisonInput>,
): ProjectPaymentComparisonResult {
  const propertyPrice = Math.max(
    0,
    Number.isFinite(input.propertyPrice) ? input.propertyPrice : 0,
  );
  const grossMonthlyRent = Math.max(
    0,
    Number.isFinite(input.monthlyRent) ? input.monthlyRent : 0,
  );
  const opexPercent = clampFinite(input.opexPercent ?? 0, 0, 80);
  const netMonthlyRent = grossMonthlyRent * (1 - opexPercent / 100);

  const earlyDiscountPercent = clampFinite(input.earlyDiscountPercent, 0, 50);
  const ltvPercent = clampFinite(input.ltvPercent, 0, 100);
  const loanTermYears = Math.round(clampFinite(input.loanTermYears, 1, 40));
  const totalLoanMonths = loanTermYears * 12;
  const gracePeriodMonths = Math.round(
    clampFinite(input.gracePeriodMonths, 0, totalLoanMonths),
  );
  const promoInterestRate = clampFinite(input.promoInterestRate, 0, 30);
  const floatingInterestRate = clampFinite(input.floatingInterestRate, 0, 30);
  const opportunityCostRate = clampFinite(input.opportunityCostRate ?? 6, 0, 30);

  const discountAmount = propertyPrice * (earlyDiscountPercent / 100);
  const effectivePrice = Math.max(0, propertyPrice - discountAmount);
  const opportunityCostAnnual = effectivePrice * (opportunityCostRate / 100);
  const netAnnualRent = netMonthlyRent * 12;
  const paybackYears =
    effectivePrice > 0 && netAnnualRent > 0
      ? effectivePrice / netAnnualRent
      : null;

  const sourceMilestones =
    input.installmentMilestones && input.installmentMilestones.length > 0
      ? input.installmentMilestones
      : DEFAULT_INSTALLMENT_MILESTONES;

  let cumulativePercent = 0;
  let cumulativeAmount = 0;
  let maxMonthOffset = 0;
  const milestones: InstallmentMilestoneBreakdown[] = sourceMilestones.map(
    (item) => {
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
    },
  );

  const loanAmount = propertyPrice * (ltvPercent / 100);
  const equityRequired = Math.max(0, propertyPrice - loanAmount);
  const promoMonthlyPayment =
    gracePeriodMonths > 0 && loanAmount > 0
      ? loanAmount * (promoInterestRate / 100 / 12)
      : 0;
  const promoNetMonthlyCashflow = netMonthlyRent - promoMonthlyPayment;
  const remainingMonths = Math.max(1, totalLoanMonths - gracePeriodMonths);

  const postGraceBase = buildAmortizedStressScenario(
    "base",
    `Thả nổi cơ sở (${floatingInterestRate.toFixed(1)}%)`,
    floatingInterestRate,
    loanAmount,
    remainingMonths,
    netMonthlyRent,
  );
  const postGracePlus2 = buildAmortizedStressScenario(
    "plus2",
    `Thận trọng (+2%: ${(floatingInterestRate + 2).toFixed(1)}%)`,
    floatingInterestRate + 2,
    loanAmount,
    remainingMonths,
    netMonthlyRent,
  );
  const postGracePlus4 = buildAmortizedStressScenario(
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
    (postGracePlus2.pressureLevel === "high" ||
      postGracePlus4.pressureLevel === "high");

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
