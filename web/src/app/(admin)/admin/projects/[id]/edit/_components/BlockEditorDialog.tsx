"use client";

import React, { useState } from "react";
import { Code2, FormInput, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import {
  projectBlockSchema,
  type FacilitiesBlockData,
  type FloorPlanBlockData,
  type GalleryBlockData,
  type LocationBlockData,
  type PricingBlockData,
  type ProjectBlock,
  type SalesPolicyBlockData,
  type TimelineBlockData,
} from "@/features/projects/schemas";

interface BlockEditorDialogProps {
  block: ProjectBlock | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updatedBlock: ProjectBlock) => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";
const labelClass =
  "block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1";

export function BlockEditorDialog({
  block,
  open,
  onOpenChange,
  onSave,
}: BlockEditorDialogProps) {
  if (!block) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden bg-white">
        <BlockEditorForm
          key={block.id || block.type}
          initialBlock={block}
          onCancel={() => onOpenChange(false)}
          onSave={(updated) => {
            onSave(updated);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function BlockEditorForm({
  initialBlock,
  onCancel,
  onSave,
}: {
  initialBlock: ProjectBlock;
  onCancel: () => void;
  onSave: (updatedBlock: ProjectBlock) => void;
}) {
  const [draft, setDraft] = useState<ProjectBlock>(() =>
    structuredClone(initialBlock),
  );
  const [mode, setMode] = useState<"visual" | "json">("visual");
  const [jsonText, setJsonText] = useState<string>(() =>
    JSON.stringify(initialBlock.data, null, 2),
  );

  const switchMode = (nextMode: "visual" | "json") => {
    if (nextMode === mode) return;
    if (nextMode === "json") {
      setJsonText(JSON.stringify(draft.data, null, 2));
      setMode("json");
      return;
    }

    try {
      const parsedData = JSON.parse(jsonText);
      const validated = projectBlockSchema.parse({
        ...draft,
        data: parsedData,
      });
      setDraft(validated);
      setMode("visual");
    } catch {
      toast.error(
        "JSON không đúng cấu trúc schema của Block. Vui lòng sửa lỗi trước khi chuyển sang chế độ biểu mẫu.",
      );
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const candidateData =
        mode === "json" ? JSON.parse(jsonText) : draft.data;
      const validated = projectBlockSchema.parse({
        ...draft,
        data: candidateData,
      });
      onSave(validated);
      toast.success(`Đã cập nhật cấu hình khối ${draft.type}.`);
    } catch {
      toast.error(
        "Dữ liệu khối chưa hợp lệ. Vui lòng kiểm tra các trường bắt buộc.",
      );
    }
  };

  const updateData = <TData extends ProjectBlock["data"]>(updater: (prev: TData) => TData) => {
    setDraft((prev) => ({
      ...prev,
      data: updater(prev.data as TData),
    } as ProjectBlock));
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col max-h-[90vh]">
      <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100 flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2">
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-indigo-600 border border-indigo-100">
              {draft.type}
            </span>
            <DialogTitle className="text-lg font-bold text-slate-800">
              Chỉnh sửa nội dung Block
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500 mt-1">
            Cập nhật thông số chi tiết cho khối nội dung. Nhấn &quot;Áp dụng vào trang&quot; rồi bấm &quot;Lưu thay đổi&quot; ngoài trang chính để lưu lên máy chủ.
          </DialogDescription>
        </div>

        <div className="flex items-center rounded-lg bg-slate-100 p-1 shrink-0 mr-6">
          <button
            type="button"
            onClick={() => switchMode("visual")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
              mode === "visual"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <FormInput size={13} />
            Biểu mẫu
          </button>
          <button
            type="button"
            onClick={() => switchMode("json")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
              mode === "json"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Code2 size={13} />
            JSON
          </button>
        </div>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {mode === "json" ? (
          <div>
            <label className={labelClass}>Dữ liệu JSON của Block ({draft.type})</label>
            <textarea
              rows={18}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-emerald-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        ) : (
          <>
            {(draft.type === "LOCATION" || draft.type === "LOCATION_MAP") && (
              <LocationFields
                data={draft.data}
                onChange={(next) => updateData<LocationBlockData>(() => next)}
              />
            )}

            {draft.type === "IMAGE_GALLERY" && (
              <GalleryFields
                data={draft.data}
                onChange={(next) => updateData<GalleryBlockData>(() => next)}
              />
            )}

            {draft.type === "PRICING_TABLE" && (
              <PricingFields
                data={draft.data}
                onChange={(next) => updateData<PricingBlockData>(() => next)}
              />
            )}

            {draft.type === "FACILITIES_GRID" && (
              <FacilitiesFields
                data={draft.data}
                onChange={(next) => updateData<FacilitiesBlockData>(() => next)}
              />
            )}

            {draft.type === "FLOOR_PLAN" && (
              <FloorPlanFields
                data={draft.data}
                onChange={(next) => updateData<FloorPlanBlockData>(() => next)}
              />
            )}

            {draft.type === "TIMELINE_PROGRESS" && (
              <TimelineFields
                data={draft.data}
                onChange={(next) => updateData<TimelineBlockData>(() => next)}
              />
            )}

            {draft.type === "SALES_POLICY" && (
              <SalesPolicyFields
                data={draft.data}
                onChange={(next) => updateData<SalesPolicyBlockData>(() => next)}
              />
            )}

            {(draft.type === "HERO" ||
              draft.type === "RICH_TEXT" ||
              draft.type === "FINANCIAL_LAB" ||
              draft.type === "RELATED_PROJECTS") && (
              <GenericOpaqueFields
                data={draft.data as Record<string, unknown>}
                onChange={(next) =>
                  setDraft((prev) => ({
                    ...prev,
                    data: next,
                  } as ProjectBlock))
                }
              />
            )}
          </>
        )}
      </div>

      <DialogFooter className="mx-0 mb-0 px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Hủy
        </button>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm transition-colors"
        >
          Áp dụng vào trang
        </button>
      </DialogFooter>
    </form>
  );
}

/* ============================================================================
 * 1. LOCATION / LOCATION_MAP (Cấu hình bản đồ & POI)
 * ========================================================================== */
function LocationFields({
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
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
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
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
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
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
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

            <div className="space-y-2 pl-3 border-l-2 border-indigo-100">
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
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
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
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
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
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

/* ============================================================================
 * 2. IMAGE_GALLERY (Danh sách ảnh của Gallery)
 * ========================================================================== */
function GalleryFields({
  data,
  onChange,
}: {
  data: GalleryBlockData;
  onChange: (next: GalleryBlockData) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề (Heading)</label>
          <input
            type="text"
            value={data.heading ?? ""}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề phụ (SubHeading)</label>
          <input
            type="text"
            value={data.subHeading ?? ""}
            onChange={(e) => onChange({ ...data, subHeading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Kiểu bố cục (Layout)</label>
          <select
            value={data.layout}
            onChange={(e) =>
              onChange({
                ...data,
                layout: e.target.value as GalleryBlockData["layout"],
              })
            }
            className={inputClass}
          >
            <option value="grid">Lưới (Grid)</option>
            <option value="carousel">Trượt ngang (Carousel)</option>
            <option value="masonry">Masonry</option>
            <option value="fullscreen-slider">Fullscreen Slider</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Tỷ lệ khung hình (Aspect Ratio)</label>
          <select
            value={data.aspectRatio}
            onChange={(e) =>
              onChange({
                ...data,
                aspectRatio: e.target.value as GalleryBlockData["aspectRatio"],
              })
            }
            className={inputClass}
          >
            <option value="video">Ngang 16:9 (Video)</option>
            <option value="square">Vuông 1:1 (Square)</option>
            <option value="portrait">Dọc 3:4 (Portrait)</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Danh sách Hình ảnh ({data.images.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                images: [
                  ...data.images,
                  {
                    id: `img-${Date.now().toString(36)}`,
                    url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                    alt: "Hình ảnh dự án",
                    caption: "Chú thích hình ảnh",
                    category: "Nội thất",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
          >
            <Plus size={14} /> Thêm hình ảnh
          </button>
        </div>

        {data.images.map((img, idx) => (
          <div
            key={img.id || idx}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-start"
          >
            <div className="md:col-span-5">
              <label className={labelClass}>Hình ảnh (Cloudinary / URL)</label>
              <MediaPickerInput
                value={img.url}
                folder="projects"
                onChange={(url) => {
                  const next = [...data.images];
                  next[idx] = { ...img, url };
                  onChange({ ...data, images: next });
                }}
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelClass}>Chú thích (Caption)</label>
              <input
                type="text"
                value={img.caption ?? ""}
                onChange={(e) => {
                  const next = [...data.images];
                  next[idx] = { ...img, caption: e.target.value };
                  onChange({ ...data, images: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelClass}>Danh mục (Category)</label>
              <input
                type="text"
                value={img.category ?? ""}
                onChange={(e) => {
                  const next = [...data.images];
                  next[idx] = { ...img, category: e.target.value, alt: img.alt || e.target.value };
                  onChange({ ...data, images: next });
                }}
                placeholder="Kiến trúc / Nội thất..."
                className={inputClass}
              />
            </div>
            <div className="md:col-span-1 flex justify-end pt-5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    images: data.images.filter((_, i) => i !== idx),
                  })
                }
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                title="Xóa ảnh"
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

/* ============================================================================
 * 3. PRICING_TABLE (Bảng giá)
 * ========================================================================== */
function PricingFields({
  data,
  onChange,
}: {
  data: PricingBlockData;
  onChange: (next: PricingBlockData) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề bảng giá</label>
          <input
            type="text"
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả phụ (SubHeading)</label>
          <input
            type="text"
            value={data.subHeading}
            onChange={(e) => onChange({ ...data, subHeading: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Danh mục Giá theo Loại căn hộ ({data.priceList.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                priceList: [
                  ...data.priceList,
                  {
                    unitType: "Căn hộ 2 phòng ngủ",
                    minPrice: 6_000_000_000,
                    maxPrice: 7_500_000_000,
                    areaRange: "70–85 m²",
                    status: "available",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
          >
            <Plus size={14} /> Thêm dòng giá
          </button>
        </div>

        {data.priceList.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-end"
          >
            <div className="sm:col-span-3">
              <label className={labelClass}>Loại hình (Unit Type)</label>
              <input
                type="text"
                value={row.unitType}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = { ...row, unitType: e.target.value };
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Diện tích</label>
              <input
                type="text"
                value={row.areaRange ?? ""}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = { ...row, areaRange: e.target.value };
                  onChange({ ...data, priceList: next });
                }}
                placeholder="68–82 m²"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Giá từ (VNĐ)</label>
              <input
                type="number"
                min={0}
                step={100000000}
                value={row.minPrice}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = {
                    ...row,
                    minPrice: Math.max(0, Number(e.target.value) || 0),
                  };
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Giá đến (VNĐ)</label>
              <input
                type="number"
                min={0}
                step={100000000}
                value={row.maxPrice ?? ""}
                onChange={(e) => {
                  const next = [...data.priceList];
                  const val = e.target.value.trim();
                  const { maxPrice: _removed, ...restRow } = row;
                  void _removed;
                  next[idx] = val
                    ? { ...restRow, maxPrice: Math.max(0, Number(val)) }
                    : restRow;
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Trạng thái giỏ hàng</label>
              <select
                value={row.status}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = {
                    ...row,
                    status: e.target.value as "available" | "booking" | "sold-out",
                  };
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              >
                <option value="available">Còn hàng (Available)</option>
                <option value="booking">Đang nhận Booking</option>
                <option value="sold-out">Đã hết (Sold out)</option>
              </select>
            </div>
            <div className="sm:col-span-1 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    priceList: data.priceList.filter((_, i) => i !== idx),
                  })
                }
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                title="Xóa dòng giá"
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

/* ============================================================================
 * 4. FACILITIES_GRID (Tiện ích nội khu)
 * ========================================================================== */
function FacilitiesFields({
  data,
  onChange,
}: {
  data: FacilitiesBlockData;
  onChange: (next: FacilitiesBlockData) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả phụ (SubHeading)</label>
          <input
            type="text"
            value={data.subHeading}
            onChange={(e) => onChange({ ...data, subHeading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Kiểu hiển thị (Layout)</label>
          <select
            value={data.layout}
            onChange={(e) =>
              onChange({
                ...data,
                layout: e.target.value as FacilitiesBlockData["layout"],
              })
            }
            className={inputClass}
          >
            <option value="grid">Lưới (Grid)</option>
            <option value="scroll">Cuộn ngang (Scroll)</option>
            <option value="feature">Nổi bật (Feature)</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Danh sách Tiện ích ({data.items.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                items: [
                  ...data.items,
                  {
                    id: `fac-${Date.now().toString(36)}`,
                    title: "Tiện ích đặc quyền mới",
                    description: "Mô tả chi tiết không gian và trải nghiệm...",
                    category: "Sức khỏe",
                    iconName: "Sparkles",
                    image:
                      "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?q=80&w=1600&auto=format&fit=crop",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
          >
            <Plus size={14} /> Thêm tiện ích
          </button>
        </div>

        {data.items.map((item, idx) => (
          <div
            key={item.id || idx}
            className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-4">
                <label className={labelClass}>Tên tiện ích</label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...data.items];
                    next[idx] = { ...item, title: e.target.value };
                    onChange({ ...data, items: next });
                  }}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>Phân nhóm</label>
                <input
                  type="text"
                  value={item.category ?? ""}
                  onChange={(e) => {
                    const next = [...data.items];
                    next[idx] = { ...item, category: e.target.value };
                    onChange({ ...data, items: next });
                  }}
                  placeholder="Sức khỏe / Giải trí..."
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-4">
                <label className={labelClass}>Hình ảnh tiện ích</label>
                <MediaPickerInput
                  value={item.image ?? ""}
                  folder="facilities"
                  onChange={(url) => {
                    const next = [...data.items];
                    next[idx] = { ...item, image: url };
                    onChange({ ...data, items: next });
                  }}
                />
              </div>
              <div className="sm:col-span-1 flex justify-end pt-5">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      items: data.items.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div>
              <label className={labelClass}>Mô tả tiện ích</label>
              <input
                type="text"
                value={item.description}
                onChange={(e) => {
                  const next = [...data.items];
                  next[idx] = { ...item, description: e.target.value };
                  onChange({ ...data, items: next });
                }}
                className={inputClass}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. FLOOR_PLAN (Mặt bằng căn hộ)
 * ========================================================================== */
function FloorPlanFields({
  data,
  onChange,
}: {
  data: FloorPlanBlockData;
  onChange: (next: FloorPlanBlockData) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả mặt bằng</label>
          <input
            type="text"
            value={data.description}
            onChange={(e) => onChange({ ...data, description: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Các Tab Phân nhóm Mặt bằng ({data.tabs.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                tabs: [
                  ...data.tabs,
                  {
                    tabName: "Phân nhóm mới",
                    plans: [
                      {
                        id: `plan-${Date.now().toString(36)}`,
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
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
          >
            <Plus size={14} /> Thêm Tab mặt bằng
          </button>
        </div>

        {data.tabs.map((tab, tabIdx) => (
          <div
            key={tabIdx}
            className="rounded-xl border border-slate-200 p-4 space-y-4 bg-white"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1">
                <label className={labelClass}>Tên Tab #{tabIdx + 1}</label>
                <input
                  type="text"
                  value={tab.tabName}
                  onChange={(e) => {
                    const nextTabs = [...data.tabs];
                    nextTabs[tabIdx] = { ...tab, tabName: e.target.value };
                    onChange({ ...data, tabs: nextTabs });
                  }}
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    tabs: data.tabs.filter((_, i) => i !== tabIdx),
                  })
                }
                className="mt-4 p-2 text-slate-400 hover:text-red-600 rounded-lg"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="space-y-3 pl-3 border-l-2 border-indigo-100">
              {tab.plans.map((plan, planIdx) => (
                <div
                  key={plan.id || planIdx}
                  className="rounded-lg bg-slate-50 p-3 border border-slate-100 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                    <div className="sm:col-span-4">
                      <label className={labelClass}>Tên mặt bằng</label>
                      <input
                        type="text"
                        value={plan.title}
                        onChange={(e) => {
                          const nextTabs = [...data.tabs];
                          const nextPlans = [...tab.plans];
                          nextPlans[planIdx] = { ...plan, title: e.target.value };
                          nextTabs[tabIdx] = { ...tab, plans: nextPlans };
                          onChange({ ...data, tabs: nextTabs });
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>DT Thông thủy</label>
                      <input
                        type="text"
                        value={plan.areaNet}
                        onChange={(e) => {
                          const nextTabs = [...data.tabs];
                          const nextPlans = [...tab.plans];
                          nextPlans[planIdx] = { ...plan, areaNet: e.target.value };
                          nextTabs[tabIdx] = { ...tab, plans: nextPlans };
                          onChange({ ...data, tabs: nextTabs });
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>DT Tim tường</label>
                      <input
                        type="text"
                        value={plan.areaGross}
                        onChange={(e) => {
                          const nextTabs = [...data.tabs];
                          const nextPlans = [...tab.plans];
                          nextPlans[planIdx] = { ...plan, areaGross: e.target.value };
                          nextTabs[tabIdx] = { ...tab, plans: nextPlans };
                          onChange({ ...data, tabs: nextTabs });
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className={labelClass}>Hướng ban công</label>
                      <input
                        type="text"
                        value={plan.direction}
                        onChange={(e) => {
                          const nextTabs = [...data.tabs];
                          const nextPlans = [...tab.plans];
                          nextPlans[planIdx] = { ...plan, direction: e.target.value };
                          nextTabs[tabIdx] = { ...tab, plans: nextPlans };
                          onChange({ ...data, tabs: nextTabs });
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const nextTabs = [...data.tabs];
                          nextTabs[tabIdx] = {
                            ...tab,
                            plans: tab.plans.filter((_, i) => i !== planIdx),
                          };
                          onChange({ ...data, tabs: nextTabs });
                        }}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Ảnh mặt bằng căn hộ</label>
                    <MediaPickerInput
                      value={plan.images[0]?.src ?? ""}
                      folder="floor-plans"
                      onChange={(url) => {
                        const nextTabs = [...data.tabs];
                        const nextPlans = [...tab.plans];
                        nextPlans[planIdx] = {
                          ...plan,
                          images: [
                            {
                              src: url,
                              alt: plan.images[0]?.alt || plan.title || "Mặt bằng",
                            },
                            ...plan.images.slice(1),
                          ],
                        };
                        nextTabs[tabIdx] = { ...tab, plans: nextPlans };
                        onChange({ ...data, tabs: nextTabs });
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. TIMELINE_PROGRESS (Tiến độ thi công)
 * ========================================================================== */
function TimelineFields({
  data,
  onChange,
}: {
  data: TimelineBlockData;
  onChange: (next: TimelineBlockData) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả phụ (SubHeading)</label>
          <input
            type="text"
            value={data.subHeading}
            onChange={(e) => onChange({ ...data, subHeading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Trạng thái hiện tại</label>
          <input
            type="text"
            value={data.currentStatus}
            onChange={(e) =>
              onChange({ ...data, currentStatus: e.target.value })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Các cột mốc tiến độ ({data.steps.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                steps: [
                  ...data.steps,
                  {
                    id: `step-${Date.now().toString(36)}`,
                    date: "Quý I/2027",
                    title: "Cột mốc mới",
                    description: "Chi tiết hạng mục thi công...",
                    status: "upcoming",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
          >
            <Plus size={14} /> Thêm cột mốc
          </button>
        </div>

        {data.steps.map((step, idx) => (
          <div
            key={step.id || idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-start"
          >
            <div className="sm:col-span-2">
              <label className={labelClass}>Thời gian</label>
              <input
                type="text"
                value={step.date}
                onChange={(e) => {
                  const next = [...data.steps];
                  next[idx] = { ...step, date: e.target.value };
                  onChange({ ...data, steps: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={labelClass}>Hạng mục</label>
              <input
                type="text"
                value={step.title}
                onChange={(e) => {
                  const next = [...data.steps];
                  next[idx] = { ...step, title: e.target.value };
                  onChange({ ...data, steps: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-4">
              <label className={labelClass}>Mô tả</label>
              <input
                type="text"
                value={step.description ?? ""}
                onChange={(e) => {
                  const next = [...data.steps];
                  next[idx] = { ...step, description: e.target.value };
                  onChange({ ...data, steps: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Trạng thái</label>
              <select
                value={step.status}
                onChange={(e) => {
                  const next = [...data.steps];
                  next[idx] = {
                    ...step,
                    status: e.target.value as "completed" | "ongoing" | "upcoming",
                  };
                  onChange({ ...data, steps: next });
                }}
                className={inputClass}
              >
                <option value="completed">Đã hoàn thành</option>
                <option value="ongoing">Đang triển khai</option>
                <option value="upcoming">Sắp tới</option>
              </select>
            </div>
            <div className="sm:col-span-1 flex justify-end pt-5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    steps: data.steps.filter((_, i) => i !== idx),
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

/* ============================================================================
 * 7. SALES_POLICY (Chính sách bán hàng)
 * ========================================================================== */
function SalesPolicyFields({
  data,
  onChange,
}: {
  data: SalesPolicyBlockData;
  onChange: (next: SalesPolicyBlockData) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả phụ (SubHeading)</label>
          <input
            type="text"
            value={data.subHeading}
            onChange={(e) => onChange({ ...data, subHeading: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tài liệu Chính sách (PDF)</label>
          <MediaPickerInput
            value={data.policyFileUrl ?? ""}
            folder="documents"
            accept="all"
            placeholder="/documents/sales-policy.pdf"
            onChange={(val) => {
              const { policyFileUrl: _removed, ...restData } = data;
              void _removed;
              onChange(val ? { ...restData, policyFileUrl: val } : restData);
            }}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Danh sách Chính sách ưu đãi ({data.policies.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                policies: [
                  ...data.policies,
                  {
                    title: "Ưu đãi thanh toán",
                    description: "Chiết khấu thanh toán sớm theo quy định CĐT.",
                    iconName: "BadgePercent",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
          >
            <Plus size={14} /> Thêm chính sách
          </button>
        </div>

        {data.policies.map((pol, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-start"
          >
            <div className="sm:col-span-4">
              <label className={labelClass}>Tên chính sách</label>
              <input
                type="text"
                value={pol.title}
                onChange={(e) => {
                  const next = [...data.policies];
                  next[idx] = { ...pol, title: e.target.value };
                  onChange({ ...data, policies: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-5">
              <label className={labelClass}>Nội dung ưu đãi</label>
              <input
                type="text"
                value={pol.description}
                onChange={(e) => {
                  const next = [...data.policies];
                  next[idx] = { ...pol, description: e.target.value };
                  onChange({ ...data, policies: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Biểu tượng (Icon)</label>
              <select
                value={pol.iconName}
                onChange={(e) => {
                  const next = [...data.policies];
                  next[idx] = { ...pol, iconName: e.target.value };
                  onChange({ ...data, policies: next });
                }}
                className={inputClass}
              >
                <option value="BadgePercent">BadgePercent</option>
                <option value="TrendingDown">TrendingDown</option>
                <option value="Gift">Gift</option>
                <option value="Crown">Crown</option>
              </select>
            </div>
            <div className="sm:col-span-1 flex justify-end pt-5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    policies: data.policies.filter((_, i) => i !== idx),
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

/* ============================================================================
 * 8. GENERIC BLOCKS (HERO, RICH_TEXT, FINANCIAL_LAB, RELATED_PROJECTS)
 * ========================================================================== */
function GenericOpaqueFields({
  data,
  onChange,
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Tiêu đề (Heading / Title)</label>
        <input
          type="text"
          value={String(data.heading ?? data.title ?? "")}
          onChange={(e) =>
            onChange({ ...data, heading: e.target.value, title: e.target.value })
          }
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>Mô tả phụ (SubHeading)</label>
        <input
          type="text"
          value={String(data.subHeading ?? "")}
          onChange={(e) => onChange({ ...data, subHeading: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>Nội dung chi tiết</label>
        <textarea
          rows={5}
          value={String(data.content ?? data.description ?? "")}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          className={inputClass}
        />
      </div>
    </div>
  );
}
