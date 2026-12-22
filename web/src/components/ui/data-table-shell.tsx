"use client";

import { Maximize2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type DataTableShellSurface = "elevated" | "surface" | "canvas";

export interface DataTableShellProps {
  children: ReactNode;
  scrollHint?: string;
  showScrollHint?: boolean;
  stickyFirstColumn?: boolean;
  surface?: DataTableShellSurface;
  darkSurface?: DataTableShellSurface;
  framed?: boolean;
  className?: string;
  scrollerClassName?: string;
  expandable?: boolean;
  alwaysShowExpand?: boolean;
  expandTitle?: string;
  expandSubtitle?: string;
  renderExpanded?: () => ReactNode;
}

const STICKY_BG_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "[--data-table-sticky-bg:var(--tlc-elevated)]",
  surface: "[--data-table-sticky-bg:var(--tlc-surface)]",
  canvas: "[--data-table-sticky-bg:var(--tlc-canvas)]",
};

const DARK_STICKY_BG_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "dark:[--data-table-sticky-bg:var(--tlc-elevated)]",
  surface: "dark:[--data-table-sticky-bg:var(--tlc-surface)]",
  canvas: "dark:[--data-table-sticky-bg:var(--tlc-canvas)]",
};

const SURFACE_BG_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "bg-tlc-elevated",
  surface: "bg-tlc-surface",
  canvas: "bg-tlc-canvas",
};

const DARK_SURFACE_BG_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "dark:bg-tlc-elevated",
  surface: "dark:bg-tlc-surface",
  canvas: "dark:bg-tlc-canvas",
};

const SURFACE_FADE_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "from-tlc-elevated",
  surface: "from-tlc-surface",
  canvas: "from-tlc-canvas",
};

const DARK_SURFACE_FADE_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "dark:from-tlc-elevated",
  surface: "dark:from-tlc-surface",
  canvas: "dark:from-tlc-canvas",
};

/**
 * Horizontal scroll wrapper for wide public data tables with automatic overflow
 * detection, right-edge fade cue, and optional sticky first column styling.
 *
 * Do NOT wrap vertical `sticky thead` matrices such as `ComparisonTableGroups.tsx`
 * (those must keep `overflow-x-clip` so vertical sticky headers stay pinned to the viewport).
 */
export function DataTableShell({
  children,
  scrollHint = "Vuốt ngang để xem đủ cột →",
  showScrollHint = true,
  stickyFirstColumn = false,
  surface = "elevated",
  darkSurface,
  framed = false,
  className,
  scrollerClassName,
  expandable = true,
  alwaysShowExpand = false,
  expandTitle,
  expandSubtitle,
  renderExpanded,
}: DataTableShellProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [scrollState, setScrollState] = useState({
    isOverflowing: false,
    canScrollRight: false,
  });

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const updateScrollState = () => {
      const isOverflowing = el.scrollWidth > el.clientWidth + 2;
      const canScrollRight =
        isOverflowing && el.scrollLeft + el.clientWidth < el.scrollWidth - 2;

      setScrollState((prev) =>
        prev.isOverflowing === isOverflowing &&
        prev.canScrollRight === canScrollRight
          ? prev
          : { isOverflowing, canScrollRight },
      );
    };

    updateScrollState();

    el.addEventListener("scroll", updateScrollState, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateScrollState);
      resizeObserver.observe(el);
      if (el.firstElementChild) {
        resizeObserver.observe(el.firstElementChild);
      }
    }

    const handleWindowResize = () => updateScrollState();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", handleWindowResize, { passive: true });
    }

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      resizeObserver?.disconnect();
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", handleWindowResize);
      }
    };
  }, []);

  const showHint = showScrollHint && scrollState.isOverflowing;
  const showExpandButton =
    expandable !== false && (scrollState.isOverflowing || alwaysShowExpand);

  return (
    <div
      className={cn(
        "min-w-0",
        STICKY_BG_CLASSES[surface],
        darkSurface && DARK_STICKY_BG_CLASSES[darkSurface],
        framed && [
          "overflow-hidden rounded-[4px] border border-tlc-border",
          SURFACE_BG_CLASSES[surface],
          darkSurface && DARK_SURFACE_BG_CLASSES[darkSurface],
        ],
        className,
      )}
    >
      {showHint || showExpandButton ? (
        <div
          className={cn(
            "no-print flex items-center gap-3 text-xs font-medium text-tlc-muted",
            showHint ? "justify-between" : "justify-end",
            framed ? "border-b border-tlc-border px-3 py-1.5" : "mb-1.5",
          )}
        >
          {showHint ? (
            <span className="min-w-0 truncate">{scrollHint}</span>
          ) : null}
          {showExpandButton ? (
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className="no-print inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Mở rộng</span>
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="relative min-w-0">
        <div
          ref={scrollerRef}
          className={cn(
            "min-w-0 overflow-x-auto",
            stickyFirstColumn && "data-table-sticky-first",
            scrollerClassName,
          )}
        >
          {children}
        </div>
        {scrollState.canScrollRight ? (
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l to-transparent",
              SURFACE_FADE_CLASSES[surface],
              darkSurface && DARK_SURFACE_FADE_CLASSES[darkSurface],
            )}
          />
        ) : null}
      </div>

      {expandable !== false ? (
        <Dialog open={isExpanded} onOpenChange={setIsExpanded}>
          {isExpanded ? (
            <DialogContent
              className={cn(
                "flex h-[100dvh] max-h-[100dvh] w-screen max-w-none flex-col gap-3 rounded-none border-tlc-border bg-tlc-elevated p-3 text-tlc-ink sm:h-auto sm:max-h-[90dvh] sm:w-[96vw] sm:max-w-6xl sm:rounded-[4px] sm:p-6",
                SURFACE_BG_CLASSES[surface],
                darkSurface && DARK_SURFACE_BG_CLASSES[darkSurface],
              )}
            >
              <DialogHeader className="shrink-0 pr-10 text-left">
                <DialogTitle className="font-heading text-lg font-medium text-tlc-ink">
                  {expandTitle ?? "Chi tiết bảng số liệu"}
                </DialogTitle>
                {expandSubtitle ? (
                  <DialogDescription className="text-xs text-tlc-muted">
                    {expandSubtitle}
                  </DialogDescription>
                ) : (
                  <DialogDescription className="sr-only">
                    Chế độ xem mở rộng toàn bộ các cột của bảng số liệu.
                  </DialogDescription>
                )}
              </DialogHeader>
              <div
                className={cn(
                  "min-h-0 min-w-0 flex-1 overflow-auto",
                  !renderExpanded && [
                    "rounded-[4px] border border-tlc-border",
                    SURFACE_BG_CLASSES[surface],
                    darkSurface && DARK_SURFACE_BG_CLASSES[darkSurface],
                  ],
                  STICKY_BG_CLASSES[surface],
                  darkSurface && DARK_STICKY_BG_CLASSES[darkSurface],
                  stickyFirstColumn && "data-table-sticky-first",
                )}
              >
                {renderExpanded ? renderExpanded() : children}
              </div>
            </DialogContent>
          ) : null}
        </Dialog>
      ) : null}
    </div>
  );
}
