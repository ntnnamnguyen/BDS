"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SummaryImageButton } from "@/components/ui/summary-image-button";
import { ZaloShareButton } from "@/components/ui/zalo-share-button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import {
  ANALYSIS_PARAM_BOUNDS,
  buildAnalysisSharePath,
  calculateInterestStressScenarios,
  calculateInvestment,
  calculateReverseSafeBudget,
  createInvestmentReportData,
  formatVND,
  resolveDefaultRentForPrice,
  type AnalysisMode,
  type AnalysisShareState,
  type InvestmentCalculatorInput,
} from "@/features/investment/calculator";
import { LazyReportDownloadButton } from "@/features/investment/components/LazyReportDownloadButton";
import {
  BudgetAlertCard,
  resolveBudgetAlertTierForPrice,
} from "@/features/leads/components/BudgetAlertCard";
import { PrivateContactFormClient } from "@/features/leads/components/PrivateContactFormClient";
import { resolveBudgetBucketForPrice } from "@/features/projects/filters";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import {
  findMatchingMockInvestmentScenario,
  mockInvestmentScenarios,
} from "@/lib/mocks/investment";
import type { SummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

const sliderValue = (values: number[], fallback: number) =>
  values[0] ?? fallback;

const compactBillionFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
});

const compactMillionFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});

function formatCompactVND(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${compactBillionFormatter.format(abs / 1_000_000_000)} tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${compactMillionFormatter.format(abs / 1_000_000)} tr`;
  }
  return formatVND(Math.round(value));
}

function stepClampedValue(
  current: number,
  delta: number,
  min: number,
  max: number,
  step: number,
): number {
  const next = Math.min(max, Math.max(min, current + delta));
  const precisionFactor = step < 1 ? 10 : 1;
  return Math.round(next * precisionFactor) / precisionFactor;
}

interface StepperSliderProps {
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (nextValue: number) => void;
  compact?: boolean;
}

function StepperSlider({
  ariaLabel,
  value,
  min,
  max,
  step,
  onChange,
  compact = false,
}: StepperSliderProps) {
  const buttonSizeClass = compact ? "size-8" : "size-9";

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label={`Giảm ${ariaLabel}`}
        disabled={value <= min}
        onClick={() => onChange(stepClampedValue(value, -step, min, max, step))}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-tlc-border bg-tlc-surface text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:pointer-events-none disabled:opacity-40",
          buttonSizeClass,
        )}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <div className="min-w-0 flex-1 px-0.5">
        <Slider
          aria-label={ariaLabel}
          value={[value]}
          min={min}
          max={max}
          step={step}
          onValueChange={(values) => onChange(sliderValue(values, value))}
        />
      </div>
      <button
        type="button"
        aria-label={`Tăng ${ariaLabel}`}
        disabled={value >= max}
        onClick={() => onChange(stepClampedValue(value, step, min, max, step))}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] border border-tlc-border bg-tlc-surface text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:pointer-events-none disabled:opacity-40",
          buttonSizeClass,
        )}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

const QUICK_PROPERTY_PRESETS = [
  { label: "4 tỷ", price: 4_000_000_000, rent: 16_000_000 },
  { label: "7 tỷ", price: 7_000_000_000, rent: 26_000_000 },
  { label: "10 tỷ", price: 10_000_000_000, rent: 40_000_000 },
  { label: "18 tỷ", price: 18_000_000_000, rent: 55_000_000 },
  { label: "50 tỷ", price: 50_000_000_000, rent: 115_000_000 },
] as const;

const QUICK_EQUITY_PRESETS = [
  { label: "2 tỷ", equity: 2_000_000_000 },
  { label: "4 tỷ", equity: 4_000_000_000 },
  { label: "6 tỷ", equity: 6_000_000_000 },
  { label: "10 tỷ", equity: 10_000_000_000 },
  { label: "20 tỷ", equity: 20_000_000_000 },
] as const;

const REVERSE_STRESS_RATE_OPTIONS = [
  { rate: 8.5, label: "8,5%", note: "Ưu đãi" },
  { rate: 11, label: "11,0%", note: "Thả nổi (Khuyến nghị)" },
  { rate: 12.5, label: "12,5%", note: "Căng thẳng" },
] as const;

interface AnalysisClientProps {
  mockModeEnabled: boolean;
  showMockBadge?: boolean;
  leadMockConfig: LeadMockUiConfig;
  initialState: AnalysisShareState;
}

export function AnalysisClient({
  mockModeEnabled,
  showMockBadge = false,
  leadMockConfig,
  initialState,
}: AnalysisClientProps) {
  const hasTrackedInteraction = useRef(false);
  const calculatorControlsRef = useRef<HTMLDivElement>(null);
  const [isCalculatorVisible, setIsCalculatorVisible] = useState(false);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isStressBudgetAlertOpen, setIsStressBudgetAlertOpen] = useState(false);

  useEffect(() => {
    const controlsElement = calculatorControlsRef.current;
    if (!controlsElement || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsCalculatorVisible(entry.isIntersecting);
        }
      },
      {
        rootMargin: "0px 0px -80px 0px",
        threshold: 0,
      },
    );

    observer.observe(controlsElement);

    return () => observer.disconnect();
  }, []);

  const trackCalculatorInteraction = () => {
    if (hasTrackedInteraction.current) return;
    hasTrackedInteraction.current = true;
    trackAnalyticsEvent("use_calculator", { scenario_bucket: "custom" });
    trackAnalyticsEvent("complete_calculation", {
      scenario_category: "investment_cashflow",
    });
  };

  const [mode, setMode] = useState<AnalysisMode>(initialState.mode);
  const [price, setPrice] = useState(initialState.price);
  const [loanPcnt, setLoanPcnt] = useState(initialState.loan);
  const [interest, setInterest] = useState(
    initialState.mode === "forward"
      ? initialState.rate
      : ANALYSIS_PARAM_BOUNDS.rate.defaultForward,
  );
  const [loanTerm, setLoanTerm] = useState(initialState.term);
  const [rent, setRent] = useState(
    initialState.mode === "forward"
      ? initialState.rent
      : resolveDefaultRentForPrice(initialState.price),
  );
  const [appreciation, setAppreciation] = useState(6);
  const [opexPcnt, setOpexPcnt] = useState(10);
  const [forecastYears, setForecastYears] = useState(5);

  const [equity, setEquity] = useState(initialState.equity);
  const [maxMonthlyPayment, setMaxMonthlyPayment] = useState(initialState.cap);
  const [stressRate, setStressRate] = useState(
    initialState.mode === "reverse"
      ? initialState.rate
      : ANALYSIS_PARAM_BOUNDS.rate.defaultReverse,
  );
  const [reverseRent, setReverseRent] = useState(
    initialState.mode === "reverse" ? initialState.rent : 0,
  );
  const refLabel = initialState.ref;

  const investmentInput: InvestmentCalculatorInput = {
    price,
    loanPcnt,
    interest,
    loanTerm,
    rent,
    appreciation,
    opexPcnt,
    forecastYears,
  };
  const activeMockScenario = mockModeEnabled
    ? findMatchingMockInvestmentScenario(investmentInput)
    : undefined;

  const applyMockScenario = (input: Readonly<InvestmentCalculatorInput>) => {
    trackCalculatorInteraction();
    setMode("forward");
    setPrice(input.price);
    setLoanPcnt(input.loanPcnt);
    setInterest(input.interest);
    setLoanTerm(input.loanTerm);
    setRent(input.rent);
    setAppreciation(input.appreciation);
    setOpexPcnt(input.opexPcnt);
    setForecastYears(input.forecastYears);
  };

  const applyQuickPreset = (presetPrice: number, presetRent: number) => {
    trackCalculatorInteraction();
    setPrice(presetPrice);
    setRent(presetRent);
  };

  const results = calculateInvestment(investmentInput);
  const reportData = createInvestmentReportData(investmentInput, results);
  const stressScenarios = calculateInterestStressScenarios({
    loanAmount: results.loanAmount,
    loanTermYears: loanTerm,
    netMonthlyRent: results.netRentMonthly,
  });

  const stress11Scenario = stressScenarios[1];
  const isStress11HighPressure = Boolean(
    stress11Scenario &&
      (stress11Scenario.safetyLevel === "RISK" ||
        (stress11Scenario.monthlyGap > 0 &&
          (results.netRentMonthly > 0
            ? stress11Scenario.monthlyGap > results.netRentMonthly * 0.6
            : stress11Scenario.monthlyGap >= 25_000_000))),
  );

  const switchToReverseFromForward = () => {
    trackCalculatorInteraction();
    const clampedEquity = Math.min(
      ANALYSIS_PARAM_BOUNDS.equity.max,
      Math.max(
        ANALYSIS_PARAM_BOUNDS.equity.min,
        Math.round(results.equity / 500_000_000) * 500_000_000,
      ),
    );
    setEquity(clampedEquity);
    setMode("reverse");
  };

  const reverseResult = calculateReverseSafeBudget({
    equity,
    maxMonthlyPayment,
    stressInterestRate: stressRate,
    loanTermYears: loanTerm,
    estimatedRent: reverseRent,
  });

  const applyReverseBudgetToStressTest = (targetBudget: number, targetLoan: number) => {
    trackCalculatorInteraction();
    const clampedPrice = Math.min(
      ANALYSIS_PARAM_BOUNDS.price.max,
      Math.max(
        ANALYSIS_PARAM_BOUNDS.price.min,
        Math.round(targetBudget / 500_000_000) * 500_000_000,
      ),
    );
    const rawLtv = targetBudget > 0 ? (targetLoan / targetBudget) * 100 : 0;
    const snappedLoanPcnt = Math.min(
      ANALYSIS_PARAM_BOUNDS.loan.max,
      Math.max(ANALYSIS_PARAM_BOUNDS.loan.min, Math.round(rawLtv / 5) * 5),
    );

    setPrice(clampedPrice);
    setLoanPcnt(snappedLoanPcnt);
    setRent(reverseRent > 0 ? reverseRent : resolveDefaultRentForPrice(clampedPrice));
    setMode("forward");
  };

  const maxStressBarValue = Math.max(
    1,
    results.netRentMonthly,
    ...stressScenarios.map((s) => s.monthlyPayment),
  );

  const sharePath = buildAnalysisSharePath(
    mode === "reverse"
      ? {
          mode: "reverse",
          equity,
          cap: maxMonthlyPayment,
          rate: stressRate,
          term: loanTerm,
          rent: reverseRent,
          ref: refLabel,
        }
      : {
          mode: "forward",
          price,
          loan: loanPcnt,
          rate: interest,
          term: loanTerm,
          rent,
          ref: refLabel,
        },
  );

  const reverseBudgetRangeText =
    reverseResult.safeBudgetMax - reverseResult.safeBudgetMin >= 50_000_000
      ? `${formatCompactVND(reverseResult.safeBudgetMin)} – ${formatCompactVND(reverseResult.safeBudgetMax)}`
      : formatCompactVND(reverseResult.safeBudgetMax);

  const buildSummaryCardPayload = (): SummaryCardPayload => {
    const refSuffix = refLabel ? ` · ${refLabel}` : "";
    if (mode === "reverse") {
      return {
        kind: "analysis",
        title: `Tầm giá mua an toàn${refSuffix}`,
        subtitle: `Tính ngược từ vốn tự có ${formatCompactVND(equity)} & khả năng trả góp ${formatCompactVND(maxMonthlyPayment)}/tháng`,
        badge: "Tầm giá an toàn",
        highlightLabel: `Khung giá mua an toàn · Stress-Test ${stressRate.toFixed(1)}%/năm`,
        highlightValue: reverseBudgetRangeText,
        highlightSubtext: `Vay khuyến nghị (LTV ≤ 50%): ${formatVND(Math.round(reverseResult.recommendedLoan))}`,
        rows: [
          {
            label: "Vốn tự có hiện có",
            value: formatVND(equity),
            tone: "neutral",
          },
          {
            label: "Khả năng trả góp / tháng",
            value: `${formatVND(maxMonthlyPayment)}/th`,
            note:
              reverseRent > 0
                ? `Đã cộng 90% giá thuê dự kiến (${formatCompactVND(reverseRent)}/th) vào năng lực trả nợ`
                : "Chưa tính thêm dòng tiền cho thuê (ngưỡng thận trọng)",
            tone: "neutral",
          },
          {
            label: "Mức vay khuyến nghị (LTV ≤ 50%)",
            value: formatVND(Math.round(reverseResult.recommendedLoan)),
            note: `Ngưỡng thận trọng: tổng giá ${formatVND(Math.round(reverseResult.safeBudgetMin))}`,
            tone: "safe",
          },
          {
            label: "Mức vay tối đa theo dòng tiền",
            value: formatVND(Math.round(reverseResult.maxSafeLoan)),
            note: `Lãi suất kiểm tra ${stressRate.toFixed(1)}%/năm · ${loanTerm} năm · LTV trần ${reverseResult.effectiveLtvPercent.toFixed(1)}%`,
            tone: reverseResult.effectiveLtvPercent > 50 ? "warn" : "safe",
          },
        ],
        warning:
          "Khuyến nghị giữ tỷ lệ vay ≤ 50% và dự phòng tối thiểu 12 tháng trả nợ để gia đình chủ động khi lãi suất thả nổi tăng.",
      };
    }

    const stress85 = stressScenarios[0];
    const stress11 = stressScenarios[1];
    const stress125 = stressScenarios[2];
    const mapTone = (level?: "SAFE" | "CAUTION" | "RISK") =>
      level === "RISK" ? "risk" : level === "CAUTION" ? "warn" : "safe";

    return {
      kind: "analysis",
      title: `Stress-Test dòng tiền ${formatCompactVND(price)}${refSuffix}`,
      subtitle: `Vay ${loanPcnt}% (${formatCompactVND(results.loanAmount)}) · ${loanTerm} năm · Giá thuê dự kiến ${formatCompactVND(rent)}/th`,
      badge: "Stress-Test 3 mốc",
      highlightLabel: `ROE trung bình (${forecastYears} năm) · Vốn tự có ${formatCompactVND(results.equity)}`,
      highlightValue: `${results.roe.toFixed(1)}%/năm`,
      highlightSubtext: `Dòng tiền ròng tại ${interest.toFixed(1)}%: ${formatVND(Math.round(results.netCashflow))}/tháng · Lợi suất thuê ${results.annualYield.toFixed(2)}%/năm`,
      rows: [
        {
          label: "Kịch bản 1 · Ưu đãi 8,5%/năm",
          value: `${formatVND(Math.round(stress85?.monthlyPayment ?? 0))}/th`,
          note:
            stress85 && stress85.monthlyGap > 0
              ? `Cần bù sau thuê ròng: ~${formatVND(Math.round(stress85.monthlyGap))}/th`
              : "Tiền thuê ròng cân bằng được nghĩa vụ trả nợ",
          tone: mapTone(stress85?.safetyLevel),
        },
        {
          label: "Kịch bản 2 · Thả nổi 11,0%/năm",
          value: `${formatVND(Math.round(stress11?.monthlyPayment ?? 0))}/th`,
          note:
            stress11 && stress11.monthlyGap > 0
              ? `Cần bù sau thuê ròng: ~${formatVND(Math.round(stress11.monthlyGap))}/th`
              : "Tiền thuê ròng cân bằng được nghĩa vụ trả nợ",
          tone: mapTone(stress11?.safetyLevel),
        },
        {
          label: "Kịch bản 3 · Căng thẳng 12,5%/năm",
          value: `${formatVND(Math.round(stress125?.monthlyPayment ?? 0))}/th`,
          note:
            stress125 && stress125.monthlyGap > 0
              ? `Cần bù sau thuê ròng: ~${formatVND(Math.round(stress125.monthlyGap))}/th`
              : "Tiền thuê ròng cân bằng được nghĩa vụ trả nợ",
          tone: mapTone(stress125?.safetyLevel),
        },
        {
          label: `Giá trị dự phóng năm ${forecastYears} (+${appreciation}%/năm)`,
          value: formatVND(Math.round(results.futureValue)),
          note: `Thuê ròng sau ${opexPcnt}% phí: ${formatVND(Math.round(results.netRentMonthly))}/th · Lợi nhuận ròng: ${formatCompactVND(results.totalProfit)}`,
          tone: "neutral",
        },
      ],
      warning:
        stress11 && stress11.monthlyGap > 0
          ? `Ở mức thả nổi 11,0%/năm, gia đình cần sẵn sàng bù ~${formatVND(Math.round(stress11.monthlyGap))}/tháng sau tiền thuê và dự phòng thêm 2% KPBT + chi phí nội thất.`
          : "Dòng tiền thuê dự kiến cân bằng được mức trả nợ thả nổi 11,0%/năm; vẫn nên giữ quỹ dự phòng tối thiểu 6–12 tháng trống khách.",
    };
  };

  const buildZaloMessage = (absoluteUrl: string): string => {
    const refSuffix = refLabel ? ` — ${refLabel}` : "";
    if (mode === "reverse") {
      return [
        `[Thế Nam Advisory] Tầm giá mua an toàn${refSuffix}`,
        `• Khung giá an toàn: ${reverseBudgetRangeText} (Vốn tự có ${formatCompactVND(equity)})`,
        `• Vay khuyến nghị (LTV ≤ 50%): ${formatCompactVND(reverseResult.recommendedLoan)} · Trần dòng tiền: ${formatCompactVND(reverseResult.maxSafeLoan)}`,
        `• Năng lực trả góp: ${formatCompactVND(maxMonthlyPayment)}/tháng · Stress-Test ${stressRate.toFixed(1)}%/năm (${loanTerm} năm)`,
        `Xem bài toán chi tiết: ${absoluteUrl}`,
      ].join("\n");
    }

    const stress11 = stressScenarios[1];
    const stress11Note =
      stress11 && stress11.monthlyGap > 0
        ? `bù ~${formatCompactVND(stress11.monthlyGap)}/tháng`
        : "tự cân bằng";

    return [
      `[Thế Nam Advisory] Stress-Test dòng tiền${refSuffix}`,
      `• Giá tài sản: ${formatCompactVND(price)} (Vay ${loanPcnt}% · ${loanTerm} năm · Vốn tự có ${formatCompactVND(results.equity)})`,
      `• Trả NH (${interest.toFixed(1)}%): ${formatCompactVND(results.totalMonthlyPayment)}/th · Dòng tiền ròng: ${formatCompactVND(results.netCashflow)}/th`,
      `• Stress-Test 11%: ${stress11Note} · ROE ${results.roe.toFixed(1)}%/năm (${forecastYears} năm)`,
      `Xem bài toán chi tiết: ${absoluteUrl}`,
    ].join("\n");
  };

  const interestData =
    mode === "reverse"
      ? {
          kind: "investment_reverse_safe_budget",
          equity: Math.round(equity),
          maxMonthlyPayment: Math.round(maxMonthlyPayment),
          stressInterestRate: stressRate,
          loanTerm,
          estimatedRent: Math.round(reverseRent),
          recommendedLoan: Math.round(reverseResult.recommendedLoan),
          maxSafeLoan: Math.round(reverseResult.maxSafeLoan),
          safeBudgetMin: Math.round(reverseResult.safeBudgetMin),
          safeBudgetMax: Math.round(reverseResult.safeBudgetMax),
          effectiveLtvPercent: Number(reverseResult.effectiveLtvPercent.toFixed(1)),
          ...(refLabel ? { ref: refLabel } : {}),
        }
      : {
          kind: "investment_cashflow_scenario",
          price,
          loanPcnt,
          interest,
          loanTerm,
          rent,
          appreciation,
          opexPcnt,
          forecastYears,
          equity: Math.round(results.equity),
          totalMonthlyPayment: Math.round(results.totalMonthlyPayment),
          netCashflow: Math.round(results.netCashflow),
          annualYield: Number(results.annualYield.toFixed(2)),
          roe: Number(results.roe.toFixed(2)),
          futureValue: Math.round(results.futureValue),
          totalProfit: Math.round(results.totalProfit),
          ...(refLabel ? { ref: refLabel } : {}),
        };

  const scenarioSummary =
    mode === "reverse"
      ? `Tính ngược tầm giá an toàn: Vốn tự có ${formatVND(equity)} · Trả góp tối đa ${formatVND(maxMonthlyPayment)}/tháng · Lãi suất kiểm tra ${stressRate.toFixed(1)}% (${loanTerm} năm) · Khung giá an toàn ${reverseBudgetRangeText} · Vay khuyến nghị ${formatVND(Math.round(reverseResult.recommendedLoan))}.`
      : `Tài sản ${formatVND(price)} · Vay ${loanPcnt}% (${interest}%/${loanTerm} năm) · Thuê ${formatVND(rent)}/tháng · Dòng tiền ${formatVND(results.netCashflow)}/tháng · ROE ${results.roe.toFixed(1)}%/năm (${forecastYears} năm).`;

  return (
    <section
      className="bg-tlc-canvas pt-5 pb-20 sm:pt-8 lg:pb-16"
      aria-labelledby="calculator-controls-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {refLabel && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-tlc-pine-border bg-tlc-pine-tint px-4 py-2.5 text-xs text-tlc-ink">
            <p className="flex items-center gap-2 font-medium">
              <Sparkles
                className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                aria-hidden="true"
              />
              <span>
                <strong className="font-semibold text-tlc-pine">
                  Kịch bản riêng cho:
                </strong>{" "}
                {refLabel}
              </span>
            </p>
            <span className="text-[11px] text-tlc-muted">
              Thông số đã nạp sẵn từ liên kết chia sẻ
            </span>
          </div>
        )}

        {mockModeEnabled && (
          <div className="mb-8 flex flex-col gap-4 rounded-[10px] border border-dashed border-tlc-pine-border bg-tlc-surface p-5 md:flex-row md:items-end md:justify-between">
            <div className="space-y-1.5">
              {showMockBadge && (
                <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
              )}
              <p className="max-w-xl text-xs leading-relaxed text-tlc-body">
                Chọn kịch bản kiểm thử nhanh để cập nhật toàn bộ thông số,
                Stress-Test 3 mức lãi suất và file báo cáo PDF.
              </p>
            </div>
            <div className="w-full space-y-1.5 md:w-80">
              <Label
                htmlFor="mock-investment-scenario"
                className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
              >
                Kịch bản kiểm thử
              </Label>
              <select
                id="mock-investment-scenario"
                value={activeMockScenario?.id ?? ""}
                onChange={(event) => {
                  const scenario = mockInvestmentScenarios.find(
                    (candidate) => candidate.id === event.target.value,
                  );
                  if (scenario) applyMockScenario(scenario.input);
                }}
                className="min-h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2 text-xs font-medium leading-5 text-tlc-ink outline-none focus:border-tlc-pine"
              >
                <option value="">Thông số tùy chỉnh hiện tại</option>
                {mockInvestmentScenarios.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* CỘT TRÁI: THÔNG SỐ & QUICK PRESETS */}
          <div
            ref={calculatorControlsRef}
            className="space-y-5 rounded-[10px] border border-tlc-border bg-tlc-elevated p-4 sm:space-y-6 sm:p-7 lg:col-span-5"
          >
            {/* Bộ chuyển 2 chế độ: Stress-Test 1 căn vs Tính ngược tầm giá an toàn */}
            <div
              role="tablist"
              aria-label="Chế độ tính toán tài chính"
              className="grid grid-cols-2 gap-1.5 rounded-[8px] border border-tlc-border bg-tlc-surface p-1"
            >
              <button
                type="button"
                role="tab"
                id="analysis-tab-forward"
                aria-selected={mode === "forward"}
                aria-controls="analysis-panel-forward"
                onClick={() => {
                  trackCalculatorInteraction();
                  setMode("forward");
                }}
                className={cn(
                  "cursor-pointer rounded-[6px] px-2.5 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  mode === "forward"
                    ? "bg-tlc-pine text-tlc-pine-on"
                    : "text-tlc-body hover:text-tlc-ink",
                )}
              >
                Kiểm tra 1 căn (Stress-Test)
              </button>
              <button
                type="button"
                role="tab"
                id="analysis-tab-reverse"
                aria-selected={mode === "reverse"}
                aria-controls="analysis-panel-reverse"
                onClick={() => {
                  trackCalculatorInteraction();
                  setMode("reverse");
                }}
                className={cn(
                  "cursor-pointer rounded-[6px] px-2.5 py-2 text-center text-xs font-semibold leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  mode === "reverse"
                    ? "bg-tlc-pine text-tlc-pine-on"
                    : "text-tlc-body hover:text-tlc-ink",
                )}
              >
                Tính ngược tầm giá an toàn
              </button>
            </div>

            {mode === "forward" ? (
              <div
                id="analysis-panel-forward"
                role="tabpanel"
                aria-labelledby="analysis-tab-forward"
                className="space-y-5 sm:space-y-6"
              >
                <div className="border-b border-tlc-border pb-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                    Thông số khoản vay &amp; tài sản
                  </p>
                  <h2
                    id="calculator-controls-heading"
                    className="mt-1 font-heading text-xl font-semibold text-tlc-ink"
                  >
                    Chọn nhanh tầm tài chính
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {QUICK_PROPERTY_PRESETS.map((preset) => {
                      const isActive = price === preset.price;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyQuickPreset(preset.price, preset.rent)}
                          className={cn(
                            "h-9 cursor-pointer rounded-[6px] border px-3 text-xs font-semibold tabular-nums transition-colors",
                            isActive
                              ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                              : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                          )}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <Label className="text-xs font-semibold text-tlc-body">
                        Giá trị tài sản (gồm VAT)
                      </Label>
                      <span className="font-mono text-base font-bold tabular-nums text-tlc-pine">
                        {formatVND(price)}
                      </span>
                    </div>
                    <StepperSlider
                      ariaLabel="Giá trị tài sản"
                      value={price}
                      min={ANALYSIS_PARAM_BOUNDS.price.min}
                      max={ANALYSIS_PARAM_BOUNDS.price.max}
                      step={500_000_000}
                      onChange={(nextPrice) => {
                        trackCalculatorInteraction();
                        setPrice(nextPrice);
                      }}
                    />
                  </div>

              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <Label className="text-xs font-semibold text-tlc-body">
                    Tỷ lệ vay ({loanPcnt}%) · Vốn tự có {100 - loanPcnt}%
                  </Label>
                  <span className="font-mono text-base font-bold tabular-nums text-tlc-ink">
                    {formatVND(results.loanAmount)}
                  </span>
                </div>
                <StepperSlider
                  ariaLabel="Tỷ lệ vay"
                  value={loanPcnt}
                  min={0}
                  max={80}
                  step={5}
                  onChange={(nextLoanPcnt) => {
                    trackCalculatorInteraction();
                    setLoanPcnt(nextLoanPcnt);
                  }}
                />
              </div>

              {loanPcnt > 0 && (
                <div className="grid grid-cols-1 gap-5 rounded-[8px] border border-tlc-border bg-tlc-surface p-4 sm:grid-cols-2">
                  <div className="space-y-2.5">
                    <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                      Lãi suất tính ROE ({interest.toFixed(1)}%/năm)
                    </Label>
                    <StepperSlider
                      ariaLabel="Lãi suất năm"
                      value={interest}
                      min={5}
                      max={15}
                      step={0.1}
                      compact
                      onChange={(nextInterest) => {
                        trackCalculatorInteraction();
                        setInterest(nextInterest);
                      }}
                    />
                  </div>
                  <div className="space-y-2.5">
                    <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                      Thời hạn vay ({loanTerm} năm)
                    </Label>
                    <StepperSlider
                      ariaLabel="Thời hạn vay"
                      value={loanTerm}
                      min={5}
                      max={35}
                      step={1}
                      compact
                      onChange={(nextLoanTerm) => {
                        trackCalculatorInteraction();
                        setLoanTerm(nextLoanTerm);
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-tlc-border pt-5">
                <div className="flex items-baseline justify-between gap-2">
                  <Label className="text-xs font-semibold text-tlc-body">
                    Giá thuê ước tính / tháng (để 0 nếu mua ở thực)
                  </Label>
                  <span className="font-mono text-base font-bold tabular-nums text-tlc-pine">
                    {formatVND(rent)}
                  </span>
                </div>
                <StepperSlider
                  ariaLabel="Giá thuê mỗi tháng"
                  value={rent}
                  min={0}
                  max={250_000_000}
                  step={1_000_000}
                  onChange={(nextRent) => {
                    trackCalculatorInteraction();
                    setRent(nextRent);
                  }}
                />
                <p className="text-[11px] tabular-nums text-tlc-muted">
                  Thuê ròng sau trừ {opexPcnt}% phí vận hành &amp; thuế:{" "}
                  <strong className="text-tlc-ink">
                    {formatVND(Math.round(results.netRentMonthly))}/tháng
                  </strong>
                </p>
              </div>

              <div className="border-t border-tlc-border pt-4">
                <button
                  type="button"
                  aria-expanded={isAdvancedOpen}
                  aria-controls="analysis-advanced-assumptions"
                  onClick={() => setIsAdvancedOpen((open) => !open)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-tlc-border bg-tlc-surface px-3.5 py-2.5 text-left transition-colors hover:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine lg:hidden"
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-tlc-ink">
                      Giả định nâng cao (3 thông số)
                    </span>
                    <span className="mt-0.5 block text-[11px] tabular-nums text-tlc-muted">
                      Tăng giá {appreciation}% · Phí {opexPcnt}% ·{" "}
                      {forecastYears} năm
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-tlc-pine transition-transform",
                      isAdvancedOpen && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>

                <div
                  id="analysis-advanced-assumptions"
                  className={cn(
                    "space-y-5 pt-4 lg:pt-0",
                    isAdvancedOpen ? "block" : "hidden lg:block",
                  )}
                >
                  <p className="hidden text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted lg:block">
                    Giả định nâng cao
                  </p>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="space-y-2.5">
                      <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                        Tăng giá kỳ vọng ({appreciation}%/năm)
                      </Label>
                      <StepperSlider
                        ariaLabel="Tỷ lệ tăng giá mỗi năm"
                        value={appreciation}
                        min={0}
                        max={15}
                        step={0.5}
                        compact
                        onChange={(nextAppreciation) => {
                          trackCalculatorInteraction();
                          setAppreciation(nextAppreciation);
                        }}
                      />
                    </div>
                    <div className="space-y-2.5">
                      <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                        Thuế &amp; Phí quản lý ({opexPcnt}%)
                      </Label>
                      <StepperSlider
                        ariaLabel="Tỷ lệ thuế và chi phí vận hành"
                        value={opexPcnt}
                        min={0}
                        max={25}
                        step={0.5}
                        compact
                        onChange={(nextOpexPcnt) => {
                          trackCalculatorInteraction();
                          setOpexPcnt(nextOpexPcnt);
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                      Thời gian nắm giữ dự phóng ({forecastYears} năm)
                    </Label>
                    <StepperSlider
                      ariaLabel="Số năm dự báo"
                      value={forecastYears}
                      min={1}
                      max={20}
                      step={1}
                      onChange={(nextForecastYears) => {
                        trackCalculatorInteraction();
                        setForecastYears(nextForecastYears);
                      }}
                    />
                  </div>
                </div>
              </div>
                </div>
              </div>
            ) : (
              <div
                id="analysis-panel-reverse"
                role="tabpanel"
                aria-labelledby="analysis-tab-reverse"
                className="space-y-5 sm:space-y-6"
              >
                <div className="border-b border-tlc-border pb-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                    Tính ngược từ năng lực tài chính
                  </p>
                  <h2
                    id="calculator-controls-heading"
                    className="mt-1 font-heading text-xl font-semibold text-tlc-ink"
                  >
                    Xác định khung giá mua an toàn
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-tlc-muted">
                    Nhập vốn tự có và khả năng trả góp hàng tháng để tìm tầm giá
                    không bị áp lực khi lãi suất thả nổi.
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <Label className="text-xs font-semibold text-tlc-body">
                        Vốn tự có hiện có
                      </Label>
                      <span className="font-mono text-base font-bold tabular-nums text-tlc-pine">
                        {formatVND(equity)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_EQUITY_PRESETS.map((preset) => {
                        const isActive = equity === preset.equity;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              trackCalculatorInteraction();
                              setEquity(preset.equity);
                            }}
                            className={cn(
                              "h-8 cursor-pointer rounded-[6px] border px-2.5 text-xs font-semibold tabular-nums transition-colors",
                              isActive
                                ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                                : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                            )}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                    <StepperSlider
                      ariaLabel="Vốn tự có"
                      value={equity}
                      min={ANALYSIS_PARAM_BOUNDS.equity.min}
                      max={ANALYSIS_PARAM_BOUNDS.equity.max}
                      step={500_000_000}
                      onChange={(nextEquity) => {
                        trackCalculatorInteraction();
                        setEquity(nextEquity);
                      }}
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <Label className="text-xs font-semibold text-tlc-body">
                        Khả năng trả góp / tháng
                      </Label>
                      <span className="font-mono text-base font-bold tabular-nums text-tlc-ink">
                        {formatVND(maxMonthlyPayment)}
                      </span>
                    </div>
                    <StepperSlider
                      ariaLabel="Khả năng trả góp mỗi tháng"
                      value={maxMonthlyPayment}
                      min={ANALYSIS_PARAM_BOUNDS.cap.min}
                      max={ANALYSIS_PARAM_BOUNDS.cap.max}
                      step={5_000_000}
                      onChange={(nextCap) => {
                        trackCalculatorInteraction();
                        setMaxMonthlyPayment(nextCap);
                      }}
                    />
                    <p className="text-[11px] text-tlc-muted">
                      Ngưỡng an toàn khuyến nghị không vượt quá 35–40% thu nhập
                      ròng hàng tháng của gia đình.
                    </p>
                  </div>

                  <div className="space-y-3 rounded-[8px] border border-tlc-border bg-tlc-surface p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <Label className="text-xs font-semibold text-tlc-ink">
                        Lãi suất kiểm tra Stress-Test
                      </Label>
                      <span className="font-mono text-xs font-bold tabular-nums text-tlc-pine">
                        {stressRate.toFixed(1)}%/năm
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {REVERSE_STRESS_RATE_OPTIONS.map((option) => {
                        const isActive = Math.abs(stressRate - option.rate) < 0.05;
                        return (
                          <button
                            key={option.rate}
                            type="button"
                            onClick={() => {
                              trackCalculatorInteraction();
                              setStressRate(option.rate);
                            }}
                            className={cn(
                              "cursor-pointer rounded-[6px] border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                              isActive
                                ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                                : "border-tlc-border bg-tlc-elevated text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                            )}
                          >
                            <span className="block font-mono text-xs font-bold tabular-nums">
                              {option.label}
                            </span>
                            <span
                              className={cn(
                                "mt-0.5 block text-[10px]",
                                isActive ? "opacity-85" : "text-tlc-muted",
                              )}
                            >
                              {option.note}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5 border-t border-tlc-border pt-3.5">
                      <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                        Thời hạn vay ({loanTerm} năm)
                      </Label>
                      <StepperSlider
                        ariaLabel="Thời hạn vay"
                        value={loanTerm}
                        min={ANALYSIS_PARAM_BOUNDS.term.min}
                        max={ANALYSIS_PARAM_BOUNDS.term.max}
                        step={1}
                        compact
                        onChange={(nextLoanTerm) => {
                          trackCalculatorInteraction();
                          setLoanTerm(nextLoanTerm);
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-tlc-border pt-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <Label className="text-xs font-semibold text-tlc-body">
                        Giá thuê dự kiến / tháng (tùy chọn)
                      </Label>
                      <span className="font-mono text-sm font-bold tabular-nums text-tlc-pine">
                        {formatVND(reverseRent)}
                      </span>
                    </div>
                    <StepperSlider
                      ariaLabel="Giá thuê dự kiến mỗi tháng"
                      value={reverseRent}
                      min={ANALYSIS_PARAM_BOUNDS.rent.min}
                      max={ANALYSIS_PARAM_BOUNDS.rent.max}
                      step={1_000_000}
                      compact
                      onChange={(nextRent) => {
                        trackCalculatorInteraction();
                        setReverseRent(nextRent);
                      }}
                    />
                    <p className="text-[11px] tabular-nums text-tlc-muted">
                      Chỉ cộng 90% tiền thuê sau phí vận hành vào năng lực trả
                      nợ (tổng năng lực:{" "}
                      <strong className="text-tlc-ink">
                        {formatVND(Math.round(reverseResult.effectiveMonthlyCapacity))}/th
                      </strong>
                      ).
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: KẾT QUẢ STRESS-TEST HOẶC KHUNG GIÁ AN TOÀN */}
          <div
            className="space-y-6 lg:col-span-7"
            aria-live="polite"
            aria-atomic="true"
          >
            {mode === "forward" ? (
              <>
            {/* 3 Thẻ Stress-Test lãi suất chuẩn Penpot */}
            <div className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-tlc-border pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                    Kết quả Stress-Test lãi suất sau ân hạn
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-semibold text-tlc-ink">
                    Khoản vay {formatVND(results.loanAmount)} · {loanTerm} năm
                  </h3>
                </div>
                <span className="text-xs tabular-nums text-tlc-muted">
                  Thuê ròng: {formatVND(Math.round(results.netRentMonthly))}/th
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {stressScenarios.map((scenario) => {
                  const statusStyle =
                    scenario.safetyLevel === "SAFE"
                      ? "border-tlc-pine-border bg-tlc-safe-bg text-tlc-safe"
                      : scenario.safetyLevel === "CAUTION"
                        ? "border-amber-600/30 bg-tlc-warn-bg text-tlc-warn"
                        : "border-tlc-risk-border bg-tlc-risk-bg text-tlc-risk";

                  return (
                    <div
                      key={scenario.key}
                      className="grid grid-cols-1 grid-rows-subgrid row-span-4 gap-y-2 rounded-[8px] border border-tlc-border bg-tlc-surface p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-tlc-body">
                          {scenario.rate.toFixed(1)}%/năm
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase",
                            statusStyle,
                          )}
                        >
                          {scenario.badgeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-tlc-muted">
                        {scenario.title}
                      </p>
                      <p className="font-mono text-lg font-bold tabular-nums text-tlc-ink">
                        {formatVND(Math.round(scenario.monthlyPayment))}
                        <span className="text-xs font-normal text-tlc-muted">
                          /th
                        </span>
                      </p>
                      <p className="mt-1 border-t border-tlc-border pt-2 text-[11px] tabular-nums text-tlc-body">
                        {scenario.monthlyGap > 0 ? (
                          <>
                            Bù sau thuê:{" "}
                            <strong className="text-tlc-risk">
                              ~{formatVND(Math.round(scenario.monthlyGap))}
                            </strong>
                          </>
                        ) : (
                          <strong className="text-tlc-safe">
                            Dư thuê +
                            {formatVND(Math.round(scenario.netMonthlyCashflow))}
                          </strong>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Biểu đồ thanh đối chiếu trực quan áp lực trả nợ vs giá thuê */}
              <div className="mt-5 space-y-2.5 border-t border-tlc-border pt-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                  So sánh trả nợ vs Giá thuê ròng (/tháng)
                </p>
                <div className="space-y-2.5 text-xs sm:space-y-2">
                  <div className="space-y-1 sm:flex sm:items-center sm:gap-3 sm:space-y-0">
                    <div className="flex items-baseline justify-between gap-2 sm:contents">
                      <span className="text-tlc-body sm:w-28 sm:shrink-0">
                        Thuê ròng / th
                      </span>
                      <span className="font-semibold tabular-nums text-tlc-ink sm:order-3 sm:w-24 sm:shrink-0 sm:text-right">
                        {formatVND(Math.round(results.netRentMonthly))}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-tlc-subtle sm:order-2 sm:flex-1">
                      <div
                        className="h-full rounded-full bg-tlc-pine"
                        style={{
                          width: `${Math.min(100, Math.round((results.netRentMonthly / maxStressBarValue) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  {stressScenarios.map((scenario) => (
                    <div
                      key={scenario.key}
                      className="space-y-1 sm:flex sm:items-center sm:gap-3 sm:space-y-0"
                    >
                      <div className="flex items-baseline justify-between gap-2 sm:contents">
                        <span className="text-tlc-muted sm:w-28 sm:shrink-0">
                          Mức {scenario.rate.toFixed(1)}%
                        </span>
                        <span className="font-semibold tabular-nums text-tlc-ink sm:order-3 sm:w-24 sm:shrink-0 sm:text-right">
                          {formatVND(Math.round(scenario.monthlyPayment))}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-tlc-subtle sm:order-2 sm:flex-1">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            scenario.safetyLevel === "SAFE"
                              ? "bg-tlc-safe"
                              : scenario.safetyLevel === "CAUTION"
                                ? "bg-tlc-warn"
                                : "bg-tlc-risk",
                          )}
                          style={{
                            width: `${Math.min(100, Math.round((scenario.monthlyPayment / maxStressBarValue) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 KPI tóm tắt + ROE + Dòng tiền kịch bản đang chọn */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Vốn tự có
                </p>
                <p
                  title={formatVND(Math.round(results.equity))}
                  className="mt-1 font-mono text-base font-bold tabular-nums break-words text-tlc-ink sm:text-lg"
                >
                  {formatCompactVND(results.equity)}
                </p>
              </div>
              <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Trả NH ({interest.toFixed(1)}%)
                </p>
                <p
                  title={`${formatVND(Math.round(results.totalMonthlyPayment))}/tháng`}
                  className="mt-1 font-mono text-base font-bold tabular-nums break-words text-tlc-ink sm:text-lg"
                >
                  {formatCompactVND(results.totalMonthlyPayment)}
                  <span className="text-xs font-normal text-tlc-muted">
                    /th
                  </span>
                </p>
              </div>
              <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Thuế &amp; Phí/th
                </p>
                <p
                  title={`${formatVND(Math.round(results.monthlyOpex))}/tháng`}
                  className="mt-1 font-mono text-base font-bold tabular-nums break-words text-tlc-ink sm:text-lg"
                >
                  {formatCompactVND(results.monthlyOpex)}
                </p>
              </div>
              <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Lợi suất thuê
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums break-words text-tlc-pine sm:text-lg">
                  {results.annualYield.toFixed(2)}%/năm
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[10px] bg-tlc-pine p-6 text-tlc-pine-on">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] opacity-85">
                  ROE trung bình hàng năm ({forecastYears} năm)
                </p>
                <p className="mt-2 font-mono text-4xl font-bold tabular-nums sm:text-5xl">
                  {results.roe.toFixed(1)}%
                </p>
                <p className="mt-2 text-xs opacity-80">
                  Sau khi trừ thuế, phí vận hành &amp; chi phí lãi vay
                </p>
              </div>

              <div
                className={cn(
                  "flex flex-col justify-center rounded-[10px] border p-6",
                  results.netCashflow >= 0
                    ? "border-tlc-pine-border bg-tlc-safe-bg"
                    : "border-tlc-risk-border bg-tlc-risk-bg",
                )}
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                  Dòng tiền ròng tại mức {interest.toFixed(1)}%
                </p>
                <p
                  className={cn(
                    "mt-2 font-mono text-2xl font-bold tabular-nums sm:text-3xl",
                    results.netCashflow >= 0 ? "text-tlc-safe" : "text-tlc-risk",
                  )}
                >
                  {formatVND(results.netCashflow)}{" "}
                  <span className="text-xs font-normal text-tlc-muted">
                    /tháng
                  </span>
                </p>
                <p className="mt-1.5 text-xs text-tlc-body">
                  Giá trị tài sản dự phóng năm {forecastYears}:{" "}
                  <strong className="tabular-nums text-tlc-ink">
                    {formatVND(results.futureValue)}
                  </strong>
                </p>
              </div>
            </div>

            {/* Dự phóng tài sản & Hành động */}
            <div className="space-y-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-4 sm:space-y-5 sm:p-6">
              <details className="group rounded-[8px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-tlc-ink [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <span className="block">
                      Chi tiết lợi nhuận dự phóng ({forecastYears} năm) &amp; giả định
                    </span>
                    <span className="mt-0.5 block text-[11px] font-normal tabular-nums text-tlc-muted">
                      Tổng lợi nhuận ròng:{" "}
                      <strong className="font-semibold text-tlc-pine">
                        {formatVND(results.totalProfit)}
                      </strong>
                    </span>
                  </div>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-tlc-pine transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>

                <div className="mt-3.5 space-y-3.5 border-t border-tlc-border pt-3.5">
                  <div className="grid gap-3.5 text-xs sm:grid-cols-3 sm:gap-4">
                    <div>
                      <span className="text-tlc-muted">Lợi nhuận tăng giá nhà</span>
                      <p className="mt-1 font-mono text-base font-bold tabular-nums text-tlc-ink">
                        {formatVND(results.totalCapitalGain)}
                      </p>
                    </div>
                    <div>
                      <span className="text-tlc-muted">
                        Dòng tiền thuê tích lũy
                      </span>
                      <p className="mt-1 font-mono text-base font-bold tabular-nums text-tlc-ink">
                        {formatVND(results.totalNetRentAccumulated)}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold text-tlc-pine">
                        Tổng lợi nhuận ròng ({forecastYears} năm)
                      </span>
                      <p className="mt-1 font-mono text-lg font-bold tabular-nums text-tlc-pine">
                        {formatVND(results.totalProfit)}
                      </p>
                    </div>
                  </div>
                  <p className="border-t border-tlc-border pt-3 text-[11px] leading-relaxed tabular-nums text-tlc-muted">
                    Giả định tính toán: Vay {loanPcnt}% ({interest.toFixed(1)}%/năm,{" "}
                    {loanTerm} năm) · Tăng giá {appreciation}%/năm · Thuế &amp;
                    phí vận hành {opexPcnt}% doanh thu thuê. ROE tính trên vốn tự
                    có {formatVND(Math.round(results.equity))}.
                  </p>
                </div>
              </details>

              <div className="flex items-start gap-2.5 rounded-[8px] border border-tlc-border bg-tlc-elevated p-4 text-xs leading-relaxed text-tlc-body">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-tlc-warn"
                  aria-hidden="true"
                />
                <p>
                  {stressScenarios[1] && stressScenarios[1].monthlyGap > 0
                    ? `Ở kịch bản thả nổi 11,0%/năm, nếu trừ tiền thuê ròng (${formatVND(Math.round(results.netRentMonthly))}/th), chủ sở hữu cần bù thêm ~${formatVND(Math.round(stressScenarios[1].monthlyGap))}/tháng.`
                    : `Dòng tiền thuê ước tính đang tự cân bằng nghĩa vụ trả nợ tại kịch bản thả nổi 11,0%/năm.`}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <LazyReportDownloadButton
                  data={reportData}
                  fileName={`Bao-cao-dau-tu-${forecastYears}-nam.pdf`}
                />
                <SummaryImageButton
                  buildPayload={buildSummaryCardPayload}
                  fileName={`the-nam-stress-test-${Math.round(price / 1_000_000_000)}ty.png`}
                  label="Lưu ảnh tóm tắt"
                  variant="subtle"
                  className="w-full"
                />
                <PrivateContactFormClient
                  mockConfig={leadMockConfig}
                  sourcePath="/analysis"
                  interestData={interestData}
                  scenarioSummary={scenarioSummary}
                  defaultMessage="Tôi muốn đối chiếu kịch bản dòng tiền Stress-Test này với các dự án thực tế phù hợp tầm tài chính."
                  triggerLabel="Gửi kịch bản này cho cố vấn"
                  triggerVariant="outline"
                  triggerClassName="w-full"
                />
              </div>

              <div className="flex flex-col gap-2 border-t border-tlc-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-tlc-muted">
                  Chia sẻ kịch bản qua Zalo
                </span>
                <div className="flex flex-wrap gap-2">
                  <ZaloShareButton
                    label="Copy link gửi Zalo"
                    path={sharePath}
                    toastMessage="Đã copy link kịch bản để gửi Zalo."
                    variant="subtle"
                    size="sm"
                  />
                  <ZaloShareButton
                    label="Copy kèm lời nhắn Zalo"
                    path={sharePath}
                    buildText={buildZaloMessage}
                    toastMessage="Đã copy lời nhắn tóm tắt kèm link gửi Zalo."
                    icon="message"
                    variant="outline"
                    size="sm"
                  />
                </div>
              </div>
            </div>

            {isStress11HighPressure && (
              <div className="space-y-4">
                <div className="rounded-[10px] border border-amber-600/30 bg-tlc-warn-bg p-4 sm:p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-warn">
                    Gợi ý giữ biên an toàn tài chính
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-tlc-ink">
                    Tại kịch bản thả nổi 11,0%/năm, mức bù dòng tiền hàng tháng (
                    <strong className="font-mono tabular-nums">
                      ~{formatVND(Math.round(stress11Scenario?.monthlyGap ?? 0))}/th
                    </strong>
                    ) đang ở ngưỡng áp lực cao. Anh/chị có thể tính ngược tầm
                    giá vừa sức từ vốn tự có hiện tại hoặc đăng ký nhận quỹ căn
                    đúng ngân sách qua Zalo.
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={switchToReverseFromForward}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] bg-tlc-pine px-3.5 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                    >
                      <span>Tính ngược tầm giá an toàn</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-expanded={isStressBudgetAlertOpen}
                      onClick={() =>
                        setIsStressBudgetAlertOpen((open) => !open)
                      }
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                    >
                      <span>
                        {isStressBudgetAlertOpen
                          ? "Ẩn form nhận quỹ căn theo tầm tiền"
                          : "Nhận quỹ căn vừa tầm tiền qua Zalo"}
                      </span>
                    </button>
                  </div>
                </div>

                {isStressBudgetAlertOpen && (
                  <BudgetAlertCard
                    mockConfig={leadMockConfig}
                    sourcePath="/analysis#stress-risk-budget-alert"
                    suggestedBudgetTier={resolveBudgetAlertTierForPrice(
                      results.equity * 2,
                    )}
                    suggestedBudgetBucket={resolveBudgetBucketForPrice(
                      results.equity * 2,
                    )}
                    equityBillion={Number(
                      (results.equity / 1_000_000_000).toFixed(2),
                    )}
                    title="Chờ quỹ căn vừa tầm tài chính an toàn hơn"
                    description={`Với vốn tự có khoảng ${formatCompactVND(results.equity)}, ngưỡng mua thận trọng (LTV ≤ 50%) nằm quanh ${formatCompactVND(results.equity * 2)}. Để lại Zalo để nhận báo cáo khi có căn phù hợp.`}
                  />
                )}
              </div>
            )}
              </>
            ) : (
              <>
                {/* Thẻ nổi bật: Khung giá mua an toàn & Mức vay khuyến nghị */}
                <div className="rounded-[10px] bg-tlc-pine p-6 text-tlc-pine-on sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] opacity-85">
                      Khung giá mua an toàn · Stress-Test {stressRate.toFixed(1)}%/năm
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-full border border-current/25 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      LTV khuyến nghị ≤ 50%
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-3xl font-bold tabular-nums sm:text-4xl">
                    {reverseBudgetRangeText}
                  </p>
                  <p className="mt-2 text-xs tabular-nums opacity-85">
                    {reverseResult.safeBudgetMax - reverseResult.safeBudgetMin >= 50_000_000
                      ? `Ngưỡng thận trọng: ${formatVND(Math.round(reverseResult.safeBudgetMin))} · Ngưỡng trần theo dòng tiền: ${formatVND(Math.round(reverseResult.safeBudgetMax))}`
                      : `Tổng ngân sách mua tối đa trong biên an toàn: ${formatVND(Math.round(reverseResult.safeBudgetMax))}`}
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-current/20 pt-4 sm:grid-cols-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-[0.05em] opacity-80">
                        Mức vay khuyến nghị (LTV ≤ 50%)
                      </span>
                      <span className="mt-1 block font-mono text-xl font-bold tabular-nums">
                        {formatVND(Math.round(reverseResult.recommendedLoan))}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-[0.05em] opacity-80">
                        Mức vay tối đa theo dòng tiền
                      </span>
                      <span className="mt-1 block font-mono text-xl font-bold tabular-nums">
                        {formatVND(Math.round(reverseResult.maxSafeLoan))}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4 KPI tóm tắt năng lực tài chính */}
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                  <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                      Vốn tự có
                    </p>
                    <p
                      title={formatVND(equity)}
                      className="mt-1 font-mono text-base font-bold tabular-nums text-tlc-ink sm:text-lg"
                    >
                      {formatCompactVND(equity)}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                      Năng lực trả/th
                    </p>
                    <p
                      title={`${formatVND(Math.round(reverseResult.effectiveMonthlyCapacity))}/tháng`}
                      className="mt-1 font-mono text-base font-bold tabular-nums text-tlc-ink sm:text-lg"
                    >
                      {formatCompactVND(reverseResult.effectiveMonthlyCapacity)}
                      <span className="text-xs font-normal text-tlc-muted">/th</span>
                    </p>
                  </div>
                  <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                      Lãi suất test
                    </p>
                    <p className="mt-1 font-mono text-base font-bold tabular-nums text-tlc-pine sm:text-lg">
                      {stressRate.toFixed(1)}%
                      <span className="text-xs font-normal text-tlc-muted">
                        /{loanTerm}n
                      </span>
                    </p>
                  </div>
                  <div className="min-w-0 rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                      LTV trần dòng tiền
                    </p>
                    <p
                      className={cn(
                        "mt-1 font-mono text-base font-bold tabular-nums sm:text-lg",
                        reverseResult.effectiveLtvPercent > 50
                          ? "text-tlc-warn"
                          : "text-tlc-safe",
                      )}
                    >
                      {reverseResult.effectiveLtvPercent.toFixed(1)}%
                    </p>
                  </div>
                </div>

                {/* So sánh 2 ngưỡng ngân sách */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-[10px] border border-tlc-pine-border bg-tlc-safe-bg p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-safe">
                      Mức 1 · Ngưỡng thận trọng (LTV ≤ 50%)
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-tlc-ink">
                      {formatVND(Math.round(reverseResult.safeBudgetMin))}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-tlc-body">
                      Vay tối đa bằng vốn tự có (
                      <strong className="tabular-nums text-tlc-ink">
                        {formatVND(Math.round(reverseResult.recommendedLoan))}
                      </strong>
                      ). Giữ dư địa an toàn nếu lãi suất tăng đột biến hoặc trống
                      khách thuê 2–3 tháng.
                    </p>
                  </div>

                  <div className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                      Mức 2 · Trần năng lực dòng tiền
                    </p>
                    <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-tlc-ink">
                      {formatVND(Math.round(reverseResult.safeBudgetMax))}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-tlc-body">
                      Tận dụng tối đa khoản vay{" "}
                      <strong className="tabular-nums text-tlc-ink">
                        {formatVND(Math.round(reverseResult.maxSafeLoan))}
                      </strong>{" "}
                      (LTV {reverseResult.effectiveLtvPercent.toFixed(1)}%) vẫn
                      nằm trong hạn mức trả nợ ở lãi suất {stressRate.toFixed(1)}%/năm.
                    </p>
                  </div>
                </div>

                {/* Hành động: Chuyển sang Stress-Test chi tiết + Chia sẻ Zalo + Gửi cố vấn */}
                <div className="space-y-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-4 sm:space-y-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() =>
                        applyReverseBudgetToStressTest(
                          reverseResult.safeBudgetMin,
                          reverseResult.recommendedLoan,
                        )
                      }
                      className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                    >
                      <span>
                        Xem Stress-Test chi tiết ở mức{" "}
                        {formatCompactVND(reverseResult.safeBudgetMin)}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                    {reverseResult.safeBudgetMax - reverseResult.safeBudgetMin >=
                      500_000_000 && (
                      <button
                        type="button"
                        onClick={() =>
                          applyReverseBudgetToStressTest(
                            reverseResult.safeBudgetMax,
                            reverseResult.maxSafeLoan,
                          )
                        }
                        className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                      >
                        <span>
                          Thử mức trần {formatCompactVND(reverseResult.safeBudgetMax)}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 border-t border-tlc-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-2">
                      <SummaryImageButton
                        buildPayload={buildSummaryCardPayload}
                        fileName={`the-nam-tam-gia-an-toan-${Math.round(equity / 1_000_000_000)}ty.png`}
                        label="Lưu ảnh tóm tắt"
                        variant="subtle"
                        size="sm"
                      />
                      <ZaloShareButton
                        label="Copy link gửi Zalo"
                        path={sharePath}
                        toastMessage="Đã copy link bài toán tầm giá an toàn gửi Zalo."
                        variant="outline"
                        size="sm"
                      />
                      <ZaloShareButton
                        label="Copy kèm lời nhắn Zalo"
                        path={sharePath}
                        buildText={buildZaloMessage}
                        toastMessage="Đã copy lời nhắn kèm link tầm giá an toàn gửi Zalo."
                        icon="message"
                        variant="outline"
                        size="sm"
                      />
                    </div>
                    <PrivateContactFormClient
                      mockConfig={leadMockConfig}
                      sourcePath="/analysis"
                      interestData={interestData}
                      scenarioSummary={scenarioSummary}
                      defaultMessage={`Tôi có vốn tự có ${formatCompactVND(equity)} và khả năng trả góp ${formatCompactVND(maxMonthlyPayment)}/tháng, muốn nhận gợi ý dự án phù hợp trong khung giá ${reverseBudgetRangeText}.`}
                      triggerLabel="Nhờ cố vấn lọc dự án đúng tầm giá"
                      triggerVariant="outline"
                      triggerClassName="w-full sm:w-auto"
                    />
                  </div>
                </div>

                <BudgetAlertCard
                  mockConfig={leadMockConfig}
                  sourcePath="/analysis#reverse-budget-alert"
                  suggestedBudgetTier={resolveBudgetAlertTierForPrice(
                    reverseResult.safeBudgetMin,
                  )}
                  suggestedBudgetBucket={resolveBudgetBucketForPrice(
                    reverseResult.safeBudgetMin,
                  )}
                  equityBillion={Number((equity / 1_000_000_000).toFixed(2))}
                />
              </>
            )}
          </div>
        </div>

        <section
          className="mt-12 border-t border-tlc-border pt-8"
          aria-labelledby="calculator-next-heading"
        >
          <h2
            id="calculator-next-heading"
            className="font-heading text-xl font-semibold text-tlc-ink"
          >
            Kiểm tra giả định trước khi quyết định xuống tiền
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-tlc-body">
            Mỗi dự án có mức phí quản lý, chi phí hoàn thiện và tính thanh khoản
            khác nhau. Hãy đối chiếu trực tiếp trên trang hồ sơ dự án.
          </p>
          <nav
            className="mt-4 flex flex-wrap gap-6 text-xs font-semibold text-tlc-pine"
            aria-label="Bước tiếp theo sau khi tính dòng tiền"
          >
            <Link href="/projects" className="hover:underline">
              Đối chiếu danh mục dự án →
            </Link>
            <Link href="/projects/compare" className="hover:underline">
              Mở bảng so sánh song song →
            </Link>
            <Link href="/methodology" className="hover:underline">
              Xem phương pháp thẩm định →
            </Link>
          </nav>
        </section>
      </div>

      {/* Thanh tóm tắt nhanh cố định đáy trên < lg khi kéo slider */}
      {isCalculatorVisible && (
        <div
          role="region"
          aria-label={
            mode === "reverse"
              ? "Tóm tắt nhanh khung giá mua an toàn"
              : "Tóm tắt nhanh dòng tiền và ROE"
          }
          className="fixed inset-x-0 bottom-0 z-30 border-t border-tlc-border bg-tlc-canvas/95 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 text-xs">
            {mode === "reverse" ? (
              <>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                    Khung giá an toàn ({stressRate.toFixed(1)}%)
                  </span>
                  <span className="block truncate font-mono text-sm font-bold tabular-nums text-tlc-pine">
                    {reverseBudgetRangeText}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                    Vay khuyến nghị
                  </span>
                  <span className="block font-mono text-sm font-bold tabular-nums text-tlc-ink">
                    {formatCompactVND(reverseResult.recommendedLoan)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                    Dòng tiền ròng ({interest.toFixed(1)}%)
                  </span>
                  <span
                    className={cn(
                      "block truncate font-mono text-sm font-bold tabular-nums",
                      results.netCashflow >= 0 ? "text-tlc-safe" : "text-tlc-risk",
                    )}
                  >
                    {formatVND(results.netCashflow)}/th
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                    ROE ({forecastYears} năm)
                  </span>
                  <span className="block font-mono text-sm font-bold tabular-nums text-tlc-pine">
                    {results.roe.toFixed(1)}%/năm
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
