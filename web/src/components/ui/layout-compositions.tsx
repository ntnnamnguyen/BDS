import type { ReactNode } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export type CtaPanelTone = "elevated" | "surface" | "pine-tint";
export type CtaPanelAlign = "auto" | "stacked" | "center";
export type CtaPanelHeading = "h2" | "h3";

export interface CtaPanelProps {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  actions: ReactNode;
  headingAs?: CtaPanelHeading;
  tone?: CtaPanelTone;
  align?: CtaPanelAlign;
  id?: string;
  className?: string;
}

const CTA_PANEL_TONES: Record<CtaPanelTone, string> = {
  elevated: "border-tlc-border bg-tlc-elevated",
  surface: "border-tlc-border bg-tlc-surface",
  "pine-tint": "border-tlc-pine-border bg-tlc-pine-tint",
};

/**
 * Container-aware editorial CTA panel (Server-Component-safe).
 * Uses Tailwind v4 `@container/cta` on the outer non-sticky wrapper and
 * applies `@[...]/cta:` classes only to direct children inside it.
 */
export function CtaPanel({
  title,
  description,
  eyebrow,
  actions,
  headingAs = "h3",
  tone = "elevated",
  align = "auto",
  id,
  className,
}: CtaPanelProps) {
  const Heading = headingAs;

  if (align === "stacked") {
    return (
      <div
        id={id}
        className={cn(
          "@container/cta min-w-0 rounded-[4px] border",
          CTA_PANEL_TONES[tone],
          className,
        )}
      >
        <div className="flex min-w-0 flex-col items-stretch gap-4 p-5 sm:p-6 @[42rem]/cta:p-8">
          <div className="min-w-0 space-y-1.5 text-left">
            {eyebrow ? (
              <p className="font-sans text-xs font-medium text-tlc-muted">
                {eyebrow}
              </p>
            ) : null}
            <Heading className="font-heading text-left text-lg font-medium leading-snug text-balance text-tlc-ink @[42rem]/cta:text-xl">
              {title}
            </Heading>
            {description ? (
              <p className="text-sm leading-relaxed text-tlc-body">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex min-w-0 w-full flex-col items-stretch gap-2.5 [&>*]:min-w-0 [&>*]:w-full">
            {actions}
          </div>
        </div>
      </div>
    );
  }

  if (align === "center") {
    return (
      <div
        id={id}
        className={cn(
          "@container/cta min-w-0 rounded-[4px] border",
          CTA_PANEL_TONES[tone],
          className,
        )}
      >
        <div className="flex min-w-0 flex-col items-center gap-4 p-5 text-center sm:p-8">
          <div className="min-w-0 max-w-xl space-y-2 text-center">
            {eyebrow ? (
              <p className="font-sans text-xs font-medium text-tlc-muted">
                {eyebrow}
              </p>
            ) : null}
            <Heading className="font-heading text-lg font-medium leading-snug text-balance text-tlc-ink @[34rem]/cta:text-xl">
              {title}
            </Heading>
            {description ? (
              <p className="text-sm leading-relaxed text-tlc-body">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex min-w-0 w-full flex-col items-stretch justify-center gap-2.5 [&>*]:min-w-0 [&>*]:w-full @[24rem]/cta:w-auto @[24rem]/cta:flex-row @[24rem]/cta:flex-wrap @[24rem]/cta:items-center @[24rem]/cta:[&>*]:w-auto">
            {actions}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id={id}
      className={cn(
        "@container/cta min-w-0 rounded-[4px] border",
        CTA_PANEL_TONES[tone],
        className,
      )}
    >
      <div className="flex min-w-0 flex-col items-stretch gap-4 p-5 sm:p-6 @[34rem]/cta:flex-row @[34rem]/cta:items-center @[34rem]/cta:justify-between @[34rem]/cta:gap-6 @[42rem]/cta:p-8">
        <div className="min-w-0 flex-1 space-y-1.5 text-left">
          {eyebrow ? (
            <p className="font-sans text-xs font-medium text-tlc-muted">
              {eyebrow}
            </p>
          ) : null}
          <Heading className="font-heading text-left text-lg font-medium leading-snug text-balance text-tlc-ink @[42rem]/cta:text-xl">
            {title}
          </Heading>
          {description ? (
            <p className="text-sm leading-relaxed text-tlc-body">
              {description}
            </p>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col items-stretch gap-2.5 [&>*]:min-w-0 [&>*]:w-full @[34rem]/cta:w-auto @[34rem]/cta:shrink-0 @[34rem]/cta:flex-row @[34rem]/cta:items-center @[34rem]/cta:[&>*]:w-auto">
          {actions}
        </div>
      </div>
    </div>
  );
}

export type SplitPaneRatio = "5-7" | "6-6" | "7-5" | "8-4";
export type SplitPaneBreakpoint = "md" | "lg" | "xl";
export type SplitPaneGap = "md" | "lg";

export interface SplitPaneProps {
  primary: ReactNode;
  secondary: ReactNode;
  ratio?: SplitPaneRatio;
  splitAt?: SplitPaneBreakpoint;
  gap?: SplitPaneGap;
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
}

const SPLIT_PANE_COLS: Record<
  SplitPaneBreakpoint,
  Record<SplitPaneRatio, string>
> = {
  md: {
    "5-7": "@[44rem]/split:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
    "6-6": "@[44rem]/split:grid-cols-2",
    "7-5": "@[44rem]/split:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
    "8-4": "@[44rem]/split:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]",
  },
  lg: {
    "5-7": "@[52rem]/split:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
    "6-6": "@[52rem]/split:grid-cols-2",
    "7-5": "@[52rem]/split:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
    "8-4": "@[52rem]/split:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]",
  },
  xl: {
    "5-7": "@[60rem]/split:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
    "6-6": "@[60rem]/split:grid-cols-2",
    "7-5": "@[60rem]/split:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]",
    "8-4": "@[60rem]/split:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]",
  },
};

const SPLIT_PANE_GAPS: Record<SplitPaneGap, string> = {
  md: "gap-4 sm:gap-5",
  lg: "gap-6 lg:gap-8",
};

/**
 * Container-aware 2-column split layout with `min-w-0` enforced on both slots.
 */
export function SplitPane({
  primary,
  secondary,
  ratio = "5-7",
  splitAt = "lg",
  gap = "lg",
  className,
  primaryClassName,
  secondaryClassName,
}: SplitPaneProps) {
  return (
    <div className={cn("@container/split min-w-0", className)}>
      <div
        className={cn(
          "grid min-w-0 grid-cols-1",
          SPLIT_PANE_GAPS[gap],
          SPLIT_PANE_COLS[splitAt][ratio],
        )}
      >
        <div className={cn("min-w-0", primaryClassName)}>{primary}</div>
        <div className={cn("min-w-0", secondaryClassName)}>{secondary}</div>
      </div>
    </div>
  );
}

export type SpecGridElement = "dl" | "div";
export type SpecGridMinItemWidth = "sm" | "md" | "lg";

export interface SpecGridProps {
  children: ReactNode;
  as?: SpecGridElement;
  minItemWidth?: SpecGridMinItemWidth;
  divided?: boolean;
  className?: string;
}

const SPEC_GRID_WIDTH_CLASSES: Record<SpecGridMinItemWidth, string> = {
  sm: "grid-cols-[repeat(auto-fit,minmax(min(100%,148px),1fr))]",
  md: "grid-cols-[repeat(auto-fit,minmax(min(100%,176px),1fr))]",
  lg: "grid-cols-[repeat(auto-fit,minmax(min(100%,216px),1fr))]",
};

/**
 * Intrinsic auto-fit grid for metric/specification pairs that collapses cleanly
 * to 1 column inside narrow boxes without overlapping adjacent values.
 */
export function SpecGrid({
  children,
  as = "dl",
  minItemWidth = "md",
  divided = false,
  className,
}: SpecGridProps) {
  const Container = as;

  return (
    <div className="@container/spec min-w-0">
      <Container
        className={cn(
          "grid min-w-0 [&>*]:min-w-0",
          as === "dl" && "m-0",
          SPEC_GRID_WIDTH_CLASSES[minItemWidth],
          divided
            ? "gap-px overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-border [&>*]:bg-tlc-elevated"
            : "gap-3",
          className,
        )}
      >
        {children}
      </Container>
    </div>
  );
}

export interface RelatedLinkItem {
  href: string;
  label: string;
}

export interface RelatedLinksGridProps {
  links: ReadonlyArray<RelatedLinkItem>;
  ariaLabel?: string;
  className?: string;
  linkClassName?: string;
}

/**
 * Uniform responsive grid of related navigation links replacing loose flex-wrap rows.
 */
export function RelatedLinksGrid({
  links,
  ariaLabel = "Nội dung liên quan",
  className,
  linkClassName,
}: RelatedLinksGridProps) {
  if (links.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
        className,
      )}
    >
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex min-w-0 items-center justify-between gap-2 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-3 font-sans text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine",
            linkClassName,
          )}
        >
          <span className="min-w-0 truncate">{item.label}</span>
          <span aria-hidden="true" className="shrink-0 text-tlc-muted">
            →
          </span>
        </Link>
      ))}
    </nav>
  );
}
