"use client";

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

function selectProjectTab(tab: "floor-plan" | "financial-lab", unitId: string) {
  window.dispatchEvent(
    new CustomEvent("ho-so-chung-cu:select-project-tab", {
      detail: { tab, unitId },
    }),
  );
}

/** Highlights up to 3 curated floor-plan units directly above the project detail tabs. */
export function FeaturedUnitsSection({
  units,
  hasFinancialLab,
}: FeaturedUnitsSectionProps) {
  const featured = units.slice(0, 3);
  if (featured.length === 0) return null;

  const gridClassName =
    featured.length === 1
      ? "grid-cols-1 md:max-w-xl"
      : featured.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
  const imageSizes =
    featured.length === 1
      ? "(max-width: 767px) 100vw, 576px"
      : featured.length === 2
        ? "(max-width: 767px) 100vw, 50vw"
        : "(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw";

  return (
    <section
      id="featured-units"
      aria-labelledby="featured-units-heading"
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2
          id="featured-units-heading"
          className="font-heading text-xl font-medium text-tlc-ink sm:text-2xl"
        >
          Phương án căn hộ nổi bật
        </h2>
      </div>

      <div className={cn("grid gap-4", gridClassName)}>
        {featured.map((unit) => {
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
              className="flex min-w-0 flex-col gap-3 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 dark:bg-tlc-surface sm:p-5"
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
        })}
      </div>
    </section>
  );
}
