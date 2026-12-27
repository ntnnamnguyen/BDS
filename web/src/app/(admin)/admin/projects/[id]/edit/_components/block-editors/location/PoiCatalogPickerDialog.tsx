"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Globe2,
  Loader2,
  MapPinned,
  Navigation,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import {
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { suggestPoisForProjectAction } from "@/features/pois/actions";
import { PoiStatusDot } from "@/features/pois/components/PoiStatusDot";
import {
  POI_CATEGORIES,
  type PoiTravelTimeSource,
  type RankedPoiSuggestion,
} from "@/features/pois/schemas";
import {
  POI_STATUS_META,
  resolvePoiCategoryColor,
} from "@/features/pois/visuals";
import type { LocationBlockData } from "@/features/projects/schemas";
import { normalizeVietnameseText } from "@/lib/format";

export type PoiTargetGroupChoice = "auto" | number;

/** Merges catalog POI suggestions into project `poiGroups` without duplicating existing `poiId`s. */
export function mergeSelectedCatalogPois(
  existingGroups: LocationBlockData["poiGroups"],
  selectedSuggestions: readonly RankedPoiSuggestion[],
  targetGroup: PoiTargetGroupChoice,
): {
  nextGroups: LocationBlockData["poiGroups"];
  addedCount: number;
  skippedCount: number;
} {
  const existingPoiIds = new Set<string>();
  for (const group of existingGroups) {
    for (const item of group.items) {
      if (item.poiId) {
        existingPoiIds.add(item.poiId);
      }
    }
  }

  const nextGroups: LocationBlockData["poiGroups"] = existingGroups.map(
    (group) => ({
      ...group,
      items: [...group.items],
    }),
  );

  let addedCount = 0;
  let skippedCount = 0;

  for (const suggestion of selectedSuggestions) {
    const { landmark } = suggestion;
    if (existingPoiIds.has(landmark.id)) {
      skippedCount += 1;
      continue;
    }

    const newItem: LocationBlockData["poiGroups"][number]["items"][number] = {
      poiId: landmark.id,
      name: landmark.name,
      value: suggestion.suggestedValue,
      unit: "min",
      coordinates: {
        lat: landmark.lat,
        lng: landmark.lng,
      },
      highlight: false,
      category: landmark.category,
      status: landmark.status,
    };

    const targetGroupItem =
      typeof targetGroup === "number" ? nextGroups[targetGroup] : undefined;

    if (targetGroupItem) {
      targetGroupItem.items.push(newItem);
    } else {
      const normalizedCategory = normalizeVietnameseText(landmark.category);
      const matchingGroup = nextGroups.find(
        (group) => normalizeVietnameseText(group.groupName) === normalizedCategory,
      );
      if (matchingGroup) {
        matchingGroup.items.push(newItem);
      } else {
        nextGroups.push({
          groupName: landmark.category,
          items: [newItem],
        });
      }
    }

    existingPoiIds.add(landmark.id);
    addedCount += 1;
  }

  return { nextGroups, addedCount, skippedCount };
}

function PoiCatalogPickerBody({
  projectCoords,
  existingGroups,
  onClose,
  onConfirm,
}: {
  projectCoords: { lat: number; lng: number };
  existingGroups: LocationBlockData["poiGroups"];
  onClose: () => void;
  onConfirm: (
    selected: RankedPoiSuggestion[],
    targetGroup: PoiTargetGroupChoice,
  ) => void;
}) {
  const [suggestions, setSuggestions] = useState<RankedPoiSuggestion[]>([]);
  const [routingSource, setRoutingSource] =
    useState<PoiTravelTimeSource>("estimate");
  const [isLoading, setIsLoading] = useState(true);
  const [isCalculatingLive, setIsCalculatingLive] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [targetGroupValue, setTargetGroupValue] = useState<string>("auto");

  const existingPoiIds = useMemo(() => {
    const ids = new Set<string>();
    for (const group of existingGroups) {
      for (const item of group.items) {
        if (item.poiId) ids.add(item.poiId);
      }
    }
    return ids;
  }, [existingGroups]);

  useEffect(() => {
    let cancelled = false;
    void suggestPoisForProjectAction({
      lat: projectCoords.lat,
      lng: projectCoords.lng,
      useLiveRouting: false,
    }).then((result) => {
      if (cancelled) return;
      if (result.success) {
        setSuggestions(result.data);
        setRoutingSource(result.routingSource);
        setLoadError(null);
      } else {
        setLoadError(result.error);
      }
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [projectCoords.lat, projectCoords.lng]);

  const handleCalculateLiveRouting = useCallback(async () => {
    if (isCalculatingLive) return;
    setIsCalculatingLive(true);
    try {
      const result = await suggestPoisForProjectAction({
        lat: projectCoords.lat,
        lng: projectCoords.lng,
        useLiveRouting: true,
      });
      if (result.success) {
        setSuggestions(result.data);
        setRoutingSource(result.routingSource);
        setLoadError(null);
        if (result.routingSource === "mapbox") {
          toast.success(
            "Đã cập nhật thời gian lái xe thực tế từ Mapbox cho danh sách gợi ý.",
          );
        } else {
          toast.info(
            "Chưa có kết nối Mapbox trực tuyến — đang dùng ước lượng thời gian di chuyển theo đường chim bay.",
          );
        }
      } else {
        toast.error(result.error);
      }
    } finally {
      setIsCalculatingLive(false);
    }
  }, [isCalculatingLive, projectCoords.lat, projectCoords.lng]);

  const availableCategories = useMemo(() => {
    const categories: string[] = [...POI_CATEGORIES];
    for (const item of suggestions) {
      if (!categories.includes(item.landmark.category)) {
        categories.push(item.landmark.category);
      }
    }
    return categories;
  }, [suggestions]);

  const filteredSuggestions = useMemo(() => {
    const needle = normalizeVietnameseText(search);
    return suggestions.filter((item) => {
      if (
        categoryFilter !== "ALL" &&
        item.landmark.category !== categoryFilter
      ) {
        return false;
      }
      if (!needle) return true;
      const haystack = normalizeVietnameseText(
        `${item.landmark.name} ${item.landmark.category} ${item.landmark.address ?? ""} ${item.landmark.note ?? ""}`,
      );
      return haystack.includes(needle);
    });
  }, [suggestions, search, categoryFilter]);

  const togglePoi = (poiId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(poiId)) {
        next.delete(poiId);
      } else {
        next.add(poiId);
      }
      return next;
    });
  };

  const handleSelectVisibleAvailable = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredSuggestions) {
        if (!existingPoiIds.has(item.landmark.id)) {
          next.add(item.landmark.id);
        }
      }
      return next;
    });
  };

  const handleConfirm = () => {
    const selected = suggestions.filter(
      (item) =>
        selectedIds.has(item.landmark.id) &&
        !existingPoiIds.has(item.landmark.id),
    );
    if (selected.length === 0) return;
    const target: PoiTargetGroupChoice =
      targetGroupValue === "auto" ? "auto" : Number(targetGroupValue);
    onConfirm(selected, target);
  };

  const selectedCount = selectedIds.size;

  return (
    <div className="flex flex-col gap-4 max-h-[85vh]">
      <DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <MapPinned size={18} className="text-[#1F3A32]" aria-hidden="true" />
            Chọn từ kho địa điểm (POI)
          </DialogTitle>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-mono text-slate-600 tabular-nums">
            Tọa độ dự án: {projectCoords.lat.toFixed(4)},{" "}
            {projectCoords.lng.toFixed(4)}
          </span>
        </div>
        <DialogDescription>
          Danh sách địa điểm được sắp xếp theo khoảng cách gần dự án nhất. Bạn
          có thể chọn nhiều địa điểm để chèn nhanh và vẫn chỉnh sửa riêng cho
          từng dự án.
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-5 relative">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm trường học, bệnh viện, công viên..."
            className={`${adminInputClass} pl-9`}
          />
        </div>

        <div className="sm:col-span-4">
          <select
            aria-label="Lọc theo nhóm danh mục POI"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className={adminInputClass}
          >
            <option value="ALL">Tất cả danh mục ({suggestions.length})</option>
            {availableCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3 flex justify-end">
          <button
            type="button"
            disabled={isLoading || isCalculatingLive || suggestions.length === 0}
            onClick={handleCalculateLiveRouting}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#C5D8CF] bg-[#EDF3F0] px-3 py-2 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3] disabled:opacity-50 cursor-pointer"
          >
            {isCalculatingLive ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Navigation size={14} aria-hidden="true" />
            )}
            Tính giờ thực tế (Mapbox)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
              routingSource === "mapbox"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <Clock size={12} aria-hidden="true" />
            {routingSource === "mapbox"
              ? "Đang hiển thị giờ lái xe Mapbox"
              : "Đang hiển thị giờ ước lượng (Haversine)"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSelectVisibleAvailable}
            className="font-semibold text-[#1F3A32] hover:underline cursor-pointer"
          >
            Chọn tất cả chưa thêm
          </button>
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
            >
              Bỏ chọn ({selectedCount})
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-[260px] max-h-[380px] overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            Đang tải và xếp hạng địa điểm quanh dự án...
          </div>
        ) : loadError ? (
          <div className="p-6 text-center text-sm text-red-600">
            {loadError}
          </div>
        ) : filteredSuggestions.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400 italic">
            Không có địa điểm POI nào phù hợp với bộ lọc.
          </div>
        ) : (
          filteredSuggestions.map((suggestion) => {
            const { landmark } = suggestion;
            const alreadyAdded = existingPoiIds.has(landmark.id);
            const checked = selectedIds.has(landmark.id);

            return (
              <label
                key={landmark.id}
                className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                  alreadyAdded
                    ? "bg-slate-50/70 opacity-75 cursor-default"
                    : checked
                      ? "bg-[#EDF3F0]/60 cursor-pointer"
                      : "hover:bg-slate-50 cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={alreadyAdded}
                  checked={alreadyAdded || checked}
                  onChange={() => togglePoi(landmark.id)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1F3A32] focus:ring-[#1F3A32] disabled:opacity-60"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PoiStatusDot
                      status={landmark.status}
                      color={resolvePoiCategoryColor(landmark.category, false)}
                      size={11}
                    />
                    <span className="font-semibold text-slate-900">
                      {landmark.name}
                    </span>
                    <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {landmark.category}
                    </span>
                    {landmark.status !== "OPERATIONAL" && (
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${POI_STATUS_META[landmark.status].adminBadgeClass}`}
                      >
                        {POI_STATUS_META[landmark.status].label}
                      </span>
                    )}
                    {landmark.isRegional && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Globe2 size={10} aria-hidden="true" />
                        Tiện ích vùng
                      </span>
                    )}
                    {alreadyAdded && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <Check size={10} aria-hidden="true" />
                        Đã có trong dự án
                      </span>
                    )}
                  </div>
                  {(landmark.address || landmark.note) && (
                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                      {landmark.address || landmark.note}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-right font-mono tabular-nums">
                  <div className="text-sm font-bold text-[#1F3A32]">
                    {suggestion.suggestedValue} phút
                  </div>
                  <div className="text-[11px] text-slate-400">
                    ~{suggestion.crowFliesLabel}
                  </div>
                </div>
              </label>
            );
          })
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label
          htmlFor="poi-target-group"
          className="text-xs font-semibold text-slate-700 shrink-0"
        >
          Chèn vào nhóm POI:
        </label>
        <select
          id="poi-target-group"
          value={targetGroupValue}
          onChange={(event) => setTargetGroupValue(event.target.value)}
          className={`${adminInputClass} sm:max-w-xs`}
        >
          <option value="auto">Tự động theo nhóm danh mục POI</option>
          {existingGroups.map((group, index) => (
            <option key={index} value={String(index)}>
              Nhóm #{index + 1}: {group.groupName} ({group.items.length} mục)
            </option>
          ))}
        </select>
      </div>

      <DialogFooter className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={handleConfirm}
          className={adminPrimaryButtonClass}
        >
          Thêm {selectedCount > 0 ? `${selectedCount} địa điểm` : "địa điểm"} vào
          dự án
        </button>
      </DialogFooter>
    </div>
  );
}

export function PoiCatalogPickerDialog({
  open,
  onOpenChange,
  projectCoords,
  existingGroups,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectCoords: { lat: number; lng: number };
  existingGroups: LocationBlockData["poiGroups"];
  onConfirm: (
    selected: RankedPoiSuggestion[],
    targetGroup: PoiTargetGroupChoice,
  ) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white p-6 sm:max-w-3xl">
        {open && (
          <PoiCatalogPickerBody
            projectCoords={projectCoords}
            existingGroups={existingGroups}
            onClose={() => onOpenChange(false)}
            onConfirm={(selected, targetGroup) => {
              onConfirm(selected, targetGroup);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
