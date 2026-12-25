import { MetricRow } from "@/components/ui/layout-primitives";
import type { QuickDecisionTakeaway } from "@/features/projects/compare-decision";

interface ComparisonQuickVerdictCardProps {
  projectCount: number;
  takeaways: readonly QuickDecisionTakeaway[];
}

export function ComparisonQuickVerdictCard({
  projectCount,
  takeaways,
}: ComparisonQuickVerdictCardProps) {
  if (projectCount < 2 || takeaways.length === 0) return null;

  const visibleTakeaways = takeaways.slice(0, 3);

  return (
    <section
      aria-label="Chốt nhanh theo mục tiêu"
      className="rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-3.5 dark:bg-tlc-surface"
    >
      <p className="mb-2.5 text-xs font-semibold text-tlc-pine">
        Chốt nhanh
      </p>
      <div className="divide-y divide-tlc-border">
        {visibleTakeaways.map((row) => (
          <MetricRow
            key={row.key}
            align="baseline"
            className="py-2 first:pt-0 last:pb-0"
            label={
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[11px] text-tlc-muted">{row.label}</span>
                <span className="min-w-0 truncate font-heading text-sm font-medium text-tlc-ink">
                  {row.projectName}
                </span>
              </span>
            }
            value={row.detail}
            valueClassName="text-xs text-tlc-pine"
          />
        ))}
      </div>
    </section>
  );
}
