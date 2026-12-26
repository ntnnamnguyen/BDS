"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Sparkles } from "lucide-react";

import { Label } from "@/components/ui/label";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import {
  ANALYSIS_PARAM_BOUNDS,
  buildAnalysisSharePath,
  calculateInterestStressScenarios,
  calculateInvestment,
  calculateReverseSafeBudget,
  clampRounded,
  createInvestmentReportData,
  DEFAULT_FORWARD_ASSUMPTIONS,
  formatBudgetRangeLabel,
  resolveDefaultRentForPrice,
  REVERSE_SAFETY_DEFAULTS,
  type AnalysisMode,
  type AnalysisShareState,
  type BankLtvCapOption,
  type InvestmentCalculatorInput,
} from "@/features/investment/calculator";
import { AnalysisStickyFooter } from "@/features/investment/components/AnalysisStickyFooter";
import {
  ForwardCalculatorControls,
  ForwardCalculatorResults,
} from "@/features/investment/components/ForwardCalculatorPanel";
import {
  ReverseBudgetControls,
  ReverseBudgetResults,
} from "@/features/investment/components/ReverseBudgetPanel";
import {
  buildAnalysisInterestData,
  buildScenarioSummary,
  buildSummaryCardPayload,
  buildZaloMessage,
  type AnalysisShareContext,
} from "@/features/investment/share-payloads";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import {
  findMatchingMockInvestmentScenario,
  mockInvestmentScenarios,
} from "@/lib/mocks/investment";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import { cn } from "@/lib/utils";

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
  const [appreciation, setAppreciation] = useState<number>(
    DEFAULT_FORWARD_ASSUMPTIONS.appreciation,
  );
  const [opexPcnt, setOpexPcnt] = useState<number>(
    DEFAULT_FORWARD_ASSUMPTIONS.opexPcnt,
  );
  const [forecastYears, setForecastYears] = useState<number>(
    DEFAULT_FORWARD_ASSUMPTIONS.forecastYears,
  );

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
  const [includeSafetyBuffer, setIncludeSafetyBuffer] = useState(
    initialState.buffer,
  );
  const [maxLtv, setMaxLtv] = useState<BankLtvCapOption>(initialState.maxLtv);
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

  const reverseResult = calculateReverseSafeBudget({
    equity,
    maxMonthlyPayment,
    stressInterestRate: stressRate,
    loanTermYears: loanTerm,
    estimatedRent: reverseRent,
    reserveMonths: includeSafetyBuffer
      ? REVERSE_SAFETY_DEFAULTS.reserveMonths
      : 0,
    hiddenCostPercent: includeSafetyBuffer
      ? REVERSE_SAFETY_DEFAULTS.hiddenCostPercent
      : 0,
    maxBankLtvPercent: maxLtv,
  });

  const switchToReverseFromForward = () => {
    trackCalculatorInteraction();
    const snappedEquity = clampRounded(
      Math.round(results.equity / 500_000_000) * 500_000_000,
      ANALYSIS_PARAM_BOUNDS.equity.min,
      ANALYSIS_PARAM_BOUNDS.equity.max,
    );
    setEquity(snappedEquity);
    setMode("reverse");
  };

  const applyReverseBudgetToStressTest = (
    targetBudget: number,
    targetLoan: number,
  ) => {
    trackCalculatorInteraction();
    const clampedPrice = clampRounded(
      Math.round(targetBudget / 10_000_000) * 10_000_000,
      ANALYSIS_PARAM_BOUNDS.price.min,
      ANALYSIS_PARAM_BOUNDS.price.max,
    );
    const maxSafeLtv =
      clampedPrice > 0 ? Math.floor((targetLoan / clampedPrice) * 100) : 0;
    const snappedLoanPcnt = clampRounded(
      maxSafeLtv,
      ANALYSIS_PARAM_BOUNDS.loan.min,
      ANALYSIS_PARAM_BOUNDS.loan.max,
    );

    setPrice(clampedPrice);
    setLoanPcnt(snappedLoanPcnt);
    setInterest(stressRate);
    setRent(reverseRent);
    setMode("forward");
  };

  const sharePath = buildAnalysisSharePath(
    mode === "reverse"
      ? {
          mode: "reverse",
          equity,
          cap: maxMonthlyPayment,
          rate: stressRate,
          term: loanTerm,
          rent: reverseRent,
          buffer: includeSafetyBuffer,
          maxLtv,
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

  const shareContext: AnalysisShareContext =
    mode === "reverse"
      ? {
          mode: "reverse",
          equity,
          maxMonthlyPayment,
          stressRate,
          loanTerm,
          reverseRent,
          reverseResult,
          refLabel,
        }
      : {
          mode: "forward",
          input: investmentInput,
          results,
          stressScenarios,
          refLabel,
        };

  const interestData = buildAnalysisInterestData(shareContext);
  const scenarioSummary = buildScenarioSummary(shareContext);
  const reverseBudgetRangeText = formatBudgetRangeLabel(
    reverseResult.safeBudgetMin,
    reverseResult.safeBudgetMax,
  );

  return (
    <section
      className="bg-tlc-canvas pt-5 pb-20 sm:pt-8 lg:pb-16"
      aria-labelledby="calculator-controls-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {refLabel && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint px-4 py-2.5 text-xs text-tlc-ink">
            <p className="flex min-w-0 items-center gap-2 font-medium">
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
          <div className="mb-6 flex flex-col gap-4 rounded-[4px] border border-tlc-pine-border bg-tlc-surface p-3.5 sm:p-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              {showMockBadge && <MockDataBadge />}
              <p className="max-w-xl text-xs leading-relaxed text-tlc-body">
                Chọn kịch bản kiểm thử nhanh để cập nhật toàn bộ thông số,
                Stress-Test 3 mức lãi suất và file báo cáo PDF.
              </p>
            </div>
            <div className="w-full space-y-1.5 md:w-80">
              <Label
                htmlFor="mock-investment-scenario"
                className="font-sans text-xs font-medium text-tlc-muted"
              >
                Kịch bản kiểm thử
              </Label>
              <div className="relative min-w-0">
                <select
                  id="mock-investment-scenario"
                  value={activeMockScenario?.id ?? ""}
                  onChange={(event) => {
                    const scenario = mockInvestmentScenarios.find(
                      (candidate) => candidate.id === event.target.value,
                    );
                    if (scenario) applyMockScenario(scenario.input);
                  }}
                  className="min-h-10 w-full appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas py-2 pl-3 pr-9 text-xs font-medium leading-5 text-tlc-ink outline-none focus:border-tlc-pine"
                >
                  <option value="">Thông số tùy chỉnh hiện tại</option>
                  {mockInvestmentScenarios.map((scenario) => (
                    <option key={scenario.id} value={scenario.id}>
                      {scenario.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tlc-muted"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div
            ref={calculatorControlsRef}
            className="space-y-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 sm:space-y-6 sm:p-7 lg:col-span-5 dark:bg-tlc-surface"
          >
            <div
              role="tablist"
              aria-label="Chế độ tính toán tài chính"
              className="grid grid-cols-2 gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-surface p-1 dark:bg-tlc-canvas"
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
                  "cursor-pointer rounded-[4px] px-2.5 py-2 text-center text-xs font-medium leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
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
                  "cursor-pointer rounded-[4px] px-2.5 py-2 text-center text-xs font-medium leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  mode === "reverse"
                    ? "bg-tlc-pine text-tlc-pine-on"
                    : "text-tlc-body hover:text-tlc-ink",
                )}
              >
                Tính ngược tầm giá an toàn
              </button>
            </div>

            {mode === "forward" ? (
              <ForwardCalculatorControls
                input={investmentInput}
                results={results}
                onTrackInteraction={trackCalculatorInteraction}
                onApplyPreset={applyQuickPreset}
                onPriceChange={setPrice}
                onLoanPcntChange={setLoanPcnt}
                onInterestChange={setInterest}
                onLoanTermChange={setLoanTerm}
                onRentChange={setRent}
                onAppreciationChange={setAppreciation}
                onOpexPcntChange={setOpexPcnt}
                onForecastYearsChange={setForecastYears}
              />
            ) : (
              <ReverseBudgetControls
                equity={equity}
                maxMonthlyPayment={maxMonthlyPayment}
                stressRate={stressRate}
                loanTerm={loanTerm}
                reverseRent={reverseRent}
                includeSafetyBuffer={includeSafetyBuffer}
                maxLtv={maxLtv}
                reverseResult={reverseResult}
                onTrackInteraction={trackCalculatorInteraction}
                onEquityChange={setEquity}
                onMaxMonthlyPaymentChange={setMaxMonthlyPayment}
                onStressRateChange={setStressRate}
                onLoanTermChange={setLoanTerm}
                onReverseRentChange={setReverseRent}
                onToggleSafetyBuffer={() => {
                  trackCalculatorInteraction();
                  setIncludeSafetyBuffer((prev) => !prev);
                }}
                onMaxLtvChange={setMaxLtv}
              />
            )}
          </div>

          <div
            className="space-y-6 lg:col-span-7"
            aria-live="polite"
            aria-atomic="true"
          >
            {mode === "forward" ? (
              <ForwardCalculatorResults
                input={investmentInput}
                results={results}
                reportData={reportData}
                stressScenarios={stressScenarios}
                sharePath={sharePath}
                leadMockConfig={leadMockConfig}
                interestData={interestData}
                scenarioSummary={scenarioSummary}
                buildSummaryPayload={() => buildSummaryCardPayload(shareContext)}
                buildZaloText={(url) => buildZaloMessage(shareContext, url)}
                onSwitchToReverse={switchToReverseFromForward}
              />
            ) : (
              <ReverseBudgetResults
                equity={equity}
                maxMonthlyPayment={maxMonthlyPayment}
                stressRate={stressRate}
                loanTerm={loanTerm}
                includeSafetyBuffer={includeSafetyBuffer}
                reverseResult={reverseResult}
                sharePath={sharePath}
                leadMockConfig={leadMockConfig}
                interestData={interestData}
                scenarioSummary={scenarioSummary}
                buildSummaryPayload={() => buildSummaryCardPayload(shareContext)}
                buildZaloText={(url) => buildZaloMessage(shareContext, url)}
                onApplyToStressTest={applyReverseBudgetToStressTest}
              />
            )}
          </div>
        </div>

        <section
          className="mt-12 border-t border-tlc-border pt-8"
          aria-labelledby="calculator-next-heading"
        >
          <h2
            id="calculator-next-heading"
            className="font-heading text-xl font-medium text-tlc-ink"
          >
            Kiểm tra giả định trước khi quyết định xuống tiền
          </h2>
          <p className="mt-2 hidden max-w-3xl text-sm text-tlc-body sm:block">
            Mỗi dự án có mức phí quản lý, chi phí hoàn thiện và tính thanh khoản
            khác nhau. Hãy đối chiếu trực tiếp trên trang hồ sơ dự án.
          </p>
          <nav
            className="mt-4 flex flex-wrap gap-x-6 gap-y-2.5 text-xs font-semibold text-tlc-pine"
            aria-label="Bước tiếp theo sau khi tính dòng tiền"
          >
            <Link href="/projects" className="whitespace-nowrap hover:underline">
              Đối chiếu danh mục dự án →
            </Link>
            <Link
              href="/projects/compare"
              className="whitespace-nowrap hover:underline"
            >
              Mở bảng so sánh song song →
            </Link>
            <Link
              href="/methodology"
              className="whitespace-nowrap hover:underline"
            >
              Xem phương pháp thẩm định →
            </Link>
          </nav>
        </section>
      </div>

      <AnalysisStickyFooter
        visible={isCalculatorVisible}
        mode={mode}
        stressRate={stressRate}
        reverseBudgetRangeText={reverseBudgetRangeText}
        recommendedLoan={reverseResult.recommendedLoan}
        interest={interest}
        netCashflow={results.netCashflow}
        forecastYears={forecastYears}
        roe={results.roe}
      />
    </section>
  );
}
