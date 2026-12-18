"use client";

import { Plus, Trash2 } from "lucide-react";

import type { LocationBlockData } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "./array-helpers";
import { PoiGroupCard } from "./location/PoiGroupCard";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function LocationFields({
  data,
  onChange,
}: {
  data: LocationBlockData;
  onChange: (next: LocationBlockData) => void;
}) {
  const updateMapConfig = (
    patch: Partial<Pick<LocationBlockData["mapConfig"], "lat" | "lng" | "zoom" | "style" | "address">>,
  ) => {
    onChange({
      ...data,
      mapConfig: { ...data.mapConfig, ...patch },
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tagline</label>
          <input
            type="text"
            value={data.tagline}
            onChange={(event) =>
              onChange({ ...data, tagline: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề chính (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(event) =>
              onChange({ ...data, heading: event.target.value })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Mô tả vị trí</label>
        <textarea
          rows={3}
          value={data.description}
          onChange={(event) =>
            onChange({ ...data, description: event.target.value })
          }
          className={inputClass}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
          Cấu hình Bản đồ (MapConfig)
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className={labelClass}>Địa chỉ hiển thị</label>
            <input
              type="text"
              value={data.mapConfig.address}
              onChange={(event) =>
                updateMapConfig({ address: event.target.value })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Vĩ độ (Latitude)</label>
            <input
              type="number"
              step="any"
              value={data.mapConfig.lat}
              onChange={(event) =>
                updateMapConfig({ lat: Number(event.target.value) || 0 })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Kinh độ (Longitude)</label>
            <input
              type="number"
              step="any"
              value={data.mapConfig.lng}
              onChange={(event) =>
                updateMapConfig({ lng: Number(event.target.value) || 0 })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Độ phóng đại (Zoom 0 - 24)</label>
            <input
              type="number"
              min={0}
              max={24}
              value={data.mapConfig.zoom}
              onChange={(event) =>
                updateMapConfig({
                  zoom: Math.min(24, Math.max(0, Number(event.target.value) || 14)),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Giao diện Bản đồ (Map Style)</label>
            <select
              value={data.mapConfig.style}
              onChange={(event) =>
                updateMapConfig({
                  style: event.target.value as LocationBlockData["mapConfig"]["style"],
                })
              }
              className={inputClass}
            >
              <option value="luxury-dark">Luxury Dark</option>
              <option value="minimal-light">Minimal Light</option>
              <option value="satellite">Satellite (Vệ tinh)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
            Cấu hình Địa điểm lân cận (POI Groups)
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                poiGroups: [
                  ...data.poiGroups,
                  {
                    groupName: "Nhóm kết nối mới",
                    items: [
                      {
                        name: "Địa điểm mới",
                        value: "10",
                        unit: "min",
                        coordinates: {
                          lat: data.mapConfig.lat,
                          lng: data.mapConfig.lng,
                        },
                        highlight: false,
                      },
                    ],
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm nhóm POI
          </button>
        </div>

        {data.poiGroups.map((group, groupIndex) => (
          <PoiGroupCard
            key={groupIndex}
            group={group}
            groupIndex={groupIndex}
            defaultCoordinates={{
              lat: data.mapConfig.lat,
              lng: data.mapConfig.lng,
            }}
            onChange={(nextGroup) =>
              onChange({
                ...data,
                poiGroups: updateItemAt(
                  data.poiGroups,
                  groupIndex,
                  () => nextGroup,
                ),
              })
            }
            onRemove={() =>
              onChange({
                ...data,
                poiGroups: removeItemAt(data.poiGroups, groupIndex),
              })
            }
          />
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
            Điểm nhấn vị trí (Highlights)
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                highlights: [
                  ...data.highlights,
                  { title: "Điểm nhấn mới", content: "Mô tả lợi thế vị trí..." },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm điểm nhấn
          </button>
        </div>

        {data.highlights.map((highlight, index) => (
          <div
            key={index}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start rounded-xl border border-slate-200 p-3"
          >
            <div className="sm:col-span-4">
              <label className={labelClass}>Tiêu đề</label>
              <input
                type="text"
                value={highlight.title}
                onChange={(event) =>
                  onChange({
                    ...data,
                    highlights: updateItemAt(data.highlights, index, (item) => ({
                      ...item,
                      title: event.target.value,
                    })),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-7">
              <label className={labelClass}>Nội dung</label>
              <input
                type="text"
                value={highlight.content}
                onChange={(event) =>
                  onChange({
                    ...data,
                    highlights: updateItemAt(data.highlights, index, (item) => ({
                      ...item,
                      content: event.target.value,
                    })),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-1 flex justify-end pt-5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    highlights: removeItemAt(data.highlights, index),
                  })
                }
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
