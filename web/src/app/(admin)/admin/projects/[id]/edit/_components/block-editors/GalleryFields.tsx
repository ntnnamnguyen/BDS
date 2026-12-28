"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { GalleryBlockData } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "./array-helpers";
import { createDraftId } from "./floor-plan/id-helpers";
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
            onChange={(event) =>
              onChange({ ...data, heading: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề phụ (SubHeading)</label>
          <input
            type="text"
            value={data.subHeading ?? ""}
            onChange={(event) =>
              onChange({ ...data, subHeading: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Kiểu bố cục (Layout)</label>
          <select
            value={data.layout}
            onChange={(event) =>
              onChange({
                ...data,
                layout: event.target.value as GalleryBlockData["layout"],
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
            onChange={(event) =>
              onChange({
                ...data,
                aspectRatio: event.target.value as GalleryBlockData["aspectRatio"],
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
                    id: createDraftId("img"),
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
            <Plus size={14} aria-hidden="true" /> Thêm hình ảnh
          </button>
        </div>

        {data.images.map((imageItem, index) => (
          <div
            key={imageItem.id || index}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-start"
          >
            <div className="md:col-span-5">
              <label className={labelClass}>Hình ảnh (R2 / URL)</label>
              <MediaPickerInput
                value={imageItem.url}
                folder="projects"
                assetKind="RENDER"
                onChange={(url) =>
                  onChange({
                    ...data,
                    images: updateItemAt(data.images, index, (item) => ({
                      ...item,
                      url,
                    })),
                  })
                }
                onSelectAsset={(asset) =>
                  onChange({
                    ...data,
                    images: updateItemAt(data.images, index, (item) => {
                      const nextAlt =
                        !item.alt?.trim() || item.alt.trim() === "Hình ảnh dự án"
                          ? asset.altText?.trim() || asset.title?.trim() || item.alt
                          : item.alt;
                      const nextCaption =
                        !item.caption?.trim() ||
                        item.caption.trim() === "Chú thích hình ảnh"
                          ? asset.caption?.trim() || item.caption
                          : item.caption;
                      return {
                        ...item,
                        url: asset.url,
                        alt: nextAlt,
                        ...(nextCaption !== undefined
                          ? { caption: nextCaption }
                          : {}),
                      };
                    }),
                  })
                }
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelClass}>Chú thích (Caption)</label>
              <input
                type="text"
                value={imageItem.caption ?? ""}
                onChange={(event) =>
                  onChange({
                    ...data,
                    images: updateItemAt(data.images, index, (item) => ({
                      ...item,
                      caption: event.target.value,
                    })),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelClass}>Danh mục (Category)</label>
              <input
                type="text"
                value={imageItem.category ?? ""}
                onChange={(event) =>
                  onChange({
                    ...data,
                    images: updateItemAt(data.images, index, (item) => ({
                      ...item,
                      category: event.target.value,
                      alt: item.alt || event.target.value,
                    })),
                  })
                }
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
                    images: removeItemAt(data.images, index),
                  })
                }
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                title="Xóa ảnh"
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
