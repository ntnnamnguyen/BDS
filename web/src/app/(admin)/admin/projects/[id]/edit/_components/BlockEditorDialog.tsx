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
import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import {
  projectBlockSchema,
  type FacilitiesBlockData,
  type FinancialLabBlockData,
  type FloorPlanBlockData,
  type FloorPlanTower,
  type FloorPlanZone,
  type GalleryBlockData,
  type LocationBlockData,
  type PricingBlockData,
  type ProjectBlock,
  type ProjectOverviewBlockData,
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
            {draft.type === "PROJECT_OVERVIEW" && (
              <ProjectOverviewFields
                data={draft.data}
                onChange={(next) =>
                  updateData<ProjectOverviewBlockData>(() => next)
                }
              />
            )}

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

            {draft.type === "FINANCIAL_LAB" && (
              <FinancialLabFields
                data={draft.data}
                onChange={(next) =>
                  updateData<FinancialLabBlockData>(() => next)
                }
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
 * 0. PROJECT_OVERVIEW (Tổng quan dự án)
 * ========================================================================== */
function ProjectOverviewFields({
  data,
  onChange,
}: {
  data: ProjectOverviewBlockData;
  onChange: (next: ProjectOverviewBlockData) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tagline</label>
          <input
            type="text"
            value={data.tagline ?? ""}
            onChange={(e) => onChange({ ...data, tagline: e.target.value })}
            placeholder="Tổng quan dự án"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề chính</label>
          <input
            type="text"
            required
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Đoạn mở đầu nổi bật (Lead paragraph)</label>
        <textarea
          rows={2}
          value={data.leadParagraph}
          onChange={(e) => onChange({ ...data, leadParagraph: e.target.value })}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Nội dung tổng quan chi tiết (phân tách đoạn bằng xuống dòng)</label>
        <textarea
          rows={5}
          value={data.content}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Ảnh phối cảnh tổng thể (URL / R2)</label>
          <MediaPickerInput
            value={data.image ?? ""}
            folder="projects"
            onChange={(url) => onChange({ ...data, image: url })}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả ảnh (Alt)</label>
          <input
            type="text"
            value={data.imageAlt ?? ""}
            onChange={(e) => onChange({ ...data, imageAlt: e.target.value })}
            placeholder="Phối cảnh tổng thể dự án"
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className={labelClass}>
            Thông số quy mô dự án ({data.keyFacts.length} dòng)
          </label>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                keyFacts: [
                  ...data.keyFacts,
                  { label: "Chỉ tiêu mới", value: "Đang cập nhật" },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Plus size={13} /> Thêm thông số
          </button>
        </div>

        {data.keyFacts.map((fact, idx) => (
          <div
            key={idx}
            className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50/50 p-2.5"
          >
            <div className="col-span-4">
              <label className={labelClass}>Tên thông số</label>
              <input
                type="text"
                value={fact.label}
                onChange={(e) => {
                  const next = [...data.keyFacts];
                  next[idx] = { ...fact, label: e.target.value };
                  onChange({ ...data, keyFacts: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-4">
              <label className={labelClass}>Giá trị</label>
              <input
                type="text"
                value={fact.value}
                onChange={(e) => {
                  const next = [...data.keyFacts];
                  next[idx] = { ...fact, value: e.target.value };
                  onChange({ ...data, keyFacts: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-3">
              <label className={labelClass}>Ghi chú phụ</label>
              <input
                type="text"
                value={fact.note ?? ""}
                onChange={(e) => {
                  const next = [...data.keyFacts];
                  const val = e.target.value;
                  if (val) {
                    next[idx] = { ...fact, note: val };
                  } else {
                    const updated = { ...fact };
                    delete updated.note;
                    next[idx] = updated;
                  }
                  onChange({ ...data, keyFacts: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-1 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    keyFacts: data.keyFacts.filter((_, i) => i !== idx),
                  })
                }
                className="rounded-lg p-2 text-slate-400 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div>
        <label className={labelClass}>
          Điểm nhấn quy hoạch &amp; định vị (mỗi dòng 1 ý)
        </label>
        <textarea
          rows={3}
          value={data.highlights.join("\n")}
          onChange={(e) =>
            onChange({
              ...data,
              highlights: e.target.value
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
            })
          }
          className={inputClass}
        />
      </div>
    </div>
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
              <label className={labelClass}>Hình ảnh (R2 / URL)</label>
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
 * 5. FLOOR_PLAN (Quy hoạch Khu / Tòa & Mặt bằng căn hộ)
 * ========================================================================== */
let floorPlanDraftCounter = 0;
function createFloorPlanDraftId(prefix: string): string {
  floorPlanDraftCounter += 1;
  return `${prefix}-${floorPlanDraftCounter}`;
}

function FloorPlanFields({
  data,
  onChange,
}: {
  data: FloorPlanBlockData;
  onChange: (next: FloorPlanBlockData) => void;
}) {
  const zones = normalizeFloorPlanZones(data);
  const [selectedZoneIdx, setSelectedZoneIdx] = useState(0);
  const [selectedTowerIdx, setSelectedTowerIdx] = useState(0);

  const safeZoneIdx = selectedZoneIdx < zones.length ? selectedZoneIdx : 0;
  const currentZone = zones[safeZoneIdx];
  const towers = currentZone?.towers ?? [];
  const safeTowerIdx = selectedTowerIdx < towers.length ? selectedTowerIdx : 0;
  const currentTower = towers[safeTowerIdx];

  const commitZones = (nextZones: FloorPlanZone[]) => {
    onChange({
      ...data,
      zones: nextZones,
      tabs: [],
    });
  };

  const updateZone = (
    zoneIdx: number,
    updater: (zone: FloorPlanZone) => FloorPlanZone,
  ) => {
    const nextZones = [...zones];
    const target = nextZones[zoneIdx];
    if (!target) return;
    nextZones[zoneIdx] = updater(target);
    commitZones(nextZones);
  };

  const updateTower = (
    zoneIdx: number,
    towerIdx: number,
    updater: (tower: FloorPlanTower) => FloorPlanTower,
  ) => {
    updateZone(zoneIdx, (zone) => {
      const nextTowers = [...zone.towers];
      const target = nextTowers[towerIdx];
      if (!target) return zone;
      nextTowers[towerIdx] = updater(target);
      return { ...zone, towers: nextTowers };
    });
  };

  return (
    <div className="space-y-6">
      {/* Thông tin chung toàn block + Tổng mặt bằng */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Nhãn phụ (Tagline)</label>
            <input
              type="text"
              value={data.tagline ?? ""}
              placeholder="Quy hoạch & Mặt bằng kiến trúc"
              onChange={(e) => onChange({ ...data, tagline: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="md:col-span-2">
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
          <label className={labelClass}>Mô tả tổng quan mặt bằng</label>
          <input
            type="text"
            value={data.description}
            onChange={(e) => onChange({ ...data, description: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className="md:col-span-7">
            <label className={labelClass}>
              Ảnh Mặt bằng tổng thể toàn dự án (tùy chọn)
            </label>
            <MediaPickerInput
              value={data.masterPlanImage?.src ?? ""}
              folder="floor-plans"
              onChange={(url) => {
                if (!url.trim()) {
                  const next = { ...data };
                  delete next.masterPlanImage;
                  onChange(next);
                  return;
                }
                const existingCaption = data.masterPlanImage?.caption;
                onChange({
                  ...data,
                  masterPlanImage: {
                    src: url,
                    alt:
                      data.masterPlanImage?.alt ||
                      `Tổng mặt bằng ${data.heading}`,
                    ...(existingCaption ? { caption: existingCaption } : {}),
                  },
                });
              }}
            />
          </div>
          <div className="md:col-span-5">
            <label className={labelClass}>Chú thích tổng mặt bằng</label>
            <input
              type="text"
              value={data.masterPlanImage?.caption ?? ""}
              placeholder="Sơ đồ phân bố các phân khu và tòa tháp"
              disabled={!data.masterPlanImage?.src}
              onChange={(e) => {
                if (!data.masterPlanImage) return;
                onChange({
                  ...data,
                  masterPlanImage: {
                    ...data.masterPlanImage,
                    caption: e.target.value,
                  },
                });
              }}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Cấp 1: Quản lý Phân khu / Khu */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Cấp 1 — Phân khu / Khu quy hoạch ({zones.length})
            </h4>
            <p className="text-[11px] text-slate-500">
              Nếu dự án chỉ có 1 khu chung (nhiều tòa), chỉ cần giữ 1 phân khu —
              trang công khai sẽ tự ẩn thanh chọn khu và hiện thẳng các Tòa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const stamp = createFloorPlanDraftId("z");
              const nextZones: FloorPlanZone[] = [
                ...zones,
                {
                  id: `zone-${stamp}`,
                  name: `Phân khu ${zones.length + 1}`,
                  zoneType: "Cao tầng",
                  summary: "",
                  towers: [
                    {
                      id: `tower-${stamp}`,
                      shortCode: "TÒA MỚI",
                      name: "Tòa điển hình",
                      plans: [
                        {
                          id: `plan-${stamp}`,
                          unitCode: "CH-01",
                          unitType: "2 Phòng ngủ",
                          title: "Căn hộ tiêu chuẩn 2PN",
                          images: [
                            {
                              src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                              alt: "Mặt bằng căn hộ",
                            },
                          ],
                          areaNet: "72 m²",
                          areaGross: "80 m²",
                          bedroom: 2,
                          bathroom: 2,
                          direction: "Đông Nam",
                          highlights: ["Thiết kế vuông vắn"],
                        },
                      ],
                    },
                  ],
                },
              ];
              commitZones(nextZones);
              setSelectedZoneIdx(nextZones.length - 1);
              setSelectedTowerIdx(0);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100"
          >
            <Plus size={14} /> Thêm Khu / Phân khu
          </button>
        </div>

        {/* Thanh chuyển nhanh giữa các Phân khu */}
        {zones.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {zones.map((zone, zIdx) => {
              const active = zIdx === safeZoneIdx;
              return (
                <button
                  key={zone.id || zIdx}
                  type="button"
                  onClick={() => {
                    setSelectedZoneIdx(zIdx);
                    setSelectedTowerIdx(0);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {zone.name || `Phân khu #${zIdx + 1}`} ({zone.towers.length}{" "}
                  tòa/khu)
                </button>
              );
            })}
          </div>
        )}

        {/* Chi tiết Phân khu đang chọn */}
        {currentZone && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="grid flex-1 grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5">
                  <label className={labelClass}>Tên Phân khu / Khu</label>
                  <input
                    type="text"
                    value={currentZone.name}
                    placeholder="VD: Phân khu Cao tầng — The Lake"
                    onChange={(e) =>
                      updateZone(safeZoneIdx, (z) => ({
                        ...z,
                        name: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-3">
                  <label className={labelClass}>Loại hình khu</label>
                  <input
                    type="text"
                    value={currentZone.zoneType ?? ""}
                    placeholder="Cao tầng / Thấp tầng"
                    onChange={(e) =>
                      updateZone(safeZoneIdx, (z) => ({
                        ...z,
                        zoneType: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-4">
                  <label className={labelClass}>Mô tả ngắn phân khu</label>
                  <input
                    type="text"
                    value={currentZone.summary ?? ""}
                    placeholder="Quy mô, vị trí hoặc định vị phân khu"
                    onChange={(e) =>
                      updateZone(safeZoneIdx, (z) => ({
                        ...z,
                        summary: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {zones.length > 1 && (
                <button
                  type="button"
                  title="Xóa phân khu này"
                  onClick={() => {
                    const nextZones = zones.filter((_, i) => i !== safeZoneIdx);
                    commitZones(nextZones);
                    setSelectedZoneIdx(Math.max(0, safeZoneIdx - 1));
                    setSelectedTowerIdx(0);
                  }}
                  className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div>
              <label className={labelClass}>
                Ảnh tổng mặt bằng riêng của Phân khu này (tùy chọn)
              </label>
              <MediaPickerInput
                value={currentZone.masterPlanImage?.src ?? ""}
                folder="floor-plans"
                onChange={(url) =>
                  updateZone(safeZoneIdx, (z) => {
                    if (!url.trim()) {
                      const nextZone = { ...z };
                      delete nextZone.masterPlanImage;
                      return nextZone;
                    }
                    const existingCaption = z.masterPlanImage?.caption;
                    return {
                      ...z,
                      masterPlanImage: {
                        src: url,
                        alt:
                          z.masterPlanImage?.alt ||
                          `Tổng mặt bằng ${z.name}`,
                        ...(existingCaption
                          ? { caption: existingCaption }
                          : {}),
                      },
                    };
                  })
                }
              />
            </div>

            {/* Cấp 2: Các Tòa / Tiểu khu trong Phân khu */}
            <div className="border-t border-slate-200 pt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Cấp 2 — Các Tòa / Tiểu khu thuộc {currentZone.name} (
                  {towers.length})
                </h5>
                <button
                  type="button"
                  onClick={() => {
                    const stamp = createFloorPlanDraftId("t");
                    const nextIndex = towers.length + 1;
                    updateZone(safeZoneIdx, (z) => ({
                      ...z,
                      towers: [
                        ...z.towers,
                        {
                          id: `tower-${stamp}`,
                          shortCode: `TÒA ${nextIndex}`,
                          name: `Tòa ${nextIndex}`,
                          floors: "30 tầng nổi",
                          unitsPerFloor: "8 căn / sàn",
                          plans: [
                            {
                              id: `plan-${stamp}`,
                              unitCode: `T${nextIndex}-01`,
                              unitType: "2 Phòng ngủ",
                              title: "Căn hộ tiêu chuẩn 2PN",
                              images: [
                                {
                                  src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                                  alt: "Mặt bằng căn hộ",
                                },
                              ],
                              areaNet: "70 m²",
                              areaGross: "77 m²",
                              bedroom: 2,
                              bathroom: 2,
                              direction: "Đông Nam",
                              highlights: ["Logia thông thoáng"],
                            },
                          ],
                        },
                      ],
                    }));
                    setSelectedTowerIdx(towers.length);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <Plus size={14} /> Thêm Tòa / Tiểu khu
                </button>
              </div>

              {/* Tabs chọn Tòa */}
              {towers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {towers.map((tower, tIdx) => {
                    const active = tIdx === safeTowerIdx;
                    return (
                      <button
                        key={tower.id || tIdx}
                        type="button"
                        onClick={() => setSelectedTowerIdx(tIdx)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-amber-700 bg-amber-700 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400"
                        }`}
                      >
                        {tower.shortCode
                          ? `${tower.shortCode} · ${tower.name}`
                          : tower.name}{" "}
                        ({tower.plans.length})
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Form chi tiết Tòa đang chọn */}
              {currentTower && (
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/25 p-4 space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid flex-1 grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-3">
                        <label className={labelClass}>
                          Mã ngắn (VD: TÒA A, KHU V1)
                        </label>
                        <input
                          type="text"
                          value={currentTower.shortCode ?? ""}
                          placeholder="TÒA A"
                          onChange={(e) =>
                            updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                              ...t,
                              shortCode: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label className={labelClass}>
                          Tên Tòa / Tiểu khu / Dãy
                        </label>
                        <input
                          type="text"
                          value={currentTower.name}
                          placeholder="Tòa A — Lakeview Tower"
                          onChange={(e) =>
                            updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                              ...t,
                              name: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-5">
                        <label className={labelClass}>
                          Mô tả đặc trưng của tòa
                        </label>
                        <input
                          type="text"
                          value={currentTower.summary ?? ""}
                          placeholder="Trực diện mặt hồ, sảnh thang máy riêng..."
                          onChange={(e) =>
                            updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                              ...t,
                              summary: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {towers.length > 1 && (
                      <button
                        type="button"
                        title="Xóa tòa/tiểu khu này"
                        onClick={() => {
                          updateZone(safeZoneIdx, (z) => ({
                            ...z,
                            towers: z.towers.filter(
                              (_, i) => i !== safeTowerIdx,
                            ),
                          }));
                          setSelectedTowerIdx(Math.max(0, safeTowerIdx - 1));
                        }}
                        className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  {/* Thông số kỹ thuật của Tòa */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className={labelClass}>Quy mô tầng</label>
                      <input
                        type="text"
                        value={currentTower.floors ?? ""}
                        placeholder="36 tầng nổi • 3 hầm"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            floors: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Mật độ bố trí</label>
                      <input
                        type="text"
                        value={currentTower.unitsPerFloor ?? ""}
                        placeholder="8 căn / sàn (hoặc 18 căn)"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            unitsPerFloor: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Thang máy / Giao thông</label>
                      <input
                        type="text"
                        value={currentTower.elevators ?? ""}
                        placeholder="6 thang khách • 1 thang hàng"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            elevators: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Tiêu chuẩn / Quỹ căn</label>
                      <input
                        type="text"
                        value={currentTower.handoverStandard ?? ""}
                        placeholder="Liền tường cao cấp"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            handoverStandard: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Mặt bằng tầng điển hình của Tòa (floorPlates) */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Mặt bằng tầng điển hình của {currentTower.name} (
                        {currentTower.floorPlates?.length ?? 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const stamp = createFloorPlanDraftId("plate");
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            floorPlates: [
                              ...(t.floorPlates ?? []),
                              {
                                id: `plate-${stamp}`,
                                label: "Mặt bằng tầng điển hình",
                                floorRange: "Tầng 6 – 28",
                                image: {
                                  src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                                  alt: `Mặt bằng tầng ${t.name}`,
                                },
                              },
                            ],
                          }));
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        <Plus size={13} /> Thêm mặt bằng tầng
                      </button>
                    </div>

                    {(currentTower.floorPlates ?? []).map((plate, plateIdx) => (
                      <div
                        key={plate.id || plateIdx}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start rounded-lg border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="md:col-span-3">
                          <label className={labelClass}>Tên mặt sàn</label>
                          <input
                            type="text"
                            value={plate.label}
                            placeholder="Mặt bằng tầng thấp"
                            onChange={(e) =>
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                                const nextPlates = [...(t.floorPlates ?? [])];
                                nextPlates[plateIdx] = {
                                  ...plate,
                                  label: e.target.value,
                                };
                                return { ...t, floorPlates: nextPlates };
                              })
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
                            onChange={(e) =>
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                                const nextPlates = [...(t.floorPlates ?? [])];
                                nextPlates[plateIdx] = {
                                  ...plate,
                                  floorRange: e.target.value,
                                };
                                return { ...t, floorPlates: nextPlates };
                              })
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
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                                const nextPlates = [...(t.floorPlates ?? [])];
                                nextPlates[plateIdx] = {
                                  ...plate,
                                  image: {
                                    ...plate.image,
                                    src: url,
                                    alt:
                                      plate.image.alt ||
                                      `${plate.label} - ${t.name}`,
                                  },
                                };
                                return { ...t, floorPlates: nextPlates };
                              })
                            }
                          />
                        </div>
                        <div className="md:col-span-1 flex justify-end pt-5">
                          <button
                            type="button"
                            onClick={() =>
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                                ...t,
                                floorPlates: (t.floorPlates ?? []).filter(
                                  (_, i) => i !== plateIdx,
                                ),
                              }))
                            }
                            className="rounded-lg p-2 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Danh sách Mặt bằng căn hộ / sản phẩm trong Tòa */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        Mặt bằng căn hộ / sản phẩm thuộc {currentTower.name} (
                        {currentTower.plans.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const stamp = createFloorPlanDraftId("plan");
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            plans: [
                              ...t.plans,
                              {
                                id: `plan-${stamp}`,
                                unitCode: `CH-0${t.plans.length + 1}`,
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
                          }));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Plus size={14} /> Thêm mặt bằng căn
                      </button>
                    </div>

                    {currentTower.plans.map((plan, planIdx) => {
                      const patchPlan = (
                        updater: (
                          current: FloorPlanTower["plans"][number],
                        ) => FloorPlanTower["plans"][number],
                      ) => {
                        updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                          const nextPlans = [...t.plans];
                          const target = nextPlans[planIdx];
                          if (!target) return t;
                          nextPlans[planIdx] = updater(target);
                          return { ...t, plans: nextPlans };
                        });
                      };

                      return (
                        <div
                          key={plan.id || planIdx}
                          className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Mã / Trục căn</label>
                              <input
                                type="text"
                                value={plan.unitCode ?? ""}
                                placeholder="A-02"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    unitCode: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className={labelClass}>Tên mặt bằng</label>
                              <input
                                type="text"
                                value={plan.title}
                                placeholder="Căn góc Suite 3PN"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    title: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className={labelClass}>Nhóm loại hình</label>
                              <input
                                type="text"
                                value={plan.unitType ?? ""}
                                placeholder="2 Phòng ngủ / Đơn lập"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    unitType: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Phạm vi tầng</label>
                              <input
                                type="text"
                                value={plan.floorRange ?? ""}
                                placeholder="Tầng 6 – 30"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    floorRange: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                                    ...t,
                                    plans: t.plans.filter(
                                      (_, i) => i !== planIdx,
                                    ),
                                  }))
                                }
                                className="rounded-lg p-2 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
                            <div className="sm:col-span-2">
                              <label className={labelClass}>
                                DT Thông thủy / Đất
                              </label>
                              <input
                                type="text"
                                value={plan.areaNet}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    areaNet: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>
                                DT Tim tường / Sàn
                              </label>
                              <input
                                type="text"
                                value={plan.areaGross}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    areaGross: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Số PN</label>
                              <input
                                type="number"
                                min={0}
                                value={plan.bedroom}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    bedroom: Math.max(
                                      0,
                                      Number.parseInt(e.target.value || "0", 10) ||
                                        0,
                                    ),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Số WC</label>
                              <input
                                type="number"
                                min={0}
                                value={plan.bathroom}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    bathroom: Math.max(
                                      0,
                                      Number.parseInt(e.target.value || "0", 10) ||
                                        0,
                                    ),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Hướng</label>
                              <input
                                type="text"
                                value={plan.direction}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    direction: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Tầm nhìn</label>
                              <input
                                type="text"
                                value={plan.view ?? ""}
                                placeholder="Trực diện hồ"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    view: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className={labelClass}>
                                Giá ước tính (VNĐ)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={100_000_000}
                                value={plan.estimatedPrice ?? ""}
                                placeholder="8500000000"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const parsed = Number(raw);
                                  patchPlan((p) => {
                                    const next = { ...p };
                                    if (raw === "" || Number.isNaN(parsed)) {
                                      delete next.estimatedPrice;
                                      return next;
                                    }
                                    next.estimatedPrice = Math.max(0, parsed);
                                    return next;
                                  });
                                }}
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className={labelClass}>
                                Đơn giá (VNĐ/m²)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={1_000_000}
                                value={plan.pricePerSqm ?? ""}
                                placeholder="115000000"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const parsed = Number(raw);
                                  patchPlan((p) => {
                                    const next = { ...p };
                                    if (raw === "" || Number.isNaN(parsed)) {
                                      delete next.pricePerSqm;
                                      return next;
                                    }
                                    next.pricePerSqm = Math.max(0, parsed);
                                    return next;
                                  });
                                }}
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className={labelClass}>
                                Giá thuê dự kiến / tháng (VNĐ)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={1_000_000}
                                value={plan.estimatedRentMonthly ?? ""}
                                placeholder="32000000"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const parsed = Number(raw);
                                  patchPlan((p) => {
                                    const next = { ...p };
                                    if (raw === "" || Number.isNaN(parsed)) {
                                      delete next.estimatedRentMonthly;
                                      return next;
                                    }
                                    next.estimatedRentMonthly = Math.max(
                                      0,
                                      parsed,
                                    );
                                    return next;
                                  });
                                }}
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className={labelClass}>
                                Điểm nhấn không gian (mỗi dòng 1 ý)
                              </label>
                              <textarea
                                rows={2}
                                value={(plan.highlights ?? []).join("\n")}
                                placeholder="Sảnh thang máy riêng&#10;Logia dài 6m kết nối phòng khách"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    highlights: e.target.value
                                      .split("\n")
                                      .map((line) => line.trim())
                                      .filter(Boolean),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>

                            <div>
                              <label className={labelClass}>
                                Ảnh bản vẽ mặt bằng chính
                              </label>
                              <MediaPickerInput
                                value={plan.images[0]?.src ?? ""}
                                folder="floor-plans"
                                onChange={(url) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    images: [
                                      {
                                        src: url,
                                        alt:
                                          p.images[0]?.alt ||
                                          p.title ||
                                          "Mặt bằng",
                                        caption:
                                          p.images[0]?.caption ||
                                          "Bản vẽ mặt bằng 2D",
                                      },
                                      ...p.images.slice(1),
                                    ],
                                  }))
                                }
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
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
 * 7B. FINANCIAL LAB BLOCK
 * ========================================================================== */
function FinancialLabFields({
  data,
  onChange,
}: {
  data: FinancialLabBlockData;
  onChange: (next: FinancialLabBlockData) => void;
}) {
  const milestones = data.paymentOptions.installmentMilestones ?? [];
  const updatePaymentOptions = (
    patch: Record<string, FinancialLabBlockData["paymentOptions"][keyof FinancialLabBlockData["paymentOptions"]]>,
  ) =>
    onChange({
      ...data,
      paymentOptions: {
        ...data.paymentOptions,
        ...patch,
      } as FinancialLabBlockData["paymentOptions"],
    });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tagline</label>
          <input
            type="text"
            value={data.tagline ?? ""}
            onChange={(e) => onChange({ ...data, tagline: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề chính</label>
          <input
            type="text"
            required
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Mô tả</label>
        <textarea
          rows={2}
          required
          value={data.description}
          onChange={(e) => onChange({ ...data, description: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Giá căn mặc định (VNĐ)</label>
          <input
            type="number"
            min={0}
            step={100_000_000}
            value={data.defaultPropertyPrice}
            onChange={(e) =>
              onChange({
                ...data,
                defaultPropertyPrice: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Giá thuê mặc định / tháng (VNĐ)</label>
          <input
            type="number"
            min={0}
            step={1_000_000}
            value={data.defaultMonthlyRent}
            onChange={(e) =>
              onChange({
                ...data,
                defaultMonthlyRent: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Chính sách vay &amp; chiết khấu mặc định
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>CK TT sớm (%)</label>
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={data.paymentOptions.earlyDiscountPercent}
              onChange={(e) =>
                updatePaymentOptions({
                  earlyDiscountPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Ân hạn / HTLS (tháng)</label>
            <input
              type="number"
              min={0}
              max={120}
              value={data.paymentOptions.gracePeriodMonths}
              onChange={(e) =>
                updatePaymentOptions({
                  gracePeriodMonths: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Vay tối đa (%)</label>
            <input
              type="number"
              min={0}
              max={95}
              value={data.paymentOptions.maxLtvPercent}
              onChange={(e) =>
                updatePaymentOptions({
                  maxLtvPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>LS trong HTLS (%/năm)</label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={data.paymentOptions.promoInterestRate}
              onChange={(e) =>
                updatePaymentOptions({
                  promoInterestRate: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>LS thả nổi cơ sở (%/năm)</label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={data.paymentOptions.floatingInterestRate}
              onChange={(e) =>
                updatePaymentOptions({
                  floatingInterestRate: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Kỳ hạn vay (năm)</label>
            <input
              type="number"
              min={1}
              max={40}
              value={data.paymentOptions.loanTermYears}
              onChange={(e) =>
                updatePaymentOptions({
                  loanTermYears: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className={labelClass}>Lịch thanh toán theo tiến độ ({milestones.length} đợt)</label>
          <button
            type="button"
            onClick={() =>
              updatePaymentOptions({
                installmentMilestones: [
                  ...milestones,
                  {
                    label: `Đợt ${milestones.length + 1}`,
                    monthOffset: milestones.length * 6,
                    percent: 10,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Plus size={13} /> Thêm đợt
          </button>
        </div>

        {milestones.map((item, idx) => (
          <div
            key={idx}
            className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50/50 p-2.5"
          >
            <div className="col-span-6">
              <label className={labelClass}>Tên đợt</label>
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const next = [...milestones];
                  next[idx] = { ...item, label: e.target.value };
                  updatePaymentOptions({ installmentMilestones: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-3">
              <label className={labelClass}>Tháng thứ</label>
              <input
                type="number"
                min={0}
                value={item.monthOffset}
                onChange={(e) => {
                  const next = [...milestones];
                  next[idx] = {
                    ...item,
                    monthOffset: Math.max(0, Number(e.target.value) || 0),
                  };
                  updatePaymentOptions({ installmentMilestones: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-2">
              <label className={labelClass}>Tỷ lệ (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={item.percent}
                onChange={(e) => {
                  const next = [...milestones];
                  next[idx] = {
                    ...item,
                    percent: Math.max(0, Number(e.target.value) || 0),
                  };
                  updatePaymentOptions({ installmentMilestones: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-1 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  updatePaymentOptions({
                    installmentMilestones: milestones.filter((_, i) => i !== idx),
                  })
                }
                className="rounded-lg p-2 text-slate-400 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div>
        <label className={labelClass}>Lưu ý rủi ro &amp; giả định (mỗi dòng 1 ý)</label>
        <textarea
          rows={3}
          value={(data.riskNotes ?? []).join("\n")}
          onChange={(e) =>
            onChange({
              ...data,
              riskNotes: e.target.value
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
            })
          }
          className={inputClass}
        />
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. GENERIC BLOCKS (HERO, RICH_TEXT, RELATED_PROJECTS)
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
