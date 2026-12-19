import type { ReactNode } from "react";

import {
  ActionBar,
  type ActionBarMobileLayout,
} from "@/components/ui/layout-primitives";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  description?: string;
  descriptionClassName?: string;
  as?: "h1" | "h2";
  size?: "default" | "compact";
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
  size = "default",
  badge,
  actions,
  actionsLayout = "grid-2",
  className,
}: SectionHeadingProps) {
  const isHero = Heading === "h1";

  const headingClasses = isHero
    ? cn(
        "font-heading font-normal leading-[1.15] tracking-[-0.015em] text-tlc-ink whitespace-nowrap",
        size === "compact"
          ? "text-[length:var(--text-fluid-hero-compact)]"
          : "text-[length:var(--text-fluid-hero)]",
      )
    : "font-heading text-[length:var(--text-fluid-h2)] font-medium leading-[1.25] tracking-[-0.01em] text-tlc-ink";

  const content = (
    <div
      className={cn(
        "min-w-0 space-y-2 sm:space-y-2.5",
        isHero ? "w-full" : "max-w-3xl",
      )}
    >
      <Heading className={headingClasses}>{title}</Heading>
      <div className="h-[1.5px] w-9 rounded-none bg-tlc-brand-gold" />
      {badge ? <div className="pt-0.5">{badge}</div> : null}
      {description ? (
        <p
          className={cn(
            "text-[length:var(--text-fluid-body)] leading-relaxed text-tlc-body",
            isHero && "max-w-3xl font-heading italic",
            descriptionClassName,
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );

  if (actions) {
    if (isHero) {
      return (
        <div className={cn("mb-5 sm:mb-8", className)}>
          {content}
          <ActionBar
            mobileLayout={actionsLayout}
            className="mt-4 [&:has(>*:only-child)]:flex [&:has(>*:only-child)]:w-auto"
          >
            {actions}
          </ActionBar>
        </div>
      );
    }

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
