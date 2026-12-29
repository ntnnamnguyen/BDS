"use client";

import { MapPinned, Trash2 } from "lucide-react";

import { PresetOrCustomSelect } from "@/components/admin/PresetOrCustomSelect";
import { POI_CATEGORIES } from "@/features/pois/schemas";
import {
  POI_OPERATIONAL_STATUSES,
  POI_STATUS_META,
  type PoiOperationalStatus,
} from "@/features/pois/visuals";
import type { LocationBlockData } from "@/features/projects/schemas";

import { setOptionalProp } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";

type PoiItem = LocationBlockData["poiGroups"][number]["items"][number];

const compactMetaInputClass =
  "rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none";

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
    <div className="space-y-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
        <div className="sm:col-span-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Tên địa điểm
            </label>
            {item.poiId && (
              <span
                title={`Liên kết kho POI (${item.poiId}) — mọi thông số vẫn có thể tùy chỉnh riêng cho dự án`}
                className="inline-flex items-center gap-1 rounded-full bg-[#EDF3F0] border border-[#C5D8CF] px-2 py-0.5 text-[10px] font-semibold text-[#1F3A32]"
              >
                <MapPinned size={10} aria-hidden="true" />
                Từ kho POI
              </span>
            )}
          </div>
          <input
            type="text"
            value={item.name}
            onChange={(event) =>
              onChange({ ...item, name: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Khoảng cách</label>
          <input
            type="text"
            value={item.value}
            onChange={(event) =>
              onChange({ ...item, value: event.target.value })
            }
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
            className="p-2 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
            title="Xóa địa điểm"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 pt-0.5">
        <label className="inline-flex items-center gap-2 pt-1 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(item.highlight)}
            onChange={(event) =>
              onChange({ ...item, highlight: event.target.checked })
            }
            className="h-3.5 w-3.5 rounded border-slate-300 text-[#1F3A32] focus:ring-[#1F3A32]"
          />
          Đánh dấu điểm kết nối nổi bật
        </label>

        <div className="flex flex-wrap items-start gap-3">
          <div className="flex items-start gap-2">
            <label className="pt-1 text-[11px] font-semibold text-slate-500 whitespace-nowrap">
              Loại kết nối:
            </label>
            <PresetOrCustomSelect
              value={item.category ?? ""}
              presets={POI_CATEGORIES}
              emptyOptionLabel="Theo tên nhóm"
              ariaLabel="Loại kết nối POI"
              maxLength={80}
              customPlaceholder="Nhập loại kết nối..."
              selectClassName={compactMetaInputClass}
              inputClassName={compactMetaInputClass}
              onChange={(nextCategory) =>
                onChange(
                  setOptionalProp(
                    item,
                    "category",
                    nextCategory.trim() ? nextCategory : undefined,
                  ),
                )
              }
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-slate-500">
              Trạng thái:
            </label>
            <select
              value={item.status ?? "OPERATIONAL"}
              onChange={(event) =>
                onChange({
                  ...item,
                  status: event.target.value as PoiOperationalStatus,
                })
              }
              className={compactMetaInputClass}
            >
              {POI_OPERATIONAL_STATUSES.map((statusKey) => (
                <option key={statusKey} value={statusKey}>
                  {POI_STATUS_META[statusKey].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
