"use client";

import { ScrollRail } from "@/components/ui/layout-primitives";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  COMPARE_PAYMENT_MODE_ORDER,
  type ComparePaymentMode,
} from "@/features/projects/compare-cashflow";
import { cn } from "@/lib/utils";

interface ComparisonPaymentModeBarProps {
  value: ComparePaymentMode;
  embedded?: boolean;
  onChange: (next: ComparePaymentMode) => void;
}

export function ComparisonPaymentModeBar({
  value,
  embedded = false,
  onChange,
}: ComparisonPaymentModeBarProps) {
  return (
    <section
      aria-label="Chọn phương án thanh toán mô phỏng"
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3",
        embedded
          ? "px-3.5 py-2.5 sm:px-4"
          : "rounded-[4px] border border-tlc-border bg-tlc-surface px-4 py-3",
      )}
    >
      <span className="shrink-0 text-xs font-semibold text-tlc-muted">
        Phương án thanh toán:
      </span>
      <ScrollRail
        wrapFrom="md"
        fadeBgClassName="from-tlc-surface"
        role="group"
        aria-label="Chọn phương án thanh toán đối chiếu"
      >
        {COMPARE_PAYMENT_MODE_ORDER.map((mode) => {
          const active = value === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? "none" : mode)}
              className={cn(
                "inline-flex h-8 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[4px] border px-3 text-xs font-medium transition-colors",
                active
                  ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                  : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas",
              )}
            >
              {COMPARE_PAYMENT_MODE_LABELS[mode]}
            </button>
          );
        })}
      </ScrollRail>
    </section>
  );
}
