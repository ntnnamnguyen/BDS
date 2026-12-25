"use client";

import { ScrollRail } from "@/components/ui/layout-primitives";
import type {
  CompareUnitCategory,
  CompareUnitCategoryOption,
} from "@/features/projects/compare";
import { cn } from "@/lib/utils";

interface ComparisonUnitFilterBarProps {
  options: readonly CompareUnitCategoryOption[];
  value: CompareUnitCategory;
  totalProjectCount: number;
  embedded?: boolean;
  onChange: (next: CompareUnitCategory) => void;
}

export function ComparisonUnitFilterBar({
  options,
  value,
  totalProjectCount,
  embedded = false,
  onChange,
}: ComparisonUnitFilterBarProps) {
  if (options.length === 0) return null;

  return (
    <section
      aria-label="Lọc theo loại căn hộ"
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3",
        embedded
          ? "px-3.5 py-2.5 sm:px-4"
          : "rounded-[4px] border border-tlc-border bg-tlc-surface px-4 py-3",
      )}
    >
      <span className="shrink-0 text-xs font-semibold text-tlc-muted">
        Nhu cầu căn:
      </span>
      <ScrollRail
        wrapFrom="md"
        fadeBgClassName="from-tlc-surface"
        role="group"
        aria-label="Chọn loại căn hộ đối chiếu"
      >
        <button
          type="button"
          onClick={() => onChange("all")}
          aria-pressed={value === "all"}
          className={cn(
            "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3 text-xs font-medium transition-colors",
            value === "all"
              ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
              : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas",
          )}
        >
          <span>Tất cả</span>
        </button>

        {options.map((option) => {
          const active = value === option.category;
          const isSingleMatch = option.matchedProjectCount === 1;
          return (
            <button
              key={option.category}
              type="button"
              onClick={() => onChange(option.category)}
              aria-pressed={active}
              className={cn(
                "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-3 text-xs font-medium transition-colors",
                active
                  ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                  : isSingleMatch
                    ? "border-tlc-border bg-tlc-canvas/80 text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink"
                    : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas",
              )}
            >
              <span>{option.label}</span>
              <span className="metric-value text-[10px] opacity-80">
                ({option.matchedProjectCount}/{totalProjectCount})
              </span>
            </button>
          );
        })}
      </ScrollRail>
    </section>
  );
}
