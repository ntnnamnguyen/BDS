"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import { MetaList } from "@/components/ui/layout-primitives";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import { getProjectImageSource } from "@/features/projects/image";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

interface FeaturedUnitsSectionProps {
  units: readonly FloorPlanSelectableUnit[];
  hasFinancialLab: boolean;
}

const SCROLL_TOLERANCE_PX = 4;
const CARD_GAP_PX = 16;

function selectProjectTab(tab: "floor-plan" | "financial-lab", unitId: string) {
  window.dispatchEvent(
    new CustomEvent("ho-so-chung-cu:select-project-tab", {
      detail: { tab, unitId },
    }),
  );
}

/** Displays all curated floor-plan units in a horizontal snap-scroll rail directly above project tabs. */
export function FeaturedUnitsSection({
  units,
  hasFinancialLab,
}: FeaturedUnitsSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({
    canScroll: false,
    canPrev: false,
    canNext: false,
  });

  const isScrollableCount = units.length >= 2;

  const updateScrollState = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      setScrollState((prev) =>
        prev.canScroll || prev.canPrev || prev.canNext
          ? { canScroll: false, canPrev: false, canNext: false }
          : prev,
      );
      return;
    }

    const maxScrollLeft = track.scrollWidth - track.clientWidth;
    const canScroll = maxScrollLeft > SCROLL_TOLERANCE_PX;
    const canPrev = canScroll && track.scrollLeft > SCROLL_TOLERANCE_PX;
    const canNext =
      canScroll && track.scrollLeft < maxScrollLeft - SCROLL_TOLERANCE_PX;

    setScrollState((prev) =>
      prev.canScroll === canScroll &&
      prev.canPrev === canPrev &&
      prev.canNext === canNext
        ? prev
        : { canScroll, canPrev, canNext },
    );
  }, []);

  useEffect(() => {
    if (!isScrollableCount) return;

    const rafId = window.requestAnimationFrame(updateScrollState);
    const track = trackRef.current;
    if (!track) {
      return () => window.cancelAnimationFrame(rafId);
    }

    track.addEventListener("scroll", updateScrollState, { passive: true });
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateScrollState);
      resizeObserver.observe(track);
    } else {
      window.addEventListener("resize", updateScrollState);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      track.removeEventListener("scroll", updateScrollState);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener("resize", updateScrollState);
      }
    };
  }, [isScrollableCount, units.length, updateScrollState]);

  const scrollTrack = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;

    const firstCard = track.querySelector<HTMLElement>("article");
    const step = firstCard
      ? firstCard.offsetWidth + CARD_GAP_PX
      : Math.max(280, Math.round(track.clientWidth * 0.85));
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    track.scrollBy({
      left: direction * step,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  if (units.length === 0) return null;

  const isSingle = units.length === 1;
  const cardWidthClassName =
    units.length === 2
      ? "w-[85%] max-w-[340px] md:w-[calc((100%-1rem)/2)] md:max-w-none"
      : "w-[85%] max-w-[340px] md:w-[calc((100%-1rem)/2)] md:max-w-none lg:w-[calc((100%-2rem)/3)]";
  const imageSizes = isSingle
    ? "(max-width: 767px) 100vw, 576px"
    : units.length === 2
      ? "(max-width: 767px) 85vw, 50vw"
      : "(max-width: 767px) 85vw, (max-width: 1023px) 50vw, 33vw";

  const renderCard = (unit: FloorPlanSelectableUnit) => {
    const quickSpecs = [
      unit.areaNet || null,
      typeof unit.bedroom === "number" ? `${unit.bedroom} PN` : null,
      unit.direction?.trim() || null,
    ];
    const featuredLabel = unit.featuredLabel?.trim();
    const unitCode = unit.unitCode?.trim();
    const featuredReason = unit.featuredReason?.trim();
    const thumbnailSrc = unit.thumbnailSrc?.trim()
      ? getProjectImageSource(unit.thumbnailSrc)
      : null;

    return (
      <article
        key={unit.id}
        className={cn(
          "flex min-w-0 flex-col gap-3 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 dark:bg-tlc-surface sm:p-5",
          !isSingle && cn("shrink-0 snap-start", cardWidthClassName),
        )}
      >
        {thumbnailSrc && (
          <button
            type="button"
            onClick={() => selectProjectTab("floor-plan", unit.id)}
            aria-label={`Xem mặt bằng ${unit.unitTitle}`}
            className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-none border border-tlc-border/70 bg-tlc-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine focus-visible:ring-offset-2"
          >
            <ResponsiveImage
              src={thumbnailSrc}
              alt={`Mặt bằng ${unit.unitTitle}`}
              preset="card"
              fill
              sizes={imageSizes}
              className="rounded-none object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </button>
        )}
        {(featuredLabel || unitCode) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {featuredLabel ? (
              <span className="rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint px-2 py-0.5 text-[11px] font-medium text-tlc-pine">
                {featuredLabel}
              </span>
            ) : (
              <span />
            )}
            {unitCode && (
              <span className="metric-value max-w-full truncate rounded-[4px] border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[11px] font-medium text-tlc-muted dark:bg-tlc-canvas">
                {unitCode}
              </span>
            )}
          </div>
        )}

        <h3 className="font-heading text-base font-medium leading-snug text-tlc-ink sm:text-lg">
          {unit.unitTitle}
        </h3>

        <MetaList
          items={quickSpecs}
          className="text-xs text-tlc-muted"
          showDotFrom="sm"
        />

        {typeof unit.estimatedPrice === "number" && (
          <div className="flex min-w-0 items-baseline justify-between gap-3 border-t border-tlc-border/70 pt-3">
            <span className="min-w-0 text-xs text-tlc-muted">
              Giá tham khảo
            </span>
            <span className="metric-value font-sans text-base font-semibold text-tlc-ink sm:text-lg">
              {formatCompactVnd(unit.estimatedPrice)}
            </span>
          </div>
        )}

        {featuredReason && (
          <p className="text-xs leading-relaxed text-tlc-body">
            {featuredReason}
          </p>
        )}

        <div
          className={cn(
            "mt-auto grid gap-2 pt-1",
            hasFinancialLab ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          <button
            type="button"
            onClick={() => selectProjectTab("floor-plan", unit.id)}
            className="inline-flex min-w-0 items-center justify-center whitespace-nowrap rounded-[4px] border border-tlc-pine bg-tlc-pine px-3 py-2 text-xs font-medium text-tlc-pine-on transition-opacity hover:opacity-90"
          >
            Xem mặt bằng
          </button>
          {hasFinancialLab && (
            <button
              type="button"
              onClick={() => selectProjectTab("financial-lab", unit.id)}
              className="inline-flex min-w-0 items-center justify-center whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-3 py-2 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas"
            >
              Tính dòng tiền
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <section
      id="featured-units"
      aria-labelledby="featured-units-heading"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2
          id="featured-units-heading"
          className="min-w-0 font-heading text-xl font-medium text-tlc-ink sm:text-2xl"
        >
          Phương án căn hộ nổi bật
        </h2>

        {isScrollableCount && scrollState.canScroll && (
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs font-medium tabular-nums text-tlc-muted">
              {units.length} căn
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                disabled={!scrollState.canPrev}
                aria-label="Cuộn sang trái"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:cursor-not-allowed disabled:opacity-40 dark:bg-tlc-surface"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                disabled={!scrollState.canNext}
                aria-label="Cuộn sang phải"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:cursor-not-allowed disabled:opacity-40 dark:bg-tlc-surface"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {isSingle ? (
        <div className="grid grid-cols-1 md:max-w-xl">
          {renderCard(units[0]!)}
        </div>
      ) : (
        <div className="relative min-w-0">
          <div
            ref={trackRef}
            role="region"
            aria-label="Danh sách phương án căn hộ nổi bật"
            className="flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {units.map(renderCard)}
          </div>
          {scrollState.canNext && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-tlc-canvas to-transparent transition-opacity"
            />
          )}
        </div>
      )}
    </section>
  );
}
