"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Landmark,
  ShieldAlert,
} from "lucide-react";

import { DataTableShell } from "@/components/ui/data-table-shell";
import { MetaList, MetricRow } from "@/components/ui/layout-primitives";
import {
  evaluatePaymentScheme,
  type EvaluatedPaymentScheme,
} from "@/features/investment/policy-engine";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import { FinancialLabPolicyScheduleCard } from "@/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard";
import { QuoteExportActions } from "@/features/quotes/components/QuoteExportActions";
import type { PublicQuoteSnapshot } from "@/features/quotes/schemas";
import { formatCompactVnd, formatViDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type PolicyViewMode = "frozen" | "latest";

export interface PublicQuoteViewProps {
  quote: PublicQuoteSnapshot;
  latestActivePolicy: ProjectSalesPolicyVersion | null;
  hasNewerActivePolicy: boolean;
}

function formatSignedDelta(delta: number): string {
  if (Math.abs(delta) < 1) return "Không đổi";
  return `${delta > 0 ? "+" : ""}${formatCompactVnd(delta)}`;
}

function getPressureLabel(level: "positive" | "moderate" | "high"): string {
  if (level === "positive") return "Dễ chịu";
  if (level === "moderate") return "Cân đối";
  return "Áp lực cao";
}

function getOwnerOccupierPressureLabel(
  level: "positive" | "moderate" | "high",
): string {
  if (level === "positive") return "Cơ sở";
  if (level === "moderate") return "Thận trọng +2%";
  return "Sốc lãi +4%";
}

function getPressureToneClass(level: "positive" | "moderate" | "high"): string {
  if (level === "positive") return "text-tlc-safe";
  if (level === "moderate") return "text-tlc-warn";
  return "text-tlc-risk";
}

export function PublicQuoteView({
  quote,
  latestActivePolicy,
  hasNewerActivePolicy,
}: PublicQuoteViewProps) {
  const canPreviewLatest = Boolean(
    hasNewerActivePolicy &&
      latestActivePolicy &&
      latestActivePolicy.schemes.length > 0,
  );
  const [viewMode, setViewMode] = useState<PolicyViewMode>("frozen");

  const previewComputed: EvaluatedPaymentScheme | null = useMemo(() => {
    if (!canPreviewLatest || !latestActivePolicy) return null;
    const matchedScheme =
      latestActivePolicy.schemes.find(
        (scheme) => scheme.code === quote.selectedSchemeCode,
      ) ?? latestActivePolicy.schemes[0];
    if (!matchedScheme) return null;

    return evaluatePaymentScheme({
      scheme: matchedScheme,
      listedPriceWithVat: quote.listedPriceWithVat,
      priceBeforeVatOverride: quote.priceBeforeVatOverride,
      unitType: quote.unitType,
      selectedLtvPercent: quote.selectedLtvPercent,
      opportunityRatePercent: quote.opportunityRatePercent,
      loanEvaluationMode: quote.loanEvaluationMode,
      referenceDate: quote.referenceDate,
    });
  }, [canPreviewLatest, latestActivePolicy, quote]);

  const isPreviewingLatest =
    viewMode === "latest" && canPreviewLatest && previewComputed !== null;
  const activeComputed: EvaluatedPaymentScheme = isPreviewingLatest
    ? previewComputed
    : quote.computedSnapshot;
  const activePolicyVersionCode =
    isPreviewingLatest && latestActivePolicy
      ? latestActivePolicy.versionCode
      : quote.policyVersionCode;

  const { pricing, loan } = activeComputed;
  const priceDelta = isPreviewingLatest
    ? activeComputed.pricing.effectivePriceWithVat -
      quote.computedSnapshot.pricing.effectivePriceWithVat
    : 0;
  const equityDelta = isPreviewingLatest
    ? activeComputed.totalBuyerEquity - quote.computedSnapshot.totalBuyerEquity
    : 0;

  const metadataItems = [
    <span key="code" className="metric-value font-mono text-tlc-ink">
      {quote.shortCode.toUpperCase()}
    </span>,
    <span key="date">{formatViDate(quote.createdAt)}</span>,
    <span key="policy">CSBH {quote.policyVersionCode}</span>,
    quote.unitType ? <span key="type">{quote.unitType}</span> : null,
    quote.areaNetSqm ? (
      <span key="area" className="metric-value">
        {quote.areaNetSqm} m²
      </span>
    ) : null,
  ];

  const stressScenarios = loan
    ? [loan.postGraceBase, loan.postGracePlus2, loan.postGracePlus4]
    : [];
  const isAllHighOwnerLegacy =
    stressScenarios.length === 3 &&
    stressScenarios.every(
      (s) =>
        Math.abs(s.netMonthlyCashflow + s.monthlyPayment) <= 1 &&
        s.pressureLevel === "high",
    );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <header className="border-b border-tlc-border pb-6">
        <p className="hidden text-xs font-medium tracking-wide text-tlc-bronze sm:block">
          Phiếu tính giá tạm tính
        </p>
        <h1 className="mt-1 font-heading text-3xl font-medium leading-tight tracking-tight text-tlc-ink sm:text-4xl">
          Căn {quote.unitCode}
        </h1>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-tlc-body sm:text-base">
          <Building2
            className="h-4 w-4 shrink-0 text-tlc-pine"
            aria-hidden="true"
          />
          <span className="truncate">{quote.projectName}</span>
        </p>

        <MetaList
          items={metadataItems}
          showDotFrom="sm"
          className="mt-3 text-xs text-tlc-muted sm:text-sm"
        />

        {quote.customerName ? (
          <p className="mt-3 text-sm text-tlc-ink">
            <span className="text-tlc-muted">Kính gửi: </span>
            <span className="font-medium">{quote.customerName}</span>
          </p>
        ) : null}
      </header>

      {/* Newer Active Policy Banner */}
      {canPreviewLatest && latestActivePolicy && previewComputed ? (
        <section
          aria-label="Thông báo chính sách bán hàng mới"
          className="mt-6 rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-tlc-bronze"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-tlc-bronze sm:text-sm">
                Phiếu gốc lập theo CSBH{" "}
                <strong className="font-semibold">
                  {quote.policyVersionCode}
                </strong>
                . Chủ đầu tư đã cập nhật CSBH{" "}
                <strong className="font-semibold">
                  {latestActivePolicy.versionCode}
                </strong>
                .
              </p>
            </div>

            <div
              role="group"
              aria-label="Chế độ xem chính sách"
              className="grid w-full shrink-0 grid-cols-1 gap-1 rounded-[4px] border border-tlc-bronze-border bg-tlc-surface p-0.5 sm:inline-flex sm:w-fit sm:grid-cols-none"
            >
              <button
                type="button"
                aria-pressed={viewMode === "frozen"}
                onClick={() => setViewMode("frozen")}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  viewMode === "frozen"
                    ? "bg-tlc-pine text-tlc-pine-on"
                    : "text-tlc-body hover:text-tlc-ink",
                )}
              >
                Phiếu gốc đã lập
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "latest"}
                onClick={() => setViewMode("latest")}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded-[4px] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  viewMode === "latest"
                    ? "bg-tlc-pine text-tlc-pine-on"
                    : "text-tlc-body hover:text-tlc-ink",
                )}
              >
                Xem thử theo CSBH mới nhất
              </button>
            </div>
          </div>

          {isPreviewingLatest ? (
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-tlc-bronze-border pt-3 sm:grid-cols-2">
              <MetricRow
                label="Chênh lệch giá thực trả"
                value={formatSignedDelta(priceDelta)}
                labelClassName="text-xs text-tlc-bronze"
                valueClassName="text-xs text-tlc-ink"
              />
              <MetricRow
                label="Chênh lệch vốn tự có"
                value={formatSignedDelta(equityDelta)}
                labelClassName="text-xs text-tlc-bronze"
                valueClassName="text-xs text-tlc-ink"
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Section 1: Pricing Breakdown & Core KPIs */}
      <section className="mt-8 space-y-5" aria-labelledby="quote-pricing-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="quote-pricing-title"
            className="font-heading text-xl font-medium text-tlc-ink sm:text-2xl"
          >
            Bóc tách giá & chỉ số cốt lõi
          </h2>
          <span className="text-xs text-tlc-muted">
            {activeComputed.schemeName}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4">
            <p className="text-xs text-tlc-muted">Giá thực trả HĐMB</p>
            <p className="metric-value mt-1.5 max-w-full truncate font-mono text-lg font-semibold text-tlc-ink sm:text-xl">
              {formatCompactVnd(pricing.effectivePriceWithVat)}
            </p>
          </div>
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4">
            <p className="text-xs text-tlc-muted">Tổng vốn tự có</p>
            <p className="metric-value mt-1.5 max-w-full truncate font-mono text-lg font-semibold text-tlc-ink sm:text-xl">
              {formatCompactVnd(activeComputed.totalBuyerEquity)}
            </p>
          </div>
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4">
            <p className="text-xs text-tlc-muted">
              {pricing.kpbtPercent}% KPBT
              {pricing.isKpbtEstimated ? " (tạm tính)" : ""}
            </p>
            <p className="metric-value mt-1.5 max-w-full truncate font-mono text-lg font-semibold text-tlc-ink sm:text-xl">
              {formatCompactVnd(pricing.kpbtAmount)}
            </p>
          </div>
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4">
            <p className="text-xs text-tlc-muted">
              Chi phí thực quy đổi (r={quote.opportunityRatePercent}%)
            </p>
            <p className="metric-value mt-1.5 max-w-full truncate font-mono text-lg font-semibold text-tlc-ink sm:text-xl">
              {formatCompactVnd(activeComputed.pvCost)}
            </p>
          </div>
        </div>

        <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 sm:p-6">
          <div className="divide-y divide-tlc-border">
            <MetricRow
              label="Giá niêm yết gồm VAT"
              value={formatCompactVnd(pricing.listedPriceWithVat)}
              className="py-2.5"
            />
            <MetricRow
              label={`Giá trước VAT (${pricing.isKpbtEstimated ? "tạm tính" : "chính xác"})`}
              value={formatCompactVnd(pricing.listedPriceBeforeVat)}
              className="py-2.5"
            />
            {pricing.discounts.map((discount) => (
              <MetricRow
                key={`${discount.order}-${discount.label}`}
                label={discount.label}
                value={`-${formatCompactVnd(discount.amountWithVat)}`}
                className="py-2.5"
                valueClassName="text-tlc-safe"
              />
            ))}
            <MetricRow
              label="Giá thực trả HĐMB"
              value={formatCompactVnd(pricing.effectivePriceWithVat)}
              className="py-2.5"
              labelClassName="font-medium text-tlc-ink"
              valueClassName="text-tlc-ink"
            />
            <MetricRow
              label={`${pricing.kpbtPercent}% KPBT`}
              value={formatCompactVnd(pricing.kpbtAmount)}
              className="py-2.5"
              valueClassName="text-tlc-ink"
            />
            <MetricRow
              label="Tổng thanh toán"
              value={formatCompactVnd(pricing.totalPayableWithKpbt)}
              className="pt-3"
              labelClassName="font-semibold text-tlc-ink"
              valueClassName="text-base text-tlc-ink"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Payment Schedule */}
      <section className="mt-8" aria-label="Lộ trình thanh toán">
        <FinancialLabPolicyScheduleCard
          scheme={activeComputed}
          policyVersionCode={activePolicyVersionCode}
        />
      </section>

      {/* Section 3: Loan & Post-Grace Stress Test */}
      {loan ? (
        <section className="mt-8 space-y-4" aria-labelledby="quote-loan-title">
          <div className="flex items-center gap-2">
            <Landmark
              className="h-4 w-4 shrink-0 text-tlc-pine"
              aria-hidden="true"
            />
            <h2
              id="quote-loan-title"
              className="font-heading text-xl font-medium text-tlc-ink sm:text-2xl"
            >
              Phương án vay & kiểm tra sau ân hạn
            </h2>
          </div>

          <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-x-8 gap-y-1 divide-y divide-tlc-border sm:grid-cols-2 sm:divide-y-0">
              <MetricRow
                label="Khoản vay dự kiến"
                value={formatCompactVnd(loan.totalLoanAmount)}
                className="py-2"
              />
              <MetricRow
                label="Tỷ lệ vay (LTV)"
                value={`${loan.selectedLtvPercent}%`}
                className="py-2"
              />
              <MetricRow
                label={`Trả hàng tháng trong HTLS (${loan.htlsMonths} tháng)`}
                value={`${formatCompactVnd(loan.promoMonthlyPayment)}/th`}
                className="py-2"
              />
              <MetricRow
                label="Bước nhảy sau ân hạn"
                value={`+${formatCompactVnd(loan.paymentJumpAmount)}/th`}
                className="py-2"
                valueClassName="text-tlc-warn"
              />
            </div>

            <DataTableShell
              stickyFirstColumn
              surface="elevated"
              className="mt-5 border-t border-tlc-border pt-4"
              scrollerClassName="overflow-x-auto"
            >
              <table className="w-full min-w-[460px] border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-tlc-border text-tlc-muted">
                    <th className="py-2 pr-3 text-left font-medium">
                      Kịch bản lãi suất
                    </th>
                    <th className="whitespace-nowrap px-2.5 py-2 text-right font-medium">
                      Lãi suất
                    </th>
                    <th className="whitespace-nowrap px-2.5 py-2 text-right font-medium">
                      Trả hàng tháng
                    </th>
                    <th className="whitespace-nowrap py-2 pl-2.5 text-right font-medium">
                      Đánh giá
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tlc-border text-tlc-ink">
                  {stressScenarios.map((scenario) => {
                    const isRentalMode =
                      Math.abs(
                        scenario.netMonthlyCashflow + scenario.monthlyPayment,
                      ) > 1;
                    const displayLevel: "positive" | "moderate" | "high" =
                      !isRentalMode && isAllHighOwnerLegacy
                        ? scenario.key === "base"
                          ? "positive"
                          : scenario.key === "plus2"
                            ? "moderate"
                            : "high"
                        : scenario.pressureLevel;
                    return (
                      <tr key={scenario.key}>
                        <td className="py-2.5 pr-3 font-medium">
                          {scenario.label}
                        </td>
                        <td className="metric-value whitespace-nowrap px-2.5 py-2.5 text-right font-mono text-tlc-body">
                          {scenario.interestRate.toFixed(1)}%/năm
                        </td>
                        <td className="metric-value whitespace-nowrap px-2.5 py-2.5 text-right font-mono font-semibold text-tlc-ink">
                          {formatCompactVnd(scenario.monthlyPayment)}/th
                        </td>
                        <td
                          className={cn(
                            "whitespace-nowrap py-2.5 pl-2.5 text-right text-xs font-medium",
                            getPressureToneClass(displayLevel),
                          )}
                        >
                          {isRentalMode
                            ? getPressureLabel(displayLevel)
                            : getOwnerOccupierPressureLabel(displayLevel)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </DataTableShell>
            <p className="mt-3 text-xs text-tlc-muted">
              Ước tính theo niên kim cố định; nếu vay gốc đều giảm dần, tháng
              đầu sau ân hạn thường cao hơn ~15%–25%.
            </p>
          </div>
        </section>
      ) : null}

      {/* Section 4: Advisor Note, Export Actions & Disclaimer */}
      <section className="mt-8 space-y-4" aria-label="Ghi chú và xuất phiếu">
        {quote.advisorNote ? (
          <div className="rounded-none border-l-2 border-tlc-pine bg-tlc-surface px-4 py-3 sm:px-5">
            <p className="text-xs font-medium text-tlc-muted">
              Ghi chú từ tư vấn viên
            </p>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-tlc-ink">
              {quote.advisorNote}
            </p>
          </div>
        ) : null}

        {isPreviewingLatest ? (
          <p className="rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-3.5 py-2.5 text-xs text-tlc-bronze">
            Bạn đang xem thử CSBH mới nhất. File PNG/PDF và liên kết chia sẻ bên
            dưới luôn xuất theo bản phiếu gốc đã cố định.
          </p>
        ) : null}

        <QuoteExportActions quote={quote} />

        <div className="flex flex-col gap-3 border-t border-tlc-border pt-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-2 text-xs leading-relaxed text-tlc-muted">
            <ShieldAlert
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <p>
              Số liệu trên là ước tính tham khảo tại thời điểm lập phiếu, chưa
              thay thế phụ lục giá và hợp đồng mua bán chính thức từ chủ đầu
              tư.
            </p>
          </div>
          <Link
            href={`/projects/${quote.projectSlug}`}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-tlc-pine transition-colors hover:text-tlc-pine-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
          >
            <span>Xem chi tiết dự án</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
