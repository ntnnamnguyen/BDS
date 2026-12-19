"use client";

import type { FloorPlanZone } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface FloorPlanZoneSelectorProps {
  zones: readonly FloorPlanZone[];
  activeZoneIdx: number;
  onSelectZone: (zoneIndex: number) => void;
}

/** Level-1 sub-area / phase tab selector when a project spans multiple zones. */
export function FloorPlanZoneSelector({
  zones,
  activeZoneIdx,
  onSelectZone,
}: FloorPlanZoneSelectorProps) {
  return (
    <div className="mb-8 border-b border-tlc-border">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-sans text-xs font-medium text-tlc-muted">
          Chọn phân khu / khu quy hoạch
        </span>
        <span className="font-sans text-xs text-tlc-muted">
          {zones.length} phân khu
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Phân khu dự án"
        className="flex gap-2 overflow-x-auto pb-px"
      >
        {zones.map((zone, zoneIndex) => {
          const isActive = zoneIndex === activeZoneIdx;
          const zonePlanCount = zone.towers.reduce(
            (sum, tower) => sum + tower.plans.length,
            0,
          );

          return (
            <button
              key={zone.id || zone.name}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectZone(zoneIndex)}
              className={cn(
                "group relative shrink-0 cursor-pointer rounded-none border-b-2 px-5 py-3.5 text-left transition-colors",
                isActive
                  ? "border-tlc-brand-gold bg-tlc-elevated dark:bg-tlc-surface"
                  : "border-transparent bg-transparent hover:bg-tlc-elevated/60",
              )}
            >
              <div className="flex items-center gap-2">
                {zone.zoneType?.trim() && (
                  <span
                    className={cn(
                      "rounded-[4px] border px-1.5 py-0.5 font-sans text-[11px] font-medium",
                      isActive
                        ? "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine"
                        : "border-tlc-border text-tlc-muted",
                    )}
                  >
                    {zone.zoneType.trim()}
                  </span>
                )}
                <span className="font-sans text-[11px] text-tlc-muted">
                  {zone.towers.length} tòa/khu · {zonePlanCount} mẫu căn
                </span>
              </div>
              <p
                className={cn(
                  "mt-1 font-heading text-xl font-medium transition-colors",
                  isActive
                    ? "text-tlc-ink"
                    : "text-tlc-muted group-hover:text-tlc-ink",
                )}
              >
                {zone.name}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
