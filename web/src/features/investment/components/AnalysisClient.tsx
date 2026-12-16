"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import {
  calculateInterestStressScenarios,
  calculateInvestment,
  createInvestmentReportData,
  formatVND,
  type InvestmentCalculatorInput,
} from "@/features/investment/calculator";
import { LazyReportDownloadButton } from "@/features/investment/components/LazyReportDownloadButton";
import { PrivateContactFormClient } from "@/features/leads/components/PrivateContactFormClient";
import { trackAnalyticsEvent } from "@/lib/analytics/events";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import {
  findMatchingMockInvestmentScenario,
  mockInvestmentScenarios,
} from "@/lib/mocks/investment";
import { cn } from "@/lib/utils";

const sliderValue = (values: number[], fallback: number) =>
  values[0] ?? fallback;

const QUICK_PROPERTY_PRESETS = [
  { label: "10 tỷ (2PN)", price: 10_000_000_000, rent: 40_000_000 },
  { label: "18 tỷ (Mặc định 3PN)", price: 18_000_000_000, rent: 55_000_000 },
  { label: "50 tỷ (Biệt thự)", price: 50_000_000_000, rent: 115_000_000 },
] as const;

function resolveInitialRent(price: number): number {
  if (price >= 45_000_000_000) return 115_000_000;
  if (price >= 15_000_000_000) return 55_000_000;
  return 40_000_000;
}

interface AnalysisClientProps {
  mockModeEnabled: boolean;
  leadMockConfig: LeadMockUiConfig;
  initialPrice?: number;
}

export function AnalysisClient({
  mockModeEnabled,
  leadMockConfig,
  initialPrice = 18_000_000_000,
}: AnalysisClientProps) {
  const hasTrackedInteraction = useRef(false);

  const trackCalculatorInteraction = () => {
    if (hasTrackedInteraction.current) return;
    hasTrackedInteraction.current = true;
    trackAnalyticsEvent("use_calculator", { scenario_bucket: "custom" });
    trackAnalyticsEvent("complete_calculation", {
      scenario_category: "investment_cashflow",
    });
  };

  const [price, setPrice] = useState(initialPrice);
  const [loanPcnt, setLoanPcnt] = useState(50);
  const [interest, setInterest] = useState(8.5);
  const [loanTerm, setLoanTerm] = useState(20);
  const [rent, setRent] = useState(() => resolveInitialRent(initialPrice));
  const [appreciation, setAppreciation] = useState(6);
  const [opexPcnt, setOpexPcnt] = useState(10);
  const [forecastYears, setForecastYears] = useState(5);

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

  const maxStressBarValue = Math.max(
    1,
    results.netRentMonthly,
    ...stressScenarios.map((s) => s.monthlyPayment),
  );

  const interestData = {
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
  };

  const scenarioSummary = `Tài sản ${formatVND(price)} · Vay ${loanPcnt}% (${interest}%/${loanTerm} năm) · Thuê ${formatVND(rent)}/tháng · Dòng tiền ${formatVND(results.netCashflow)}/tháng · ROE ${results.roe.toFixed(1)}%/năm (${forecastYears} năm).`;

  return (
    <section
      className="bg-tlc-canvas pb-24 pt-8 lg:pb-16"
      aria-labelledby="calculator-controls-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {mockModeEnabled && (
          <div className="mb-8 flex flex-col gap-4 rounded-[10px] border border-dashed border-tlc-pine-border bg-tlc-surface p-5 md:flex-row md:items-end md:justify-between">
            <div className="space-y-1.5">
              <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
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

        <div
          id="calculator-controls-heading"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          {/* CỘT TRÁI: THÔNG SỐ & QUICK PRESETS */}
          <div className="space-y-6 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-7 lg:col-span-5">
            <div className="border-b border-tlc-border pb-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                Thông số khoản vay &amp; tài sản
              </p>
              <h2 className="mt-1 font-heading text-xl font-semibold text-tlc-ink">
                Chọn nhanh ngân sách Tây Hồ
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
                  <span className="font-heading text-base font-bold tabular-nums text-tlc-pine">
                    {formatVND(price)}
                  </span>
                </div>
                <Slider
                  aria-label="Giá trị tài sản"
                  value={[price]}
                  min={2_000_000_000}
                  max={150_000_000_000}
                  step={500_000_000}
                  onValueChange={(values) => {
                    trackCalculatorInteraction();
                    setPrice(sliderValue(values, price));
                  }}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <Label className="text-xs font-semibold text-tlc-body">
                    Tỷ lệ vay ({loanPcnt}%) · Vốn tự có {100 - loanPcnt}%
                  </Label>
                  <span className="font-heading text-base font-bold tabular-nums text-tlc-ink">
                    {formatVND(results.loanAmount)}
                  </span>
                </div>
                <Slider
                  aria-label="Tỷ lệ vay"
                  value={[loanPcnt]}
                  min={0}
                  max={80}
                  step={5}
                  onValueChange={(values) => {
                    trackCalculatorInteraction();
                    setLoanPcnt(sliderValue(values, loanPcnt));
                  }}
                />
              </div>

              {loanPcnt > 0 && (
                <div className="grid grid-cols-1 gap-5 rounded-[8px] border border-tlc-border bg-tlc-surface p-4 sm:grid-cols-2">
                  <div className="space-y-2.5">
                    <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                      Lãi suất tính ROE ({interest.toFixed(1)}%/năm)
                    </Label>
                    <Slider
                      aria-label="Lãi suất năm"
                      value={[interest]}
                      min={5}
                      max={15}
                      step={0.1}
                      onValueChange={(values) => {
                        trackCalculatorInteraction();
                        setInterest(sliderValue(values, interest));
                      }}
                    />
                  </div>
                  <div className="space-y-2.5">
                    <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                      Thời hạn vay ({loanTerm} năm)
                    </Label>
                    <Slider
                      aria-label="Thời hạn vay"
                      value={[loanTerm]}
                      min={5}
                      max={35}
                      step={1}
                      onValueChange={(values) => {
                        trackCalculatorInteraction();
                        setLoanTerm(sliderValue(values, loanTerm));
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-tlc-border pt-5">
                <div className="flex items-baseline justify-between gap-2">
                  <Label className="text-xs font-semibold text-tlc-body">
                    Giá thuê Expat ước tính / tháng
                  </Label>
                  <span className="font-heading text-base font-bold tabular-nums text-tlc-pine">
                    {formatVND(rent)}
                  </span>
                </div>
                <Slider
                  aria-label="Giá thuê mỗi tháng"
                  value={[rent]}
                  min={0}
                  max={250_000_000}
                  step={1_000_000}
                  onValueChange={(values) => {
                    trackCalculatorInteraction();
                    setRent(sliderValue(values, rent));
                  }}
                />
                <p className="text-[11px] tabular-nums text-tlc-muted">
                  Thuê ròng sau trừ {opexPcnt}% phí vận hành &amp; thuế:{" "}
                  <strong className="text-tlc-ink">
                    {formatVND(Math.round(results.netRentMonthly))}/tháng
                  </strong>
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2.5">
                  <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                    Tăng giá kỳ vọng ({appreciation}%/năm)
                  </Label>
                  <Slider
                    aria-label="Tỷ lệ tăng giá mỗi năm"
                    value={[appreciation]}
                    min={0}
                    max={15}
                    step={0.5}
                    onValueChange={(values) => {
                      trackCalculatorInteraction();
                      setAppreciation(sliderValue(values, appreciation));
                    }}
                  />
                </div>
                <div className="space-y-2.5">
                  <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                    Thuế &amp; Phí quản lý ({opexPcnt}%)
                  </Label>
                  <Slider
                    aria-label="Tỷ lệ thuế và chi phí vận hành"
                    value={[opexPcnt]}
                    min={0}
                    max={25}
                    step={0.5}
                    onValueChange={(values) => {
                      trackCalculatorInteraction();
                      setOpexPcnt(sliderValue(values, opexPcnt));
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <Label className="text-xs font-semibold tabular-nums text-tlc-ink">
                  Thời gian nắm giữ dự phóng ({forecastYears} năm)
                </Label>
                <Slider
                  aria-label="Số năm dự báo"
                  value={[forecastYears]}
                  min={1}
                  max={20}
                  step={1}
                  onValueChange={(values) => {
                    trackCalculatorInteraction();
                    setForecastYears(sliderValue(values, forecastYears));
                  }}
                />
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: 3 KỊCH BẢN STRESS-TEST + BẢNG SO SÁNH + ROE */}
          <div
            className="space-y-6 lg:col-span-7"
            aria-live="polite"
            aria-atomic="true"
          >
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
                      <p className="font-heading text-lg font-bold tabular-nums text-tlc-ink">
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
                        Thuê Expat ròng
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
              <div className="rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Vốn tự có
                </p>
                <p className="mt-1 font-heading text-sm font-bold tabular-nums text-tlc-ink truncate">
                  {formatVND(results.equity)}
                </p>
              </div>
              <div className="rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Trả NH ({interest.toFixed(1)}%)
                </p>
                <p className="mt-1 font-heading text-sm font-bold tabular-nums text-tlc-ink truncate">
                  {formatVND(results.totalMonthlyPayment)}
                </p>
              </div>
              <div className="rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Thuế &amp; Phí/th
                </p>
                <p className="mt-1 font-heading text-sm font-bold tabular-nums text-tlc-ink truncate">
                  {formatVND(results.monthlyOpex)}
                </p>
              </div>
              <div className="rounded-[8px] border border-tlc-border bg-tlc-surface p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                  Lợi suất thuê
                </p>
                <p className="mt-1 font-heading text-sm font-bold tabular-nums text-tlc-pine">
                  {results.annualYield.toFixed(2)}%/năm
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[10px] bg-tlc-pine p-6 text-tlc-pine-on">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] opacity-85">
                  ROE trung bình hàng năm ({forecastYears} năm)
                </p>
                <p className="mt-2 font-heading text-4xl font-bold tabular-nums sm:text-5xl">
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
                    "mt-2 font-heading text-2xl font-bold tabular-nums sm:text-3xl",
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
            <div className="space-y-5 rounded-[10px] border border-tlc-border bg-tlc-surface p-6">
              <div className="grid gap-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-tlc-muted">Lợi nhuận tăng giá nhà</span>
                  <p className="mt-1 font-heading text-base font-bold tabular-nums text-tlc-ink">
                    {formatVND(results.totalCapitalGain)}
                  </p>
                </div>
                <div>
                  <span className="text-tlc-muted">
                    Dòng tiền thuê tích lũy
                  </span>
                  <p className="mt-1 font-heading text-base font-bold tabular-nums text-tlc-ink">
                    {formatVND(results.totalNetRentAccumulated)}
                  </p>
                </div>
                <div>
                  <span className="font-semibold text-tlc-pine">
                    Tổng lợi nhuận ròng ({forecastYears} năm)
                  </span>
                  <p className="mt-1 font-heading text-lg font-bold tabular-nums text-tlc-pine">
                    {formatVND(results.totalProfit)}
                  </p>
                </div>
              </div>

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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <LazyReportDownloadButton
                  data={reportData}
                  fileName={`Bao-cao-dau-tu-${forecastYears}-nam.pdf`}
                />
                <PrivateContactFormClient
                  mockConfig={leadMockConfig}
                  sourcePath="/analysis"
                  interestData={interestData}
                  scenarioSummary={scenarioSummary}
                  defaultMessage="Tôi muốn đối chiếu kịch bản dòng tiền Stress-Test này với các dự án thực tế tại Tây Hồ."
                  triggerLabel="Gửi kịch bản này cho cố vấn"
                  triggerVariant="outline"
                  triggerClassName="w-full"
                />
              </div>
            </div>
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
            Mỗi dự án tại Tây Hồ có mức phí quản lý, chi phí hoàn thiện và tỷ
            lệ lấp đầy khách thuê khác nhau. Hãy đối chiếu trực tiếp trên trang
            hồ sơ dự án.
          </p>
          <nav
            className="mt-4 flex flex-wrap gap-6 text-xs font-semibold text-tlc-pine"
            aria-label="Bước tiếp theo sau khi tính dòng tiền"
          >
            <Link href="/projects" className="hover:underline">
              Đối chiếu dự án Tây Hồ →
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
      <div
        role="region"
        aria-label="Tóm tắt nhanh dòng tiền và ROE"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-tlc-border bg-tlc-canvas/95 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 text-xs">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
              Dòng tiền ròng ({interest.toFixed(1)}%)
            </span>
            <span
              className={cn(
                "block truncate font-heading text-sm font-bold tabular-nums",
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
            <span className="block font-heading text-sm font-bold tabular-nums text-tlc-pine">
              {results.roe.toFixed(1)}%/năm
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
