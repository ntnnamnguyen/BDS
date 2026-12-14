"use client";

import { Plus, Trash2 } from "lucide-react";

import type { LocationBlockData } from "@/features/projects/schemas";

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
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tagline</label>
          <input
            type="text"
            value={data.tagline}
            onChange={(e) => onChange({ ...data, tagline: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề chính (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Mô tả vị trí</label>
        <textarea
          rows={3}
          value={data.description}
          onChange={(e) => onChange({ ...data, description: e.target.value })}
          className={inputClass}
        />
      </div>

      {/* Cấu hình bản đồ Mapbox */}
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
              onChange={(e) =>
                onChange({
                  ...data,
                  mapConfig: { ...data.mapConfig, address: e.target.value },
                })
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
              onChange={(e) =>
                onChange({
                  ...data,
                  mapConfig: {
                    ...data.mapConfig,
                    lat: Number(e.target.value) || 0,
                  },
                })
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
              onChange={(e) =>
                onChange({
                  ...data,
                  mapConfig: {
                    ...data.mapConfig,
                    lng: Number(e.target.value) || 0,
                  },
                })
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
              onChange={(e) =>
                onChange({
                  ...data,
                  mapConfig: {
                    ...data.mapConfig,
                    zoom: Math.min(24, Math.max(0, Number(e.target.value) || 14)),
                  },
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Giao diện Bản đồ (Map Style)</label>
            <select
              value={data.mapConfig.style}
              onChange={(e) =>
                onChange({
                  ...data,
                  mapConfig: {
                    ...data.mapConfig,
                    style: e.target.value as LocationBlockData["mapConfig"]["style"],
                  },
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

      {/* Nhóm POI ngoại khu */}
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
            <Plus size={14} /> Thêm nhóm POI
          </button>
        </div>

        {data.poiGroups.map((group, groupIndex) => (
          <div
            key={groupIndex}
            className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <label className={labelClass}>Tên nhóm POI #{groupIndex + 1}</label>
                <input
                  type="text"
                  value={group.groupName}
                  onChange={(e) => {
                    const nextGroups = [...data.poiGroups];
                    nextGroups[groupIndex] = {
                      ...group,
                      groupName: e.target.value,
                    };
                    onChange({ ...data, poiGroups: nextGroups });
                  }}
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    poiGroups: data.poiGroups.filter((_, i) => i !== groupIndex),
                  })
                }
                className="mt-4 p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                title="Xóa nhóm POI"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="space-y-2 pl-3 border-l-2 border-[#C5D8CF]">
              {group.items.map((item, itemIndex) => (
                <div
                  key={itemIndex}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-lg border border-slate-100"
                >
                  <div className="sm:col-span-4">
                    <label className={labelClass}>Tên địa điểm</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => {
                        const nextGroups = [...data.poiGroups];
                        const nextItems = [...group.items];
                        nextItems[itemIndex] = { ...item, name: e.target.value };
                        nextGroups[groupIndex] = { ...group, items: nextItems };
                        onChange({ ...data, poiGroups: nextGroups });
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Khoảng cách</label>
                    <input
                      type="text"
                      value={item.value}
                      onChange={(e) => {
                        const nextGroups = [...data.poiGroups];
                        const nextItems = [...group.items];
                        nextItems[itemIndex] = { ...item, value: e.target.value };
                        nextGroups[groupIndex] = { ...group, items: nextItems };
                        onChange({ ...data, poiGroups: nextGroups });
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Đơn vị</label>
                    <select
                      value={item.unit}
                      onChange={(e) => {
                        const nextGroups = [...data.poiGroups];
                        const nextItems = [...group.items];
                        nextItems[itemIndex] = {
                          ...item,
                          unit: e.target.value as "min" | "km" | "m",
                        };
                        nextGroups[groupIndex] = { ...group, items: nextItems };
                        onChange({ ...data, poiGroups: nextGroups });
                      }}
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
                        onChange={(e) => {
                          const nextGroups = [...data.poiGroups];
                          const nextItems = [...group.items];
                          nextItems[itemIndex] = {
                            ...item,
                            coordinates: {
                              ...item.coordinates,
                              lat: Number(e.target.value) || 0,
                            },
                          };
                          nextGroups[groupIndex] = { ...group, items: nextItems };
                          onChange({ ...data, poiGroups: nextGroups });
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Lng</label>
                      <input
                        type="number"
                        step="any"
                        value={item.coordinates.lng}
                        onChange={(e) => {
                          const nextGroups = [...data.poiGroups];
                          const nextItems = [...group.items];
                          nextItems[itemIndex] = {
                            ...item,
                            coordinates: {
                              ...item.coordinates,
                              lng: Number(e.target.value) || 0,
                            },
                          };
                          nextGroups[groupIndex] = { ...group, items: nextItems };
                          onChange({ ...data, poiGroups: nextGroups });
                        }}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const nextGroups = [...data.poiGroups];
                        nextGroups[groupIndex] = {
                          ...group,
                          items: group.items.filter((_, idx) => idx !== itemIndex),
                        };
                        onChange({ ...data, poiGroups: nextGroups });
                      }}
                      className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                      title="Xóa địa điểm"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  const nextGroups = [...data.poiGroups];
                  nextGroups[groupIndex] = {
                    ...group,
                    items: [
                      ...group.items,
                      {
                        name: "Địa điểm kết nối",
                        value: "5",
                        unit: "min",
                        coordinates: {
                          lat: data.mapConfig.lat,
                          lng: data.mapConfig.lng,
                        },
                      },
                    ],
                  };
                  onChange({ ...data, poiGroups: nextGroups });
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:text-[#162B25]"
              >
                <Plus size={13} /> Thêm địa điểm vào nhóm
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Điểm nhấn vị trí (Highlights) */}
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
            <Plus size={14} /> Thêm điểm nhấn
          </button>
        </div>

        {data.highlights.map((hl, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start rounded-xl border border-slate-200 p-3"
          >
            <div className="sm:col-span-4">
              <label className={labelClass}>Tiêu đề</label>
              <input
                type="text"
                value={hl.title}
                onChange={(e) => {
                  const next = [...data.highlights];
                  next[idx] = { ...hl, title: e.target.value };
                  onChange({ ...data, highlights: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-7">
              <label className={labelClass}>Nội dung</label>
              <input
                type="text"
                value={hl.content}
                onChange={(e) => {
                  const next = [...data.highlights];
                  next[idx] = { ...hl, content: e.target.value };
                  onChange({ ...data, highlights: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-1 flex justify-end pt-5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    highlights: data.highlights.filter((_, i) => i !== idx),
                  })
                }
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
