"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { FloorPlanTower, FloorPlanZone } from "@/features/projects/schemas";

import { removeItemAt, setOptionalProp, updateItemAt } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";
import { createDraftId } from "./id-helpers";
import { TowerEditorPanel } from "./TowerEditorPanel";

export function ZoneEditorPanel({
  zone,
  canRemoveZone,
  selectedTowerIdx,
  onSelectTowerIdx,
  onUpdateZone,
  onRemoveZone,
}: {
  zone: FloorPlanZone;
  canRemoveZone: boolean;
  selectedTowerIdx: number;
  onSelectTowerIdx: (index: number) => void;
  onUpdateZone: (updater: (current: FloorPlanZone) => FloorPlanZone) => void;
  onRemoveZone: () => void;
}) {
  const towers = zone.towers;
  const safeTowerIdx = selectedTowerIdx < towers.length ? selectedTowerIdx : 0;
  const currentTower = towers[safeTowerIdx];

  const updateTower = (
    towerIdx: number,
    updater: (current: FloorPlanTower) => FloorPlanTower,
  ) => {
    onUpdateZone((currentZone) => ({
      ...currentZone,
      towers: updateItemAt(currentZone.towers, towerIdx, updater),
    }));
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid flex-1 grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className={labelClass}>Tên Phân khu / Khu</label>
            <input
              type="text"
              value={zone.name}
              placeholder="VD: Phân khu Cao tầng — The Lake"
              onChange={(event) =>
                onUpdateZone((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelClass}>Loại hình khu</label>
            <input
              type="text"
              value={zone.zoneType ?? ""}
              placeholder="Cao tầng / Thấp tầng"
              onChange={(event) =>
                onUpdateZone((current) => ({
                  ...current,
                  zoneType: event.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
          <div className="md:col-span-4">
            <label className={labelClass}>Mô tả ngắn phân khu</label>
            <input
              type="text"
              value={zone.summary ?? ""}
              placeholder="Quy mô, vị trí hoặc định vị phân khu"
              onChange={(event) =>
                onUpdateZone((current) => ({
                  ...current,
                  summary: event.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
        </div>

        {canRemoveZone && (
          <button
            type="button"
            title="Xóa phân khu này"
            onClick={onRemoveZone}
            className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div>
        <label className={labelClass}>
          Ảnh tổng mặt bằng riêng của Phân khu này (tùy chọn)
        </label>
        <MediaPickerInput
          value={zone.masterPlanImage?.src ?? ""}
          folder="floor-plans"
          onChange={(url) =>
            onUpdateZone((current) => {
              if (!url.trim()) {
                return setOptionalProp(current, "masterPlanImage", undefined);
              }
              const existingCaption = current.masterPlanImage?.caption;
              return {
                ...current,
                masterPlanImage: {
                  src: url,
                  alt:
                    current.masterPlanImage?.alt ||
                    `Tổng mặt bằng ${current.name}`,
                  ...(existingCaption ? { caption: existingCaption } : {}),
                },
              };
            })
          }
        />
      </div>

      <div className="border-t border-slate-200 pt-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Cấp 2 — Các Tòa / Tiểu khu thuộc {zone.name} ({towers.length})
          </h5>
          <button
            type="button"
            onClick={() => {
              const nextIndex = towers.length + 1;
              onUpdateZone((current) => ({
                ...current,
                towers: [
                  ...current.towers,
                  {
                    id: createDraftId("tower"),
                    shortCode: `TÒA ${nextIndex}`,
                    name: `Tòa ${nextIndex}`,
                    floors: "30 tầng nổi",
                    unitsPerFloor: "8 căn / sàn",
                    plans: [
                      {
                        id: createDraftId("plan"),
                        unitCode: `T${nextIndex}-01`,
                        unitType: "2 Phòng ngủ",
                        title: "Căn hộ tiêu chuẩn 2PN",
                        images: [
                          {
                            src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                            alt: "Mặt bằng căn hộ",
                          },
                        ],
                        areaNet: "70 m²",
                        areaGross: "77 m²",
                        bedroom: 2,
                        bathroom: 2,
                        direction: "Đông Nam",
                        highlights: ["Logia thông thoáng"],
                      },
                    ],
                  },
                ],
              }));
              onSelectTowerIdx(towers.length);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            <Plus size={14} aria-hidden="true" /> Thêm Tòa / Tiểu khu
          </button>
        </div>

        {towers.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {towers.map((tower, towerIndex) => {
              const active = towerIndex === safeTowerIdx;
              return (
                <button
                  key={tower.id || towerIndex}
                  type="button"
                  onClick={() => onSelectTowerIdx(towerIndex)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-amber-700 bg-amber-700 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400"
                  }`}
                >
                  {tower.shortCode
                    ? `${tower.shortCode} · ${tower.name}`
                    : tower.name}{" "}
                  ({tower.plans.length})
                </button>
              );
            })}
          </div>
        )}

        {currentTower && (
          <TowerEditorPanel
            tower={currentTower}
            canRemove={towers.length > 1}
            onUpdate={(updater) => updateTower(safeTowerIdx, updater)}
            onRemove={() => {
              onUpdateZone((current) => ({
                ...current,
                towers: removeItemAt(current.towers, safeTowerIdx),
              }));
              onSelectTowerIdx(Math.max(0, safeTowerIdx - 1));
            }}
          />
        )}
      </div>
    </div>
  );
}
