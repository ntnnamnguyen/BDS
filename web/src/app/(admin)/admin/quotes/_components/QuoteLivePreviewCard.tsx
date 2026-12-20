"use client";

import { AlertTriangle, CheckCircle2, ExternalLink, Lock } from "lucide-react";

import type { EvaluatedPaymentScheme } from "@/features/investment/policy-engine";
import { QuoteExportActions } from "@/features/quotes/components/QuoteExportActions";
import {
  toPublicQuoteSnapshot,
  type AdminQuoteSnapshot,
} from "@/features/quotes/schemas";
import { formatCompactVnd, formatViDate } from "@/lib/format";

interface QuoteLivePreviewCardProps {
  savedQuote: AdminQuoteSnapshot | null;
  preview: EvaluatedPaymentScheme | null;
  previewError: string | null;
  projectName: string;
  policyVersionCode: string;
  unitCode: string;
  customerName: string;
  opportunityRatePercent: number;
}

const fullVndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

function formatVnd(value: number): string {
  return fullVndFormatter.format(Math.round(Number.isFinite(value) ? value : 0));
}

function MetricRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-xs">
      <span className="min-w-0 text-slate-600">{label}</span>
      <span
        className={`shrink-0 whitespace-nowrap font-mono tabular-nums ${
          highlight
            ? "font-bold text-[#183930]"
            : "font-medium text-slate-900"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function SummaryContent({
  computed,
  opportunityRatePercent,
}: {
  computed: EvaluatedPaymentScheme;
  opportunityRatePercent: number;
}) {
  const { pricing, loan } = computed;
  const visibleRows = computed.schedule.slice(0, 6);
  const hiddenCount = Math.max(0, computed.schedule.length - visibleRows.length);

  return (
    <div className="space-y-4">
      {!computed.isEligible && computed.ineligibleReason ? (
        <div className="flex items-start gap-2 rounded-[4px] border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Không đủ điều kiện áp dụng phương án</p>
            <p className="mt-0.5">{computed.ineligibleReason}</p>
          </div>
        </div>
      ) : null}

      {!computed.isFeasible && computed.infeasibleReasons.length > 0 ? (
        <div className="flex items-start gap-2 rounded-[4px] border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <ul className="list-disc space-y-0.5 pl-4">
            {computed.infeasibleReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="divide-y divide-slate-100 rounded-[4px] border border-slate-200 bg-white px-3 py-2">
        <MetricRow
          label="Giá niêm yết (gồm VAT)"
          value={formatVnd(pricing.listedPriceWithVat)}
        />
        {pricing.discounts.map((discount) => (
          <MetricRow
            key={`${discount.order}-${discount.label}`}
            label={`Chiết khấu: ${discount.label}`}
            value={`-${formatVnd(discount.amountWithVat)}`}
          />
        ))}
        <MetricRow
          label="Giá thực trả HĐMB (gồm VAT)"
          value={formatVnd(pricing.effectivePriceWithVat)}
          highlight
        />
        <MetricRow
          label={`${pricing.kpbtPercent}% KPBT (${
            pricing.isKpbtEstimated ? "tạm tính" : "chính xác"
          })`}
          value={formatVnd(pricing.kpbtAmount)}
        />
        <MetricRow
          label="Tổng thanh toán (gồm KPBT)"
          value={formatVnd(pricing.totalPayableWithKpbt)}
          highlight
        />
        <MetricRow
          label="Tổng vốn tự có"
          value={formatVnd(computed.totalBuyerEquity)}
        />
        <MetricRow
          label={`Chi phí thực quy đổi PV (r=${opportunityRatePercent}%)`}
          value={formatVnd(computed.pvCost)}
          highlight
        />
      </div>

      {loan ? (
        <div className="rounded-[4px] border border-slate-200 bg-slate-50 p-3 text-xs">
          <p className="font-semibold text-slate-800">
            Khoản vay dự kiến ({loan.selectedLtvPercent}% LTV)
          </p>
          <div className="mt-1.5 divide-y divide-slate-200/70">
            <MetricRow
              label="Tổng dư nợ vay"
              value={formatCompactVnd(loan.totalLoanAmount)}
            />
            <MetricRow
              label="Trả góp trong HTLS"
              value={`${formatCompactVnd(loan.promoMonthlyPayment)}/th`}
            />
            <MetricRow
              label={`Sau ân hạn (${loan.postGraceBase.interestRate}%)`}
              value={`${formatCompactVnd(loan.postGraceBase.monthlyPayment)}/th`}
            />
          </div>
        </div>
      ) : null}

      <div className="rounded-[4px] border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
          Tiến độ thanh toán rút gọn ({computed.schedule.length} đợt)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[340px] text-left text-[11px]">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-1.5 font-medium">Đợt</th>
                <th className="px-2 py-1.5 font-medium">Mốc</th>
                <th className="px-2 py-1.5 text-right font-medium">KH trả</th>
                <th className="px-3 py-1.5 text-right font-medium">NH giải ngân</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.map((row) => (
                <tr key={`${row.order}-${row.label}`}>
                  <td className="px-3 py-1.5 text-slate-800">{row.label}</td>
                  <td className="px-2 py-1.5 text-slate-500">{row.timingLabel}</td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums text-slate-900">
                    {formatCompactVnd(row.buyerAmount + row.kpbtAmount)}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-slate-600">
                    {row.bankAmount > 0 ? formatCompactVnd(row.bankAmount) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {hiddenCount > 0 ? (
          <div className="border-t border-slate-100 px-3 py-1.5 text-[11px] text-slate-500">
            Còn {hiddenCount} đợt tiếp theo hiển thị đầy đủ trên phiếu /q/[code] và PDF.
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function QuoteLivePreviewCard({
  savedQuote,
  preview,
  previewError,
  projectName,
  policyVersionCode,
  unitCode,
  customerName,
  opportunityRatePercent,
}: QuoteLivePreviewCardProps) {
  if (savedQuote) {
    const publicQuote = toPublicQuoteSnapshot(savedQuote);
    return (
      <div className="space-y-4 rounded-[4px] border border-[#C5D8CF] bg-[#F7FAF8] p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#183930]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Phiếu tính giá đã lưu</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-slate-900">
              {savedQuote.projectName} · Căn {savedQuote.unitCode}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Mã phiếu:{" "}
              <span className="font-mono font-semibold text-slate-900">
                /q/{savedQuote.shortCode}
              </span>{" "}
              · CSBH {savedQuote.policyVersionCode} · Lập ngày{" "}
              {formatViDate(savedQuote.createdAt)}
            </p>
          </div>
          {savedQuote.status === "ACTIVE" ? (
            <a
              href={`/q/${savedQuote.shortCode}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#C5D8CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#183930] hover:bg-[#EDF3F0]"
            >
              <span>Mở /q/{savedQuote.shortCode}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="rounded-[4px] border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
              Đã thu hồi
            </span>
          )}
        </div>

        <QuoteExportActions quote={publicQuote} />

        {savedQuote.internalNote ? (
          <div className="rounded-[4px] border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-semibold">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Ghi chú nội bộ — không gửi khách</span>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-amber-900">
              {savedQuote.internalNote}
            </p>
          </div>
        ) : null}

        <SummaryContent
          computed={savedQuote.computedSnapshot}
          opportunityRatePercent={savedQuote.opportunityRatePercent}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-[4px] border border-slate-200 bg-slate-50 p-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Xem trước trực tiếp (Live Preview)
        </p>
        <h3 className="mt-1 text-sm font-semibold text-slate-900">
          {projectName || "Chưa chọn dự án"}
          {unitCode ? ` · Căn ${unitCode}` : ""}
        </h3>
        <p className="mt-0.5 text-xs text-slate-600">
          CSBH {policyVersionCode || "—"}
          {customerName ? ` · Kính gửi: ${customerName}` : ""}
        </p>
      </div>

      {previewError ? (
        <div className="rounded-[4px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {previewError}
        </div>
      ) : preview ? (
        <SummaryContent
          computed={preview}
          opportunityRatePercent={opportunityRatePercent}
        />
      ) : (
        <div className="rounded-[4px] border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
          Chọn dự án, phương án thanh toán và nhập giá niêm yết &gt; 0 để xem
          trước dòng tiền.
        </div>
      )}
    </div>
  );
}
