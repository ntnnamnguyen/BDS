"use client";

import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

import { DataTableShell } from "@/components/ui/data-table-shell";
import { ExportShareBar } from "@/components/ui/export-share-bar";
import { MetricRow } from "@/components/ui/layout-primitives";
import {
  formatVND,
  type ProjectPaymentComparisonResult,
} from "@/features/investment/calculator";
import type {
  EvaluatedPaymentScheme,
  PolicyComparisonResult,
} from "@/features/investment/policy-engine";
import {
  PrivateContactFormClient,
  type LeadInterestPrimitive,
} from "@/features/leads/components/PrivateContactFormClient";
import { FinancialLabPolicyScheduleCard } from "@/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import { buildExportFileName } from "@/lib/export/brand-contract";
import { formatCompactVnd } from "@/lib/format";
import type { SummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

const DEFAULT_RISK_NOTES = [
  "Phí trả nợ trước hạn thường từ 1%–3% dư nợ trong 3–5 năm đầu tùy ngân hàng.",
  "Lãi suất thả nổi thực tế phụ thuộc biên độ điều chỉnh sau kỳ ưu đãi.",
  "Dòng tiền cho thuê ròng cần dự phòng thời gian trống phòng và phí quản lý vận hành.",
] as const;

interface FinancialLabResultsPanelProps {
  mode: "payment" | "stress";
  includeRentOffset: boolean;
  onSwitchMode?: (mode: "payment" | "stress") => void;
  result: ProjectPaymentComparisonResult;
  comparison?: PolicyComparisonResult | null;
  activeScheme?: EvaluatedPaymentScheme | null;
  policyVersionCode?: string | null;
  projectName?: string;
  unitLabel?: string;
  floatingInterestRate: number;
  riskNotes?: readonly string[];
  sharePath?: string;
  zaloText?: string | ((absoluteUrl: string) => string);
  leadContext?: ProjectBlockLeadContext;
  interestData?: Record<string, LeadInterestPrimitive>;
  scenarioSummary?: string;
  unitDescriptor?: string;
  onSelectSchemeCode?: (code: string) => void;
}

/** Stress-test bars, full-width N-scheme comparison table, split-source schedule, and sticky decision column. */
export function FinancialLabResultsPanel({
  mode,
  includeRentOffset,
  onSwitchMode,
  result,
  comparison = null,
  activeScheme = null,
  policyVersionCode = null,
  projectName,
  unitLabel,
  floatingInterestRate,
  riskNotes,
  sharePath,
  zaloText,
  leadContext,
  interestData,
  scenarioSummary,
  unitDescriptor,
  onSelectSchemeCode,
}: FinancialLabResultsPanelProps) {
  const maxBarPayment = Math.max(
    1,
    result.htlsLoan.promoMonthlyPayment,
    result.htlsLoan.postGraceBase.monthlyPayment,
    result.htlsLoan.postGracePlus2.monthlyPayment,
    result.htlsLoan.postGracePlus4.monthlyPayment,
    ...(includeRentOffset ? [result.netMonthlyRent] : []),
  );

  const stressWarningMessage = includeRentOffset
    ? result.htlsLoan.warningMessage
    : result.htlsLoan.loanAmount > 0 &&
        result.htlsLoan.postGracePlus2.monthlyPayment > 0
      ? `Khi lãi suất lên ${result.htlsLoan.postGracePlus2.interestRate.toFixed(1)}%/năm, nghĩa vụ trả ngân hàng tăng lên ${formatVND(Math.round(result.htlsLoan.postGracePlus2.monthlyPayment))}/tháng (tăng thêm ${formatVND(Math.round(Math.max(0, result.htlsLoan.postGracePlus2.monthlyPayment - result.htlsLoan.promoMonthlyPayment)))}/tháng so với kỳ ưu đãi).`
      : "";

  const stageBars = [
    {
      key: "promo",
      title: `Giai đoạn 1: Trong HTLS (${result.htlsLoan.gracePeriodMonths} tháng)`,
      rateLabel: `Lãi suất ưu đãi ${result.htlsLoan.promoInterestRate.toFixed(1)}%/năm`,
      monthlyPayment: result.htlsLoan.promoMonthlyPayment,
      netCashflow: result.htlsLoan.promoNetMonthlyCashflow,
      barClass: "bg-tlc-safe",
    },
    {
      key: "base",
      title: `Giai đoạn 2: Hết ân hạn (Tháng ${result.htlsLoan.gracePeriodMonths + 1}+)`,
      rateLabel: `Thả nổi cơ sở ${result.htlsLoan.postGraceBase.interestRate.toFixed(1)}%/năm`,
      monthlyPayment: result.htlsLoan.postGraceBase.monthlyPayment,
      netCashflow: result.htlsLoan.postGraceBase.netMonthlyCashflow,
      barClass: "bg-tlc-pine",
    },
    {
      key: "plus2",
      title: "Stress-test Thận trọng (+2%)",
      rateLabel: `Lãi suất thả nổi ${result.htlsLoan.postGracePlus2.interestRate.toFixed(1)}%/năm`,
      monthlyPayment: result.htlsLoan.postGracePlus2.monthlyPayment,
      netCashflow: result.htlsLoan.postGracePlus2.netMonthlyCashflow,
      barClass: "bg-tlc-warn",
    },
    {
      key: "plus4",
      title: "Stress-test Áp lực (+4%)",
      rateLabel: `Lãi suất thả nổi ${result.htlsLoan.postGracePlus4.interestRate.toFixed(1)}%/năm`,
      monthlyPayment: result.htlsLoan.postGracePlus4.monthlyPayment,
      netCashflow: result.htlsLoan.postGracePlus4.netMonthlyCashflow,
      barClass: "bg-tlc-risk",
    },
  ];

  const resolvedRiskNotes =
    riskNotes && riskNotes.length > 0 ? riskNotes : DEFAULT_RISK_NOTES;

  const schemes = comparison?.schemes ?? [];
  const resolvedActiveScheme = activeScheme ?? schemes[0] ?? null;

  const buildSummaryCardPayload = (): SummaryCardPayload => {
    const scheme = resolvedActiveScheme;
    const effectivePrice =
      scheme?.pricing.effectivePriceWithVat ?? result.propertyPrice;
    const equityUntilHandover =
      scheme?.equityRequiredUntilHandover ?? result.htlsLoan.equityRequired;
    const pvCost = scheme?.pvCost ?? effectivePrice;
    const hasLoan = scheme ? scheme.loan !== null : true;
    const effectiveFloatRate =
      scheme?.loan?.floatingInterestRate ?? floatingInterestRate;
    const postGracePayment = scheme
      ? (scheme.loan?.postGraceBase.monthlyPayment ?? 0)
      : result.htlsLoan.postGraceBase.monthlyPayment;
    const stress2Net = scheme
      ? (scheme.loan?.postGracePlus2.netMonthlyCashflow ?? result.netMonthlyRent)
      : result.htlsLoan.postGracePlus2.netMonthlyCashflow;
    const stress2Payment = scheme
      ? (scheme.loan?.postGracePlus2.monthlyPayment ?? 0)
      : result.htlsLoan.postGracePlus2.monthlyPayment;
    const oppRate = comparison?.opportunityRatePercent ?? 6;
    const breakEven =
      scheme && comparison
        ? (comparison.breakEvenRates[scheme.schemeCode] ?? null)
        : null;

    return {
      kind: "analysis",
      title: projectName
        ? `Tóm tắt dòng tiền · ${projectName}`
        : "Tóm tắt bài toán dòng tiền dự án",
      subtitle: [
        unitLabel,
        scheme?.schemeName,
        policyVersionCode && policyVersionCode !== "LEGACY_DEFAULT"
          ? `CSBH ${policyVersionCode}`
          : null,
      ]
        .filter(Boolean)
        .join(" · "),
      badge: scheme?.isEligible
        ? scheme.schemeCode === comparison?.recommendedFeasibleSchemeCode
          ? "Khuyến nghị phù hợp"
          : scheme.schemeCode === comparison?.lowestPvSchemeCode
            ? "Tối ưu chi phí vốn"
            : "Kịch bản thẩm định"
        : "Không áp dụng cho căn này",
      highlightLabel: `Chi phí thực quy đổi hôm nay (r = ${oppRate.toFixed(1)}%/năm)`,
      highlightValue: formatCompactVnd(Math.round(pvCost)),
      highlightSubtext: `Giá thực trả sau CK: ${formatCompactVnd(Math.round(effectivePrice))}`,
      rows: [
        {
          label: "Vốn tự có đến bàn giao",
          value: formatCompactVnd(Math.round(equityUntilHandover)),
          tone: "neutral",
        },
        ...(scheme
          ? [
              {
                label: "Tổng vốn tự có (gồm KPBT & sổ)",
                value: formatCompactVnd(Math.round(scheme.totalBuyerEquity)),
                tone: "neutral" as const,
              },
            ]
          : []),
        hasLoan
          ? {
              label: `Trả NH sau ân hạn (${effectiveFloatRate.toFixed(1)}%/năm)`,
              value:
                postGracePayment > 0
                  ? `${formatCompactVnd(Math.round(postGracePayment))}/tháng`
                  : "0 đ",
              tone: postGracePayment > 0 ? "warn" : "safe",
            }
          : {
              label: "Nghĩa vụ vay ngân hàng",
              value: "0 đ (Không vay)",
              tone: "safe",
            },
        hasLoan
          ? mode === "stress" && !includeRentOffset
            ? {
                label: `Stress +2% (${(effectiveFloatRate + 2).toFixed(1)}%/năm)`,
                value:
                  stress2Payment > 0
                    ? `${formatCompactVnd(Math.round(stress2Payment))}/tháng`
                    : "0 đ",
                tone: stress2Payment > 0 ? "risk" : "safe",
              }
            : {
                label: "Stress +2% (dòng tiền ròng/tháng)",
                value: `${stress2Net >= 0 ? "+" : ""}${formatCompactVnd(Math.round(stress2Net))}/tháng`,
                tone: stress2Net >= 0 ? "safe" : "risk",
              }
          : {
              label: "Dòng tiền thuê ròng dự kiến",
              value:
                result.netMonthlyRent > 0
                  ? `+${formatCompactVnd(Math.round(result.netMonthlyRent))}/tháng`
                  : "0 đ",
              tone: "safe",
            },
        ...(breakEven !== null && breakEven > 0
          ? [
              {
                label: "Lãi suất quy đổi của chiết khấu",
                value: `~${breakEven.toFixed(1)}%/năm`,
                tone: "safe" as const,
              },
            ]
          : []),
      ],
      warning:
        scheme && !scheme.isFeasible && scheme.infeasibleReasons.length > 0
          ? scheme.infeasibleReasons[0]
          : hasLoan
            ? (mode === "stress" && !includeRentOffset
                ? stressWarningMessage
                : result.htlsLoan.warningMessage) || undefined
            : undefined,
      footerNote: "Số liệu mô phỏng tham khảo · Thế Nam Advisory",
    };
  };

  const shareBarNode =
    sharePath && zaloText ? (
      <ExportShareBar
        heading="Chia sẻ kịch bản"
        bordered
        size="sm"
        className={mode === "stress" ? "mt-6" : "mt-4"}
        image={{
          label: "Lưu ảnh",
          fileName: buildExportFileName(
            "analysis",
            `csbh-${resolvedActiveScheme?.schemeCode ?? "scenario"}`,
            "png",
          ),
          buildPayload: buildSummaryCardPayload,
        }}
        share={{
          label: "Chia sẻ",
          title: projectName
            ? `Kịch bản tài chính · ${projectName}`
            : "Kịch bản dòng tiền dự án",
          path: sharePath,
          buildSummaryText:
            typeof zaloText === "function"
              ? zaloText
              : (absoluteUrl) => `${zaloText}\n${absoluteUrl}`,
          copyLinkToast: "Đã sao chép liên kết kịch bản.",
          copySummaryToast: "Đã sao chép tóm tắt kịch bản kèm liên kết.",
        }}
      />
    ) : null;

  const riskNotesCard = (
    <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 dark:bg-tlc-canvas">
      <div className="flex items-center gap-2">
        <Info className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
        <h4 className="font-heading text-lg font-medium text-tlc-ink">
          Lưu ý giả định &amp; Rủi ro
        </h4>
      </div>
      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-tlc-muted">
        {resolvedRiskNotes.map((note) => (
          <li key={note} className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-2 h-px w-2.5 shrink-0 bg-tlc-brand-gold"
            />
            <span>{note}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  if (mode === "stress") {
    return (
      <div className="min-w-0 space-y-8 lg:col-span-7">
        <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 md:p-8 dark:bg-tlc-canvas">
          <div className="flex flex-col gap-3 border-b border-tlc-border pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <p className="font-sans text-xs font-medium text-tlc-pine">
                Stress-test bước nhảy dòng tiền
              </p>
              <h3 className="mt-1 font-heading text-2xl font-medium leading-tight text-tlc-ink">
                Trước &amp; Sau khi hết ân hạn{" "}
                {result.htlsLoan.gracePeriodMonths} tháng
              </h3>
            </div>
            <div className="shrink-0 text-left sm:text-right">
              <span className="block font-sans text-xs text-tlc-muted">
                Bước nhảy ở tháng {result.htlsLoan.gracePeriodMonths + 1}
              </span>
              <span className="metric-value mt-0.5 inline-block font-mono text-xl font-semibold text-tlc-ink sm:text-2xl">
                +{formatVND(Math.round(result.htlsLoan.paymentJumpAmount))}
                <span className="font-sans text-xs font-normal text-tlc-muted">
                  /tháng
                </span>
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {stageBars.map((stage) => {
              const widthPercent = Math.min(
                100,
                Math.max(
                  4,
                  Math.round((stage.monthlyPayment / maxBarPayment) * 100),
                ),
              );
              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-tlc-ink">
                        {stage.title}
                      </span>
                      <span className="ml-2 text-tlc-muted">
                        ({stage.rateLabel})
                      </span>
                    </div>
                    <div className="metric-value font-mono font-semibold text-tlc-ink">
                      {formatVND(Math.round(stage.monthlyPayment))}/tháng
                    </div>
                  </div>
                  <div className="h-3 w-full bg-tlc-subtle">
                    <div
                      className={cn("h-full transition-all", stage.barClass)}
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                  {includeRentOffset && (
                    <p className="text-xs text-tlc-muted">
                      Dòng tiền ròng sau trừ tiền thuê ròng:{" "}
                      <strong
                        className={cn(
                          "metric-value font-mono",
                          stage.netCashflow >= 0
                            ? "text-tlc-safe"
                            : "text-tlc-risk",
                        )}
                      >
                        {stage.netCashflow >= 0 ? "+" : ""}
                        {formatVND(Math.round(stage.netCashflow))}/tháng
                      </strong>
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {stressWarningMessage && (
            <div
              className={cn(
                "mt-6 flex items-start gap-3 rounded-[4px] border p-4 text-xs leading-relaxed text-tlc-ink",
                result.htlsLoan.hasHighStressWarning
                  ? "border-tlc-risk-border bg-tlc-risk-bg"
                  : "border-tlc-warn-border bg-tlc-warn-bg",
              )}
            >
              <AlertTriangle
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  result.htlsLoan.hasHighStressWarning
                    ? "text-tlc-risk"
                    : "text-tlc-warn",
                )}
                aria-hidden="true"
              />
              <p>{stressWarningMessage}</p>
            </div>
          )}

          {shareBarNode}
        </div>

        {riskNotesCard}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Tier 2: Full-width 3-scheme comparison table */}
      <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-7 dark:bg-tlc-canvas">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-sans text-xs font-medium text-tlc-pine">
            Đối chiếu {schemes.length > 0 ? schemes.length : 3} phương án thanh
            toán
          </p>
          {comparison && (
            <span className="shrink-0 whitespace-nowrap font-sans text-[12px] text-tlc-muted">
              Chi phí cơ hội r = {comparison.opportunityRatePercent.toFixed(1)}
              %/năm
            </span>
          )}
        </div>
        <h3 className="mt-1.5 font-heading text-2xl font-medium text-tlc-ink">
          Bảng so sánh chi phí vốn &amp; nghĩa vụ định kỳ
        </h3>
        <p className="mt-1 font-sans text-xs text-tlc-muted">
          Chọn một phương án bên dưới để xem lộ trình thanh toán chi tiết.
        </p>

        <DataTableShell
          stickyFirstColumn
          surface="elevated"
          darkSurface="canvas"
          expandTitle="Bảng so sánh chi phí vốn & nghĩa vụ định kỳ"
          className="mt-5"
        >
          <table className="w-full min-w-[700px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-tlc-border font-sans text-xs text-tlc-muted">
                <th className="min-w-[180px] px-3 py-3 text-left font-semibold">
                  Phương án &amp; Trạng thái
                </th>
                <th className="whitespace-nowrap px-2.5 py-3 text-right font-semibold">
                  Giá thực trả
                </th>
                <th className="whitespace-nowrap px-2.5 py-3 text-right font-semibold">
                  Vốn tự có
                  <span className="block text-[12px] font-normal">
                    (BG / Tổng)
                  </span>
                </th>
                <th className="whitespace-nowrap px-2.5 py-3 text-right font-semibold text-tlc-pine">
                  Chi phí thực
                  <span className="block text-[12px] font-normal">
                    quy đổi (PV)
                  </span>
                </th>
                <th className="whitespace-nowrap px-2.5 py-3 text-right font-semibold">
                  LS quy đổi
                  <span className="block text-[12px] font-normal">
                    chiết khấu
                  </span>
                </th>
                <th className="whitespace-nowrap py-3 pl-2.5 pr-3 text-right font-semibold">
                  Trả NH
                  <span className="block text-[12px] font-normal">
                    sau ân hạn
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tlc-border text-tlc-ink">
              {schemes.map((scheme) => {
                const isSelected =
                  resolvedActiveScheme?.schemeCode === scheme.schemeCode;
                const isRecommended =
                  scheme.schemeCode ===
                  comparison?.recommendedFeasibleSchemeCode;
                const isLowestPv =
                  scheme.schemeCode === comparison?.lowestPvSchemeCode;
                const isBaseline =
                  scheme.schemeCode ===
                  comparison?.breakEvenBaselineSchemeCode;
                const breakEvenRate =
                  comparison?.breakEvenRates[scheme.schemeCode] ?? null;
                const postGracePayment =
                  scheme.loan?.postGraceBase.monthlyPayment ?? 0;

                return (
                  <tr
                    key={scheme.schemeCode}
                    onClick={() => onSelectSchemeCode?.(scheme.schemeCode)}
                    className={cn(
                      "transition-colors",
                      isSelected
                        ? "bg-tlc-pine-tint [--data-table-sticky-bg:var(--tlc-pine-tint)]"
                        : onSelectSchemeCode
                          ? "cursor-pointer hover:bg-tlc-surface hover:[--data-table-sticky-bg:var(--tlc-surface)]"
                          : "",
                      isSelected && onSelectSchemeCode ? "cursor-pointer" : "",
                      !scheme.isEligible ? "opacity-65" : "",
                    )}
                  >
                    <td className="min-w-[180px] px-3 py-3.5 text-left align-top">
                      <div className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                            isSelected
                              ? "border-tlc-pine bg-tlc-pine-tint text-tlc-pine"
                              : "border-tlc-border-strong bg-tlc-canvas text-transparent",
                          )}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                        </span>
                        <div className="min-w-0">
                          {onSelectSchemeCode ? (
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              onClick={(event) => {
                                event.stopPropagation();
                                onSelectSchemeCode(scheme.schemeCode);
                              }}
                              className="cursor-pointer text-left font-medium text-tlc-ink hover:text-tlc-pine focus-visible:outline-none focus-visible:underline"
                            >
                              {scheme.schemeName}
                            </button>
                          ) : (
                            <p className="font-medium text-tlc-ink">
                              {scheme.schemeName}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px]">
                            {!scheme.isEligible ? (
                              <span className="whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-1.5 py-0.5 text-tlc-muted">
                                {scheme.ineligibleReason || "Không áp dụng"}
                              </span>
                            ) : !scheme.isFeasible ? (
                              <span className="whitespace-nowrap rounded-[4px] border border-tlc-warn-border bg-tlc-warn-bg px-1.5 py-0.5 text-tlc-warn">
                                {scheme.infeasibleReasons[0] || "Vượt ngân sách"}
                              </span>
                            ) : isRecommended ? (
                              <span className="whitespace-nowrap rounded-[4px] border border-tlc-safe-border bg-tlc-safe-bg px-1.5 py-0.5 font-medium text-tlc-safe">
                                Khuyến nghị phù hợp
                              </span>
                            ) : isLowestPv ? (
                              <span className="whitespace-nowrap rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-1.5 py-0.5 font-medium text-tlc-bronze">
                                Tối ưu chi phí vốn
                              </span>
                            ) : (
                              <span className="whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-1.5 py-0.5 text-tlc-muted">
                                Khả thi
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono font-semibold tabular-nums">
                      <span className="metric-value">
                        {formatCompactVnd(
                          Math.round(scheme.pricing.effectivePriceWithVat),
                        )}
                      </span>
                      {scheme.pricing.totalDiscountWithVat > 0 && (
                        <span className="block font-sans text-[12px] font-normal text-tlc-safe">
                          Giảm{" "}
                          {formatCompactVnd(
                            Math.round(scheme.pricing.totalDiscountWithVat),
                          )}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono font-semibold tabular-nums">
                      <span className="metric-value">
                        {formatCompactVnd(
                          Math.round(scheme.equityRequiredUntilHandover),
                        )}
                      </span>
                      <span className="block font-sans text-[12px] font-normal text-tlc-muted">
                        Tổng{" "}
                        {formatCompactVnd(Math.round(scheme.totalBuyerEquity))}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono font-semibold tabular-nums text-tlc-pine">
                      <span className="metric-value">
                        {formatCompactVnd(Math.round(scheme.pvCost))}
                      </span>
                      <span className="block font-sans text-[12px] font-normal text-tlc-muted">
                        r ={" "}
                        {(comparison?.opportunityRatePercent ?? 6).toFixed(1)}%
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono tabular-nums">
                      {!isBaseline &&
                      breakEvenRate !== null &&
                      breakEvenRate > 0 ? (
                        <span className="metric-value font-semibold text-tlc-safe">
                          ~{breakEvenRate.toFixed(1)}%/năm
                        </span>
                      ) : (
                        <span className="text-tlc-muted">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-3.5 pl-2.5 pr-3 text-right align-top font-mono font-semibold tabular-nums">
                      {postGracePayment > 0 ? (
                        <>
                          <span className="metric-value">
                            {formatCompactVnd(Math.round(postGracePayment))}
                          </span>
                          <span className="font-sans text-[12px] font-normal text-tlc-muted">
                            /tháng
                          </span>
                          {scheme.loan &&
                            scheme.loan.htlsMonths > 0 &&
                            scheme.loan.htlsStartMonthOffset > 0 && (
                              <span className="block font-sans text-[12px] font-normal text-tlc-muted">
                                HTLS {scheme.loan.htlsMonths} tháng
                              </span>
                            )}
                        </>
                      ) : (
                        <span className="text-tlc-muted">0 đ</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
      </div>

      {/* Tier 3: 8/4 Schedule & Sticky Decision Column */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-8">
          {resolvedActiveScheme && (
            <FinancialLabPolicyScheduleCard
              scheme={resolvedActiveScheme}
              policyVersionCode={policyVersionCode}
              schemes={schemes}
              selectedSchemeCode={resolvedActiveScheme.schemeCode}
              onSelectSchemeCode={onSelectSchemeCode}
            />
          )}
        </div>

        <div className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:col-span-4">
          {resolvedActiveScheme && (
            <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-6 dark:bg-tlc-canvas">
              <p className="font-sans text-xs font-medium text-tlc-pine">
                Phương án đang chọn
              </p>
              <h4 className="mt-1 font-heading text-xl font-medium text-tlc-ink">
                {resolvedActiveScheme.schemeName}
              </h4>

              <div className="mt-4 space-y-2.5 border-y border-tlc-border py-3.5">
                <MetricRow
                  label="Giá thực trả"
                  value={formatCompactVnd(
                    Math.round(
                      resolvedActiveScheme.pricing.effectivePriceWithVat,
                    ),
                  )}
                  labelClassName="text-xs text-tlc-muted"
                  valueClassName="font-mono text-sm font-semibold text-tlc-ink"
                />
                <MetricRow
                  label="Tổng vốn tự có"
                  value={formatCompactVnd(
                    Math.round(resolvedActiveScheme.totalBuyerEquity),
                  )}
                  labelClassName="text-xs text-tlc-muted"
                  valueClassName="font-mono text-sm font-semibold text-tlc-ink"
                />
              </div>

              <div className="mt-4 space-y-2.5">
                {leadContext?.preview ? (
                  <p className="rounded-[4px] border border-tlc-border bg-tlc-surface p-3 text-center text-xs text-tlc-muted">
                    Biểu mẫu gửi kịch bản bị tắt trong chế độ xem trước.
                  </p>
                ) : interestData && scenarioSummary ? (
                  <PrivateContactFormClient
                    mockConfig={
                      leadContext?.leadMockConfig ?? {
                        enabled: false,
                        defaultOutcome: "success",
                      }
                    }
                    projectId={leadContext?.projectId}
                    sourcePath={leadContext?.sourcePath}
                    interestData={interestData}
                    scenarioSummary={scenarioSummary}
                    defaultMessage={`Tôi muốn cố vấn thẩm định chi tiết phương án "${resolvedActiveScheme.schemeName}" cho ${unitDescriptor || unitLabel || "dự án"}.`}
                    triggerLabel="Gửi kịch bản cho cố vấn"
                    triggerVariant="primary"
                    triggerFit="truncate"
                    triggerClassName="w-full"
                  />
                ) : null}

                {onSwitchMode && (
                  <button
                    type="button"
                    onClick={() => onSwitchMode("stress")}
                    className="w-full cursor-pointer rounded-[4px] border border-tlc-border bg-tlc-surface px-3.5 py-2 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                  >
                    Chuyển sang Stress-test lãi suất →
                  </button>
                )}
              </div>

              {shareBarNode}
            </div>
          )}

          {riskNotesCard}
        </div>
      </div>
    </div>
  );
}
