"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";

import { Label } from "@/components/ui/label";
import { SummaryImageButton } from "@/components/ui/summary-image-button";
import { ZaloShareButton } from "@/components/ui/zalo-share-button";
import {
  ANALYSIS_PARAM_BOUNDS,
  formatBudgetRangeLabel,
  formatVND,
  type ReverseSafeBudgetResult,
} from "@/features/investment/calculator";
import { AnalysisKpiGrid } from "@/features/investment/components/AnalysisKpiGrid";
import { StepperSlider } from "@/features/investment/components/StepperSlider";
import {
  BudgetAlertCard,
  resolveBudgetAlertTierForPrice,
} from "@/features/leads/components/BudgetAlertCard";
import { PrivateContactFormClient } from "@/features/leads/components/PrivateContactFormClient";
import { resolveBudgetBucketForPrice } from "@/features/projects/filters";
import { formatCompactVnd } from "@/lib/format";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import type { SummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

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

interface ReverseControlsProps {
  equity: number;
  maxMonthlyPayment: number;
  stressRate: number;
  loanTerm: number;
  reverseRent: number;
  effectiveMonthlyCapacity: number;
  onTrackInteraction: () => void;
  onEquityChange: (equity: number) => void;
  onMaxMonthlyPaymentChange: (cap: number) => void;
  onStressRateChange: (rate: number) => void;
  onLoanTermChange: (term: number) => void;
  onReverseRentChange: (rent: number) => void;
}

export function ReverseBudgetControls({
  equity,
  maxMonthlyPayment,
  stressRate,
  loanTerm,
  reverseRent,
  effectiveMonthlyCapacity,
  onTrackInteraction,
  onEquityChange,
  onMaxMonthlyPaymentChange,
  onStressRateChange,
  onLoanTermChange,
  onReverseRentChange,
}: ReverseControlsProps) {
  return (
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
          Nhập vốn tự có và khả năng trả góp hàng tháng để tìm tầm giá không bị
          áp lực khi lãi suất thả nổi.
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
                    onTrackInteraction();
                    onEquityChange(preset.equity);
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
              onTrackInteraction();
              onEquityChange(nextEquity);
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
              onTrackInteraction();
              onMaxMonthlyPaymentChange(nextCap);
            }}
          />
          <p className="text-[11px] text-tlc-muted">
            Ngưỡng an toàn khuyến nghị không vượt quá 35–40% thu nhập ròng hàng
            tháng của gia đình.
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
                    onTrackInteraction();
                    onStressRateChange(option.rate);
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
                onTrackInteraction();
                onLoanTermChange(nextLoanTerm);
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
              onTrackInteraction();
              onReverseRentChange(nextRent);
            }}
          />
          <p className="text-[11px] tabular-nums text-tlc-muted">
            Chỉ cộng 90% tiền thuê sau phí vận hành vào năng lực trả nợ (tổng
            năng lực:{" "}
            <strong className="text-tlc-ink">
              {formatVND(Math.round(effectiveMonthlyCapacity))}/th
            </strong>
            ).
          </p>
        </div>
      </div>
    </div>
  );
}

interface ReverseResultsProps {
  equity: number;
  maxMonthlyPayment: number;
  stressRate: number;
  loanTerm: number;
  reverseResult: ReverseSafeBudgetResult;
  sharePath: string;
  leadMockConfig: LeadMockUiConfig;
  interestData: Record<string, string | number | boolean>;
  scenarioSummary: string;
  buildSummaryPayload: () => SummaryCardPayload;
  buildZaloText: (absoluteUrl: string) => string;
  onApplyToStressTest: (targetBudget: number, targetLoan: number) => void;
}

export function ReverseBudgetResults({
  equity,
  maxMonthlyPayment,
  stressRate,
  loanTerm,
  reverseResult,
  sharePath,
  leadMockConfig,
  interestData,
  scenarioSummary,
  buildSummaryPayload,
  buildZaloText,
  onApplyToStressTest,
}: ReverseResultsProps) {
  const reverseBudgetRangeText = formatBudgetRangeLabel(
    reverseResult.safeBudgetMin,
    reverseResult.safeBudgetMax,
  );

  const kpiItems = [
    {
      label: "Vốn tự có",
      value: formatCompactVnd(equity),
      title: formatVND(equity),
    },
    {
      label: "Năng lực trả/th",
      value: formatCompactVnd(reverseResult.effectiveMonthlyCapacity),
      suffix: "/th",
      title: `${formatVND(Math.round(reverseResult.effectiveMonthlyCapacity))}/tháng`,
    },
    {
      label: "Lãi suất test",
      value: `${stressRate.toFixed(1)}%`,
      suffix: `/${loanTerm}n`,
      valueClassName: "text-tlc-pine",
    },
    {
      label: "LTV trần dòng tiền",
      value: `${reverseResult.effectiveLtvPercent.toFixed(1)}%`,
      valueClassName:
        reverseResult.effectiveLtvPercent > 50
          ? "text-tlc-warn"
          : "text-tlc-safe",
    },
  ];

  return (
    <>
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
          {reverseResult.safeBudgetMax - reverseResult.safeBudgetMin >=
          50_000_000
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

      <AnalysisKpiGrid items={kpiItems} />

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
            ). Giữ dư địa an toàn nếu lãi suất tăng đột biến hoặc trống khách
            thuê 2–3 tháng.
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
            (LTV {reverseResult.effectiveLtvPercent.toFixed(1)}%) vẫn nằm trong
            hạn mức trả nợ ở lãi suất {stressRate.toFixed(1)}%/năm.
          </p>
        </div>
      </div>

      <div className="space-y-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-4 sm:space-y-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() =>
              onApplyToStressTest(
                reverseResult.safeBudgetMin,
                reverseResult.recommendedLoan,
              )
            }
            className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
          >
            <span>
              Xem Stress-Test chi tiết ở mức{" "}
              {formatCompactVnd(reverseResult.safeBudgetMin)}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
          {reverseResult.safeBudgetMax - reverseResult.safeBudgetMin >=
            500_000_000 && (
            <button
              type="button"
              onClick={() =>
                onApplyToStressTest(
                  reverseResult.safeBudgetMax,
                  reverseResult.maxSafeLoan,
                )
              }
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
            >
              <span>
                Thử mức trần {formatCompactVnd(reverseResult.safeBudgetMax)}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-tlc-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <SummaryImageButton
              buildPayload={buildSummaryPayload}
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
              buildText={buildZaloText}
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
            defaultMessage={`Tôi có vốn tự có ${formatCompactVnd(equity)} và khả năng trả góp ${formatCompactVnd(maxMonthlyPayment)}/tháng, muốn nhận gợi ý dự án phù hợp trong khung giá ${reverseBudgetRangeText}.`}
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
  );
}
