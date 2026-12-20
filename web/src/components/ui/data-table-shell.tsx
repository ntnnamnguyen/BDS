"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

export type DataTableShellSurface = "elevated" | "surface" | "canvas";

export interface DataTableShellProps {
  children: ReactNode;
  scrollHint?: string;
  showScrollHint?: boolean;
  stickyFirstColumn?: boolean;
  surface?: DataTableShellSurface;
  framed?: boolean;
  className?: string;
  scrollerClassName?: string;
}

type DataTableShellStyle = CSSProperties & {
  "--data-table-sticky-bg": string;
};

const SURFACE_BG_VARS: Record<DataTableShellSurface, string> = {
  elevated: "var(--tlc-elevated)",
  surface: "var(--tlc-surface)",
  canvas: "var(--tlc-canvas)",
};

const SURFACE_BG_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "bg-tlc-elevated",
  surface: "bg-tlc-surface",
  canvas: "bg-tlc-canvas",
};

const SURFACE_FADE_CLASSES: Record<DataTableShellSurface, string> = {
  elevated: "from-tlc-elevated",
  surface: "from-tlc-surface",
  canvas: "from-tlc-canvas",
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
  framed = false,
  className,
  scrollerClassName,
}: DataTableShellProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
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

  const shellStyle: DataTableShellStyle = {
    "--data-table-sticky-bg": SURFACE_BG_VARS[surface],
  };

  return (
    <div
      style={shellStyle}
      className={cn(
        "min-w-0",
        framed && [
          "overflow-hidden rounded-[4px] border border-tlc-border",
          SURFACE_BG_CLASSES[surface],
        ],
        className,
      )}
    >
      {showScrollHint && scrollState.isOverflowing ? (
        <div
          className={cn(
            "flex items-center justify-end text-xs font-medium text-tlc-muted",
            framed ? "border-b border-tlc-border px-3 py-1.5" : "mb-1.5",
          )}
        >
          <span>{scrollHint}</span>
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
            )}
          />
        ) : null}
      </div>
    </div>
  );
}
