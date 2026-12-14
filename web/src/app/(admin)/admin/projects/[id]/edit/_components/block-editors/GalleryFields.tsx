"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { GalleryBlockData } from "@/features/projects/schemas";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function GalleryFields({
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
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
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
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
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
