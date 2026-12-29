"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import type {
  FloorPlanBlockData,
  FloorPlanZone,
} from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "./array-helpers";
import { FloorPlanHeaderFields } from "./floor-plan/FloorPlanHeaderFields";
import { createDraftId } from "./floor-plan/id-helpers";
import { ZoneEditorPanel } from "./floor-plan/ZoneEditorPanel";

export function FloorPlanFields({
  data,
  onChange,
}: {
  data: FloorPlanBlockData;
  onChange: (next: FloorPlanBlockData) => void;
}) {
  const zones = normalizeFloorPlanZones(data);
  const featuredCount = zones.reduce(
    (sum, zone) =>
      sum +
      zone.towers.reduce(
        (towerSum, tower) =>
          towerSum + tower.plans.filter((plan) => plan.isFeatured).length,
        0,
      ),
    0,
  );
  const [selectedZoneIdx, setSelectedZoneIdx] = useState(0);
  const [selectedTowerIdx, setSelectedTowerIdx] = useState(0);

  const safeZoneIdx = selectedZoneIdx < zones.length ? selectedZoneIdx : 0;
  const currentZone = zones[safeZoneIdx];

  const commitZones = (nextZones: FloorPlanZone[]) => {
    onChange({
      ...data,
      zones: nextZones,
      tabs: [],
    });
  };

  const handleAddZone = () => {
    const nextZones: FloorPlanZone[] = [
      ...zones,
      {
        id: createDraftId("zone"),
        name: `Phân khu ${zones.length + 1}`,
        zoneType: "Cao tầng",
        summary: "",
        towers: [
          {
            id: createDraftId("tower"),
            shortCode: "TÒA MỚI",
            name: "Tòa điển hình",
            plans: [
              {
                id: createDraftId("plan"),
                unitCode: "CH-01",
                unitType: "2 Phòng ngủ",
                title: "Căn hộ tiêu chuẩn 2PN",
                images: [
                  {
                    src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                    alt: "Mặt bằng căn hộ",
                  },
                ],
                areaNet: "72 m²",
                areaGross: "80 m²",
                bedroom: 2,
                bathroom: 2,
                direction: "Đông Nam",
                highlights: ["Thiết kế vuông vắn"],
              },
            ],
          },
        ],
      },
    ];
    commitZones(nextZones);
    setSelectedZoneIdx(nextZones.length - 1);
    setSelectedTowerIdx(0);
  };

  return (
    <div className="space-y-6">
      <FloorPlanHeaderFields data={data} onChange={onChange} />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
              <span>Cấp 1 — Phân khu / Khu quy hoạch ({zones.length})</span>
              {featuredCount > 0 && (
                <span className="rounded bg-[#EDF3F0] px-2 py-0.5 text-[11px] font-semibold normal-case tracking-normal text-[#1F3A32] tabular-nums">
                  · {featuredCount} căn nổi bật
                </span>
              )}
            </h4>
            <p className="text-[11px] text-slate-500">
              Nếu dự án chỉ có 1 khu chung (nhiều tòa), chỉ cần giữ 1 phân khu —
              trang công khai sẽ tự ẩn thanh chọn khu và hiện thẳng các Tòa.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddZone}
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm Khu / Phân khu
          </button>
        </div>

        {zones.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {zones.map((zone, zoneIndex) => {
              const active = zoneIndex === safeZoneIdx;
              return (
                <button
                  key={zone.id || zoneIndex}
                  type="button"
                  onClick={() => {
                    setSelectedZoneIdx(zoneIndex);
                    setSelectedTowerIdx(0);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {zone.name || `Phân khu #${zoneIndex + 1}`} (
                  {zone.towers.length} tòa/khu)
                </button>
              );
            })}
          </div>
        )}

        {currentZone && (
          <ZoneEditorPanel
            zone={currentZone}
            canRemoveZone={zones.length > 1}
            selectedTowerIdx={selectedTowerIdx}
            onSelectTowerIdx={setSelectedTowerIdx}
            onUpdateZone={(updater) =>
              commitZones(updateItemAt(zones, safeZoneIdx, updater))
            }
            onRemoveZone={() => {
              commitZones(removeItemAt(zones, safeZoneIdx));
              setSelectedZoneIdx(Math.max(0, safeZoneIdx - 1));
              setSelectedTowerIdx(0);
            }}
          />
        )}
      </div>
    </div>
  );
}
