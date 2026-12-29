"use client";

import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

import { DataTableShell } from "@/components/ui/data-table-shell";
import { ExportShareBar } from "@/components/ui/export-share-bar";
import { MetricRow } from "@/components/ui/layout-primitives";
import { formatVND } from "@/features/investment/calculator";
import type {
  EvaluatedPaymentScheme,
  PolicyComparisonResult,
  PolicyLoanBreakdown,
} from "@/features/investment/policy-engine";
import type { FinancialLabLoanEvaluationMode } from "@/features/investment/share-params";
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

function buildSummaryCardPayload(
  mode: "payment" | "stress",
  includeRentOffset: boolean,
  propertyPrice: number,
  netMonthlyRent: number,
  comparison: PolicyComparisonResult | null,
  scheme: EvaluatedPaymentScheme | null,
  stressLoan: PolicyLoanBreakdown | null,
  policyVersionCode: string | null,
  floatingInterestRate: number,
  stressWarningMessage: string | null,
  projectName?: string,
  unitLabel?: string,
): SummaryCardPayload {
  const effectivePrice = scheme?.pricing.effectivePriceWithVat ?? propertyPrice;
  const equityUntilHandover = scheme?.equityRequiredUntilHandover ?? 0;
  const pvCost = scheme?.pvCost ?? effectivePrice;
  const cardLoan = mode === "stress" ? stressLoan : (scheme?.loan ?? null);
  const hasLoan = mode === "stress" ? Boolean(stressLoan) : Boolean(scheme?.loan);
  const effectiveFloatRate =
    cardLoan?.floatingInterestRate ?? floatingInterestRate;
  const postGracePayment = cardLoan?.postGraceBase.monthlyPayment ?? 0;
  const stress2Net = cardLoan?.postGracePlus2.netMonthlyCashflow ?? 0;
  const stress2Payment = cardLoan?.postGracePlus2.monthlyPayment ?? 0;
  const cardLoanWarning =
    cardLoan && cardLoan.postGracePlus2.monthlyPayment > 0
      ? netMonthlyRent <= 0
        ? `Khi lãi suất lên ${cardLoan.postGracePlus2.interestRate.toFixed(1)}%/năm, nghĩa vụ trả ngân hàng khoảng ~${formatVND(Math.round(cardLoan.postGracePlus2.monthlyPayment))}/tháng.`
        : cardLoan.postGracePlus2.monthlyOutOfPocket > 0
          ? cardLoan.postGracePlus2.pressureLevel === "high"
            ? `Áp lực bù tiền cao: khi lãi suất lên ${cardLoan.postGracePlus2.interestRate.toFixed(1)}%/năm, anh/chị cần bù thêm ${formatVND(Math.round(cardLoan.postGracePlus2.monthlyOutOfPocket))}/tháng sau tiền thuê.`
            : `Sau hết ân hạn, nếu lãi suất tăng +2%, dòng tiền cần bù khoảng ${formatVND(Math.round(cardLoan.postGracePlus2.monthlyOutOfPocket))}/tháng.`
          : undefined
      : undefined;
  const oppRate = comparison?.opportunityRatePercent ?? 6;
  const breakEven =
    scheme && comparison
      ? (comparison.breakEvenRates[scheme.schemeCode] ?? null)
      : null;
  const kpbtEstimatedNote =
    scheme?.pricing.isKpbtEstimated && scheme.pricing.kpbtAmount > 0
      ? " · KPBT 2% (ước tính)"
      : "";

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
    highlightSubtext: `Giá thực trả sau CK: ${formatCompactVnd(Math.round(effectivePrice))}${kpbtEstimatedNote}`,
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
              netMonthlyRent > 0
                ? `+${formatCompactVnd(Math.round(netMonthlyRent))}/tháng`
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
              : cardLoanWarning) || undefined
          : undefined,
    footerNote: "Số liệu mô phỏng tham khảo · Hồ Sơ Chung Cư",
  };
}

function buildStressStageBars(
  stressLoan: PolicyLoanBreakdown | null,
  netMonthlyRent: number,
) {
  if (!stressLoan) {
    return [];
  }

  const postHtlsGraceMonths = stressLoan.postHtlsGraceMonths ?? 0;
  const postHtlsGraceMonthlyPayment =
    stressLoan.postHtlsGraceMonthlyPayment ?? 0;
  const amortizingStartMonthOffset =
    stressLoan.amortizingStartMonthOffset ?? stressLoan.htlsEndMonthOffset;
  const hasPhase2 = postHtlsGraceMonths > 0;
  return [
    {
      key: "promo",
      title: `Giai đoạn 1: Trong HTLS (${stressLoan.htlsMonths} tháng)`,
      rateLabel: `Lãi suất ưu đãi ${stressLoan.htlsRate.toFixed(1)}%/năm`,
      monthlyPayment: stressLoan.promoMonthlyPayment,
      netCashflow: netMonthlyRent - stressLoan.promoMonthlyPayment,
      barClass: "bg-tlc-safe",
    },
    ...(hasPhase2
      ? [
          {
            key: "post-htls-grace",
            title: `Giai đoạn 2: Hết HTLS, còn ân hạn gốc (${postHtlsGraceMonths} tháng)`,
            rateLabel: `Chỉ trả lãi thả nổi ${stressLoan.floatingInterestRate.toFixed(1)}%/năm`,
            monthlyPayment: postHtlsGraceMonthlyPayment,
            netCashflow: netMonthlyRent - postHtlsGraceMonthlyPayment,
            barClass: "bg-tlc-bronze",
          },
        ]
      : []),
    {
      key: "base",
      title: `${hasPhase2 ? "Giai đoạn 3" : "Giai đoạn 2"}: Trả gốc + lãi thả nổi (Tháng ${amortizingStartMonthOffset + 1}+)`,
      rateLabel: `Thả nổi cơ sở ${stressLoan.postGraceBase.interestRate.toFixed(1)}%/năm`,
      monthlyPayment: stressLoan.postGraceBase.monthlyPayment,
      netCashflow: stressLoan.postGraceBase.netMonthlyCashflow,
      barClass: "bg-tlc-pine",
    },
    {
      key: "plus2",
      title: "Stress-test Thận trọng (+2%)",
      rateLabel: `Lãi suất thả nổi ${stressLoan.postGracePlus2.interestRate.toFixed(1)}%/năm`,
      monthlyPayment: stressLoan.postGracePlus2.monthlyPayment,
      netCashflow: stressLoan.postGracePlus2.netMonthlyCashflow,
      barClass: "bg-tlc-warn",
    },
    {
      key: "plus4",
      title: "Stress-test Áp lực (+4%)",
      rateLabel: `Lãi suất thả nổi ${stressLoan.postGracePlus4.interestRate.toFixed(1)}%/năm`,
      monthlyPayment: stressLoan.postGracePlus4.monthlyPayment,
      netCashflow: stressLoan.postGracePlus4.netMonthlyCashflow,
      barClass: "bg-tlc-risk",
    },
  ];
}

function RiskNotesCard({ notes }: { notes: readonly string[] }) {
  return (
    <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 dark:bg-tlc-canvas">
      <div className="flex items-center gap-2">
        <Info className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
        <h4 className="font-heading text-lg font-medium text-tlc-ink">
          Lưu ý giả định &amp; Rủi ro
        </h4>
      </div>
      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-tlc-muted">
        {notes.map((note) => (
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
}

function getSchemeBadge(
  scheme: EvaluatedPaymentScheme,
  isRecommended: boolean,
  isLowestPv: boolean,
): { label: string; className: string } {
  if (!scheme.isEligible) {
    return {
      label: scheme.ineligibleReason || "Không áp dụng",
      className: "border-tlc-border bg-tlc-surface text-tlc-muted",
    };
  }
  if (!scheme.isFeasible) {
    return {
      label: scheme.infeasibleReasons[0] || "Vượt ngân sách",
      className: "border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn",
    };
  }
  if (isRecommended) {
    return {
      label: "Khuyến nghị phù hợp",
      className:
        "border-tlc-safe-border bg-tlc-safe-bg font-medium text-tlc-safe",
    };
  }
  if (isLowestPv) {
    return {
      label: "Tối ưu chi phí vốn",
      className:
        "border-tlc-bronze-border bg-tlc-bronze-tint font-medium text-tlc-bronze",
    };
  }
  return {
    label: "Khả thi",
    className: "border-tlc-border bg-tlc-surface text-tlc-muted",
  };
}

function SchemeComparisonRow({
  scheme,
  comparison,
  isSelected,
  onSelectSchemeCode,
}: {
  scheme: EvaluatedPaymentScheme;
  comparison: PolicyComparisonResult | null;
  isSelected: boolean;
  onSelectSchemeCode?: (code: string) => void;
}) {
  const isRecommended =
    scheme.schemeCode === comparison?.recommendedFeasibleSchemeCode;
  const isLowestPv = scheme.schemeCode === comparison?.lowestPvSchemeCode;
  const isBaseline =
    scheme.schemeCode === comparison?.breakEvenBaselineSchemeCode;
  const breakEvenRate = comparison?.breakEvenRates[scheme.schemeCode] ?? null;
  const postGracePayment = scheme.loan?.postGraceBase.monthlyPayment ?? 0;
  const badge = getSchemeBadge(scheme, isRecommended, isLowestPv);

  return (
    <tr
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
              <p className="font-medium text-tlc-ink">{scheme.schemeName}</p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px]">
              <span
                className={cn(
                  "whitespace-nowrap rounded-[4px] border px-1.5 py-0.5",
                  badge.className,
                )}
              >
                {badge.label}
              </span>
            </div>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono font-semibold tabular-nums">
        <span className="metric-value">
          {formatCompactVnd(Math.round(scheme.pricing.effectivePriceWithVat))}
        </span>
        {scheme.pricing.totalDiscountWithVat > 0 && (
          <span className="block font-sans text-[12px] font-normal text-tlc-safe">
            Giảm{" "}
            {formatCompactVnd(Math.round(scheme.pricing.totalDiscountWithVat))}
          </span>
        )}
      </td>
      <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono font-semibold tabular-nums">
        <span className="metric-value">
          {formatCompactVnd(Math.round(scheme.equityRequiredUntilHandover))}
        </span>
        <span className="block font-sans text-[12px] font-normal text-tlc-muted">
          Tổng {formatCompactVnd(Math.round(scheme.totalBuyerEquity))}
        </span>
      </td>
      <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono font-semibold tabular-nums text-tlc-pine">
        <span className="metric-value">
          {formatCompactVnd(Math.round(scheme.pvCost))}
        </span>
        <span className="block font-sans text-[12px] font-normal text-tlc-muted">
          r = {(comparison?.opportunityRatePercent ?? 6).toFixed(1)}%
        </span>
      </td>
      <td className="whitespace-nowrap px-2.5 py-3.5 text-right align-top font-mono tabular-nums">
        {!isBaseline && breakEvenRate !== null && breakEvenRate > 0 ? (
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
}

interface SelectedSchemeSidebarProps {
  activeScheme: EvaluatedPaymentScheme;
  leadContext?: ProjectBlockLeadContext;
  interestData?: Record<string, LeadInterestPrimitive>;
  scenarioSummary?: string;
  unitDescriptor?: string;
  unitLabel?: string;
  onSwitchMode?: (mode: "payment" | "stress") => void;
  shareBarNode: ReactNode;
}

function SelectedSchemeSidebar({
  activeScheme,
  leadContext,
  interestData,
  scenarioSummary,
  unitDescriptor,
  unitLabel,
  onSwitchMode,
  shareBarNode,
}: SelectedSchemeSidebarProps) {
  return (
    <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-6 dark:bg-tlc-canvas">
      <p className="font-sans text-xs font-medium text-tlc-pine">
        Phương án đang chọn
      </p>
      <h4 className="mt-1 font-heading text-xl font-medium text-tlc-ink">
        {activeScheme.schemeName}
      </h4>

      <div className="mt-4 space-y-2.5 border-y border-tlc-border py-3.5">
        <MetricRow
          label="Giá thực trả"
          value={formatCompactVnd(
            Math.round(activeScheme.pricing.effectivePriceWithVat),
          )}
          labelClassName="text-xs text-tlc-muted"
          valueClassName="font-mono text-sm font-semibold text-tlc-ink"
        />
        <MetricRow
          label="Tổng vốn tự có"
          value={formatCompactVnd(Math.round(activeScheme.totalBuyerEquity))}
          labelClassName="text-xs text-tlc-muted"
          valueClassName="font-mono text-sm font-semibold text-tlc-ink"
        />
        {activeScheme.pricing.isKpbtEstimated &&
          activeScheme.pricing.kpbtAmount > 0 && (
            <p className="text-[11px] italic text-tlc-muted">
              Gồm KPBT 2% (ước tính):{" "}
              <span className="metric-value font-mono not-italic">
                {formatCompactVnd(Math.round(activeScheme.pricing.kpbtAmount))}
              </span>
            </p>
          )}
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
            defaultMessage={`Tôi muốn kiểm tra chi tiết phương án "${activeScheme.schemeName}" cho ${unitDescriptor || unitLabel || "dự án"}.`}
            triggerLabel="Gửi kịch bản 1-1"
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
  );
}

interface FinancialLabResultsPanelProps {
  mode: "payment" | "stress";
  includeRentOffset: boolean;
  onSwitchMode?: (mode: "payment" | "stress") => void;
  propertyPrice: number;
  netMonthlyRent: number;
  loanEvaluationMode?: FinancialLabLoanEvaluationMode;
  maxMonthlyPaymentBudget?: number | null;
  comparison?: PolicyComparisonResult | null;
  activeScheme?: EvaluatedPaymentScheme | null;
  policyVersionCode?: string | null;
  hasOfficialSalesPolicy?: boolean;
  requestedLtvPercent?: number;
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
  propertyPrice,
  netMonthlyRent,
  loanEvaluationMode = "FULL_TERM",
  maxMonthlyPaymentBudget = null,
  comparison = null,
  activeScheme = null,
  policyVersionCode = null,
  hasOfficialSalesPolicy = false,
  requestedLtvPercent,
  projectName,
  unitLabel,
  floatingInterestRate,
  riskNotes,
  sharePath,
  zaloText: shareSummaryText,
  leadContext,
  interestData,
  scenarioSummary,
  unitDescriptor,
  onSelectSchemeCode,
}: FinancialLabResultsPanelProps) {
  const resolvedRiskNotes =
    riskNotes && riskNotes.length > 0 ? riskNotes : DEFAULT_RISK_NOTES;
  const schemes = comparison?.schemes ?? [];
  const resolvedActiveScheme = activeScheme ?? schemes[0] ?? null;
  const stressLoan =
    resolvedActiveScheme?.loan ??
    schemes.find((item) => item.loan !== null)?.loan ??
    null;

  const stressLoanAmount = stressLoan?.totalLoanAmount ?? 0;
  const stressPromoPayment = stressLoan?.promoMonthlyPayment ?? 0;
  const stressPostGraceBase = stressLoan?.postGraceBase ?? null;
  const stressPostGracePlus2 = stressLoan?.postGracePlus2 ?? null;
  const stressPostGracePlus4 = stressLoan?.postGracePlus4 ?? null;
  const stressPaymentJumpAmount = stressLoan?.paymentJumpAmount ?? 0;
  const stressGraceMonths = stressLoan
    ? (stressLoan.principalGraceMonths ?? stressLoan.htlsMonths)
    : 0;
  const stressJumpMonth = stressLoan
    ? (stressLoan.amortizingStartMonthOffset ?? stressLoan.htlsEndMonthOffset) +
      1
    : 1;
  const hasMonthlyBudget =
    typeof maxMonthlyPaymentBudget === "number" &&
    Number.isFinite(maxMonthlyPaymentBudget) &&
    maxMonthlyPaymentBudget > 0;
  const stressHasHighWarning =
    stressLoanAmount > 0 &&
    (includeRentOffset
      ? Boolean(
          stressPostGracePlus2?.pressureLevel === "high" ||
            stressPostGracePlus4?.pressureLevel === "high",
        )
      : hasMonthlyBudget &&
        Boolean(
          (stressPostGracePlus2 &&
            stressPostGracePlus2.monthlyPayment > maxMonthlyPaymentBudget) ||
            (stressPostGracePlus4 &&
              stressPostGracePlus4.monthlyPayment > maxMonthlyPaymentBudget),
        ));
  const isLtvCappedByPolicy = Boolean(
    hasOfficialSalesPolicy &&
      stressLoan &&
      typeof requestedLtvPercent === "number" &&
      requestedLtvPercent > stressLoan.maxLtvPercent,
  );

  const maxBarPayment = Math.max(
    1,
    stressPromoPayment,
    stressLoan?.postHtlsGraceMonthlyPayment ?? 0,
    stressPostGraceBase?.monthlyPayment ?? 0,
    stressPostGracePlus2?.monthlyPayment ?? 0,
    stressPostGracePlus4?.monthlyPayment ?? 0,
    ...(includeRentOffset ? [netMonthlyRent] : []),
  );

  const stressRentOffsetWarning =
    stressLoanAmount > 0 &&
    stressPostGracePlus2 &&
    stressPostGracePlus2.monthlyOutOfPocket > 0
      ? stressPostGracePlus2.pressureLevel === "high"
        ? `Áp lực bù tiền cao: khi lãi suất lên ${stressPostGracePlus2.interestRate.toFixed(1)}%/năm, anh/chị cần bù thêm ${formatVND(Math.round(stressPostGracePlus2.monthlyOutOfPocket))}/tháng sau tiền thuê.`
        : `Sau hết ân hạn, nếu lãi suất tăng +2%, dòng tiền cần bù khoảng ${formatVND(Math.round(stressPostGracePlus2.monthlyOutOfPocket))}/tháng.`
      : "";

  const stressWarningMessage = includeRentOffset
    ? stressRentOffsetWarning
    : stressLoanAmount > 0 &&
        stressPostGracePlus2 &&
        stressPostGracePlus2.monthlyPayment > 0
      ? `Khi lãi suất lên ${stressPostGracePlus2.interestRate.toFixed(1)}%/năm, nghĩa vụ trả ngân hàng tăng lên ${formatVND(Math.round(stressPostGracePlus2.monthlyPayment))}/tháng (tăng thêm ${formatVND(Math.round(Math.max(0, stressPostGracePlus2.monthlyPayment - stressPromoPayment)))}/tháng so với kỳ ưu đãi).`
      : "";

  const shareBarNode =
    sharePath && shareSummaryText ? (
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
          buildPayload: () =>
            buildSummaryCardPayload(
              mode,
              includeRentOffset,
              propertyPrice,
              netMonthlyRent,
              comparison,
              resolvedActiveScheme,
              stressLoan,
              policyVersionCode,
              floatingInterestRate,
              stressWarningMessage,
              projectName,
              unitLabel,
            ),
        }}
        share={{
          label: "Chia sẻ",
          title: projectName
            ? `Kịch bản tài chính · ${projectName}`
            : "Kịch bản dòng tiền dự án",
          path: sharePath,
          buildSummaryText:
            typeof shareSummaryText === "function"
              ? shareSummaryText
              : (absoluteUrl) => `${shareSummaryText}\n${absoluteUrl}`,
          copyLinkToast: "Đã sao chép liên kết kịch bản.",
          copySummaryToast: "Đã sao chép tóm tắt kịch bản kèm liên kết.",
        }}
      />
    ) : null;

  if (mode === "stress") {
    const stageBars = buildStressStageBars(stressLoan, netMonthlyRent);

    return (
      <div className="min-w-0 space-y-8 lg:col-span-7">
        <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 md:p-8 dark:bg-tlc-canvas">
          <div className="flex flex-col gap-3 border-b border-tlc-border pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <p className="font-sans text-xs font-medium text-tlc-pine">
                Stress-test bước nhảy dòng tiền
              </p>
              <h3 className="mt-1 font-heading text-2xl font-medium leading-tight text-tlc-ink">
                Trước &amp; Sau khi hết ân hạn {stressGraceMonths} tháng
              </h3>
              {isLtvCappedByPolicy && stressLoan && (
                <p className="mt-1.5 text-xs text-tlc-bronze">
                  CSBH giới hạn vay tối đa {stressLoan.maxLtvPercent}% (đã tự
                  động áp trần).
                </p>
              )}
            </div>
            <div className="shrink-0 text-left sm:text-right">
              <span className="block font-sans text-xs text-tlc-muted">
                Bước nhảy ở tháng {stressJumpMonth}
              </span>
              <span className="metric-value mt-0.5 inline-block font-mono text-xl font-semibold text-tlc-ink sm:text-2xl">
                +{formatVND(Math.round(stressPaymentJumpAmount))}
                <span className="font-sans text-xs font-normal text-tlc-muted">
                  /tháng
                </span>
              </span>
            </div>
          </div>

          {!stressLoan ? (
            <p className="mt-6 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 text-xs leading-relaxed text-tlc-muted">
              Dự án hiện chưa cấu hình phương án vay ngân hàng để chạy
              stress-test.
            </p>
          ) : (
            <>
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
                    stressHasHighWarning
                      ? "border-tlc-risk-border bg-tlc-risk-bg"
                      : "border-tlc-warn-border bg-tlc-warn-bg",
                  )}
                >
                  <AlertTriangle
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0",
                      stressHasHighWarning ? "text-tlc-risk" : "text-tlc-warn",
                    )}
                    aria-hidden="true"
                  />
                  <p>{stressWarningMessage}</p>
                </div>
              )}

              <p className="mt-4 text-xs text-tlc-muted">
                Ước tính theo niên kim cố định; nếu vay gốc đều giảm dần, tháng
                đầu sau ân hạn thường cao hơn ~15%–25%.
              </p>
            </>
          )}

          {shareBarNode}
        </div>

        <RiskNotesCard notes={resolvedRiskNotes} />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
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
                    {loanEvaluationMode === "FULL_TERM"
                      ? "PV · vay hết kỳ"
                      : "PV · tất toán HTLS"}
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
              {schemes.map((scheme) => (
                <SchemeComparisonRow
                  key={scheme.schemeCode}
                  scheme={scheme}
                  comparison={comparison}
                  isSelected={
                    resolvedActiveScheme?.schemeCode === scheme.schemeCode
                  }
                  onSelectSchemeCode={onSelectSchemeCode}
                />
              ))}
            </tbody>
          </table>
        </DataTableShell>
        <p className="mt-3 text-xs text-tlc-muted">
          LS quy đổi chiết khấu: sinh lời vốn cao hơn mức này sẽ lợi hơn gói
          mốc.
        </p>
      </div>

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
            <SelectedSchemeSidebar
              activeScheme={resolvedActiveScheme}
              leadContext={leadContext}
              interestData={interestData}
              scenarioSummary={scenarioSummary}
              unitDescriptor={unitDescriptor}
              unitLabel={unitLabel}
              onSwitchMode={onSwitchMode}
              shareBarNode={shareBarNode}
            />
          )}

          <RiskNotesCard notes={resolvedRiskNotes} />
        </div>
      </div>
    </div>
  );
}
