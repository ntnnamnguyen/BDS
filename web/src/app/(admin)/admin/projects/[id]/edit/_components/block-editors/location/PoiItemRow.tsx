"use client";

import { Trash2 } from "lucide-react";

import type { LocationBlockData } from "@/features/projects/schemas";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";

type PoiItem = LocationBlockData["poiGroups"][number]["items"][number];

export function PoiItemRow({
  item,
  onChange,
  onRemove,
}: {
  item: PoiItem;
  onChange: (next: PoiItem) => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-lg border border-slate-100">
      <div className="sm:col-span-4">
        <label className={labelClass}>Tên địa điểm</label>
        <input
          type="text"
          value={item.name}
          onChange={(event) => onChange({ ...item, name: event.target.value })}
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass}>Khoảng cách</label>
        <input
          type="text"
          value={item.value}
          onChange={(event) => onChange({ ...item, value: event.target.value })}
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass}>Đơn vị</label>
        <select
          value={item.unit}
          onChange={(event) =>
            onChange({
              ...item,
              unit: event.target.value as "min" | "km" | "m",
            })
          }
          className={inputClass}
        >
          <option value="min">Phút (min)</option>
          <option value="km">Km</option>
          <option value="m">Mét (m)</option>
        </select>
      </div>
      <div className="sm:col-span-3 grid grid-cols-2 gap-1">
        <div>
          <label className={labelClass}>Lat</label>
          <input
            type="number"
            step="any"
            value={item.coordinates.lat}
            onChange={(event) =>
              onChange({
                ...item,
                coordinates: {
                  ...item.coordinates,
                  lat: Number(event.target.value) || 0,
                },
              })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Lng</label>
          <input
            type="number"
            step="any"
            value={item.coordinates.lng}
            onChange={(event) =>
              onChange({
                ...item,
                coordinates: {
                  ...item.coordinates,
                  lng: Number(event.target.value) || 0,
                },
              })
            }
            className={inputClass}
          />
        </div>
      </div>
      <div className="sm:col-span-1 flex justify-end">
        <button
          type="button"
          onClick={onRemove}
          className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
          title="Xóa địa điểm"
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
