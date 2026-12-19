"use client";

import { AlertTriangle, Info } from "lucide-react";

import { ScenarioShareBar } from "@/components/ui/scenario-share-bar";
import {
  formatVND,
  type ProjectPaymentComparisonResult,
} from "@/features/investment/calculator";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const DEFAULT_RISK_NOTES = [
  "Phí trả nợ trước hạn thường từ 1%–3% dư nợ trong 3–5 năm đầu tùy ngân hàng.",
  "Lãi suất thả nổi thực tế phụ thuộc biên độ điều chỉnh sau kỳ ưu đãi.",
  "Dòng tiền cho thuê ròng cần dự phòng thời gian trống phòng và phí quản lý vận hành.",
] as const;

interface FinancialLabResultsPanelProps {
  result: ProjectPaymentComparisonResult;
  ltvPercent: number;
  floatingInterestRate: number;
  earlyDiscountPercent: number;
  riskNotes?: readonly string[];
  sharePath?: string;
  zaloText?: string | ((absoluteUrl: string) => string);
}

/** Stress-test bars, 3-option comparison table, installment schedule, and risk notes. */
export function FinancialLabResultsPanel({
  result,
  ltvPercent,
  floatingInterestRate,
  earlyDiscountPercent,
  riskNotes,
  sharePath,
  zaloText,
}: FinancialLabResultsPanelProps) {
  const maxBarPayment = Math.max(
    1,
    result.htlsLoan.promoMonthlyPayment,
    result.htlsLoan.postGraceBase.monthlyPayment,
    result.htlsLoan.postGracePlus2.monthlyPayment,
    result.htlsLoan.postGracePlus4.monthlyPayment,
    result.netMonthlyRent,
  );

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

  return (
    <div className="min-w-0 space-y-8 lg:col-span-7">
      <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 md:p-8 dark:bg-tlc-canvas">
        <div className="flex flex-col gap-3 border-b border-tlc-border pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <p className="font-sans text-xs font-medium text-tlc-pine">
              Stress-test bước nhảy dòng tiền
            </p>
            <h3 className="mt-1 font-heading text-2xl font-medium leading-tight text-tlc-ink">
              Trước &amp; Sau khi hết ân hạn {result.htlsLoan.gracePeriodMonths}{" "}
              tháng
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
                <p className="text-[11px] text-tlc-muted">
                  Dòng tiền ròng sau trừ tiền thuê ròng:{" "}
                  <strong
                    className={cn(
                      "metric-value font-mono",
                      stage.netCashflow >= 0 ? "text-tlc-safe" : "text-tlc-risk",
                    )}
                  >
                    {stage.netCashflow >= 0 ? "+" : ""}
                    {formatVND(Math.round(stage.netCashflow))}/tháng
                  </strong>
                </p>
              </div>
            );
          })}
        </div>

        {result.htlsLoan.warningMessage && (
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
            <p>{result.htlsLoan.warningMessage}</p>
          </div>
        )}

        {sharePath && zaloText && (
          <div className="mt-6 flex flex-col gap-2.5 border-t border-tlc-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-sans text-xs font-medium text-tlc-muted">
              Chia sẻ kịch bản qua Zalo
            </span>
            <ScenarioShareBar
              sharePath={sharePath}
              zaloText={zaloText}
              copyVariant="subtle"
              copyToastMessage="Đã copy link kịch bản tài chính để gửi Zalo."
              zaloToastMessage="Đã copy lời nhắn tóm tắt kèm link gửi Zalo."
            />
          </div>
        )}
      </div>

      <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 md:p-8 dark:bg-tlc-canvas">
        <p className="font-sans text-xs font-medium text-tlc-pine">
          Đối chiếu 3 phương án thanh toán
        </p>
        <h3 className="mt-1 font-heading text-2xl font-medium text-tlc-ink">
          Bảng so sánh cấu trúc vốn &amp; nghĩa vụ định kỳ
        </h3>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-tlc-border font-sans text-xs text-tlc-muted">
                <th className="py-3 pr-4 text-left font-semibold">Chỉ tiêu</th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                  Thanh toán sớm
                </th>
                <th className="whitespace-nowrap px-3 py-3 text-right font-semibold">
                  Theo tiến độ
                </th>
                <th className="whitespace-nowrap py-3 pl-3 text-right font-semibold text-tlc-pine">
                  Vay HTLS ({ltvPercent}%)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tlc-border text-tlc-ink">
              <tr>
                <td className="py-3.5 pr-4 text-left text-tlc-muted">
                  Tổng giá trị thanh toán
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-semibold tabular-nums">
                  {formatVND(Math.round(result.earlyPayment.effectivePrice))}
                  <span className="block font-sans text-[10px] font-normal text-tlc-safe">
                    Giảm {earlyDiscountPercent}% (
                    {formatCompactVnd(result.earlyPayment.discountAmount)})
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-semibold tabular-nums">
                  {formatVND(Math.round(result.propertyPrice))}
                </td>
                <td className="whitespace-nowrap py-3.5 pl-3 text-right font-mono font-semibold tabular-nums">
                  {formatVND(Math.round(result.propertyPrice))}
                </td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-left text-tlc-muted">
                  Vốn tự có đến khi nhận nhà
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-semibold tabular-nums">
                  {formatVND(Math.round(result.earlyPayment.capitalRequired))}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-semibold tabular-nums">
                  {formatVND(
                    Math.round(result.installment.capitalRequiredUntilHandover),
                  )}
                  <span className="block font-sans text-[10px] font-normal text-tlc-muted">
                    Rải {result.installment.milestones.length} đợt /{" "}
                    {result.installment.handoverMonthOffset} tháng
                  </span>
                </td>
                <td className="whitespace-nowrap py-3.5 pl-3 text-right font-mono font-semibold tabular-nums text-tlc-pine">
                  {formatVND(Math.round(result.htlsLoan.equityRequired))}
                </td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-left text-tlc-muted">
                  Trả ngân hàng trong HTLS
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono tabular-nums text-tlc-muted">
                  0 đ
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono tabular-nums text-tlc-muted">
                  0 đ
                </td>
                <td className="whitespace-nowrap py-3.5 pl-3 text-right font-mono font-semibold tabular-nums">
                  {formatVND(Math.round(result.htlsLoan.promoMonthlyPayment))}
                  <span className="font-sans text-[11px] font-normal text-tlc-muted">
                    /tháng
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-left text-tlc-muted">
                  Trả ngân hàng sau ân hạn ({floatingInterestRate}%)
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono tabular-nums text-tlc-muted">
                  0 đ
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono tabular-nums text-tlc-muted">
                  0 đ
                </td>
                <td className="whitespace-nowrap py-3.5 pl-3 text-right font-mono font-semibold tabular-nums">
                  {formatVND(
                    Math.round(result.htlsLoan.postGraceBase.monthlyPayment),
                  )}
                  <span className="font-sans text-[11px] font-normal text-tlc-muted">
                    /tháng
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-3.5 pr-4 text-left text-tlc-muted">
                  Dòng tiền ròng/tháng (sau thuê)
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-tlc-safe">
                  +{formatVND(Math.round(result.earlyPayment.netMonthlyCashflow))}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-tlc-safe">
                  +
                  {formatVND(
                    Math.round(
                      result.installment.netMonthlyCashflowAfterHandover,
                    ),
                  )}
                </td>
                <td
                  className={cn(
                    "whitespace-nowrap py-3.5 pl-3 text-right font-mono font-semibold tabular-nums",
                    result.htlsLoan.postGraceBase.netMonthlyCashflow >= 0
                      ? "text-tlc-safe"
                      : "text-tlc-risk",
                  )}
                >
                  {result.htlsLoan.postGraceBase.netMonthlyCashflow >= 0
                    ? "+"
                    : ""}
                  {formatVND(
                    Math.round(result.htlsLoan.postGraceBase.netMonthlyCashflow),
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 dark:bg-tlc-canvas">
          <h4 className="font-heading text-lg font-medium text-tlc-ink">
            Lộ trình xuất vốn theo tiến độ
          </h4>
          <ul className="mt-4 space-y-2.5 text-xs">
            {result.installment.milestones.map((item) => (
              <li
                key={`${item.label}-${item.monthOffset}-${item.percent}`}
                className="flex items-baseline justify-between gap-2 border-b border-tlc-border pb-2 last:border-none"
              >
                <div className="min-w-0">
                  <span className="font-medium text-tlc-ink">
                    {item.label}
                  </span>
                  <span className="ml-1.5 text-[11px] text-tlc-muted">
                    (Tháng {item.monthOffset} · {item.percent}%)
                  </span>
                </div>
                <span className="metric-value font-mono font-semibold text-tlc-ink">
                  {formatCompactVnd(item.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>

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
      </div>
    </div>
  );
}
