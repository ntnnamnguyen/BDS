import type { ProjectComparisonHighlightItem } from "@/features/projects/compare";
import { cn } from "@/lib/utils";

interface ComparisonHighlightsStripProps {
  highlights: readonly ProjectComparisonHighlightItem[];
  onSelectHighlight?: (highlight: ProjectComparisonHighlightItem) => void;
}

export function ComparisonHighlightsStrip({
  highlights,
  onSelectHighlight,
}: ComparisonHighlightsStripProps) {
  if (highlights.length === 0) return null;

  const gridColsClass =
    highlights.length === 1
      ? "grid-cols-1"
      : highlights.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section
      aria-label="Điểm nổi bật giữa các dự án"
      className={cn("grid gap-3", gridColsClass)}
    >
      {highlights.map((highlight) => {
        const inner = (
          <>
            <p className="text-[11px] font-medium text-tlc-muted">
              {highlight.label}
            </p>
            <div className="mt-1.5 flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-heading text-sm font-medium text-tlc-ink">
                {highlight.projectName}
              </span>
              <span className="metric-value shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-tlc-pine">
                {highlight.metric}
              </span>
            </div>
          </>
        );

        if (onSelectHighlight) {
          return (
            <button
              key={highlight.key}
              type="button"
              onClick={() => onSelectHighlight(highlight)}
              className="min-w-0 cursor-pointer rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-3 text-left transition-colors hover:border-tlc-pine dark:bg-tlc-surface"
            >
              {inner}
            </button>
          );
        }

        return (
          <div
            key={highlight.key}
            className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-3 dark:bg-tlc-surface"
          >
            {inner}
          </div>
        );
      })}
    </section>
  );
}
