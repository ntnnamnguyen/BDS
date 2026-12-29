import {
  formatBudgetRangeLabel,
  formatVND,
  type AnalysisMode,
  type InvestmentCalculation,
  type InvestmentCalculatorInput,
  type RateStressCardScenario,
  type ReverseSafeBudgetResult,
} from "@/features/investment/calculator";
import { formatCompactVnd } from "@/lib/format";
import type { SummaryCardPayload } from "@/lib/share/summary-card";

export interface ForwardShareContext {
  mode: "forward";
  input: InvestmentCalculatorInput;
  results: InvestmentCalculation;
  stressScenarios: readonly RateStressCardScenario[];
  refLabel?: string;
}

export interface ReverseShareContext {
  mode: "reverse";
  equity: number;
  maxMonthlyPayment: number;
  stressRate: number;
  loanTerm: number;
  reverseRent: number;
  reverseResult: ReverseSafeBudgetResult;
  refLabel?: string;
}

export type AnalysisShareContext = ForwardShareContext | ReverseShareContext;

function mapSafetyTone(
  level?: RateStressCardScenario["safetyLevel"],
): "safe" | "warn" | "risk" {
  if (level === "RISK") return "risk";
  if (level === "CAUTION") return "warn";
  return "safe";
}

function buildStressRow(
  label: string,
  scenario: RateStressCardScenario | undefined,
) {
  return {
    label,
    value: `${formatVND(Math.round(scenario?.monthlyPayment ?? 0))}/th`,
    note:
      scenario?.assessmentMode === "OWNER_OCCUPIER"
        ? "Nghĩa vụ trả NH hàng tháng (không tính thu nhập thuê)"
        : scenario && scenario.monthlyGap > 0
          ? `Cần bù sau thuê ròng: ~${formatVND(Math.round(scenario.monthlyGap))}/th`
          : "Tiền thuê ròng cân bằng được nghĩa vụ trả nợ",
    tone: mapSafetyTone(scenario?.safetyLevel),
  };
}

/** Builds a PNG summary card payload for either forward stress-test or reverse safe-budget mode. */
export function buildSummaryCardPayload(
  ctx: AnalysisShareContext,
): SummaryCardPayload {
  const refSuffix = ctx.refLabel ? ` · ${ctx.refLabel}` : "";

  if (ctx.mode === "reverse") {
    const budgetRange = formatBudgetRangeLabel(
      ctx.reverseResult.safeBudgetMin,
      ctx.reverseResult.safeBudgetMax,
    );
    const hasBuffer =
      ctx.reverseResult.reserveMonths > 0 ||
      ctx.reverseResult.hiddenCostPercent > 0;
    const isSingleTier =
      ctx.reverseResult.safeBudgetMax - ctx.reverseResult.safeBudgetMin <
      50_000_000;
    const isLtvLimited = ctx.reverseResult.limitingFactor === "ltv_cap";
    const maxLtvLabel = `${ctx.reverseResult.maxBankLtvPercent}%`;

    return {
      kind: "analysis",
      title: `Tầm giá mua an toàn${refSuffix}`,
      subtitle: `Tính ngược từ vốn tự có ${formatCompactVnd(ctx.equity)} & khả năng trả góp ${formatCompactVnd(ctx.maxMonthlyPayment)}/tháng`,
      badge: "Tầm giá an toàn",
      highlightLabel: `Khung giá mua an toàn · Stress-Test ${ctx.stressRate.toFixed(1)}%/năm`,
      highlightValue: budgetRange,
      highlightSubtext: isSingleTier
        ? `Chốt theo trần dòng tiền (LTV ${ctx.reverseResult.recommendedLtvPercent.toFixed(1)}%): vay ${formatVND(Math.round(ctx.reverseResult.recommendedLoan))}`
        : `Thận trọng (50% LTV): ${formatVND(Math.round(ctx.reverseResult.recommendedLoan))} · Trần ${maxLtvLabel}: ${formatVND(Math.round(ctx.reverseResult.maxSafeLoan))}`,
      rows: [
        {
          label: "Vốn tự có hiện có",
          value: formatVND(ctx.equity),
          note: hasBuffer
            ? `Đã tách ${formatCompactVnd(ctx.reverseResult.reserveAtMax)} dự phòng 12th theo khoản vay & ~${formatCompactVnd(ctx.reverseResult.hiddenCostMax)} KPBT (2%)`
            : "Vốn ròng dành cho thanh toán căn hộ (chưa trừ dự phòng & KPBT)",
          tone: "neutral",
        },
        {
          label: "Khả năng trả góp / tháng",
          value: `${formatVND(ctx.maxMonthlyPayment)}/th`,
          note:
            ctx.reverseRent > 0
              ? `Đã cộng 90% giá thuê dự kiến (${formatCompactVnd(ctx.reverseRent)}/th) vào năng lực trả nợ`
              : "Chưa tính thêm dòng tiền cho thuê (ngưỡng thận trọng)",
          tone: "neutral",
        },
        {
          label: isSingleTier
            ? `Mức vay chốt theo dòng tiền (LTV ${ctx.reverseResult.recommendedLtvPercent.toFixed(1)}%)`
            : "Mức vay thận trọng (LTV ≤ 50%)",
          value: formatVND(Math.round(ctx.reverseResult.recommendedLoan)),
          note: `Tổng giá: ${formatVND(Math.round(ctx.reverseResult.safeBudgetMin))} · Trả ~${formatCompactVnd(ctx.reverseResult.monthlyPaymentAtMin)}/th`,
          tone: "safe",
        },
        ...(isSingleTier
          ? []
          : [
              {
                label: isLtvLimited
                  ? `Mức vay tối đa chuẩn NH (LTV ${ctx.reverseResult.effectiveLtvPercent.toFixed(1)}% ≤ ${maxLtvLabel})`
                  : "Mức vay tối đa theo dòng tiền",
                value: formatVND(Math.round(ctx.reverseResult.maxSafeLoan)),
                note: `Tổng giá: ${formatVND(Math.round(ctx.reverseResult.safeBudgetMax))} · Trả ~${formatCompactVnd(ctx.reverseResult.monthlyPaymentAtMax)}/th`,
                tone:
                  ctx.reverseResult.effectiveLtvPercent > 50
                    ? ("warn" as const)
                    : ("safe" as const),
              },
            ]),
      ],
      warning: hasBuffer
        ? "Đã trích riêng quỹ dự phòng 12 tháng theo khoản vay thực tế và 2% KPBT; kiểm tra thêm phương thức trả gốc đều của ngân hàng."
        : "Khuyến nghị dự phòng tối thiểu 12 tháng trả nợ thực tế cùng 2% KPBT trước khi xuống tiền.",
    };
  }

  const { input, results, stressScenarios } = ctx;
  const [stress85, stress11, stress125] = stressScenarios;

  return {
    kind: "analysis",
    title: `Stress-Test dòng tiền ${formatCompactVnd(input.price)}${refSuffix}`,
    subtitle: `Vay ${input.loanPcnt}% (${formatCompactVnd(results.loanAmount)}) · ${input.loanTerm} năm · Giá thuê dự kiến ${formatCompactVnd(input.rent)}/th`,
    badge: "Stress-Test 3 mốc",
    highlightLabel: `ROE vốn ban đầu (${input.forecastYears} năm · trước thuế TNCN 2% & phí bán)`,
    highlightValue: `${results.roe.toFixed(1)}%/năm`,
    highlightSubtext: `Dòng tiền ròng tại ${input.interest.toFixed(1)}%: ${formatVND(Math.round(results.netCashflow))}/tháng · Lợi suất thuê ${results.annualYield.toFixed(2)}%/năm${results.netCashflow < 0 ? ` · ROE tổng tiền túi ${results.effectiveRoeOnTotalCash.toFixed(1)}%/năm` : ""}`,
    rows: [
      buildStressRow("Kịch bản 1 · Ưu đãi 8,5%/năm", stress85),
      buildStressRow("Kịch bản 2 · Thả nổi 11,0%/năm", stress11),
      buildStressRow("Kịch bản 3 · Căng thẳng 12,5%/năm", stress125),
      {
        label: `Giá trị dự phóng năm ${input.forecastYears} (+${input.appreciation}%/năm)`,
        value: formatVND(Math.round(results.futureValue)),
        note: `Thuê ròng sau ${input.opexPcnt}% phí: ${formatVND(Math.round(results.netRentMonthly))}/th · Lợi nhuận ròng: ${formatCompactVnd(results.totalProfit)}`,
        tone: "neutral",
      },
    ],
    warning:
      results.netRentMonthly <= 0
        ? stress11 && stress11.monthlyGap > 0
          ? `Ở mức thả nổi 11,0%/năm, nghĩa vụ trả ngân hàng khoảng ~${formatVND(Math.round(stress11.monthlyGap))}/tháng; nên dự phòng thêm 2% KPBT và chi phí nội thất.`
          : "Không phát sinh nghĩa vụ trả nợ ngân hàng; nên dự phòng thêm 2% KPBT và chi phí nội thất."
        : stress11 && stress11.monthlyGap > 0
          ? `Ở mức thả nổi 11,0%/năm, gia đình cần sẵn sàng bù ~${formatVND(Math.round(stress11.monthlyGap))}/tháng sau tiền thuê và dự phòng thêm 2% KPBT + chi phí nội thất.`
          : "Dòng tiền thuê dự kiến cân bằng được mức trả nợ thả nổi 11,0%/năm; vẫn nên giữ quỹ dự phòng tối thiểu 6–12 tháng trống khách.",
  };
}

/** Builds a neutral multi-line share summary message with the absolute share URL. */
export function buildShareMessage(
  ctx: AnalysisShareContext,
  absoluteUrl: string,
): string {
  const refSuffix = ctx.refLabel ? ` — ${ctx.refLabel}` : "";

  if (ctx.mode === "reverse") {
    const budgetRange = formatBudgetRangeLabel(
      ctx.reverseResult.safeBudgetMin,
      ctx.reverseResult.safeBudgetMax,
    );
    const isSingleTier =
      ctx.reverseResult.safeBudgetMax - ctx.reverseResult.safeBudgetMin <
      50_000_000;
    const loanSummaryLine = isSingleTier
      ? `• Vay chốt theo dòng tiền (LTV ${ctx.reverseResult.recommendedLtvPercent.toFixed(1)}%): ${formatCompactVnd(ctx.reverseResult.recommendedLoan)}`
      : `• Thận trọng (LTV 50%): vay ${formatCompactVnd(ctx.reverseResult.recommendedLoan)} · Trần ${ctx.reverseResult.maxBankLtvPercent}% LTV: vay ${formatCompactVnd(ctx.reverseResult.maxSafeLoan)}`;
    return [
      `[Hồ Sơ Chung Cư] Tầm giá mua an toàn${refSuffix}`,
      `• Khung giá an toàn: ${budgetRange} (Vốn tự có ${formatCompactVnd(ctx.equity)})`,
      loanSummaryLine,
      `• Năng lực trả góp: ${formatCompactVnd(ctx.maxMonthlyPayment)}/tháng · Stress-Test ${ctx.stressRate.toFixed(1)}%/năm (${ctx.loanTerm} năm)`,
      `Xem bài toán chi tiết: ${absoluteUrl}`,
    ].join("\n");
  }

  const { input, results, stressScenarios } = ctx;
  const stress11 = stressScenarios[1];
  const stress11Note =
    results.netRentMonthly <= 0
      ? stress11 && stress11.monthlyPayment > 0
        ? `trả ~${formatCompactVnd(stress11.monthlyPayment)}/tháng`
        : "không vay"
      : stress11 && stress11.monthlyGap > 0
        ? `bù ~${formatCompactVnd(stress11.monthlyGap)}/tháng`
        : "tự cân bằng";

  return [
    `[Hồ Sơ Chung Cư] Stress-Test dòng tiền${refSuffix}`,
    `• Giá tài sản: ${formatCompactVnd(input.price)} (Vay ${input.loanPcnt}% · ${input.loanTerm} năm · Vốn tự có ${formatCompactVnd(results.equity)})`,
    `• Trả NH (${input.interest.toFixed(1)}%): ${formatCompactVnd(results.totalMonthlyPayment)}/th · Dòng tiền ròng: ${formatCompactVnd(results.netCashflow)}/th`,
    `• Stress-Test 11%: ${stress11Note} · ROE ${results.roe.toFixed(1)}%/năm (${input.forecastYears} năm, trước thuế TNCN 2% & phí bán)`,
    `Xem bài toán chi tiết: ${absoluteUrl}`,
  ].join("\n");
}

/** @deprecated Use `buildShareMessage` instead. Kept for backward compatibility. */
export const buildZaloMessage = buildShareMessage;

/** Builds structured `interestData` payload attached to lead submissions from `/analysis`. */
export function buildAnalysisInterestData(
  ctx: AnalysisShareContext,
): Record<string, string | number | boolean> {
  if (ctx.mode === "reverse") {
    return {
      kind: "investment_reverse_safe_budget",
      equity: Math.round(ctx.equity),
      maxMonthlyPayment: Math.round(ctx.maxMonthlyPayment),
      stressInterestRate: ctx.stressRate,
      loanTerm: ctx.loanTerm,
      estimatedRent: Math.round(ctx.reverseRent),
      recommendedLoan: Math.round(ctx.reverseResult.recommendedLoan),
      maxSafeLoan: Math.round(ctx.reverseResult.maxSafeLoan),
      safeBudgetMin: Math.round(ctx.reverseResult.safeBudgetMin),
      safeBudgetMax: Math.round(ctx.reverseResult.safeBudgetMax),
      reserveAmount: Math.round(ctx.reverseResult.reserveAtMax),
      maxBankLtvPercent: ctx.reverseResult.maxBankLtvPercent,
      limitingFactor: ctx.reverseResult.limitingFactor,
      effectiveLtvPercent: Number(
        ctx.reverseResult.effectiveLtvPercent.toFixed(1),
      ),
      ...(ctx.refLabel ? { ref: ctx.refLabel } : {}),
    };
  }

  const { input, results } = ctx;
  return {
    kind: "investment_cashflow_scenario",
    price: input.price,
    loanPcnt: input.loanPcnt,
    interest: input.interest,
    loanTerm: input.loanTerm,
    rent: input.rent,
    appreciation: input.appreciation,
    opexPcnt: input.opexPcnt,
    forecastYears: input.forecastYears,
    equity: Math.round(results.equity),
    totalMonthlyPayment: Math.round(results.totalMonthlyPayment),
    netCashflow: Math.round(results.netCashflow),
    annualYield: Number(results.annualYield.toFixed(2)),
    roe: Number(results.roe.toFixed(2)),
    futureValue: Math.round(results.futureValue),
    totalProfit: Math.round(results.totalProfit),
    ...(ctx.refLabel ? { ref: ctx.refLabel } : {}),
  };
}

export function buildScenarioSummary(ctx: AnalysisShareContext): string {
  if (ctx.mode === "reverse") {
    const budgetRange = formatBudgetRangeLabel(
      ctx.reverseResult.safeBudgetMin,
      ctx.reverseResult.safeBudgetMax,
    );
    const bufferNote =
      ctx.reverseResult.reserveMonths > 0
        ? ` · Đã tách ${formatCompactVnd(ctx.reverseResult.reserveAtMax)} dự phòng 12th & 2% KPBT`
        : "";
    return `Tính ngược tầm giá an toàn: Vốn tự có ${formatVND(ctx.equity)} · Trả góp tối đa ${formatVND(ctx.maxMonthlyPayment)}/tháng · Lãi suất kiểm tra ${ctx.stressRate.toFixed(1)}% (${ctx.loanTerm} năm) · Trần ngân hàng ${ctx.reverseResult.maxBankLtvPercent}% LTV · Khung giá an toàn ${budgetRange} · Vay ${formatVND(Math.round(ctx.reverseResult.maxSafeLoan))}${bufferNote}.`;
  }

  const { input, results } = ctx;
  return `Tài sản ${formatVND(input.price)} · Vay ${input.loanPcnt}% (${input.interest}%/${input.loanTerm} năm) · Thuê ${formatVND(input.rent)}/tháng · Dòng tiền ${formatVND(results.netCashflow)}/tháng · ROE ${results.roe.toFixed(1)}%/năm (${input.forecastYears} năm).`;
}

export type { AnalysisMode };
