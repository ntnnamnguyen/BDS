"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, ChevronDown } from "lucide-react";

import { ExportShareBar } from "@/components/ui/export-share-bar";
import { Label } from "@/components/ui/label";
import {
  ActionBar,
  MetaList,
  MetricRow,
  ScrollRail,
} from "@/components/ui/layout-primitives";
import {
  ANALYSIS_PARAM_BOUNDS,
  formatVND,
  type InvestmentCalculation,
  type InvestmentCalculatorInput,
  type InvestmentReportData,
  type RateStressCardScenario,
} from "@/features/investment/calculator";
import { AnalysisKpiGrid } from "@/features/investment/components/AnalysisKpiGrid";
import { LazyReportDownloadButton } from "@/features/investment/components/LazyReportDownloadButton";
import { StepperSlider } from "@/features/investment/components/StepperSlider";
import { PROPERTY_PRICE_PRESETS } from "@/features/investment/money-presets";
import { StressBarChart } from "@/features/investment/components/StressBarChart";
import {
  BudgetAlertCard,
  resolveBudgetAlertTierForPrice,
} from "@/features/leads/components/BudgetAlertCard";
import { PrivateContactFormClient } from "@/features/leads/components/PrivateContactFormClient";
import { resolveBudgetBucketForPrice } from "@/features/projects/filters";
import { buildExportFileName } from "@/lib/export/brand-contract";
import { formatCompactVnd } from "@/lib/format";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import type { SummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

const SAFETY_BADGE_CLASSES: Record<
  RateStressCardScenario["safetyLevel"],
  string
> = {
  SAFE: "border-tlc-safe-border bg-tlc-safe-bg text-tlc-safe",
  CAUTION: "border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn",
  RISK: "border-tlc-risk-border bg-tlc-risk-bg text-tlc-risk",
};

interface ForwardControlsProps {
  input: InvestmentCalculatorInput;
  results: InvestmentCalculation;
  onTrackInteraction: () => void;
  onApplyPreset: (price: number, rent: number) => void;
  onPriceChange: (price: number) => void;
  onLoanPcntChange: (loanPcnt: number) => void;
  onInterestChange: (interest: number) => void;
  onLoanTermChange: (loanTerm: number) => void;
  onRentChange: (rent: number) => void;
  onAppreciationChange: (appreciation: number) => void;
  onOpexPcntChange: (opexPcnt: number) => void;
  onForecastYearsChange: (forecastYears: number) => void;
}

export function ForwardCalculatorControls({
  input,
  results,
  onTrackInteraction,
  onApplyPreset,
  onPriceChange,
  onLoanPcntChange,
  onInterestChange,
  onLoanTermChange,
  onRentChange,
  onAppreciationChange,
  onOpexPcntChange,
  onForecastYearsChange,
}: ForwardControlsProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  return (
    <div
      id="analysis-panel-forward"
      role="tabpanel"
      aria-labelledby="analysis-tab-forward"
      className="space-y-5 sm:space-y-6"
    >
      <div className="border-b border-tlc-border pb-4">
        <p className="hidden font-sans text-xs font-medium text-tlc-pine sm:block">
          Thông số khoản vay &amp; tài sản
        </p>
        <h2
          id="calculator-controls-heading"
          className="font-heading text-lg font-medium text-tlc-ink sm:mt-1 sm:text-xl"
        >
          Chọn nhanh tầm tài chính
        </h2>
        <ScrollRail
          wrapFrom="sm"
          fadeBgClassName="from-tlc-elevated"
          role="group"
          aria-label="Chọn nhanh tầm tài chính"
          className="mt-3"
        >
          {PROPERTY_PRICE_PRESETS.map((preset) => {
            const isActive = input.price === preset.price;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.price, preset.rent)}
                className={cn(
                  "h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-3 text-xs font-medium tabular-nums transition-colors",
                  isActive
                    ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                    : "border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </ScrollRail>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <MetricRow
            label={
              <Label className="text-xs font-semibold text-tlc-body">
                Giá trị tài sản (gồm VAT)
              </Label>
            }
            value={formatVND(input.price)}
            valueClassName="text-base font-bold text-tlc-ink"
          />
          <StepperSlider
            ariaLabel="Giá trị tài sản"
            value={input.price}
            min={ANALYSIS_PARAM_BOUNDS.price.min}
            max={ANALYSIS_PARAM_BOUNDS.price.max}
            step={500_000_000}
            onChange={(nextPrice) => {
              onTrackInteraction();
              onPriceChange(nextPrice);
            }}
          />
        </div>

        <div className="space-y-3">
          <MetricRow
            label={
              <Label className="text-xs font-semibold text-tlc-body">
                Tỷ lệ vay ({input.loanPcnt}%)
              </Label>
            }
            hint={
              <span className="tabular-nums">
                Vốn tự có {100 - input.loanPcnt}%
              </span>
            }
            value={formatVND(results.loanAmount)}
            valueClassName="text-base font-bold text-tlc-ink"
          />
          <StepperSlider
            ariaLabel="Tỷ lệ vay"
            value={input.loanPcnt}
            min={0}
            max={80}
            step={5}
            onChange={(nextLoanPcnt) => {
              onTrackInteraction();
              onLoanPcntChange(nextLoanPcnt);
            }}
          />
        </div>

        {input.loanPcnt > 0 && (
          <div className="grid grid-cols-1 gap-5 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:grid-cols-2">
            <div className="space-y-2.5">
              <MetricRow
                label={
                  <Label className="text-xs font-semibold text-tlc-ink">
                    Lãi suất tính ROE
                  </Label>
                }
                value={`${input.interest.toFixed(1)}%/năm`}
                valueClassName="text-xs font-bold text-tlc-ink"
              />
              <StepperSlider
                ariaLabel="Lãi suất năm"
                value={input.interest}
                min={5}
                max={15}
                step={0.1}
                compact
                onChange={(nextInterest) => {
                  onTrackInteraction();
                  onInterestChange(nextInterest);
                }}
              />
            </div>
            <div className="space-y-2.5">
              <MetricRow
                label={
                  <Label className="text-xs font-semibold text-tlc-ink">
                    Thời hạn vay
                  </Label>
                }
                value={`${input.loanTerm} năm`}
                valueClassName="text-xs font-bold text-tlc-ink"
              />
              <StepperSlider
                ariaLabel="Thời hạn vay"
                value={input.loanTerm}
                min={5}
                max={35}
                step={1}
                compact
                onChange={(nextLoanTerm) => {
                  onTrackInteraction();
                  onLoanTermChange(nextLoanTerm);
                }}
              />
            </div>
          </div>
        )}

        <div className="space-y-3 border-t border-tlc-border pt-5">
          <MetricRow
            label={
              <Label className="text-xs font-semibold text-tlc-body">
                Giá thuê / tháng
              </Label>
            }
            hint="(0 nếu ở thực)"
            value={formatVND(input.rent)}
            valueClassName="text-base font-bold text-tlc-ink"
          />
          <StepperSlider
            ariaLabel="Giá thuê mỗi tháng"
            value={input.rent}
            min={0}
            max={250_000_000}
            step={1_000_000}
            onChange={(nextRent) => {
              onTrackInteraction();
              onRentChange(nextRent);
            }}
          />
          {input.rent > 0 && (
            <p className="text-[11px] tabular-nums text-tlc-muted">
              Thuê ròng sau {input.opexPcnt}% phí:{" "}
              <strong className="text-tlc-ink">
                {formatVND(Math.round(results.netRentMonthly))}/th
              </strong>
            </p>
          )}
        </div>

        <div className="border-t border-tlc-border pt-4">
          <button
            type="button"
            aria-expanded={isAdvancedOpen}
            aria-controls="analysis-advanced-assumptions"
            onClick={() => setIsAdvancedOpen((open) => !open)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[4px] border border-tlc-border bg-tlc-surface px-3.5 py-2.5 text-left transition-colors hover:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine lg:hidden"
          >
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-tlc-ink">
                Giả định nâng cao (3 thông số)
              </span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] tabular-nums text-tlc-muted">
                <span className="whitespace-nowrap">
                  Tăng giá {input.appreciation}%
                </span>
                <span className="whitespace-nowrap">Phí {input.opexPcnt}%</span>
                <span className="whitespace-nowrap">
                  {input.forecastYears} năm
                </span>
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
            <p className="hidden font-sans text-xs font-medium text-tlc-muted lg:block">
              Giả định nâng cao
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2.5">
                <MetricRow
                  label={
                    <Label className="text-xs font-semibold text-tlc-ink">
                      Tăng giá kỳ vọng
                    </Label>
                  }
                  value={`${input.appreciation}%/năm`}
                  valueClassName="text-xs font-bold text-tlc-ink"
                />
                <StepperSlider
                  ariaLabel="Tỷ lệ tăng giá mỗi năm"
                  value={input.appreciation}
                  min={0}
                  max={15}
                  step={0.5}
                  compact
                  onChange={(nextAppreciation) => {
                    onTrackInteraction();
                    onAppreciationChange(nextAppreciation);
                  }}
                />
              </div>
              <div className="space-y-2.5">
                <MetricRow
                  label={
                    <Label className="text-xs font-semibold text-tlc-ink">
                      Thuế &amp; Phí quản lý
                    </Label>
                  }
                  value={`${input.opexPcnt}%`}
                  valueClassName="text-xs font-bold text-tlc-ink"
                />
                <StepperSlider
                  ariaLabel="Tỷ lệ thuế và chi phí vận hành"
                  value={input.opexPcnt}
                  min={0}
                  max={25}
                  step={0.5}
                  compact
                  onChange={(nextOpexPcnt) => {
                    onTrackInteraction();
                    onOpexPcntChange(nextOpexPcnt);
                  }}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <MetricRow
                label={
                  <Label className="text-xs font-semibold text-tlc-ink">
                    Thời gian nắm giữ dự phóng
                  </Label>
                }
                value={`${input.forecastYears} năm`}
                valueClassName="text-xs font-bold text-tlc-ink"
              />
              <StepperSlider
                ariaLabel="Số năm dự báo"
                value={input.forecastYears}
                min={1}
                max={20}
                step={1}
                onChange={(nextForecastYears) => {
                  onTrackInteraction();
                  onForecastYearsChange(nextForecastYears);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ForwardResultsProps {
  input: InvestmentCalculatorInput;
  results: InvestmentCalculation;
  reportData: InvestmentReportData;
  stressScenarios: readonly RateStressCardScenario[];
  sharePath: string;
  leadMockConfig: LeadMockUiConfig;
  interestData: Record<string, string | number | boolean>;
  scenarioSummary: string;
  buildSummaryPayload: () => SummaryCardPayload;
  buildZaloText: (absoluteUrl: string) => string;
  onSwitchToReverse: () => void;
}

export function ForwardCalculatorResults({
  input,
  results,
  reportData,
  stressScenarios,
  sharePath,
  leadMockConfig,
  interestData,
  scenarioSummary,
  buildSummaryPayload,
  buildZaloText,
  onSwitchToReverse,
}: ForwardResultsProps) {
  const [isStressBudgetAlertOpen, setIsStressBudgetAlertOpen] = useState(false);

  const stress11Scenario = stressScenarios[1];
  const isStress11HighPressure = Boolean(
    stress11Scenario &&
      (stress11Scenario.safetyLevel === "RISK" ||
        (stress11Scenario.monthlyGap > 0 &&
          (results.netRentMonthly > 0
            ? stress11Scenario.monthlyGap > results.netRentMonthly * 0.6
            : stress11Scenario.monthlyGap >= 25_000_000))),
  );

  const kpiItems = [
    {
      label: "Vốn tự có",
      value: formatCompactVnd(results.equity),
      title: formatVND(Math.round(results.equity)),
    },
    {
      label: `Trả NH (${input.interest.toFixed(1)}%)`,
      value: formatCompactVnd(results.totalMonthlyPayment),
      suffix: "/th",
      title: `${formatVND(Math.round(results.totalMonthlyPayment))}/tháng`,
    },
    {
      label: "Thuế & Phí/th",
      value: formatCompactVnd(results.monthlyOpex),
      title: `${formatVND(Math.round(results.monthlyOpex))}/tháng`,
    },
    {
      label: "Lợi suất thuê",
      value: `${results.annualYield.toFixed(2)}%/năm`,
      valueClassName: "text-tlc-ink",
    },
  ];

  return (
    <>
      <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 sm:p-6 dark:bg-tlc-surface">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-tlc-border pb-3">
          <div className="min-w-0">
            <p className="font-sans text-xs font-medium text-tlc-pine">
              Kết quả Stress-Test lãi suất sau ân hạn
            </p>
            <h3 className="mt-1 font-heading text-lg font-medium text-tlc-ink">
              Khoản vay{" "}
              <span className="metric-value">
                {formatVND(results.loanAmount)}
              </span>
            </h3>
            <MetaList
              showDotFrom="sm"
              className="mt-1 text-xs text-tlc-muted"
              items={[
                <span key="term" className="tabular-nums">
                  Kỳ hạn {input.loanTerm} năm
                </span>,
                results.netRentMonthly > 0 ? (
                  <span key="rent" className="tabular-nums">
                    Thuê ròng {formatVND(Math.round(results.netRentMonthly))}/th
                  </span>
                ) : (
                  <span key="rent">Chế độ mua ở thực</span>
                ),
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {stressScenarios.map((scenario) => (
            <div
              key={scenario.key}
              className="row-span-4 grid grid-cols-1 grid-rows-subgrid gap-y-2 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 dark:bg-tlc-canvas"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-tlc-body">
                  {scenario.rate.toFixed(1)}%/năm
                </span>
                <span
                  className={cn(
                    "rounded-[4px] border px-2 py-0.5 font-sans text-[11px] font-medium",
                    SAFETY_BADGE_CLASSES[scenario.safetyLevel],
                  )}
                >
                  {scenario.badgeLabel}
                </span>
              </div>
              <p className="text-xs text-tlc-muted">{scenario.title}</p>
              <p className="font-mono text-lg font-bold tabular-nums text-tlc-ink">
                {formatVND(Math.round(scenario.monthlyPayment))}
                <span className="text-xs font-normal text-tlc-muted">/th</span>
              </p>
              <p className="mt-1 border-t border-tlc-border pt-2 text-[11px] tabular-nums text-tlc-body">
                {results.netRentMonthly <= 0 ? (
                  scenario.monthlyPayment > 0 ? (
                    <>
                      Trả từ thu nhập:{" "}
                      <strong className="text-tlc-ink">
                        ~{formatVND(Math.round(scenario.monthlyPayment))}/th
                      </strong>
                    </>
                  ) : (
                    <strong className="text-tlc-safe">Không vay</strong>
                  )
                ) : scenario.monthlyGap > 0 ? (
                  <>
                    Bù sau thuê:{" "}
                    <strong className="text-tlc-risk">
                      ~{formatVND(Math.round(scenario.monthlyGap))}
                    </strong>
                  </>
                ) : (
                  <strong className="text-tlc-safe">
                    Dư thuê +{formatVND(Math.round(scenario.netMonthlyCashflow))}
                  </strong>
                )}
              </p>
            </div>
          ))}
        </div>

        <StressBarChart
          netRentMonthly={results.netRentMonthly}
          stressScenarios={stressScenarios}
        />
        <p className="mt-3 text-xs text-tlc-muted">
          Ước tính theo niên kim cố định; nếu vay gốc đều giảm dần, tháng đầu
          sau ân hạn thường cao hơn ~15%–25%.
        </p>
      </div>

      <AnalysisKpiGrid items={kpiItems} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[4px] border border-tlc-brand-panel-border bg-tlc-brand-panel p-6 text-tlc-brand-panel-on">
          <p className="font-sans text-xs font-medium opacity-85">
            ROE trên vốn ban đầu ({input.forecastYears} năm)
          </p>
          <p className="mt-2 font-mono text-4xl font-bold tabular-nums sm:text-5xl">
            {results.roe.toFixed(1)}%
          </p>
          {results.netCashflow < 0 && (
            <p className="mt-2 text-xs tabular-nums opacity-90">
              Trên tổng tiền túi (gồm bù lỗ):{" "}
              {results.effectiveRoeOnTotalCash.toFixed(1)}%/năm
            </p>
          )}
          <p className="mt-2 text-xs opacity-80">
            Ước tính trước thuế TNCN chuyển nhượng 2% &amp; phí giao dịch
          </p>
        </div>

        <div
          className={cn(
            "flex flex-col justify-center rounded-[4px] border p-6",
            results.netCashflow >= 0
              ? "border-tlc-safe-border bg-tlc-safe-bg"
              : "border-tlc-risk-border bg-tlc-risk-bg",
          )}
        >
          <p className="font-sans text-xs font-medium text-tlc-muted">
            Dòng tiền ròng tại mức {input.interest.toFixed(1)}%
          </p>
          <p
            className={cn(
              "mt-2 font-mono text-2xl font-bold tabular-nums sm:text-3xl",
              results.netCashflow >= 0 ? "text-tlc-safe" : "text-tlc-risk",
            )}
          >
            {formatVND(results.netCashflow)}{" "}
            <span className="text-xs font-normal text-tlc-muted">/tháng</span>
          </p>
          <p className="mt-1.5 text-xs text-tlc-body">
            Giá trị tài sản dự phóng năm {input.forecastYears}:{" "}
            <strong className="tabular-nums text-tlc-ink">
              {formatVND(results.futureValue)}
            </strong>
          </p>
        </div>
      </div>

      <div className="space-y-4 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:space-y-5 sm:p-6">
        <details className="group rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-4 dark:bg-tlc-canvas">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-tlc-ink [&::-webkit-details-marker]:hidden">
            <div className="min-w-0">
              <span className="block">
                Chi tiết lợi nhuận dự phóng ({input.forecastYears} năm) &amp; giả
                định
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
                <span className="text-tlc-muted">Dòng tiền thuê tích lũy</span>
                <p className="mt-1 font-mono text-base font-bold tabular-nums text-tlc-ink">
                  {formatVND(results.totalNetRentAccumulated)}
                </p>
              </div>
              <div>
                <span className="font-semibold text-tlc-pine">
                  Tổng lợi nhuận ròng ({input.forecastYears} năm)
                </span>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-tlc-pine">
                  {formatVND(results.totalProfit)}
                </p>
              </div>
            </div>
            <MetaList
              showDotFrom="sm"
              className="border-t border-tlc-border pt-3 text-[11px] leading-relaxed tabular-nums text-tlc-muted"
              items={[
                `Vay ${input.loanPcnt}% (${input.interest.toFixed(1)}%/năm, ${input.loanTerm} năm)`,
                `Tăng giá ${input.appreciation}%/năm`,
                `Thuế & phí ${input.opexPcnt}%`,
                `Vốn tự có ${formatVND(Math.round(results.equity))}`,
              ]}
            />
          </div>
        </details>

        <div className="flex items-start gap-2.5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 text-xs leading-relaxed text-tlc-body dark:bg-tlc-canvas">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-tlc-warn"
            aria-hidden="true"
          />
          <p>
            {results.netRentMonthly <= 0
              ? stress11Scenario && stress11Scenario.monthlyPayment > 0
                ? `Ở kịch bản thả nổi 11,0%/năm (chế độ mua ở thực), nghĩa vụ trả ngân hàng khoảng ~${formatVND(Math.round(stress11Scenario.monthlyPayment))}/tháng.`
                : "Phương án không vay ngân hàng."
              : stress11Scenario && stress11Scenario.monthlyGap > 0
                ? `Ở kịch bản thả nổi 11,0%/năm, nếu trừ tiền thuê ròng (${formatVND(Math.round(results.netRentMonthly))}/th), chủ sở hữu cần bù thêm ~${formatVND(Math.round(stress11Scenario.monthlyGap))}/tháng.`
                : `Dòng tiền thuê ước tính đang tự cân bằng nghĩa vụ trả nợ tại kịch bản thả nổi 11,0%/năm.`}
          </p>
        </div>

        <ActionBar mobileLayout="grid-2">
          <LazyReportDownloadButton
            data={reportData}
            fileName={buildExportFileName(
              "analysis",
              `bao-cao-dau-tu-${input.forecastYears}-nam`,
              "pdf",
            )}
            size="md"
            fit="truncate"
            className="w-full"
          />
          <PrivateContactFormClient
            mockConfig={leadMockConfig}
            sourcePath="/analysis"
            interestData={interestData}
            scenarioSummary={scenarioSummary}
            defaultMessage="Tôi muốn đối chiếu kịch bản dòng tiền Stress-Test này với các dự án thực tế phù hợp tầm tài chính."
            triggerLabel="Gửi bảng tính"
            triggerVariant="outline"
            triggerSize="md"
            triggerFit="truncate"
            triggerClassName="w-full"
          />
        </ActionBar>

        <ExportShareBar
          heading="Chia sẻ kịch bản"
          bordered
          size="md"
          image={{
            label: "Lưu ảnh",
            fileName: buildExportFileName(
              "analysis",
              `stress-test-${Math.round(input.price / 1_000_000_000)}ty`,
              "png",
            ),
            buildPayload: buildSummaryPayload,
          }}
          share={{
            label: "Chia sẻ",
            title: "Kịch bản dòng tiền Stress-Test",
            path: sharePath,
            buildSummaryText: buildZaloText,
            copyLinkToast: "Đã sao chép liên kết kịch bản.",
            copySummaryToast: "Đã sao chép tóm tắt kịch bản kèm liên kết.",
          }}
        />
      </div>

      {isStress11HighPressure && (
        <div className="space-y-4">
          <div className="rounded-[4px] border border-tlc-warn-border bg-tlc-warn-bg p-4 sm:p-5">
            <p className="font-sans text-xs font-semibold text-tlc-warn">
              Gợi ý giữ biên an toàn tài chính
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-tlc-ink">
              Tại kịch bản thả nổi 11,0%/năm,{" "}
              {results.netRentMonthly <= 0
                ? "nghĩa vụ trả nợ hàng tháng"
                : "mức bù dòng tiền hàng tháng"}{" "}
              (
              <strong className="font-mono tabular-nums">
                ~
                {formatVND(
                  Math.round(
                    results.netRentMonthly <= 0
                      ? (stress11Scenario?.monthlyPayment ?? 0)
                      : (stress11Scenario?.monthlyGap ?? 0),
                  ),
                )}
                /th
              </strong>
              ) đang ở ngưỡng áp lực cao. Anh/chị có thể tính ngược tầm giá vừa
              sức từ vốn tự có hiện tại hoặc đăng ký nhận quỹ căn đúng ngân
              sách qua Zalo.
            </p>
            <ActionBar mobileLayout="stack" className="mt-3.5">
              <button
                type="button"
                onClick={onSwitchToReverse}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[4px] bg-tlc-pine px-3.5 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
              >
                <span>Tính ngược tầm giá an toàn</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-expanded={isStressBudgetAlertOpen}
                onClick={() => setIsStressBudgetAlertOpen((open) => !open)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
              >
                <span>
                  {isStressBudgetAlertOpen
                    ? "Ẩn form nhận quỹ căn theo tầm tiền"
                    : "Nhận quỹ căn vừa tầm tiền qua Zalo"}
                </span>
              </button>
            </ActionBar>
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
              equityBillion={Number((results.equity / 1_000_000_000).toFixed(2))}
              title="Chờ quỹ căn vừa tầm tài chính an toàn hơn"
              description={`Với vốn tự có khoảng ${formatCompactVnd(results.equity)}, ngưỡng mua thận trọng (LTV ≤ 50%) nằm quanh ${formatCompactVnd(results.equity * 2)}. Để lại Zalo để nhận báo cáo khi có căn phù hợp.`}
            />
          )}
        </div>
      )}
    </>
  );
}
