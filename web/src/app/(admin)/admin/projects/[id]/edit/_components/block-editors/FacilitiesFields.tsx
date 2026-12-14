"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { FacilitiesBlockData } from "@/features/projects/schemas";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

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
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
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
