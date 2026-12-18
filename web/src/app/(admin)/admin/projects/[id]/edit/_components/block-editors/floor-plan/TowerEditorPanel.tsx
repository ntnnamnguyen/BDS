"use client";

import { Plus, Trash2 } from "lucide-react";

import type { FloorPlanTower } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";
import { FloorPlateList } from "./FloorPlateList";
import { createDraftId } from "./id-helpers";
import { UnitPlanCard } from "./UnitPlanCard";

export function TowerEditorPanel({
  tower,
  canRemove,
  onUpdate,
  onRemove,
}: {
  tower: FloorPlanTower;
  canRemove: boolean;
  onUpdate: (updater: (current: FloorPlanTower) => FloorPlanTower) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-xl border border-amber-200/70 bg-amber-50/25 p-4 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid flex-1 grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <label className={labelClass}>Mã ngắn (VD: TÒA A, KHU V1)</label>
            <input
              type="text"
              value={tower.shortCode ?? ""}
              placeholder="TÒA A"
              onChange={(event) =>
                onUpdate((current) => ({
                  ...current,
                  shortCode: event.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
          <div className="md:col-span-4">
            <label className={labelClass}>Tên Tòa / Tiểu khu / Dãy</label>
            <input
              type="text"
              value={tower.name}
              placeholder="Tòa A — Lakeview Tower"
              onChange={(event) =>
                onUpdate((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
          <div className="md:col-span-5">
            <label className={labelClass}>Mô tả đặc trưng của tòa</label>
            <input
              type="text"
              value={tower.summary ?? ""}
              placeholder="Trực diện mặt hồ, sảnh thang máy riêng..."
              onChange={(event) =>
                onUpdate((current) => ({
                  ...current,
                  summary: event.target.value,
                }))
              }
              className={inputClass}
            />
          </div>
        </div>

        {canRemove && (
          <button
            type="button"
            title="Xóa tòa/tiểu khu này"
            onClick={onRemove}
            className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className={labelClass}>Quy mô tầng</label>
          <input
            type="text"
            value={tower.floors ?? ""}
            placeholder="36 tầng nổi • 3 hầm"
            onChange={(event) =>
              onUpdate((current) => ({
                ...current,
                floors: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Mật độ bố trí</label>
          <input
            type="text"
            value={tower.unitsPerFloor ?? ""}
            placeholder="8 căn / sàn (hoặc 18 căn)"
            onChange={(event) =>
              onUpdate((current) => ({
                ...current,
                unitsPerFloor: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Thang máy / Giao thông</label>
          <input
            type="text"
            value={tower.elevators ?? ""}
            placeholder="6 thang khách • 1 thang hàng"
            onChange={(event) =>
              onUpdate((current) => ({
                ...current,
                elevators: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu chuẩn / Quỹ căn</label>
          <input
            type="text"
            value={tower.handoverStandard ?? ""}
            placeholder="Liền tường cao cấp"
            onChange={(event) =>
              onUpdate((current) => ({
                ...current,
                handoverStandard: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
      </div>

      <FloorPlateList
        towerName={tower.name}
        floorPlates={tower.floorPlates ?? []}
        onChange={(nextPlates) =>
          onUpdate((current) => ({ ...current, floorPlates: nextPlates }))
        }
      />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Mặt bằng căn hộ / sản phẩm thuộc {tower.name} ({tower.plans.length})
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdate((current) => ({
                ...current,
                plans: [
                  ...current.plans,
                  {
                    id: createDraftId("plan"),
                    unitCode: `CH-0${current.plans.length + 1}`,
                    unitType: "2 Phòng ngủ",
                    floorRange: "Tầng 6 – 30",
                    title: "Căn hộ tiêu chuẩn",
                    images: [
                      {
                        src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                        alt: "Mặt bằng căn hộ",
                      },
                    ],
                    areaNet: "75 m²",
                    areaGross: "82 m²",
                    bedroom: 2,
                    bathroom: 2,
                    direction: "Đông Nam",
                    highlights: ["Thiết kế vuông vắn"],
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm mặt bằng căn
          </button>
        </div>

        {tower.plans.map((plan, planIndex) => (
          <UnitPlanCard
            key={plan.id || planIndex}
            plan={plan}
            onPatch={(updater) =>
              onUpdate((current) => ({
                ...current,
                plans: updateItemAt(current.plans, planIndex, updater),
              }))
            }
            onRemove={() =>
              onUpdate((current) => ({
                ...current,
                plans: removeItemAt(current.plans, planIndex),
              }))
            }
          />
        ))}
      </div>
    </div>
  );
}
