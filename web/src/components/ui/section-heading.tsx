import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  description?: string;
  descriptionClassName?: string;
  as?: "h1" | "h2";
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeading({
  title,
  subtitle,
  description,
  descriptionClassName,
  as: Heading = "h2",
  badge,
  actions,
  className,
}: SectionHeadingProps) {
  const headingClasses =
    Heading === "h1"
      ? "font-heading text-2xl font-bold leading-tight tracking-tight text-tlc-ink sm:text-4xl"
      : "font-heading text-2xl font-semibold tracking-tight text-tlc-ink sm:text-[26px]";

  const content = (
    <div className="min-w-0 max-w-3xl space-y-2.5">
      {subtitle ? (
        <p className="font-sans text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
          {subtitle}
        </p>
      ) : null}
      <Heading className={headingClasses}>{title}</Heading>
      <div className="h-0.5 w-10 rounded-full bg-tlc-bronze" />
      {badge ? <div className="pt-0.5">{badge}</div> : null}
      {description ? (
        <p
          className={cn(
            "text-xs leading-relaxed text-tlc-body sm:text-[15px]",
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
          "mb-6 flex flex-col gap-5 sm:mb-8 lg:flex-row lg:items-end lg:justify-between",
          className,
        )}
      >
        {content}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("mb-8 space-y-2.5 sm:mb-10", className)}>{content}</div>
  );
}
