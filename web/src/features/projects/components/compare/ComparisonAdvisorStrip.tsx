"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

import type { ProjectComparisonItem } from "@/features/projects/compare";
import type {
  CompareAdviceTier,
  CompareProjectCrossPaymentAdvice,
} from "@/features/projects/compare-advisor";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  type ActiveComparePaymentMode,
  type ComparePaymentMode,
} from "@/features/projects/compare-cashflow";
import type { SpecificCompareUnitCategory } from "@/features/projects/compare-unit-buckets";
import { cn } from "@/lib/utils";

interface ComparisonAdvisorStripProps {
  items: readonly ProjectComparisonItem[];
  adviceBySlug: Readonly<Record<string, CompareProjectCrossPaymentAdvice>>;
  activePaymentMode: ComparePaymentMode;
  activeSchemeBySlug: Readonly<Record<string, string | null | undefined>>;
  onApplyOption: (
    slug: string,
    mode: ActiveComparePaymentMode,
    schemeCode: string | null,
    unitId?: string,
  ) => void;
  onSelectUnitCategory: (nextCategory: SpecificCompareUnitCategory) => void;
}

const TIER_BADGE_CLASSES: Record<CompareAdviceTier, string> = {
  safe_fit: "border-tlc-safe-border bg-tlc-safe-bg text-tlc-safe",
  tight_fit: "border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn",
  stretch: "border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn",
  out_of_budget: "border-tlc-risk-border bg-tlc-risk-bg text-tlc-risk",
  unassessed: "border-tlc-border bg-tlc-surface text-tlc-muted",
};

const ACTION_BTN_CLASS =
  "inline-flex h-7 max-w-full cursor-pointer items-center overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 text-[11px] font-medium text-tlc-pine transition-colors hover:border-tlc-pine hover:bg-tlc-pine-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine";

export function ComparisonAdvisorStrip({
  items,
  adviceBySlug,
  activePaymentMode,
  activeSchemeBySlug,
  onApplyOption,
  onSelectUnitCategory,
}: ComparisonAdvisorStripProps) {
  const entries = items
    .map((item) => adviceBySlug[item.slug])
    .filter((advice): advice is CompareProjectCrossPaymentAdvice =>
      Boolean(advice),
    );

  if (entries.length === 0) return null;

  return (
    <section
      aria-label="Gợi ý phương án thanh toán theo ngân sách"
      className={cn(
        "grid grid-cols-1 gap-3",
        items.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2",
      )}
    >
      {entries.map((advice) => {
        const currentSchemeCode = activeSchemeBySlug[advice.slug] ?? null;
        const isDifferentMode =
          advice.recommendedMode !== null &&
          advice.recommendedMode !== activePaymentMode;
        const isDifferentScheme =
          advice.recommendedMode !== null &&
          advice.recommendedMode === activePaymentMode &&
          advice.recommendedSchemeCode !== null &&
          advice.recommendedSchemeCode !== currentSchemeCode;
        const isFeasibleAdvice =
          advice.tier === "safe_fit" || advice.tier === "tight_fit";

        let actionNode: React.ReactNode = null;
        if (isFeasibleAdvice && isDifferentMode && advice.recommendedMode) {
          const modeLabel = COMPARE_PAYMENT_MODE_LABELS[advice.recommendedMode];
          actionNode = (
            <button
              type="button"
              onClick={() =>
                onApplyOption(
                  advice.slug,
                  advice.recommendedMode as ActiveComparePaymentMode,
                  advice.recommendedSchemeCode,
                )
              }
              className={ACTION_BTN_CLASS}
            >
              <span className="truncate">{`Xem theo ${modeLabel} →`}</span>
            </button>
          );
        } else if (
          isFeasibleAdvice &&
          isDifferentScheme &&
          advice.recommendedMode
        ) {
          actionNode = (
            <button
              type="button"
              onClick={() =>
                onApplyOption(
                  advice.slug,
                  advice.recommendedMode as ActiveComparePaymentMode,
                  advice.recommendedSchemeCode,
                )
              }
              className={ACTION_BTN_CLASS}
            >
              <span className="truncate">Chọn gói này →</span>
            </button>
          );
        } else if (advice.recoveryAction) {
          const recovery = advice.recoveryAction;
          if (recovery.kind === "smaller_unit") {
            actionNode = (
              <button
                type="button"
                onClick={() =>
                  onApplyOption(
                    advice.slug,
                    recovery.recommendedMode,
                    recovery.schemeCode,
                    recovery.unitId,
                  )
                }
                className={ACTION_BTN_CLASS}
              >
                <span className="truncate">{recovery.label}</span>
              </button>
            );
          } else if (recovery.kind === "lower_category") {
            actionNode = (
              <button
                type="button"
                onClick={() => onSelectUnitCategory(recovery.unitCategory)}
                className={ACTION_BTN_CLASS}
              >
                <span className="truncate">{recovery.label}</span>
              </button>
            );
          } else {
            actionNode = (
              <Link href={recovery.href} className={ACTION_BTN_CLASS}>
                <span className="truncate">{recovery.label}</span>
              </Link>
            );
          }
        }

        return (
          <article
            key={advice.slug}
            className="flex min-w-0 flex-col gap-2 rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 dark:bg-tlc-surface"
          >
            {/* Row 1: project name + status badge */}
            <div className="flex min-w-0 items-center justify-between gap-2">
              <h3 className="min-w-0 truncate font-heading text-sm font-medium text-tlc-ink">
                {advice.projectName}
              </h3>
              <div className="flex shrink-0 items-center gap-1.5">
                {advice.isReferenceEstimate && (
                  <span className="whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-1.5 py-0.5 text-[10px] font-medium text-tlc-muted">
                    Tham chiếu
                  </span>
                )}
                <span
                  className={cn(
                    "whitespace-nowrap rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold",
                    TIER_BADGE_CLASSES[advice.tier],
                  )}
                >
                  {advice.tierLabel}
                </span>
              </div>
            </div>

            {/* Row 2: headline + max 1 compact action */}
            <div className="flex min-w-0 flex-col items-start gap-2">
              <p className="tabular-nums min-w-0 text-xs leading-snug text-tlc-body">
                {advice.headline}
              </p>
              {actionNode}
            </div>

            {/* Row 3: collapsible reasons */}
            {advice.reasons.length > 0 && (
              <details className="group border-t border-tlc-border pt-2">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-[11px] font-medium text-tlc-muted transition-colors hover:text-tlc-pine [&::-webkit-details-marker]:hidden">
                  <span>Xem lý do gợi ý</span>
                  <ChevronDown
                    className="h-3 w-3 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-tlc-body">
                  {advice.reasons.map((reason, index) => (
                    <li key={`${index}-${reason}`} className="tabular-nums">
                      • {reason}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        );
      })}
    </section>
  );
}
