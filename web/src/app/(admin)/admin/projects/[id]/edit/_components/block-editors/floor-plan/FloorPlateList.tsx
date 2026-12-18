"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { FloorPlanTower } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";
import { createDraftId } from "./id-helpers";

type FloorPlate = NonNullable<FloorPlanTower["floorPlates"]>[number];

export function FloorPlateList({
  towerName,
  floorPlates,
  onChange,
}: {
  towerName: string;
  floorPlates: FloorPlate[];
  onChange: (nextPlates: FloorPlate[]) => void;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Mặt bằng tầng điển hình của {towerName} ({floorPlates.length})
        </span>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...floorPlates,
              {
                id: createDraftId("plate"),
                label: "Mặt bằng tầng điển hình",
                floorRange: "Tầng 6 – 28",
                image: {
                  src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                  alt: `Mặt bằng tầng ${towerName}`,
                },
              },
            ])
          }
          className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          <Plus size={13} aria-hidden="true" /> Thêm mặt bằng tầng
        </button>
      </div>

      {floorPlates.map((plate, plateIndex) => (
        <div
          key={plate.id || plateIndex}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start rounded-lg border border-slate-100 bg-slate-50 p-3"
        >
          <div className="md:col-span-3">
            <label className={labelClass}>Tên mặt sàn</label>
            <input
              type="text"
              value={plate.label}
              placeholder="Mặt bằng tầng thấp"
              onChange={(event) =>
                onChange(
                  updateItemAt(floorPlates, plateIndex, (item) => ({
                    ...item,
                    label: event.target.value,
                  })),
                )
              }
              className={inputClass}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelClass}>Khoảng tầng</label>
            <input
              type="text"
              value={plate.floorRange ?? ""}
              placeholder="Tầng 6 – 24"
              onChange={(event) =>
                onChange(
                  updateItemAt(floorPlates, plateIndex, (item) => ({
                    ...item,
                    floorRange: event.target.value,
                  })),
                )
              }
              className={inputClass}
            />
          </div>
          <div className="md:col-span-5">
            <label className={labelClass}>Ảnh bản vẽ mặt sàn</label>
            <MediaPickerInput
              value={plate.image.src}
              folder="floor-plans"
              onChange={(url) =>
                onChange(
                  updateItemAt(floorPlates, plateIndex, (item) => ({
                    ...item,
                    image: {
                      ...item.image,
                      src: url,
                      alt: item.image.alt || `${item.label} - ${towerName}`,
                    },
                  })),
                )
              }
            />
          </div>
          <div className="md:col-span-1 flex justify-end pt-5">
            <button
              type="button"
              onClick={() => onChange(removeItemAt(floorPlates, plateIndex))}
              className="rounded-lg p-2 text-slate-400 hover:text-red-600"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
