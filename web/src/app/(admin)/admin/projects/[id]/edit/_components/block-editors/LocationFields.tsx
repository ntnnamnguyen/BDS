"use client";

import { useState } from "react";
import { Calculator, Loader2, MapPinned, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { recalculateProjectPoiDistancesAction } from "@/features/pois/actions";
import {
  POI_CATEGORIES,
  type RankedPoiSuggestion,
} from "@/features/pois/schemas";
import { boundedCoord } from "@/features/projects/location";
import type { LocationBlockData } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "./array-helpers";
import {
  mergeSelectedCatalogPois,
  PoiCatalogPickerDialog,
  type PoiTargetGroupChoice,
} from "./location/PoiCatalogPickerDialog";
import { PoiGroupCard } from "./location/PoiGroupCard";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

function hasValidNonZeroCoords(coords: { lat: number; lng: number }): boolean {
  const lat = boundedCoord(coords.lat, -90, 90);
  const lng = boundedCoord(coords.lng, -180, 180);
  if (lat === null || lng === null) return false;
  return Math.abs(lat) > 1e-6 || Math.abs(lng) > 1e-6;
}

export function LocationFields({
  data,
  onChange,
}: {
  data: LocationBlockData;
  onChange: (next: LocationBlockData) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);

  const updateMapConfig = (
    patch: Partial<
      Pick<
        LocationBlockData["mapConfig"],
        "lat" | "lng" | "zoom" | "style" | "address"
      >
    >,
  ) => {
    onChange({
      ...data,
      mapConfig: { ...data.mapConfig, ...patch },
    });
  };

  const handleOpenCatalogPicker = () => {
    if (!hasValidNonZeroCoords(data.mapConfig)) {
      toast.error(
        "Vui lòng nhập tọa độ Lat/Lng hợp lệ cho dự án trong phần Cấu hình Bản đồ trước khi mở kho địa điểm.",
      );
      return;
    }
    setPickerOpen(true);
  };

  const handleConfirmCatalogSelection = (
    selected: RankedPoiSuggestion[],
    targetGroup: PoiTargetGroupChoice,
  ) => {
    const { nextGroups, addedCount, skippedCount } = mergeSelectedCatalogPois(
      data.poiGroups,
      selected,
      targetGroup,
    );

    if (addedCount > 0) {
      onChange({
        ...data,
        poiGroups: nextGroups,
      });
      toast.success(
        skippedCount > 0
          ? `Đã thêm ${addedCount} địa điểm từ kho POI (bỏ qua ${skippedCount} mục trùng).`
          : `Đã thêm ${addedCount} địa điểm từ kho POI vào dự án.`,
      );
    } else if (skippedCount > 0) {
      toast.info("Các địa điểm đã chọn đều đã tồn tại trong dự án.");
    }
  };

  const handleRecalculateDistances = async () => {
    if (isRecalculating) return;

    if (!hasValidNonZeroCoords(data.mapConfig)) {
      toast.error(
        "Vui lòng nhập tọa độ Lat/Lng hợp lệ cho dự án trước khi tính thời gian di chuyển.",
      );
      return;
    }

    const itemsToCalculate: Array<{ key: string; lat: number; lng: number }> =
      [];
    data.poiGroups.forEach((group, groupIndex) => {
      group.items.forEach((item, itemIndex) => {
        if (hasValidNonZeroCoords(item.coordinates)) {
          itemsToCalculate.push({
            key: `${groupIndex}:${itemIndex}`,
            lat: item.coordinates.lat,
            lng: item.coordinates.lng,
          });
        }
      });
    });

    if (itemsToCalculate.length === 0) {
      toast.info(
        "Chưa có địa điểm POI nào có tọa độ Lat/Lng hợp lệ để tự tính thời gian di chuyển.",
      );
      return;
    }

    setIsRecalculating(true);
    try {
      const result = await recalculateProjectPoiDistancesAction({
        projectCoords: {
          lat: data.mapConfig.lat,
          lng: data.mapConfig.lng,
        },
        items: itemsToCalculate,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      const estimateByKey = new Map(
        result.data.map((entry) => [entry.key, entry]),
      );

      let updatedCount = 0;
      let mapboxCount = 0;

      const nextGroups = data.poiGroups.map((group, groupIndex) => ({
        ...group,
        items: group.items.map((item, itemIndex) => {
          const match = estimateByKey.get(`${groupIndex}:${itemIndex}`);
          if (!match) return item;
          updatedCount += 1;
          if (match.source === "mapbox") {
            mapboxCount += 1;
          }
          return {
            ...item,
            value: match.value,
            unit: match.unit,
          };
        }),
      }));

      onChange({
        ...data,
        poiGroups: nextGroups,
      });

      const sourceLabel =
        mapboxCount > 0
          ? "tuyến đường thực tế Mapbox"
          : "ước lượng Haversine";
      toast.success(
        `Đã cập nhật thời gian di chuyển cho ${updatedCount} địa điểm (${sourceLabel}).`,
      );
    } finally {
      setIsRecalculating(false);
    }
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
                  zoom: Math.min(
                    24,
                    Math.max(0, Number(event.target.value) || 14),
                  ),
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
                  style: event.target
                    .value as LocationBlockData["mapConfig"]["style"],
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
            Kết nối &amp; Tiện ích lân cận (POIs)
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenCatalogPicker}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] transition-colors cursor-pointer"
            >
              <MapPinned size={14} aria-hidden="true" />
              Chọn từ kho địa điểm
            </button>
            <button
              type="button"
              disabled={isRecalculating}
              onClick={handleRecalculateDistances}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5D8CF] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#EDF3F0] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isRecalculating ? (
                <Loader2
                  size={14}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Calculator size={14} aria-hidden="true" />
              )}
              Tự tính thời gian di chuyển
            </button>
            <button
              type="button"
              onClick={() => {
                const usedNames = new Set(
                  data.poiGroups.map((group) => group.groupName.trim()),
                );
                const nextGroupName =
                  POI_CATEGORIES.find((cat) => !usedNames.has(cat)) ??
                  POI_CATEGORIES[0];
                onChange({
                  ...data,
                  poiGroups: [
                    ...data.poiGroups,
                    {
                      groupName: nextGroupName,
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
                          category: nextGroupName,
                          status: "OPERATIONAL",
                        },
                      ],
                    },
                  ],
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3] cursor-pointer"
            >
              <Plus size={14} aria-hidden="true" /> Thêm nhóm POI
            </button>
          </div>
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
                  {
                    title: "Điểm nhấn mới",
                    content: "Mô tả lợi thế vị trí...",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3] cursor-pointer"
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
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <PoiCatalogPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        projectCoords={{
          lat: data.mapConfig.lat,
          lng: data.mapConfig.lng,
        }}
        existingGroups={data.poiGroups}
        onConfirm={handleConfirmCatalogSelection}
      />
    </div>
  );
}
