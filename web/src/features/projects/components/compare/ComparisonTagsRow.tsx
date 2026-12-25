"use client";

import type { ProjectComparisonItem } from "@/features/projects/compare";
import { computeComparisonTagsDiff } from "@/features/projects/compare-tags";
import { ComparisonDataRow } from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { TAG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import { cn } from "@/lib/utils";

interface ComparisonTagsRowProps {
  items: readonly ProjectComparisonItem[];
  onlyDifferences: boolean;
  isColumnHiddenOnMobile: (index: number) => boolean;
}

/** Renders the positioning & lifestyle tags row pinned above comparison groups. */
export function ComparisonTagsRow({
  items,
  onlyDifferences,
  isColumnHiddenOnMobile,
}: ComparisonTagsRowProps) {
  const diff = computeComparisonTagsDiff(items);

  if (!diff.hasAnyTags) return null;
  if (onlyDifferences && !diff.hasDifference) return null;

  return (
    <ComparisonDataRow
      label="Định vị & Đặc trưng"
      labelClassName="md:font-medium text-tlc-muted"
      cellClassName="align-top bg-tlc-canvas/40"
      items={items}
      isColumnHiddenOnMobile={isColumnHiddenOnMobile}
      renderCell={(item) => {
        const partition = diff.bySlug[item.slug] ?? {
          distinctive: [],
          shared: [],
          allOrdered: [],
        };

        if (onlyDifferences) {
          const visibleDistinctive = partition.distinctive.slice(
            0,
            TAG_DISPLAY_LIMITS.compareRowDesktop,
          );
          if (visibleDistinctive.length === 0) {
            return (
              <span className="italic text-tlc-muted">
                {partition.shared.length > 0
                  ? "Cùng đặc trưng chung"
                  : "Đang cập nhật"}
              </span>
            );
          }

          const hiddenCount =
            visibleDistinctive.length - TAG_DISPLAY_LIMITS.compareRowMobile;

          return (
            <div className="flex flex-wrap gap-1.5">
              {visibleDistinctive.map((tag, index) => (
                <span
                  key={tag}
                  className={cn(
                    "items-center rounded-[4px] border border-tlc-bronze-active-border bg-tlc-bronze-active-bg px-2 py-0.5 text-[11px] font-medium leading-4 text-tlc-bronze",
                    index >= TAG_DISPLAY_LIMITS.compareRowMobile
                      ? "hidden md:inline-flex"
                      : "inline-flex",
                  )}
                >
                  {tag}
                </span>
              ))}
              {hiddenCount > 0 && (
                <span className="inline-flex items-center rounded-[4px] border border-tlc-border bg-tlc-canvas px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-tlc-muted md:hidden">
                  +{hiddenCount}
                </span>
              )}
            </div>
          );
        }

        const visibleAll = partition.allOrdered.slice(
          0,
          TAG_DISPLAY_LIMITS.compareRowDesktop,
        );
        if (visibleAll.length === 0) {
          return <span className="italic text-tlc-muted">Đang cập nhật</span>;
        }

        const hiddenCount =
          visibleAll.length - TAG_DISPLAY_LIMITS.compareRowMobile;

        return (
          <div className="flex flex-wrap gap-1.5">
            {visibleAll.map((tag, index) => {
              const isDistinctive = index < partition.distinctive.length;
              return (
                <span
                  key={tag}
                  className={cn(
                    "items-center rounded-[4px] border px-2 py-0.5 text-[11px] leading-4 text-tlc-bronze",
                    isDistinctive
                      ? "border-tlc-bronze-active-border bg-tlc-bronze-active-bg font-medium"
                      : "border-tlc-bronze-border bg-tlc-bronze-tint font-normal",
                    index >= TAG_DISPLAY_LIMITS.compareRowMobile
                      ? "hidden md:inline-flex"
                      : "inline-flex",
                  )}
                >
                  {tag}
                </span>
              );
            })}
            {hiddenCount > 0 && (
              <span className="inline-flex items-center rounded-[4px] border border-tlc-border bg-tlc-canvas px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-tlc-muted md:hidden">
                +{hiddenCount}
              </span>
            )}
          </div>
        );
      }}
    />
  );
}
