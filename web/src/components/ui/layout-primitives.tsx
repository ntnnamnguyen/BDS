import { Fragment, type AriaRole, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type ScrollRailWrapFrom = "sm" | "md" | "lg" | "never";

export interface ScrollRailProps {
  children: ReactNode;
  className?: string;
  railClassName?: string;
  fadeBgClassName?: string;
  wrapFrom?: ScrollRailWrapFrom;
  role?: AriaRole;
  "aria-label"?: string;
}

const SCROLL_RAIL_WRAP_CLASSES: Record<ScrollRailWrapFrom, string> = {
  sm: "pr-8 sm:flex-wrap sm:overflow-visible sm:pr-0",
  md: "pr-8 md:flex-wrap md:overflow-visible md:pr-0",
  lg: "pr-8 lg:flex-wrap lg:overflow-visible lg:pr-0",
  never: "pr-8",
};

const SCROLL_RAIL_FADE_CLASSES: Record<ScrollRailWrapFrom, string> = {
  sm: "sm:hidden",
  md: "md:hidden",
  lg: "lg:hidden",
  never: "",
};

/**
 * Single-line horizontal scroll rail for chips, tabs, and filters on mobile,
 * optionally wrapping cleanly above a chosen breakpoint.
 */
export function ScrollRail({
  children,
  className,
  railClassName,
  fadeBgClassName = "from-tlc-canvas",
  wrapFrom = "md",
  role,
  "aria-label": ariaLabel,
}: ScrollRailProps) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <div
        role={role}
        aria-label={ariaLabel}
        className={cn(
          "flex flex-nowrap items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 [&>*]:shrink-0 [&>*]:whitespace-nowrap",
          SCROLL_RAIL_WRAP_CLASSES[wrapFrom],
          railClassName,
        )}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l to-transparent",
          fadeBgClassName,
          SCROLL_RAIL_FADE_CLASSES[wrapFrom],
        )}
      />
    </div>
  );
}

export type MetaListElement = "ul" | "div";
export type MetaListAlign = "left" | "center";
export type MetaListShowDotFrom = "sm" | "md" | "never";

export interface MetaListProps {
  items: ReadonlyArray<ReactNode>;
  as?: MetaListElement;
  align?: MetaListAlign;
  showDotFrom?: MetaListShowDotFrom;
  dotClassName?: string;
  itemClassName?: string;
  className?: string;
}

const META_LIST_ALIGN_CLASSES: Record<MetaListAlign, string> = {
  left: "justify-start",
  center: "justify-center",
};

const META_LIST_GAP_CLASSES: Record<MetaListShowDotFrom, string> = {
  sm: "gap-x-2.5 gap-y-1.5 sm:gap-x-2",
  md: "gap-x-2.5 gap-y-1.5 md:gap-x-2",
  never: "gap-x-2.5 gap-y-1.5",
};

const META_LIST_LI_GAP_CLASSES: Record<MetaListShowDotFrom, string> = {
  sm: "sm:gap-x-2",
  md: "md:gap-x-2",
  never: "",
};

const META_LIST_DOT_VISIBILITY_CLASSES: Record<
  Exclude<MetaListShowDotFrom, "never">,
  string
> = {
  sm: "hidden sm:inline",
  md: "hidden md:inline",
};

/**
 * Responsive metadata row that omits interpunct dots when wrapped on mobile
 * so trailing dots never orphan at line ends.
 */
export function MetaList({
  items,
  as = "div",
  align = "left",
  showDotFrom = "sm",
  dotClassName,
  itemClassName,
  className,
}: MetaListProps) {
  const visibleItems = items.filter(
    (item): item is Exclude<ReactNode, null | undefined | false> =>
      item !== null && item !== undefined && item !== false,
  );

  if (visibleItems.length === 0) {
    return null;
  }

  const Container = as;
  const dotVisibilityClass =
    showDotFrom === "never" ? null : META_LIST_DOT_VISIBILITY_CLASSES[showDotFrom];

  return (
    <Container
      className={cn(
        "flex flex-wrap items-center",
        as === "ul" && "m-0 list-none p-0",
        META_LIST_ALIGN_CLASSES[align],
        META_LIST_GAP_CLASSES[showDotFrom],
        className,
      )}
    >
      {visibleItems.map((item, index) => {
        const showDot =
          dotVisibilityClass !== null && index < visibleItems.length - 1;

        const itemNode = (
          <span
            className={cn(
              "inline-flex items-center whitespace-nowrap",
              itemClassName,
            )}
          >
            {item}
          </span>
        );

        const dotNode = showDot ? (
          <span
            aria-hidden="true"
            className={cn(
              dotVisibilityClass,
              "select-none text-tlc-muted",
              dotClassName,
            )}
          >
            ·
          </span>
        ) : null;

        if (as === "ul") {
          return (
            <li
              key={index}
              className={cn(
                "inline-flex items-center",
                META_LIST_LI_GAP_CLASSES[showDotFrom],
              )}
            >
              {itemNode}
              {dotNode}
            </li>
          );
        }

        return (
          <Fragment key={index}>
            {itemNode}
            {dotNode}
          </Fragment>
        );
      })}
    </Container>
  );
}

export type ActionBarMobileLayout = "grid-2" | "stack" | "scroll" | "auto-fit";

export interface ActionBarProps {
  children: ReactNode;
  mobileLayout?: ActionBarMobileLayout;
  fullWidthFirst?: boolean;
  className?: string;
}

const ACTION_BAR_LAYOUT_CLASSES: Record<ActionBarMobileLayout, string> = {
  "grid-2":
    "grid min-w-0 grid-cols-2 items-stretch gap-2 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:w-full [&>*]:justify-center sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 sm:[&>*]:w-auto",
  stack:
    "flex min-w-0 flex-col items-stretch gap-2 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:w-full [&>*]:justify-center sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5 sm:[&>*]:w-auto",
  scroll:
    "flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 [&>*]:shrink-0 [&>*]:whitespace-nowrap sm:flex-wrap sm:overflow-visible sm:pb-0 sm:gap-2.5",
  "auto-fit":
    "grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,148px),1fr))] items-stretch gap-2 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:w-full [&>*]:justify-center",
};

/**
 * Standardized action group that aligns 2-4 controls cleanly across mobile
 * grids/stacks/rails and desktop inline bars.
 */
export function ActionBar({
  children,
  mobileLayout = "grid-2",
  fullWidthFirst = false,
  className,
}: ActionBarProps) {
  return (
    <div
      className={cn(
        ACTION_BAR_LAYOUT_CLASSES[mobileLayout],
        mobileLayout === "grid-2" &&
          fullWidthFirst &&
          "[&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1",
        className,
      )}
    >
      {children}
    </div>
  );
}

export type MetricRowAlign = "baseline" | "center";

export interface MetricRowProps {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  align?: MetricRowAlign;
  className?: string;
  labelClassName?: string;
  valueClassName?: string;
}

/**
 * Left-label / right-value row for forms, sliders, and spec tables with
 * non-wrapping tabular numeric output.
 */
export function MetricRow({
  label,
  value,
  hint,
  align = "baseline",
  className,
  labelClassName,
  valueClassName,
}: MetricRowProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 justify-between gap-3",
        align === "center" ? "items-center" : "items-baseline",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className={cn("text-sm text-tlc-body", labelClassName)}>
          {label}
        </div>
        {hint ? (
          <div className="mt-0.5 text-xs leading-snug text-tlc-muted">
            {hint}
          </div>
        ) : null}
      </div>
      <div
        className={cn(
          "metric-value font-mono font-semibold text-right text-tlc-ink",
          valueClassName,
        )}
      >
        {value}
      </div>
    </div>
  );
}
