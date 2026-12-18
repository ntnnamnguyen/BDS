import type { ReactNode } from "react";

import {
  ActionBar,
  type ActionBarMobileLayout,
} from "@/components/ui/layout-primitives";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  description?: string;
  descriptionClassName?: string;
  as?: "h1" | "h2";
  badge?: ReactNode;
  actions?: ReactNode;
  actionsLayout?: ActionBarMobileLayout;
  className?: string;
}

export function SectionHeading({
  title,
  description,
  descriptionClassName,
  as: Heading = "h2",
  badge,
  actions,
  actionsLayout = "grid-2",
  className,
}: SectionHeadingProps) {
  const headingClasses =
    Heading === "h1"
      ? "font-heading text-[length:var(--text-fluid-hero)] font-bold leading-tight tracking-tight text-tlc-ink"
      : "font-heading text-[length:var(--text-fluid-h2)] font-semibold tracking-tight text-tlc-ink";

  const content = (
    <div className="min-w-0 max-w-3xl space-y-2 sm:space-y-2.5">
      <Heading className={headingClasses}>{title}</Heading>
      <div className="h-0.5 w-10 rounded-full bg-tlc-bronze" />
      {badge ? <div className="pt-0.5">{badge}</div> : null}
      {description ? (
        <p
          className={cn(
            "text-[length:var(--text-fluid-body)] leading-relaxed text-tlc-body",
            descriptionClassName,
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );

  if (actions) {
    return (
      <div
        className={cn(
          "mb-5 flex flex-col gap-3.5 sm:mb-8 sm:gap-5 lg:flex-row lg:items-end lg:justify-between",
          className,
        )}
      >
        {content}
        <ActionBar
          mobileLayout={actionsLayout}
          className="shrink-0 [&:has(>*:only-child)]:flex [&:has(>*:only-child)]:w-auto"
        >
          {actions}
        </ActionBar>
      </div>
    );
  }

  return (
    <div className={cn("mb-6 space-y-2 sm:mb-10 sm:space-y-2.5", className)}>
      {content}
    </div>
  );
}
