"use client";

import { Plus, Trash2 } from "lucide-react";

import { PresetOrCustomSelect } from "@/components/admin/PresetOrCustomSelect";
import { POI_CATEGORIES } from "@/features/pois/schemas";
import type { LocationBlockData } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";
import { PoiItemRow } from "./PoiItemRow";

type PoiGroup = LocationBlockData["poiGroups"][number];

export function PoiGroupCard({
  group,
  groupIndex,
  defaultCoordinates,
  onChange,
  onRemove,
}: {
  group: PoiGroup;
  groupIndex: number;
  defaultCoordinates: { lat: number; lng: number };
  onChange: (next: PoiGroup) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <label className={labelClass}>Tên nhóm POI #{groupIndex + 1}</label>
          <PresetOrCustomSelect
            value={group.groupName}
            presets={POI_CATEGORIES}
            ariaLabel={`Tên nhóm POI #${groupIndex + 1}`}
            customPlaceholder="VD: Kết nối sân bay / Ngoại khu..."
            selectClassName={inputClass}
            inputClassName={inputClass}
            onChange={(nextName) =>
              onChange({ ...group, groupName: nextName })
            }
          />
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="mt-5 p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
          title="Xóa nhóm POI"
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-2 pl-3 border-l-2 border-[#C5D8CF]">
        {group.items.map((item, itemIndex) => (
          <PoiItemRow
            key={itemIndex}
            item={item}
            onChange={(nextItem) =>
              onChange({
                ...group,
                items: updateItemAt(group.items, itemIndex, () => nextItem),
              })
            }
            onRemove={() =>
              onChange({
                ...group,
                items: removeItemAt(group.items, itemIndex),
              })
            }
          />
        ))}

        <button
          type="button"
          onClick={() =>
            onChange({
              ...group,
              items: [
                ...group.items,
                {
                  name: "Địa điểm kết nối",
                  value: "5",
                  unit: "min",
                  coordinates: { ...defaultCoordinates },
                },
              ],
            })
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:text-[#162B25] cursor-pointer"
        >
          <Plus size={13} aria-hidden="true" /> Thêm địa điểm vào nhóm
        </button>
      </div>
    </div>
  );
}
