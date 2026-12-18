"use client";

import { Building2, Layers } from "lucide-react";

import { ScrollRail } from "@/components/ui/layout-primitives";
import type {
  FloorPlanImage,
  FloorPlanPlate,
  FloorPlanTower,
  FloorPlanZone,
} from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

export type BlueprintViewMode = "unit" | "floorPlate" | "masterPlan";

interface TowerSpecItem {
  label: string;
  value: string;
}

interface FloorPlanTowerHeaderProps {
  currentZone: FloorPlanZone;
  currentTower: FloorPlanTower;
  towers: readonly FloorPlanTower[];
  activeTowerIdx: number;
  floorPlates: readonly FloorPlanPlate[];
  activeMasterPlan: FloorPlanImage | undefined;
  effectiveViewMode: BlueprintViewMode;
  towerSpecItems: readonly TowerSpecItem[];
  onSelectTower: (towerIndex: number) => void;
  onSelectViewMode: (mode: BlueprintViewMode) => void;
}

/** Level-2 tower switcher, blueprint mode tabs, and tower density specs bar. */
export function FloorPlanTowerHeader({
  currentZone,
  currentTower,
  towers,
  activeTowerIdx,
  floorPlates,
  activeMasterPlan,
  effectiveViewMode,
  towerSpecItems,
  onSelectTower,
  onSelectViewMode,
}: FloorPlanTowerHeaderProps) {
  const hasMultipleTowers = towers.length > 1;
  const towerShort = currentTower.shortCode?.trim();
  const towerSummary = currentTower.summary?.trim();

  return (
    <div className="mb-10 border border-tlc-border bg-tlc-elevated">
      <div className="flex flex-col justify-between gap-4 border-b border-tlc-border p-4 lg:flex-row lg:items-center lg:px-6">
        {hasMultipleTowers ? (
          <div className="min-w-0 flex-1 space-y-2">
            <span className="inline-flex items-center gap-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-muted">
              <Building2 className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
              Tòa / Tiểu khu:
            </span>
            <ScrollRail
              wrapFrom="md"
              fadeBgClassName="from-tlc-elevated"
              role="group"
              aria-label="Chọn tòa hoặc tiểu khu"
            >
              {towers.map((tower, towerIndex) => {
                const isSelected = towerIndex === activeTowerIdx;
                return (
                  <button
                    key={tower.id || tower.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectTower(towerIndex)}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap border px-4 py-2.5 text-left transition-all",
                      isSelected
                        ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                        : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine",
                    )}
                  >
                    {tower.shortCode?.trim() && (
                      <span
                        className={cn(
                          "font-sans text-[10px] font-bold uppercase tracking-[0.2em]",
                          isSelected ? "text-tlc-pine-on/80" : "text-tlc-pine",
                        )}
                      >
                        {tower.shortCode.trim()}
                      </span>
                    )}
                    <span className="font-sans text-xs font-medium">
                      {tower.name}
                    </span>
                    <span
                      className={cn(
                        "metric-value font-sans text-[10px]",
                        isSelected ? "text-tlc-pine-on/80" : "text-tlc-muted",
                      )}
                    >
                      ({tower.plans.length})
                    </span>
                  </button>
                );
              })}
            </ScrollRail>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2.5">
            <Building2 className="h-4 w-4 shrink-0 text-tlc-pine" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-serif text-xl text-tlc-ink">
                {currentTower.name}
              </p>
              {currentZone.summary && (
                <p className="font-sans text-xs text-tlc-muted">
                  {currentZone.summary}
                </p>
              )}
            </div>
          </div>
        )}

        {(floorPlates.length > 0 || activeMasterPlan) && (
          <ScrollRail
            wrapFrom="md"
            fadeBgClassName="from-tlc-surface"
            role="tablist"
            aria-label="Chế độ xem mặt bằng"
            className="border border-tlc-border bg-tlc-surface p-1 lg:shrink-0"
            railClassName="gap-1.5 pb-0"
          >
            {currentTower.plans.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveViewMode === "unit"}
                onClick={() => onSelectViewMode("unit")}
                className={cn(
                  "shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                  effectiveViewMode === "unit"
                    ? "bg-tlc-elevated text-tlc-ink shadow-2xs"
                    : "text-tlc-muted hover:text-tlc-ink",
                )}
              >
                Mặt bằng căn ({currentTower.plans.length})
              </button>
            )}
            {floorPlates.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveViewMode === "floorPlate"}
                onClick={() => onSelectViewMode("floorPlate")}
                className={cn(
                  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3.5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                  effectiveViewMode === "floorPlate"
                    ? "bg-tlc-elevated text-tlc-ink shadow-2xs"
                    : "text-tlc-muted hover:text-tlc-ink",
                )}
              >
                <Layers className="h-3 w-3 text-tlc-pine" aria-hidden="true" />
                Mặt bằng tầng ({floorPlates.length})
              </button>
            )}
            {activeMasterPlan && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveViewMode === "masterPlan"}
                onClick={() => onSelectViewMode("masterPlan")}
                className={cn(
                  "shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                  effectiveViewMode === "masterPlan"
                    ? "bg-tlc-elevated text-tlc-ink shadow-2xs"
                    : "text-tlc-muted hover:text-tlc-ink",
                )}
              >
                Tổng mặt bằng
              </button>
            )}
          </ScrollRail>
        )}
      </div>

      {(towerSummary || towerSpecItems.length > 0) && (
        <div className="grid grid-cols-1 divide-y divide-tlc-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {towerSummary && (
            <div
              className={cn(
                "p-4 lg:px-6",
                towerSpecItems.length > 0 ? "lg:col-span-5" : "lg:col-span-12",
              )}
            >
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-tlc-pine">
                Đặc trưng {towerShort || currentTower.name}
              </p>
              <p className="mt-1 font-sans text-xs leading-relaxed text-tlc-muted">
                {towerSummary}
              </p>
            </div>
          )}

          {towerSpecItems.length > 0 && (
            <div
              className={cn(
                "grid grid-cols-2 divide-x divide-y divide-tlc-border sm:grid-cols-4 sm:divide-y-0",
                towerSummary ? "lg:col-span-7" : "lg:col-span-12",
              )}
            >
              {towerSpecItems.map((spec) => (
                <div key={spec.label} className="p-4 lg:px-5">
                  <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-tlc-muted">
                    {spec.label}
                  </p>
                  <p className="mt-1 font-serif text-lg font-medium text-tlc-ink">
                    {spec.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
