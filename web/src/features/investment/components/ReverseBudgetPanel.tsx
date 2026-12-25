"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";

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
  formatBudgetRangeLabel,
  formatVND,
  type ReverseSafeBudgetResult,
} from "@/features/investment/calculator";
import { AnalysisKpiGrid } from "@/features/investment/components/AnalysisKpiGrid";
import {
  EQUITY_PRESETS,
  MONTHLY_PAYMENT_PRESETS,
} from "@/features/investment/money-presets";
import { StepperSlider } from "@/features/investment/components/StepperSlider";
import {
  BudgetAlertCard,
  resolveBudgetAlertTierForPrice,
} from "@/features/leads/components/BudgetAlertCard";
import { PrivateContactFormClient } from "@/features/leads/components/PrivateContactFormClient";
import { MAX_COMPARE_PROJECTS } from "@/features/projects/compare";
import { useOptionalCompareTray } from "@/features/projects/components/CompareTrayContext";
import { resolveBudgetBucketForPrice } from "@/features/projects/filters";
import { buildExportFileName } from "@/lib/export/brand-contract";
import { formatCompactVnd } from "@/lib/format";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import type { SummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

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
      <div className="border-b border-tlc-border pb-3.5">
        <h2
          id="calculator-controls-heading"
          className="font-heading text-lg font-medium text-tlc-ink sm:text-xl"
        >
          Xác định khung giá mua an toàn
        </h2>
      </div>

      <div className="space-y-6">
        <div className="space-y-3">
          <MetricRow
            label={
              <Label className="text-xs font-semibold text-tlc-body">
                Vốn tự có hiện có
              </Label>
            }
            value={formatVND(equity)}
            valueClassName="text-base font-bold text-tlc-ink"
          />
          <ScrollRail
            wrapFrom="sm"
            fadeBgClassName="from-tlc-elevated"
            role="group"
            aria-label="Chọn nhanh vốn tự có"
          >
            {EQUITY_PRESETS.map((preset) => {
              const isActive = equity === preset.value;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onTrackInteraction();
                    onEquityChange(preset.value);
                  }}
                  className={cn(
                    "h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-2.5 text-xs font-medium tabular-nums transition-colors",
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
          <MetricRow
            label={
              <Label className="text-xs font-semibold text-tlc-body">
                Trả góp / tháng (≤ 40% thu nhập)
              </Label>
            }
            value={formatVND(maxMonthlyPayment)}
            valueClassName="text-base font-bold text-tlc-ink"
          />
          <ScrollRail
            wrapFrom="sm"
            fadeBgClassName="from-tlc-elevated"
            role="group"
            aria-label="Chọn nhanh mức trả góp hàng tháng"
          >
            {MONTHLY_PAYMENT_PRESETS.map((preset) => {
              const isActive = maxMonthlyPayment === preset.value;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onTrackInteraction();
                    onMaxMonthlyPaymentChange(preset.value);
                  }}
                  className={cn(
                    "h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-2.5 text-xs font-medium tabular-nums transition-colors",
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
        </div>

        <div className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-surface p-4">
          <MetricRow
            label={
              <Label className="text-xs font-semibold text-tlc-ink">
                Lãi suất kiểm tra Stress-Test
              </Label>
            }
            value={`${stressRate.toFixed(1)}%/năm`}
            valueClassName="text-xs font-bold text-tlc-ink"
          />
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
                    "min-w-0 cursor-pointer rounded-[4px] border px-1.5 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:px-2",
                    isActive
                      ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                      : "border-tlc-border bg-tlc-elevated text-tlc-body hover:border-tlc-pine hover:text-tlc-pine",
                  )}
                >
                  <span className="metric-value block font-mono text-xs font-bold">
                    {option.label}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-[10px] leading-tight",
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
            <MetricRow
              label={
                <Label className="text-xs font-semibold text-tlc-ink">
                  Thời hạn vay
                </Label>
              }
              value={`${loanTerm} năm`}
              valueClassName="text-xs font-bold text-tlc-ink"
            />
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
          <MetricRow
            label={
              <Label className="text-xs font-semibold text-tlc-body">
                Giá thuê dự kiến / tháng
              </Label>
            }
            hint="(tùy chọn)"
            value={formatVND(reverseRent)}
            valueClassName="text-sm font-bold text-tlc-ink"
          />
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
          {reverseRent > 0 && (
            <p className="text-[11px] tabular-nums text-tlc-muted">
              Cộng 90% thuê → Tổng trả:{" "}
              <strong className="text-tlc-ink">
                {formatVND(Math.round(effectiveMonthlyCapacity))}/th
              </strong>
            </p>
          )}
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
  const tray = useOptionalCompareTray();
  const budgetBucket = resolveBudgetBucketForPrice(reverseResult.safeBudgetMin);
  const projectsByBudgetHref = `/projects?budget=${budgetBucket}`;
  const compareParams = new URLSearchParams();
  if (tray && tray.items.length >= 2) {
    const slugs = tray.items
      .slice(0, MAX_COMPARE_PROJECTS)
      .map((item) => item.slug.trim())
      .filter(Boolean);
    if (slugs.length >= 2) {
      compareParams.set("slugs", slugs.join(","));
    }
  }
  const hasEquity = Number.isFinite(equity) && equity > 0;
  const hasMonthly =
    Number.isFinite(maxMonthlyPayment) && maxMonthlyPayment > 0;
  if (hasEquity) {
    compareParams.set("budgetEq", String(Math.round(equity)));
  }
  if (hasMonthly) {
    compareParams.set("budgetPay", String(Math.round(maxMonthlyPayment)));
    compareParams.set("pay", "htls_loan");
  } else if (hasEquity) {
    compareParams.set("pay", "installment");
  }
  const compareQuery = compareParams.toString();
  const compareByBudgetHref = compareQuery
    ? `/projects/compare?${compareQuery}`
    : "/projects/compare";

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
      valueClassName: "text-tlc-ink",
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
      <div className="rounded-[4px] border border-tlc-brand-panel-border bg-tlc-brand-panel p-6 text-tlc-brand-panel-on sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <MetaList
            showDotFrom="sm"
            dotClassName="text-tlc-brand-panel-on/60"
            className="font-sans text-xs font-medium opacity-85"
            items={[
              "Khung giá mua an toàn",
              `Stress-Test ${stressRate.toFixed(1)}%/năm`,
            ]}
          />
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-[4px] border border-current/25 px-2.5 py-0.5 font-sans text-[11px] font-medium">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            LTV khuyến nghị ≤ 50%
          </span>
        </div>
        <p className="mt-3 font-mono text-3xl font-bold tabular-nums sm:text-4xl">
          {reverseBudgetRangeText}
        </p>
        {reverseResult.safeBudgetMax - reverseResult.safeBudgetMin >=
        50_000_000 ? (
          <MetaList
            showDotFrom="sm"
            dotClassName="text-tlc-brand-panel-on/60"
            className="mt-2 text-xs tabular-nums opacity-85"
            items={[
              `Ngưỡng thận trọng: ${formatVND(Math.round(reverseResult.safeBudgetMin))}`,
              `Ngưỡng trần dòng tiền: ${formatVND(Math.round(reverseResult.safeBudgetMax))}`,
            ]}
          />
        ) : (
          <p className="mt-2 text-xs tabular-nums opacity-85">
            Tổng ngân sách mua tối đa trong biên an toàn:{" "}
            <span className="metric-value">
              {formatVND(Math.round(reverseResult.safeBudgetMax))}
            </span>
          </p>
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-current/20 pt-4 sm:grid-cols-2">
          <div className="min-w-0">
            <span className="block font-sans text-xs font-medium opacity-80">
              Mức vay khuyến nghị (LTV ≤ 50%)
            </span>
            <span className="metric-value mt-1 block font-mono text-xl font-bold">
              {formatVND(Math.round(reverseResult.recommendedLoan))}
            </span>
          </div>
          <div className="min-w-0">
            <span className="block font-sans text-xs font-medium opacity-80">
              Mức vay tối đa theo dòng tiền
            </span>
            <span className="metric-value mt-1 block font-mono text-xl font-bold">
              {formatVND(Math.round(reverseResult.maxSafeLoan))}
            </span>
          </div>
        </div>
      </div>

      <AnalysisKpiGrid items={kpiItems} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-[4px] border border-tlc-safe-border bg-tlc-safe-bg p-5">
          <MetaList
            showDotFrom="sm"
            dotClassName="text-tlc-safe/60"
            className="font-sans text-xs font-semibold text-tlc-safe"
            items={["Mức 1", "Ngưỡng thận trọng (LTV ≤ 50%)"]}
          />
          <p className="metric-value mt-2 font-mono text-2xl font-bold text-tlc-ink">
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

        <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 dark:bg-tlc-surface">
          <MetaList
            showDotFrom="sm"
            className="font-sans text-xs font-semibold text-tlc-muted"
            items={["Mức 2", "Trần năng lực dòng tiền"]}
          />
          <p className="metric-value mt-2 font-mono text-2xl font-bold text-tlc-ink">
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

      <div className="space-y-4 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:space-y-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() =>
              onApplyToStressTest(
                reverseResult.safeBudgetMin,
                reverseResult.recommendedLoan,
              )
            }
            className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-tlc-pine px-4 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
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
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
            >
              <span>
                Thử mức trần {formatCompactVnd(reverseResult.safeBudgetMax)}
              </span>
            </button>
          )}
        </div>

        <ActionBar
          mobileLayout="stack"
          className="border-t border-tlc-border pt-4"
        >
          <Link
            href={projectsByBudgetHref}
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
          >
            <span>Xem dự án trong tầm giá</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            href={compareByBudgetHref}
            className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
          >
            <span>So sánh theo ngân sách này</span>
          </Link>
        </ActionBar>

        <ExportShareBar
          heading="Chia sẻ bài toán"
          bordered
          size="sm"
          image={{
            label: "Lưu ảnh",
            fileName: buildExportFileName(
              "analysis",
              `tam-gia-an-toan-${Math.round(equity / 1_000_000_000)}ty`,
              "png",
            ),
            buildPayload: buildSummaryPayload,
          }}
          share={{
            label: "Chia sẻ",
            title: "Bài toán tầm giá mua an toàn",
            path: sharePath,
            buildSummaryText: buildZaloText,
            copyLinkToast: "Đã sao chép liên kết bài toán.",
            copySummaryToast: "Đã sao chép tóm tắt bài toán kèm liên kết.",
          }}
        />

        <div className="flex flex-col items-stretch border-t border-tlc-border pt-3 sm:flex-row sm:items-center sm:justify-end">
          <PrivateContactFormClient
            mockConfig={leadMockConfig}
            sourcePath="/analysis"
            interestData={interestData}
            scenarioSummary={scenarioSummary}
            defaultMessage={`Tôi có vốn tự có ${formatCompactVnd(equity)} và khả năng trả góp ${formatCompactVnd(maxMonthlyPayment)}/tháng, muốn nhận gợi ý dự án phù hợp trong khung giá ${reverseBudgetRangeText}.`}
            triggerLabel="Nhờ cố vấn lọc dự án"
            triggerVariant="outline"
            triggerSize="md"
            triggerFit="truncate"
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
