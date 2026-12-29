"use client";

import { Plus, Trash2 } from "lucide-react";

import { PresetOrCustomSelect } from "@/components/admin/PresetOrCustomSelect";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import { GALLERY_CATEGORY_PRESETS } from "@/features/projects/field-log";
import type {
  GalleryBlockData,
  GalleryImageSourceType,
} from "@/features/projects/schemas";

import { removeItemAt, setOptionalProp, updateItemAt } from "./array-helpers";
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
                    category: GALLERY_CATEGORY_PRESETS[1],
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
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
          >
            <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-12">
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
                        const inferredSourceType:
                          | GalleryImageSourceType
                          | undefined =
                          item.sourceType ??
                          (asset.assetKind === "ACTUAL_PHOTO"
                            ? "actual"
                            : asset.assetKind === "RENDER"
                              ? "render"
                              : undefined);
                        const nextCapturedAt =
                          item.capturedAt?.trim() ||
                          (asset.assetKind === "ACTUAL_PHOTO"
                            ? asset.capturedAt?.trim() || undefined
                            : undefined);

                        let updated = setOptionalProp(
                          { ...item, url: asset.url, alt: nextAlt },
                          "caption",
                          nextCaption,
                        );
                        updated = setOptionalProp(
                          updated,
                          "sourceType",
                          inferredSourceType,
                        );
                        updated = setOptionalProp(
                          updated,
                          "capturedAt",
                          nextCapturedAt,
                        );
                        return updated;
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
                  onChange={(event) => {
                    const nextCaption = event.target.value;
                    onChange({
                      ...data,
                      images: updateItemAt(data.images, index, (item) =>
                        setOptionalProp(
                          item,
                          "caption",
                          nextCaption.length > 0 ? nextCaption : undefined,
                        ),
                      ),
                    });
                  }}
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-3">
                <label className={labelClass}>Danh mục (Category)</label>
                <PresetOrCustomSelect
                  value={imageItem.category ?? ""}
                  presets={GALLERY_CATEGORY_PRESETS}
                  emptyOptionLabel="Không phân loại"
                  customPlaceholder="Nhập danh mục tùy chỉnh..."
                  selectClassName={inputClass}
                  ariaLabel="Danh mục hình ảnh"
                  onChange={(nextCategory) =>
                    onChange({
                      ...data,
                      images: updateItemAt(data.images, index, (item) => {
                        const updated = setOptionalProp(
                          item,
                          "category",
                          nextCategory.trim() ? nextCategory : undefined,
                        );
                        return {
                          ...updated,
                          alt: updated.alt || nextCategory,
                        };
                      }),
                    })
                  }
                />
              </div>
              <div className="flex justify-end pt-5 md:col-span-1">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      images: removeItemAt(data.images, index),
                    })
                  }
                  className="rounded-lg p-2 text-slate-400 hover:text-red-600"
                  title="Xóa ảnh"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Nguồn ảnh</label>
                <select
                  value={imageItem.sourceType ?? ""}
                  onChange={(event) => {
                    const raw = event.target.value;
                    const nextSourceType: GalleryImageSourceType | undefined =
                      raw === "actual" || raw === "render" ? raw : undefined;
                    onChange({
                      ...data,
                      images: updateItemAt(data.images, index, (item) =>
                        setOptionalProp(item, "sourceType", nextSourceType),
                      ),
                    });
                  }}
                  className={inputClass}
                >
                  <option value="">Mặc định</option>
                  <option value="actual">Ảnh thực địa</option>
                  <option value="render">Phối cảnh 3D · CĐT</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Ngày chụp (tùy chọn)</label>
                <input
                  type="text"
                  value={imageItem.capturedAt ?? ""}
                  placeholder="Ví dụ: T12/2026 hoặc 28/12/2026"
                  onChange={(event) => {
                    const nextCapturedAt = event.target.value;
                    onChange({
                      ...data,
                      images: updateItemAt(data.images, index, (item) =>
                        setOptionalProp(
                          item,
                          "capturedAt",
                          nextCapturedAt.length > 0
                            ? nextCapturedAt
                            : undefined,
                        ),
                      ),
                    });
                  }}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
