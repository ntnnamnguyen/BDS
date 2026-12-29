"use client";

import { ArrowRight, Home, Wallet } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { SplitPane } from "@/components/ui/layout-compositions";
import {
  ActionBar,
  MetaList,
  MetricRow,
} from "@/components/ui/layout-primitives";
import { formatVND } from "@/features/investment/calculator";
import {
  calculateLivingCostBreakdown,
  DEFAULT_CAR_PARKING_FEE_MONTHLY,
  DEFAULT_CAR_SLOTS,
  DEFAULT_MANAGEMENT_FEE_PER_SQM,
  DEFAULT_MOTORBIKE_PARKING_FEE_MONTHLY,
  DEFAULT_MOTORBIKE_SLOTS,
  DEFAULT_REGISTRATION_FEE_RATE_PERCENT,
  INTERIOR_FINISH_COST_PER_SQM,
  type InteriorFinishTier,
} from "@/features/investment/living-cost";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface FinancialLabLivingPanelProps {
  propertyPrice: number;
  areaSqm: number;
  equityUntilHandover: number;
  kpbtAmount: number;
  equityIncludesKpbt?: boolean;
  postGraceMonthlyPayment: number;
  projectName?: string;
  unitLabel?: string;
  schemeName?: string;
  onSwitchMode: (mode: "payment" | "stress") => void;
}

const FINISH_TIER_OPTIONS: readonly {
  id: InteriorFinishTier;
  label: string;
}[] = [
  { id: "basic", label: "Cơ bản" },
  { id: "standard", label: "Tiêu chuẩn" },
  { id: "premium", label: "Cao cấp" },
];

const FIELD_LABEL_CLASS =
  "block font-sans text-xs font-medium leading-snug text-tlc-muted";
const NUMBER_INPUT_CLASS =
  "mt-1.5 h-[38px] w-full rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 py-2 font-sans text-sm tabular-nums text-tlc-ink transition-colors focus:border-tlc-pine focus:outline-none";

function parseClampedNumber(
  raw: string,
  min: number,
  max: number,
): number {
  if (raw.trim() === "") return min;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return min;
  return Math.min(max, Math.max(min, parsed));
}

function parseOptionalBounded(
  raw: string,
  min: number,
  max: number,
): number | null {
  if (raw.trim() === "") return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

/** Interactive Tab 3 ("3. Chi phí khi ở") calculator for move-in and monthly living costs. */
export function FinancialLabLivingPanel({
  propertyPrice,
  areaSqm: initialAreaSqm,
  equityUntilHandover,
  kpbtAmount,
  equityIncludesKpbt = true,
  postGraceMonthlyPayment,
  projectName,
  unitLabel,
  schemeName,
  onSwitchMode,
}: FinancialLabLivingPanelProps) {
  const normalizedInitialArea =
    Number.isFinite(initialAreaSqm) && initialAreaSqm > 0
      ? Math.round(initialAreaSqm * 10) / 10
      : 75;

  const [prevInitialArea, setPrevInitialArea] = useState(normalizedInitialArea);
  const [areaSqm, setAreaSqm] = useState(normalizedInitialArea);
  const [areaDraft, setAreaDraft] = useState(() =>
    String(normalizedInitialArea),
  );
  const [finishTier, setFinishTier] = useState<InteriorFinishTier>("standard");
  const [managementFeePerSqm, setManagementFeePerSqm] = useState(
    DEFAULT_MANAGEMENT_FEE_PER_SQM,
  );
  const [managementFeeDraft, setManagementFeeDraft] = useState(() =>
    String(DEFAULT_MANAGEMENT_FEE_PER_SQM),
  );
  const [carSlots, setCarSlots] = useState(DEFAULT_CAR_SLOTS);
  const [carSlotsDraft, setCarSlotsDraft] = useState(() =>
    String(DEFAULT_CAR_SLOTS),
  );
  const [motorbikeSlots, setMotorbikeSlots] = useState(DEFAULT_MOTORBIKE_SLOTS);
  const [motorbikeSlotsDraft, setMotorbikeSlotsDraft] = useState(() =>
    String(DEFAULT_MOTORBIKE_SLOTS),
  );

  if (normalizedInitialArea !== prevInitialArea) {
    setPrevInitialArea(normalizedInitialArea);
    setAreaSqm(normalizedInitialArea);
    setAreaDraft(String(normalizedInitialArea));
  }

  const breakdown = useMemo(
    () =>
      calculateLivingCostBreakdown({
        propertyPrice,
        areaSqm,
        equityUntilHandover,
        kpbtAmount,
        equityIncludesKpbt,
        postGraceMonthlyPayment,
        finishTier,
        managementFeePerSqm,
        carSlots,
        motorbikeSlots,
        registrationFeeRatePercent: DEFAULT_REGISTRATION_FEE_RATE_PERCENT,
      }),
    [
      propertyPrice,
      areaSqm,
      equityUntilHandover,
      kpbtAmount,
      equityIncludesKpbt,
      postGraceMonthlyPayment,
      finishTier,
      managementFeePerSqm,
      carSlots,
      motorbikeSlots,
    ],
  );

  const selectedTierLabel =
    FINISH_TIER_OPTIONS.find((item) => item.id === finishTier)?.label ??
    "Tiêu chuẩn";
  const selectedFinishRate = INTERIOR_FINISH_COST_PER_SQM[finishTier];
  const contextItems = [
    projectName?.trim(),
    unitLabel?.trim(),
    schemeName?.trim(),
  ].filter(Boolean);

  const controlsColumn = (
    <div className="min-w-0 space-y-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-6 dark:bg-tlc-canvas">
      <div className="border-b border-tlc-border pb-4">
        <h3 className="font-heading text-lg font-medium text-tlc-ink md:text-xl">
          Giả định khi nhận nhà
        </h3>
        {contextItems.length > 0 ? (
          <MetaList
            items={contextItems}
            showDotFrom="sm"
            className="mt-1.5 text-xs text-tlc-muted"
          />
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="living-area-sqm" className={FIELD_LABEL_CLASS}>
            Diện tích thông thủy (m²)
          </label>
          <input
            id="living-area-sqm"
            type="number"
            min={20}
            max={1000}
            step={0.5}
            value={areaDraft}
            onChange={(event) => {
              const raw = event.target.value;
              setAreaDraft(raw);
              const parsed = parseOptionalBounded(raw, 20, 1000);
              if (parsed !== null) setAreaSqm(parsed);
            }}
            onBlur={() => {
              const clamped = parseClampedNumber(areaDraft, 20, 1000);
              setAreaSqm(clamped);
              setAreaDraft(String(clamped));
            }}
            className={NUMBER_INPUT_CLASS}
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="living-mgmt-fee" className={FIELD_LABEL_CLASS}>
            Phí quản lý (đ/m²/tháng)
          </label>
          <input
            id="living-mgmt-fee"
            type="number"
            min={0}
            max={200000}
            step={1000}
            value={managementFeeDraft}
            onChange={(event) => {
              const raw = event.target.value;
              setManagementFeeDraft(raw);
              const parsed = parseOptionalBounded(raw, 0, 200000);
              if (parsed !== null) setManagementFeePerSqm(parsed);
            }}
            onBlur={() => {
              const clamped = parseClampedNumber(managementFeeDraft, 0, 200000);
              setManagementFeePerSqm(clamped);
              setManagementFeeDraft(String(clamped));
            }}
            className={NUMBER_INPUT_CLASS}
          />
        </div>
      </div>

      <div className="min-w-0">
        <p className={FIELD_LABEL_CLASS}>Mức hoàn thiện nội thất</p>
        <div
          role="group"
          aria-label="Mức hoàn thiện nội thất"
          className="mt-2 grid grid-cols-3 gap-2"
        >
          {FINISH_TIER_OPTIONS.map((option) => {
            const isActive = finishTier === option.id;
            const rate = INTERIOR_FINISH_COST_PER_SQM[option.id];
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setFinishTier(option.id)}
                className={cn(
                  "flex min-w-0 cursor-pointer flex-col items-start gap-0.5 rounded-[4px] border px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:px-3",
                  isActive
                    ? "border-tlc-pine bg-tlc-pine-tint text-tlc-pine"
                    : "border-tlc-border bg-tlc-canvas text-tlc-ink hover:border-tlc-border-strong",
                )}
              >
                <span className="truncate text-xs font-semibold sm:text-sm">
                  {option.label}
                </span>
                <span className="metric-value font-mono text-xs text-tlc-muted">
                  {formatCompactVnd(rate)}/m²
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="min-w-0">
          <label htmlFor="living-car-slots" className={FIELD_LABEL_CLASS}>
            Ô tô ({formatCompactVnd(DEFAULT_CAR_PARKING_FEE_MONTHLY)}/xe)
          </label>
          <input
            id="living-car-slots"
            type="number"
            min={0}
            max={10}
            step={1}
            value={carSlotsDraft}
            onChange={(event) => {
              const raw = event.target.value;
              setCarSlotsDraft(raw);
              const parsed = parseOptionalBounded(raw, 0, 10);
              if (parsed !== null) setCarSlots(Math.round(parsed));
            }}
            onBlur={() => {
              const clamped = Math.round(
                parseClampedNumber(carSlotsDraft, 0, 10),
              );
              setCarSlots(clamped);
              setCarSlotsDraft(String(clamped));
            }}
            className={NUMBER_INPUT_CLASS}
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="living-bike-slots" className={FIELD_LABEL_CLASS}>
            Xe máy ({formatCompactVnd(DEFAULT_MOTORBIKE_PARKING_FEE_MONTHLY)}/xe)
          </label>
          <input
            id="living-bike-slots"
            type="number"
            min={0}
            max={10}
            step={1}
            value={motorbikeSlotsDraft}
            onChange={(event) => {
              const raw = event.target.value;
              setMotorbikeSlotsDraft(raw);
              const parsed = parseOptionalBounded(raw, 0, 10);
              if (parsed !== null) setMotorbikeSlots(Math.round(parsed));
            }}
            onBlur={() => {
              const clamped = Math.round(
                parseClampedNumber(motorbikeSlotsDraft, 0, 10),
              );
              setMotorbikeSlots(clamped);
              setMotorbikeSlotsDraft(String(clamped));
            }}
            className={NUMBER_INPUT_CLASS}
          />
        </div>
      </div>
    </div>
  );

  const resultsColumn = (
    <div className="min-w-0 space-y-5">
      <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-6 dark:bg-tlc-canvas">
        <div className="flex items-start justify-between gap-3 border-b border-tlc-border pb-4">
          <div className="flex min-w-0 items-center gap-2">
            <Home
              className="h-4 w-4 shrink-0 text-tlc-pine"
              aria-hidden="true"
            />
            <h3 className="min-w-0 font-heading text-lg font-medium text-tlc-ink md:text-xl">
              Tổng tiền thực để dọn vào ở
            </h3>
          </div>
          <span className="metric-value shrink-0 whitespace-nowrap font-mono text-lg font-semibold text-tlc-pine md:text-xl">
            {formatCompactVnd(breakdown.moveInOneTime.totalAllInCashUntilMoveIn)}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <MetricRow
            label="Vốn tự có đến bàn giao"
            value={formatVND(Math.round(equityUntilHandover))}
            hint={equityIncludesKpbt ? "Đã gồm KPBT" : undefined}
          />
          <MetricRow
            label="Kinh phí bảo trì (KPBT)"
            value={formatVND(breakdown.moveInOneTime.kpbtAmount)}
            hint={
              equityIncludesKpbt
                ? "Không cộng trùng vào tổng"
                : "Thanh toán khi nhận nhà"
            }
          />
          <MetricRow
            label="Lệ phí cấp sổ (~0,5%)"
            value={formatVND(breakdown.moveInOneTime.registrationAndTitleFee)}
            hint={
              breakdown.moveInOneTime.isRegistrationFeeCapped
                ? "Đã áp trần 500 tr (NĐ 10/2022)"
                : "Trần tối đa 500 tr"
            }
          />
          <MetricRow
            label={`Nội thất (${selectedTierLabel})`}
            value={formatVND(breakdown.moveInOneTime.interiorFinishCost)}
            hint={`${formatCompactVnd(selectedFinishRate)}/m² × ${areaSqm} m²`}
          />
          <div className="border-t border-tlc-border pt-3">
            <MetricRow
              label="Tổng khoản phát sinh ngoài tiền nhà"
              labelClassName="font-medium text-tlc-ink"
              value={formatVND(breakdown.moveInOneTime.totalMoveInExtra)}
              valueClassName="text-tlc-ink"
            />
          </div>
        </div>
      </div>

      <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 md:p-6 dark:bg-tlc-canvas">
        <div className="flex items-start justify-between gap-3 border-b border-tlc-border pb-4">
          <div className="flex min-w-0 items-center gap-2">
            <Wallet
              className="h-4 w-4 shrink-0 text-tlc-bronze"
              aria-hidden="true"
            />
            <h3 className="min-w-0 font-heading text-lg font-medium text-tlc-ink md:text-xl">
              Tổng chi phí cố định hàng tháng
            </h3>
          </div>
          <span className="metric-value shrink-0 whitespace-nowrap font-mono text-lg font-semibold text-tlc-ink md:text-xl">
            {formatCompactVnd(breakdown.monthlyOngoing.totalMonthlyWithLoan)}
            <span className="font-sans text-xs font-normal text-tlc-muted">
              /tháng
            </span>
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <MetricRow
            label="Trả góp NH sau ân hạn"
            value={formatVND(breakdown.monthlyOngoing.loanPayment)}
            hint={
              breakdown.monthlyOngoing.loanPayment === 0
                ? "Phương án hiện tại không vay"
                : undefined
            }
          />
          <MetricRow
            label="Phí quản lý"
            value={formatVND(breakdown.monthlyOngoing.managementFee)}
            hint={`${formatVND(managementFeePerSqm)}/m² × ${areaSqm} m²`}
          />
          <MetricRow
            label="Gửi xe"
            value={formatVND(breakdown.monthlyOngoing.parkingFee)}
            hint={`${carSlots} ô tô · ${motorbikeSlots} xe máy`}
          />
          <div className="border-t border-tlc-border pt-3">
            <MetricRow
              label="Phí vận hành (chưa gồm vay)"
              labelClassName="font-medium text-tlc-ink"
              value={formatVND(breakdown.monthlyOngoing.totalMonthlyLivingCost)}
              valueClassName="text-tlc-pine"
            />
          </div>
        </div>
      </div>

      <ActionBar mobileLayout="stack" className="pt-1">
        <Button
          type="button"
          size="lg"
          fit="truncate"
          onClick={() => onSwitchMode("payment")}
          className="bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover focus-visible:ring-tlc-pine"
        >
          <span>Xem dòng tiền thanh toán</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          fit="truncate"
          onClick={() => onSwitchMode("stress")}
          className="border-tlc-border-strong bg-transparent text-tlc-ink hover:bg-tlc-surface focus-visible:ring-tlc-pine"
        >
          <span>Chạy Stress-test lãi suất</span>
        </Button>
      </ActionBar>
    </div>
  );

  return (
    <section aria-label="Dự tính chi phí khi nhận nhà và vận hành">
      <SplitPane
        ratio="5-7"
        splitAt="lg"
        gap="lg"
        primary={controlsColumn}
        secondary={resultsColumn}
      />
    </section>
  );
}
