import type { PublicQuoteSnapshot } from "@/features/quotes/schemas";
import { EXPORT_BRAND, buildExportFileName } from "@/lib/export/brand-contract";
import { formatCompactVnd, formatViDate, slugifyVietnamese } from "@/lib/format";
import type {
  QuoteSummaryCardPayload,
  QuoteSummaryCardScheduleRow,
} from "@/lib/share/summary-card";

const COMPACT_ZERO = "—";

function formatMaybeCompactVnd(value: number): string {
  return value > 0 ? formatCompactVnd(value) : COMPACT_ZERO;
}

/**
 * Builds the 1080×1350 PNG summary card payload for a frozen quote snapshot.
 * Automatically switches from per-installment rows to yearly summary when schedule has > 6 rows.
 */
export function buildQuoteSummaryCardPayload(
  quote: PublicQuoteSnapshot,
): QuoteSummaryCardPayload {
  const { pricing, schedule, yearlySummary, loan, pvCost, totalBuyerEquity } =
    quote.computedSnapshot;

  const useYearly = schedule.length > 6;
  const scheduleRows: QuoteSummaryCardScheduleRow[] = useYearly
    ? yearlySummary.slice(0, 6).map((bucket) => ({
        label: bucket.label,
        timingLabel: `${bucket.totalPercent}% giá trị`,
        buyerLabel: formatMaybeCompactVnd(bucket.buyerAmount),
        bankLabel: formatMaybeCompactVnd(bucket.bankAmount),
        kpbtLabel: formatMaybeCompactVnd(bucket.kpbtAmount),
        totalLabel: formatCompactVnd(bucket.totalAmount),
      }))
    : schedule.slice(0, 6).map((row) => ({
        label: row.label,
        timingLabel: row.timingLabel,
        buyerLabel: formatMaybeCompactVnd(row.buyerAmount),
        bankLabel: formatMaybeCompactVnd(row.bankAmount),
        kpbtLabel: formatMaybeCompactVnd(row.kpbtAmount),
        totalLabel: formatCompactVnd(row.totalAmount),
      }));

  const unitParts = [
    `Mã căn: ${quote.unitCode}`,
    quote.unitType ?? "",
    quote.areaNetSqm ? `${quote.areaNetSqm} m²` : "",
  ].filter(Boolean);

  const discountSummary =
    pricing.totalDiscountWithVat > 0
      ? `Niêm yết ${formatCompactVnd(pricing.listedPriceWithVat)} · Giảm ${formatCompactVnd(pricing.totalDiscountWithVat)}`
      : `Giá niêm yết gồm VAT: ${formatCompactVnd(pricing.listedPriceWithVat)}`;

  const loanSummary = loan
    ? `Vay ${loan.selectedLtvPercent}% (${formatCompactVnd(loan.totalLoanAmount)}) · HTLS ${loan.htlsRate}% trong ${loan.htlsMonths} tháng · Sau ân hạn ~${formatCompactVnd(loan.postGraceBase.monthlyPayment)}/th`
    : undefined;

  const warningParts: string[] = [];
  if (pricing.isKpbtEstimated) {
    warningParts.push(
      "2% KPBT tạm tính theo giá trước VAT ước tính (chưa có giá tách thuế gốc từ CĐT).",
    );
  }
  if (quote.advisorNote?.trim()) {
    warningParts.push(quote.advisorNote.trim());
  }

  return {
    kind: "quote",
    title: quote.projectName,
    subtitle: `Phiếu tính giá cố định · CSBH ${quote.policyVersionCode}`,
    badge: `MÃ ${quote.shortCode.toUpperCase()}`,
    customerName: quote.customerName ?? undefined,
    unitMeta: unitParts.join(" · "),
    schemeName: quote.computedSnapshot.schemeName,
    effectivePriceLabel: formatCompactVnd(pricing.effectivePriceWithVat),
    discountSummary,
    equityLabel: formatCompactVnd(totalBuyerEquity),
    kpbtLabel: formatCompactVnd(pricing.kpbtAmount),
    isKpbtEstimated: pricing.isKpbtEstimated,
    pvCostLabel: formatCompactVnd(pvCost),
    loanSummary,
    scheduleMode: useYearly ? "yearly" : "installments",
    scheduleHeading: useYearly
      ? `Lộ trình vốn gom theo năm (${schedule.length} đợt)`
      : `Lộ trình thanh toán (${schedule.length} đợt)`,
    scheduleRows,
    warning: warningParts.length > 0 ? warningParts.join(" ") : undefined,
    footerNote: EXPORT_BRAND.footerLine,
    generatedAt: formatViDate(quote.createdAt),
  };
}

/**
 * Builds a concise share summary message for a public quote link (never contains internalNote).
 */
export function buildQuoteShareSummary(
  quote: PublicQuoteSnapshot,
  absoluteUrl: string,
): string {
  const { pricing, totalBuyerEquity, schemeName } = quote.computedSnapshot;
  const lines = [
    `Phiếu tính giá: ${quote.projectName} — Căn ${quote.unitCode}`,
    ...(quote.customerName ? [`Kính gửi: ${quote.customerName}`] : []),
    `Phương án: ${schemeName} (CSBH ${quote.policyVersionCode})`,
    `Giá thực trả HĐMB: ${formatCompactVnd(pricing.effectivePriceWithVat)}`,
    `Tổng vốn tự có (gồm KPBT): ${formatCompactVnd(totalBuyerEquity)}`,
    ...(pricing.isKpbtEstimated
      ? ["* Lưu ý: 2% KPBT đang tạm tính theo giá trước VAT ước tính."]
      : []),
    `Xem chi tiết & tải PDF: ${absoluteUrl}`,
  ];
  return lines.join("\n");
}

/** @deprecated Use `buildQuoteShareSummary` instead. Kept for backward compatibility. */
export const buildQuoteZaloMessage = buildQuoteShareSummary;

/**
 * Generates an ASCII-safe filename for exporting a quote sheet as PNG or PDF.
 */
export function buildQuoteFileName(
  quote: PublicQuoteSnapshot,
  ext: "png" | "pdf",
): string {
  const projectSlug = slugifyVietnamese(quote.projectSlug || quote.projectName) || "du-an";
  const unitSlug = slugifyVietnamese(quote.unitCode) || "can";
  return buildExportFileName("quote", `${projectSlug}-${unitSlug}-${quote.shortCode}`, ext);
}
