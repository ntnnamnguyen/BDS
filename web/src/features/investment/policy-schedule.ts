import type { PolicyPricingBreakdown } from "@/features/investment/policy-pricing";
import type {
  ContractSigningMilestoneSource,
  PaymentInstallment,
  PaymentScheme,
} from "@/features/investment/policy-schema";

export const EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET = 2;

const CONTRACT_SIGNING_LABEL_REGEX =
  /hđmb|hdmb|hợp\s*đồng\s*mua\s*bán|hop\s*dong\s*mua\s*ban/i;

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface PolicyCashflowPoint {
  monthOffset: number;
  amount: number;
  label?: string;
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

export interface ComputedPaymentScheduleResult {
  schedule: ComputedInstallmentRow[];
  yearlySummary: YearlyPaymentSummary[];
  buyerCashflows: PolicyCashflowPoint[];
  totalBuyerEquity: number;
  equityRequiredUntilHandover: number;
  equityRequiredUntilContract: number;
  contractSigningBuyerPercent: number;
  contractSigningMilestoneSource: ContractSigningMilestoneSource;
  earlyPaymentUpfrontEquity: number | null;
  earlyPaymentUpfrontPercent: number | null;
  earlyPaymentIncludesKpbt: boolean;
  firstBankDisbursementMonthOffset: number | null;
}

export function parseIsoDateParts(value?: string | null): DateParts | null {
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

function monthsBetweenDates(start: DateParts, end: DateParts): number {
  const diff = (end.year - start.year) * 12 + (end.month - start.month);
  const dayFraction = (end.day - start.day) / 30;
  return Math.max(0, Math.round((diff + dayFraction) * 100) / 100);
}

export function resolveCalendarYear(
  referenceParts: DateParts | null,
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

function shiftBuyerToBank(
  row: { buyerPercent: number; bankPercent: number },
  remainingToShift: number,
): number {
  if (row.buyerPercent <= 0) return remainingToShift;
  const shift = Math.min(row.buyerPercent, remainingToShift);
  row.buyerPercent -= shift;
  row.bankPercent += shift;
  return remainingToShift - shift;
}

export function adjustInstallmentPercentagesForLtv(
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
      if (!row) continue;
      remainingToShift = shiftBuyerToBank(row, remainingToShift);
    }

    // Pass 2: only draw from the final installment if Pass 1 was insufficient.
    const lastRow = base[base.length - 1];
    if (remainingToShift > 1e-6 && lastRow) {
      shiftBuyerToBank(lastRow, remainingToShift);
    }
    return base;
  }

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
  return base;
}

function resolveTimingOffsetAndYear(
  timing: PaymentInstallment["timing"],
  prevMonthOffset: number,
  fallbackRef: DateParts,
): { monthOffset: number; explicitYear: number | null } {
  if (
    typeof timing.monthOffset === "number" &&
    Number.isFinite(timing.monthOffset)
  ) {
    return {
      monthOffset: Math.max(0, timing.monthOffset),
      explicitYear: resolveFallbackExplicitYear(timing),
    };
  }
  if (timing.kind === "DAYS_AFTER_PREV") {
    const days = Math.max(0, timing.daysAfterPrev ?? 0);
    return {
      monthOffset: Math.round((prevMonthOffset + days / 30) * 100) / 100,
      explicitYear: null,
    };
  }
  if (timing.kind === "FIXED_DATE") {
    const fixedParts = parseIsoDateParts(timing.fixedDate);
    return fixedParts
      ? {
          monthOffset: monthsBetweenDates(fallbackRef, fixedParts),
          explicitYear: fixedParts.year,
        }
      : { monthOffset: prevMonthOffset, explicitYear: null };
  }
  if (timing.kind === "QUARTER" && typeof timing.year === "number") {
    const qMonth = (timing.quarter ?? 1) * 3;
    return {
      monthOffset: monthsBetweenDates(fallbackRef, {
        year: timing.year,
        month: qMonth,
        day: 1,
      }),
      explicitYear: timing.year,
    };
  }
  return {
    monthOffset: prevMonthOffset,
    explicitYear: resolveFallbackExplicitYear(timing),
  };
}

function resolveFallbackExplicitYear(
  timing: PaymentInstallment["timing"],
): number | null {
  if (timing.kind === "FIXED_DATE") {
    return parseIsoDateParts(timing.fixedDate)?.year ?? null;
  }
  if (timing.kind === "QUARTER" && timing.year) {
    return timing.year;
  }
  return null;
}

function resolveTimingLabel(
  timing: PaymentInstallment["timing"],
  monthOffset: number,
): string {
  const custom = timing.label?.trim();
  if (custom) return custom;
  if (timing.kind === "FIXED_DATE" && timing.fixedDate) {
    return timing.fixedDate;
  }
  if (timing.kind === "QUARTER" && timing.quarter && timing.year) {
    return `Q${timing.quarter}/${timing.year}`;
  }
  if (timing.kind === "DAYS_AFTER_PREV" && timing.daysAfterPrev != null) {
    return `+${timing.daysAfterPrev} ngày`;
  }
  if (timing.kind === "MILESTONE_EVENT" && timing.milestoneEvent) {
    return timing.milestoneEvent;
  }
  return `Tháng ${monthOffset}`;
}

export function resolveInstallmentTiming(
  item: PaymentInstallment,
  prevMonthOffset: number,
  referenceParts: DateParts | null,
): { monthOffset: number; calendarYear: number | null; timingLabel: string } {
  const fallbackRef = referenceParts ?? { year: 2026, month: 1, day: 1 };
  const { monthOffset, explicitYear } = resolveTimingOffsetAndYear(
    item.timing,
    prevMonthOffset,
    fallbackRef,
  );
  const timingLabel = resolveTimingLabel(item.timing, monthOffset);
  const calendarYear = resolveCalendarYear(
    referenceParts,
    monthOffset,
    explicitYear,
  );
  return { monthOffset, calendarYear, timingLabel };
}

export function buildYearlySummary(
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
        Math.round(
          (existing.totalPercent + row.buyerPercent + row.bankPercent) * 100,
        ) / 100;
      continue;
    }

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

  return Array.from(buckets.values()).sort((a, b) => {
    if (a.calendarYear !== null && b.calendarYear !== null) {
      return a.calendarYear - b.calendarYear;
    }
    return a.relativeYear - b.relativeYear;
  });
}

export function resolveContractSigningInstallmentIndex(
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

function sumBuyerAndKpbt(rows: readonly ComputedInstallmentRow[]): number {
  return rows.reduce((sum, row) => sum + row.buyerAmount + row.kpbtAmount, 0);
}

function roundPercentSum(rows: readonly ComputedInstallmentRow[]): number {
  return Math.round(rows.reduce((sum, row) => sum + row.buyerPercent, 0) * 100) / 100;
}

function computeEarlyPaymentMetrics(
  category: PaymentScheme["category"],
  schedule: readonly ComputedInstallmentRow[],
  resolvedHandoverOffset: number,
  equityRequiredUntilHandover: number,
): {
  earlyPaymentUpfrontEquity: number | null;
  earlyPaymentUpfrontPercent: number | null;
  earlyPaymentIncludesKpbt: boolean;
} {
  if (category !== "EARLY_PAYMENT") {
    return {
      earlyPaymentUpfrontEquity: null,
      earlyPaymentUpfrontPercent: null,
      earlyPaymentIncludesKpbt: false,
    };
  }

  const firstNonDepositRow = schedule.find((row) => !row.isDeposit);
  const upfrontCutoffOffset =
    (firstNonDepositRow?.monthOffset ?? 0) +
    EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET;
  const upfrontRows = schedule.filter(
    (row) => row.isDeposit || row.monthOffset <= upfrontCutoffOffset,
  );
  if (upfrontRows.some((row) => !row.isDeposit)) {
    return {
      earlyPaymentUpfrontEquity: sumBuyerAndKpbt(upfrontRows),
      earlyPaymentUpfrontPercent: roundPercentSum(upfrontRows),
      earlyPaymentIncludesKpbt: upfrontRows.some((row) => row.kpbtAmount > 0),
    };
  }

  const handoverRows = schedule.filter(
    (row) => row.monthOffset <= resolvedHandoverOffset,
  );
  return {
    earlyPaymentUpfrontEquity: equityRequiredUntilHandover,
    earlyPaymentUpfrontPercent: roundPercentSum(handoverRows),
    earlyPaymentIncludesKpbt: handoverRows.some((row) => row.kpbtAmount > 0),
  };
}

export function buildPaymentSchedule(input: {
  scheme: Readonly<PaymentScheme>;
  orderedInstallments: readonly PaymentInstallment[];
  adjustedPercents: ReadonlyArray<{ buyerPercent: number; bankPercent: number }>;
  pricing: Readonly<PolicyPricingBreakdown>;
  referenceParts: DateParts | null;
}): ComputedPaymentScheduleResult {
  const {
    scheme,
    orderedInstallments,
    adjustedPercents,
    pricing,
    referenceParts,
  } = input;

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

  const totalBuyerEquity = sumBuyerAndKpbt(schedule);
  const equityRequiredUntilHandover = sumBuyerAndKpbt(
    schedule.filter((row) => row.monthOffset <= resolvedHandoverOffset),
  );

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

  return {
    schedule,
    yearlySummary: buildYearlySummary(schedule),
    buyerCashflows,
    totalBuyerEquity,
    equityRequiredUntilHandover,
    equityRequiredUntilContract: sumBuyerAndKpbt(contractRows),
    contractSigningBuyerPercent: roundPercentSum(contractRows),
    contractSigningMilestoneSource: contractSigning.source,
    ...computeEarlyPaymentMetrics(
      scheme.category,
      schedule,
      resolvedHandoverOffset,
      equityRequiredUntilHandover,
    ),
    firstBankDisbursementMonthOffset,
  };
}
