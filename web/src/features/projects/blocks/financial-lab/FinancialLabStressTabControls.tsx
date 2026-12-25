"use client";

import { MetricRow } from "@/components/ui/layout-primitives";
import { VndCurrencyInput } from "@/components/ui/vnd-currency-input";
import { formatVND } from "@/features/investment/calculator";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

interface FinancialLabStressTabControlsProps {
  includeRentOffset: boolean;
  onIncludeRentOffsetChange: (next: boolean) => void;
  monthlyRent: number;
  onMonthlyRentChange: (value: number) => void;
  opexPercent: number;
  onOpexPercentChange: (value: number) => void;
  netMonthlyRent: number;
  fieldLabelClass: string;
  fieldLabelRowClass: string;
}

export function FinancialLabStressTabControls({
  includeRentOffset,
  onIncludeRentOffsetChange,
  monthlyRent,
  onMonthlyRentChange,
  opexPercent,
  onOpexPercentChange,
  netMonthlyRent,
  fieldLabelClass,
  fieldLabelRowClass,
}: FinancialLabStressTabControlsProps) {
  return (
    <div className="space-y-4 rounded-[4px] border border-tlc-border bg-tlc-surface p-4">
      <label
        htmlFor="flab-include-rent-offset"
        className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium text-tlc-ink"
      >
        <span className="min-w-0">Tính thêm dòng tiền cho thuê bù lãi</span>
        <input
          id="flab-include-rent-offset"
          type="checkbox"
          checked={includeRentOffset}
          onChange={(event) => onIncludeRentOffsetChange(event.target.checked)}
          className="h-4 w-4 shrink-0 cursor-pointer rounded-[4px] border-tlc-border accent-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
        />
      </label>
      {includeRentOffset && (
        <div className="space-y-4 border-t border-tlc-border pt-4">
          <div className="flex min-w-0 flex-col">
            <label
              htmlFor="flab-rent"
              className={cn(fieldLabelClass, fieldLabelRowClass)}
            >
              Giá thuê / tháng (VNĐ)
            </label>
            <VndCurrencyInput
              id="flab-rent"
              value={monthlyRent}
              min={0}
              onChange={(next) => onMonthlyRentChange(Math.max(0, next ?? 0))}
              compactHint={
                monthlyRent > 0 ? `${formatCompactVnd(monthlyRent)}/tháng` : null
              }
              ariaLabel="Giá thuê / tháng (VNĐ)"
              className="mt-1.5"
            />
            <MetricRow
              label={`Sau ${opexPercent}% vận hành`}
              value={formatVND(Math.round(netMonthlyRent))}
              labelClassName="text-[12px] text-tlc-muted"
              valueClassName="text-[12px] font-semibold text-tlc-ink"
              className="mt-1.5"
            />
          </div>
          <div className="min-w-0">
            <MetricRow
              label={
                <label htmlFor="flab-opex" className={fieldLabelClass}>
                  Dự phòng phí quản lý / trống phòng
                </label>
              }
              value={`${opexPercent}%`}
              valueClassName="text-xs font-bold text-tlc-ink"
            />
            <input
              id="flab-opex"
              type="range"
              min={0}
              max={30}
              step={2}
              value={opexPercent}
              onChange={(event) =>
                onOpexPercentChange(Number(event.target.value) || 0)
              }
              className="mt-2 w-full accent-tlc-pine"
            />
          </div>
        </div>
      )}
    </div>
  );
}
