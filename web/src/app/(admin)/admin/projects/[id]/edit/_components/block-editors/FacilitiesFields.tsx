"use client";

import { Plus, Trash2 } from "lucide-react";

import { PresetOrCustomSelect } from "@/components/admin/PresetOrCustomSelect";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import {
  FACILITY_CATEGORY_PRESETS,
  FACILITY_ICON_OPTIONS,
  getDefaultFacilityIconForCategory,
} from "@/features/projects/facilities";
import type { FacilitiesBlockData } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "./array-helpers";
import { createDraftId } from "./floor-plan/id-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

const DEFAULT_FACILITY_CATEGORY = FACILITY_CATEGORY_PRESETS[0];

export function FacilitiesFields({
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
            onChange={(event) => onChange({ ...data, heading: event.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả phụ (SubHeading)</label>
          <input
            type="text"
            value={data.subHeading}
            onChange={(event) =>
              onChange({ ...data, subHeading: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Kiểu hiển thị (Layout)</label>
          <select
            value={data.layout}
            onChange={(event) =>
              onChange({
                ...data,
                layout: event.target.value as FacilitiesBlockData["layout"],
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
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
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
                    id: createDraftId("fac"),
                    title: "Tiện ích đặc quyền mới",
                    description: "Mô tả chi tiết không gian và trải nghiệm...",
                    category: DEFAULT_FACILITY_CATEGORY,
                    iconName: getDefaultFacilityIconForCategory(
                      DEFAULT_FACILITY_CATEGORY,
                    ),
                    image:
                      "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?q=80&w=1600&auto=format&fit=crop",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm tiện ích
          </button>
        </div>

        {data.items.map((facility, index) => (
          <div
            key={facility.id || index}
            className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-4">
                <label className={labelClass}>Tên tiện ích</label>
                <input
                  type="text"
                  value={facility.title}
                  onChange={(event) =>
                    onChange({
                      ...data,
                      items: updateItemAt(data.items, index, (item) => ({
                        ...item,
                        title: event.target.value,
                      })),
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>Phân nhóm</label>
                <PresetOrCustomSelect
                  value={facility.category ?? ""}
                  presets={FACILITY_CATEGORY_PRESETS}
                  ariaLabel="Phân nhóm tiện ích"
                  customPlaceholder="VD: Đặc quyền bến du thuyền..."
                  selectClassName={inputClass}
                  inputClassName={inputClass}
                  onChange={(nextCategory) =>
                    onChange({
                      ...data,
                      items: updateItemAt(data.items, index, (item) => ({
                        ...item,
                        category: nextCategory,
                        iconName:
                          item.iconName ||
                          getDefaultFacilityIconForCategory(nextCategory),
                      })),
                    })
                  }
                />
              </div>
              <div className="sm:col-span-4">
                <label className={labelClass}>Hình ảnh tiện ích</label>
                <MediaPickerInput
                  value={facility.image ?? ""}
                  folder="facilities"
                  onChange={(url) =>
                    onChange({
                      ...data,
                      items: updateItemAt(data.items, index, (item) => ({
                        ...item,
                        image: url,
                      })),
                    })
                  }
                />
              </div>
              <div className="sm:col-span-1 flex justify-end pt-5">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      items: removeItemAt(data.items, index),
                    })
                  }
                  className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-8">
                <label className={labelClass}>Mô tả tiện ích</label>
                <input
                  type="text"
                  value={facility.description}
                  onChange={(event) =>
                    onChange({
                      ...data,
                      items: updateItemAt(data.items, index, (item) => ({
                        ...item,
                        description: event.target.value,
                      })),
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-4">
                <label className={labelClass}>Biểu tượng (Icon)</label>
                <select
                  value={facility.iconName || "Sparkles"}
                  onChange={(event) =>
                    onChange({
                      ...data,
                      items: updateItemAt(data.items, index, (item) => ({
                        ...item,
                        iconName: event.target.value,
                      })),
                    })
                  }
                  className={inputClass}
                >
                  {FACILITY_ICON_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
