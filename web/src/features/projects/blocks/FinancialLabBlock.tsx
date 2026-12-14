"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Calculator, CheckCircle2, Info } from "lucide-react";

import {
  calculateProjectPaymentComparison,
  formatVND,
  type ProjectPaymentOptionKey,
} from "@/features/investment/calculator";
import {
  PrivateContactFormClient,
  type LeadInterestPrimitive,
} from "@/features/leads/components/PrivateContactFormClient";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type { FinancialLabBlockData } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface FinancialLabBlockProps {
  data: FinancialLabBlockData;
  units?: readonly FloorPlanSelectableUnit[];
  initialUnitId?: string;
  leadContext?: ProjectBlockLeadContext;
}

const PAYMENT_OPTION_LABELS: Record<ProjectPaymentOptionKey, string> = {
  htls_loan: "Vay ngân hàng có HTLS",
  installment: "Thanh toán theo tiến độ",
  early_payment: "Thanh toán sớm (chiết khấu)",
};

function formatCompactBillion(value: number): string {
  if (value <= 0) return "0 đ";
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2).replace(/\.?0+$/, "")} tỷ`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")} triệu`;
  }
  return formatVND(value);
}

export function FinancialLabBlock({
  data,
  units = [],
  initialUnitId,
  leadContext,
}: FinancialLabBlockProps) {
  const initialUnit =
    (initialUnitId ? units.find((u) => u.id === initialUnitId) : undefined) ??
    null;

  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    initialUnit?.id ?? "",
  );
  const [propertyPrice, setPropertyPrice] = useState<number>(
    initialUnit?.estimatedPrice ?? data.defaultPropertyPrice,
  );
  const [monthlyRent, setMonthlyRent] = useState<number>(
    initialUnit?.estimatedRentMonthly ?? data.defaultMonthlyRent,
  );
  const [opexPercent, setOpexPercent] = useState<number>(10);
  const [ltvPercent, setLtvPercent] = useState<number>(
    data.paymentOptions.maxLtvPercent,
  );
  const [gracePeriodMonths, setGracePeriodMonths] = useState<number>(
    data.paymentOptions.gracePeriodMonths,
  );
  const [floatingInterestRate, setFloatingInterestRate] = useState<number>(
    data.paymentOptions.floatingInterestRate,
  );
  const [loanTermYears, setLoanTermYears] = useState<number>(
    data.paymentOptions.loanTermYears,
  );
  const [earlyDiscountPercent, setEarlyDiscountPercent] = useState<number>(
    data.paymentOptions.earlyDiscountPercent,
  );
  const [selectedPaymentOption, setSelectedPaymentOption] =
    useState<ProjectPaymentOptionKey>("htls_loan");

  const activeUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? null,
    [units, selectedUnitId],
  );

  const handleUnitChange = (nextUnitId: string) => {
    setSelectedUnitId(nextUnitId);
    if (!nextUnitId) {
      setPropertyPrice(data.defaultPropertyPrice);
      setMonthlyRent(data.defaultMonthlyRent);
      return;
    }
    const found = units.find((u) => u.id === nextUnitId);
    if (found) {
      if (typeof found.estimatedPrice === "number") {
        setPropertyPrice(found.estimatedPrice);
      } else {
        setPropertyPrice(data.defaultPropertyPrice);
      }
      if (typeof found.estimatedRentMonthly === "number") {
        setMonthlyRent(found.estimatedRentMonthly);
      } else {
        setMonthlyRent(data.defaultMonthlyRent);
      }
    }
  };

  const result = useMemo(
    () =>
      calculateProjectPaymentComparison({
        propertyPrice,
        monthlyRent,
        opexPercent,
        earlyDiscountPercent,
        gracePeriodMonths,
        ltvPercent,
        promoInterestRate: data.paymentOptions.promoInterestRate,
        floatingInterestRate,
        loanTermYears,
        installmentMilestones: data.paymentOptions.installmentMilestones,
      }),
    [
      propertyPrice,
      monthlyRent,
      opexPercent,
      earlyDiscountPercent,
      gracePeriodMonths,
      ltvPercent,
      data.paymentOptions.promoInterestRate,
      data.paymentOptions.installmentMilestones,
      floatingInterestRate,
      loanTermYears,
    ],
  );

  const maxBarPayment = Math.max(
    1,
    result.htlsLoan.promoMonthlyPayment,
    result.htlsLoan.postGraceBase.monthlyPayment,
    result.htlsLoan.postGracePlus2.monthlyPayment,
    result.htlsLoan.postGracePlus4.monthlyPayment,
    result.netMonthlyRent,
  );

  const interestData: Record<string, LeadInterestPrimitive> = {
    kind: "project_unit_financial_scenario",
    projectId: leadContext?.projectId ?? null,
    zoneName: activeUnit?.zoneName ?? null,
    towerName: activeUnit?.towerName ?? null,
    unitCode: activeUnit?.unitCode ?? null,
    unitTitle: activeUnit?.unitTitle ?? null,
    areaNet: activeUnit?.areaNet ?? null,
    selectedPaymentOption: PAYMENT_OPTION_LABELS[selectedPaymentOption],
    estimatedPrice: Math.round(propertyPrice),
    equity: Math.round(result.htlsLoan.equityRequired),
    floatingInterestRate,
    postGraceMonthlyPayment: Math.round(
      result.htlsLoan.postGraceBase.monthlyPayment,
    ),
    stressMonthlyPaymentPlus2: Math.round(
      result.htlsLoan.postGracePlus2.monthlyPayment,
    ),
  };

  const unitDescriptor = activeUnit
    ? `${activeUnit.towerShortCode || activeUnit.towerName} · ${activeUnit.unitCode || activeUnit.unitTitle} (${activeUnit.areaNet})`
    : "Giả định tiêu chuẩn dự án";

  const scenarioSummary = `${unitDescriptor} · Phương án: ${PAYMENT_OPTION_LABELS[selectedPaymentOption]} · Giá ${formatVND(propertyPrice)} · Vốn tự có vay HTLS ${formatVND(result.htlsLoan.equityRequired)} · Trả sau ân hạn ${formatVND(Math.round(result.htlsLoan.postGraceBase.monthlyPayment))}/tháng`;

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

  const fieldLabelClass =
    "block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted";
  const numberInputClass =
    "mt-1.5 w-full border border-tlc-border bg-tlc-elevated px-3 py-2 font-sans text-sm text-tlc-ink focus:border-tlc-pine focus:outline-none";

  return (
    <section
      aria-labelledby="financial-lab-heading"
      className="border-t border-tlc-border bg-tlc-surface py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        {/* Header */}
        <div className="max-w-3xl space-y-3">
          {data.tagline && (
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-tlc-pine">
              {data.tagline}
            </p>
          )}
          <h2
            id="financial-lab-heading"
            className="font-serif text-3xl font-light text-tlc-ink md:text-5xl"
          >
            {data.heading}
          </h2>
          <p className="font-sans text-sm leading-relaxed text-tlc-muted">
            {data.description}
          </p>
        </div>

        {/* Unit selector & interactive controls */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-6 border border-tlc-border bg-tlc-elevated p-6 md:p-8 lg:col-span-5">
            <div className="flex items-center gap-2 border-b border-tlc-border pb-4">
              <Calculator className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
              <h3 className="font-serif text-xl text-tlc-ink">
                Tham số bài toán dòng tiền
              </h3>
            </div>

            {units.length > 0 && (
              <div>
                <label htmlFor="flab-unit-select" className={fieldLabelClass}>
                  Chọn căn / loại hình từ Mặt bằng
                </label>
                <select
                  id="flab-unit-select"
                  value={selectedUnitId}
                  onChange={(e) => handleUnitChange(e.target.value)}
                  className={numberInputClass}
                >
                  <option value="">
                    Giả định mặc định dự án ({formatCompactBillion(data.defaultPropertyPrice)})
                  </option>
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.towerShortCode || unit.towerName} ·{" "}
                      {unit.unitCode ? `${unit.unitCode} · ` : ""}
                      {unit.unitTitle} ({unit.areaNet})
                      {typeof unit.estimatedPrice === "number"
                        ? ` — ${formatCompactBillion(unit.estimatedPrice)}`
                        : ""}
                    </option>
                  ))}
                </select>
                {activeUnit && (
                  <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-tlc-muted">
                    <span className="border border-tlc-border bg-tlc-surface px-2.5 py-1">
                      {activeUnit.zoneName} · {activeUnit.towerName}
                    </span>
                    <span className="border border-tlc-border bg-tlc-surface px-2.5 py-1">
                      DT thông thủy: {activeUnit.areaNet}
                    </span>
                    {typeof activeUnit.pricePerSqm === "number" && (
                      <span className="border border-tlc-border bg-tlc-surface px-2.5 py-1">
                        Đơn giá tham khảo: {formatVND(activeUnit.pricePerSqm)}/m²
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="flab-price" className={fieldLabelClass}>
                  Giá trị căn ước tính (VNĐ)
                </label>
                <input
                  id="flab-price"
                  type="number"
                  min={0}
                  step={100_000_000}
                  value={propertyPrice}
                  onChange={(e) =>
                    setPropertyPrice(Math.max(0, Number(e.target.value) || 0))
                  }
                  className={numberInputClass}
                />
                <p className="mt-1 text-[11px] text-tlc-muted">
                  {formatVND(propertyPrice)}
                </p>
              </div>
              <div>
                <label htmlFor="flab-rent" className={fieldLabelClass}>
                  Giá thuê dự kiến / tháng (VNĐ)
                </label>
                <input
                  id="flab-rent"
                  type="number"
                  min={0}
                  step={1_000_000}
                  value={monthlyRent}
                  onChange={(e) =>
                    setMonthlyRent(Math.max(0, Number(e.target.value) || 0))
                  }
                  className={numberInputClass}
                />
                <p className="mt-1 text-[11px] text-tlc-muted">
                  Thuê ròng sau {opexPercent}% vận hành:{" "}
                  {formatVND(Math.round(result.netMonthlyRent))}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="flab-ltv" className={fieldLabelClass}>
                  Tỷ lệ vay HTLS ({ltvPercent}%)
                </label>
                <input
                  id="flab-ltv"
                  type="range"
                  min={0}
                  max={data.paymentOptions.maxLtvPercent}
                  step={5}
                  value={ltvPercent}
                  onChange={(e) => setLtvPercent(Number(e.target.value) || 0)}
                  className="mt-2.5 w-full accent-tlc-pine"
                />
                <p className="mt-1 text-[11px] text-tlc-muted">
                  Khoản vay: {formatVND(Math.round(result.htlsLoan.loanAmount))}
                </p>
              </div>
              <div>
                <label htmlFor="flab-grace" className={fieldLabelClass}>
                  Thời gian ân hạn & HTLS (tháng)
                </label>
                <input
                  id="flab-grace"
                  type="number"
                  min={0}
                  max={60}
                  step={6}
                  value={gracePeriodMonths}
                  onChange={(e) =>
                    setGracePeriodMonths(Math.max(0, Number(e.target.value) || 0))
                  }
                  className={numberInputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="flab-float" className={fieldLabelClass}>
                  LS thả nổi (%/năm)
                </label>
                <input
                  id="flab-float"
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={floatingInterestRate}
                  onChange={(e) =>
                    setFloatingInterestRate(
                      Math.max(0, Number(e.target.value) || 0),
                    )
                  }
                  className={numberInputClass}
                />
              </div>
              <div>
                <label htmlFor="flab-term" className={fieldLabelClass}>
                  Kỳ hạn vay (năm)
                </label>
                <input
                  id="flab-term"
                  type="number"
                  min={1}
                  max={35}
                  value={loanTermYears}
                  onChange={(e) =>
                    setLoanTermYears(Math.max(1, Number(e.target.value) || 1))
                  }
                  className={numberInputClass}
                />
              </div>
              <div>
                <label htmlFor="flab-discount" className={fieldLabelClass}>
                  CK TT sớm (%)
                </label>
                <input
                  id="flab-discount"
                  type="number"
                  min={0}
                  max={40}
                  step={0.5}
                  value={earlyDiscountPercent}
                  onChange={(e) =>
                    setEarlyDiscountPercent(
                      Math.max(0, Number(e.target.value) || 0),
                    )
                  }
                  className={numberInputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="flab-opex" className={fieldLabelClass}>
                Dự phòng phí quản lý / trống phòng ({opexPercent}%)
              </label>
              <input
                id="flab-opex"
                type="range"
                min={0}
                max={30}
                step={2}
                value={opexPercent}
                onChange={(e) => setOpexPercent(Number(e.target.value) || 0)}
                className="mt-2 w-full accent-tlc-pine"
              />
            </div>

            <div className="border-t border-tlc-border pt-4">
              <p className={fieldLabelClass}>Phương án muốn thẩm định sâu</p>
              <div className="mt-2.5 grid gap-2">
                {(
                  [
                    "htls_loan",
                    "installment",
                    "early_payment",
                  ] as const
                ).map((optionKey) => (
                  <button
                    key={optionKey}
                    type="button"
                    onClick={() => setSelectedPaymentOption(optionKey)}
                    className={cn(
                      "flex items-center justify-between border px-3.5 py-2.5 text-left text-xs transition-colors",
                      selectedPaymentOption === optionKey
                        ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                        : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine",
                    )}
                  >
                    <span>{PAYMENT_OPTION_LABELS[optionKey]}</span>
                    {selectedPaymentOption === optionKey && (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              {leadContext?.preview ? (
                <p className="border border-tlc-border bg-tlc-surface p-3 text-center text-xs text-tlc-muted">
                  Biểu mẫu gửi kịch bản bị tắt trong chế độ xem trước.
                </p>
              ) : (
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
                  defaultMessage={`Tôi muốn cố vấn thẩm định chi tiết phương án "${PAYMENT_OPTION_LABELS[selectedPaymentOption]}" cho ${unitDescriptor}.`}
                  triggerLabel="Gửi kịch bản căn này cho cố vấn thẩm định"
                  triggerVariant="primary"
                  triggerClassName="w-full"
                />
              )}
            </div>
          </div>

          {/* Right column: Stress-test timeline + 3-column comparison */}
          <div className="min-w-0 space-y-8 lg:col-span-7">
            {/* Stress-test Jump Panel */}
            <div className="border border-tlc-border bg-tlc-elevated p-6 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-tlc-border pb-5">
                <div>
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-tlc-pine">
                    Stress-test bước nhảy dòng tiền
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-tlc-ink">
                    Trước &amp; Sau khi hết ân hạn {result.htlsLoan.gracePeriodMonths} tháng
                  </h3>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] uppercase tracking-widest text-tlc-muted">
                    Bước nhảy ở tháng {result.htlsLoan.gracePeriodMonths + 1}
                  </span>
                  <span className="font-serif text-2xl text-tlc-ink">
                    +{formatVND(Math.round(result.htlsLoan.paymentJumpAmount))}/tháng
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                {stageBars.map((stage) => {
                  const widthPercent = Math.min(
                    100,
                    Math.max(4, Math.round((stage.monthlyPayment / maxBarPayment) * 100)),
                  );
                  return (
                    <div key={stage.key} className="space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <div>
                          <span className="font-medium text-tlc-ink">
                            {stage.title}
                          </span>
                          <span className="ml-2 text-tlc-muted">
                            ({stage.rateLabel})
                          </span>
                        </div>
                        <div className="font-sans font-semibold text-tlc-ink">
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
                          className={
                            stage.netCashflow >= 0
                              ? "text-tlc-safe"
                              : "text-tlc-risk"
                          }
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
                    "mt-6 flex items-start gap-3 rounded-[8px] border p-4 text-xs leading-relaxed text-tlc-ink",
                    result.htlsLoan.hasHighStressWarning
                      ? "border-tlc-risk-border bg-tlc-risk-bg"
                      : "border-amber-600/30 bg-tlc-warn-bg",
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
            </div>

            {/* 3-Column Comparison Table */}
            <div className="border border-tlc-border bg-tlc-elevated p-6 md:p-8">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-tlc-pine">
                Đối chiếu 3 phương án thanh toán
              </p>
              <h3 className="mt-1 font-serif text-2xl text-tlc-ink">
                Bảng so sánh cấu trúc vốn &amp; nghĩa vụ định kỳ
              </h3>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-tlc-border text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                      <th className="py-3 pr-4 font-semibold">Chỉ tiêu</th>
                      <th className="py-3 px-3 font-semibold">
                        Thanh toán sớm
                      </th>
                      <th className="py-3 px-3 font-semibold">
                        Theo tiến độ
                      </th>
                      <th className="py-3 pl-3 font-semibold text-tlc-ink">
                        Vay HTLS ({ltvPercent}%)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-tlc-border text-tlc-ink">
                    <tr>
                      <td className="py-3.5 pr-4 text-tlc-muted">
                        Tổng giá trị thanh toán
                      </td>
                      <td className="py-3.5 px-3 font-semibold">
                        {formatVND(Math.round(result.earlyPayment.effectivePrice))}
                        <span className="block text-[10px] font-normal text-tlc-safe">
                          Giảm {earlyDiscountPercent}% ({formatCompactBillion(result.earlyPayment.discountAmount)})
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-semibold">
                        {formatVND(Math.round(result.propertyPrice))}
                      </td>
                      <td className="py-3.5 pl-3 font-semibold">
                        {formatVND(Math.round(result.propertyPrice))}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 pr-4 text-tlc-muted">
                        Vốn tự có đến khi nhận nhà
                      </td>
                      <td className="py-3.5 px-3 font-semibold">
                        {formatVND(Math.round(result.earlyPayment.capitalRequired))}
                      </td>
                      <td className="py-3.5 px-3 font-semibold">
                        {formatVND(
                          Math.round(result.installment.capitalRequiredUntilHandover),
                        )}
                        <span className="block text-[10px] font-normal text-tlc-muted">
                          Rải {result.installment.milestones.length} đợt / {result.installment.handoverMonthOffset} tháng
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 font-semibold text-tlc-pine">
                        {formatVND(Math.round(result.htlsLoan.equityRequired))}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 pr-4 text-tlc-muted">
                        Trả ngân hàng trong HTLS
                      </td>
                      <td className="py-3.5 px-3 text-tlc-muted">0 đ</td>
                      <td className="py-3.5 px-3 text-tlc-muted">0 đ</td>
                      <td className="py-3.5 pl-3 font-semibold">
                        {formatVND(Math.round(result.htlsLoan.promoMonthlyPayment))}/tháng
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 pr-4 text-tlc-muted">
                        Trả ngân hàng sau ân hạn ({floatingInterestRate}%)
                      </td>
                      <td className="py-3.5 px-3 text-tlc-muted">0 đ</td>
                      <td className="py-3.5 px-3 text-tlc-muted">0 đ</td>
                      <td className="py-3.5 pl-3 font-semibold">
                        {formatVND(
                          Math.round(result.htlsLoan.postGraceBase.monthlyPayment),
                        )}
                        /tháng
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 pr-4 text-tlc-muted">
                        Dòng tiền ròng/tháng (sau thuê)
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-tlc-safe">
                        +{formatVND(Math.round(result.earlyPayment.netMonthlyCashflow))}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-tlc-safe">
                        +
                        {formatVND(
                          Math.round(
                            result.installment.netMonthlyCashflowAfterHandover,
                          ),
                        )}
                      </td>
                      <td
                        className={cn(
                          "py-3.5 pl-3 font-semibold",
                          result.htlsLoan.postGraceBase.netMonthlyCashflow >= 0
                            ? "text-tlc-safe"
                            : "text-tlc-risk",
                        )}
                      >
                        {result.htlsLoan.postGraceBase.netMonthlyCashflow >= 0
                          ? "+"
                          : ""}
                        {formatVND(
                          Math.round(
                            result.htlsLoan.postGraceBase.netMonthlyCashflow,
                          ),
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Installment timeline + Risk notes */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="border border-tlc-border bg-tlc-elevated p-6">
                <h4 className="font-serif text-lg text-tlc-ink">
                  Lộ trình xuất vốn theo tiến độ
                </h4>
                <ul className="mt-4 space-y-2.5 text-xs">
                  {result.installment.milestones.map((item, idx) => (
                    <li
                      key={`${item.label}-${idx}`}
                      className="flex items-baseline justify-between gap-2 border-b border-tlc-border pb-2 last:border-none"
                    >
                      <div>
                        <span className="font-medium text-tlc-ink">
                          {item.label}
                        </span>
                        <span className="ml-1.5 text-[11px] text-tlc-muted">
                          (Tháng {item.monthOffset} · {item.percent}%)
                        </span>
                      </div>
                      <span className="shrink-0 font-semibold text-tlc-ink">
                        {formatCompactBillion(item.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-tlc-border bg-tlc-elevated p-6">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
                  <h4 className="font-serif text-lg text-tlc-ink">
                    Lưu ý giả định &amp; Rủi ro
                  </h4>
                </div>
                <ul className="mt-4 space-y-2 text-xs leading-relaxed text-tlc-muted">
                  {(data.riskNotes && data.riskNotes.length > 0
                    ? data.riskNotes
                    : [
                        "Phí trả nợ trước hạn thường từ 1%–3% dư nợ trong 3–5 năm đầu tùy ngân hàng.",
                        "Lãi suất thả nổi thực tế phụ thuộc biên độ điều chỉnh sau kỳ ưu đãi.",
                        "Dòng tiền cho thuê ròng cần dự phòng thời gian trống phòng và phí quản lý vận hành.",
                      ]
                  ).map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1 w-2 shrink-0 bg-tlc-pine"
                      />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
