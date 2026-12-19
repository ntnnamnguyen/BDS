import type { ReactNode } from "react";

import { summarizeLegalDossier } from "@/features/projects/legal-dossier";
import type { LegalDossier } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface LegalProgressBarProps {
  legalDossier: LegalDossier | null | undefined;
  compact?: boolean;
  rightMeta?: ReactNode;
  className?: string;
}

export function LegalProgressBar({
  legalDossier,
  compact = false,
  rightMeta,
  className,
}: LegalProgressBarProps) {
  if (!legalDossier || legalDossier.milestones.length === 0) {
    return null;
  }

  const summary = summarizeLegalDossier(legalDossier);
  const label = `${summary.verifiedCount}/${summary.applicableCount} mốc pháp lý`;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
        <span
          className={cn(
            "min-w-0 truncate font-medium tabular-nums",
            summary.verifiedCount >= 5
              ? "text-tlc-safe"
              : summary.verifiedCount >= 3
                ? "text-tlc-warn"
                : "text-tlc-muted",
          )}
        >
          {label}
        </span>
        {rightMeta ? (
          rightMeta
        ) : (
          !compact && (
            <span className="shrink-0 whitespace-nowrap text-[11px] font-normal tabular-nums text-tlc-muted">
              {summary.completionPercent}% hồ sơ gốc
            </span>
          )
        )}
      </div>

      <div
        className="grid grid-cols-6 gap-1"
        role="img"
        aria-label={`Tiến độ pháp lý: ${label}`}
      >
        {legalDossier.milestones.slice(0, 6).map((milestone) => {
          const segmentClass =
            milestone.status === "VERIFIED"
              ? "bg-tlc-safe"
              : milestone.status === "PENDING"
                ? "bg-tlc-warn/75"
                : milestone.status === "NOT_APPLICABLE"
                  ? "bg-tlc-border-strong/50"
                  : "bg-tlc-border";

          return (
            <span
              key={milestone.key}
              title={milestone.label}
              className={cn(
                "block rounded-none transition-colors",
                compact ? "h-[2px]" : "h-[3px]",
                segmentClass,
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
