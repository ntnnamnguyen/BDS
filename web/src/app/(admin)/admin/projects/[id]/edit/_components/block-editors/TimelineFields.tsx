"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import { normalizeTimelineStepImages } from "@/features/projects/field-log";
import type {
  TimelineBlockData,
  TimelineStepImage,
} from "@/features/projects/schemas";

import { removeItemAt, setOptionalProp, updateItemAt } from "./array-helpers";
import { createDraftId } from "./floor-plan/id-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

const MAX_TIMELINE_STEP_IMAGES = 8;

type TimelineStep = TimelineBlockData["steps"][number];

function getEditableStepImages(step: TimelineStep): TimelineStepImage[] {
  if (Array.isArray(step.images)) {
    return step.images;
  }
  return normalizeTimelineStepImages(step).map((image) => ({
    src: image.src,
    ...(image.alt ? { alt: image.alt } : {}),
    ...(image.caption ? { caption: image.caption } : {}),
    ...(image.capturedAt ? { capturedAt: image.capturedAt } : {}),
  }));
}

export function TimelineFields({
  data,
  onChange,
}: {
  data: TimelineBlockData;
  onChange: (next: TimelineBlockData) => void;
}) {
  const updateStepImages = (
    stepIndex: number,
    updater: (images: TimelineStepImage[]) => TimelineStepImage[],
  ) => {
    onChange({
      ...data,
      steps: updateItemAt(data.steps, stepIndex, (item) => {
        const nextImages = updater(getEditableStepImages(item));
        const withoutLegacyImage = setOptionalProp(item, "image", undefined);
        return setOptionalProp(
          withoutLegacyImage,
          "images",
          nextImages.length > 0 ? nextImages : undefined,
        );
      }),
    });
  };

  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-[#D4E2DC] bg-[#F4F8F6] px-3.5 py-2.5 text-xs leading-relaxed text-[#2C4A41]">
        Dùng cho tiến độ xây dựng &amp; khảo sát thực địa (% đóng tiền quản lý
        tại Chính sách bán hàng). Mốc mới nhất có ảnh tự hiển thị trên đầu trang
        dự án.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(event) =>
              onChange({ ...data, heading: event.target.value })
            }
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
          <label className={labelClass}>Trạng thái hiện tại</label>
          <input
            type="text"
            value={data.currentStatus}
            onChange={(event) =>
              onChange({ ...data, currentStatus: event.target.value })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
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
                    id: createDraftId("step"),
                    date: "Quý I/2027",
                    title: "Cột mốc mới",
                    description: "Chi tiết hạng mục thi công...",
                    status: "upcoming",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm cột mốc
          </button>
        </div>

        {data.steps.map((step, index) => {
          const stepImages = getEditableStepImages(step);
          const canAddImage = stepImages.length < MAX_TIMELINE_STEP_IMAGES;

          return (
            <div
              key={step.id || index}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              {/* Row 1: Date, Title, Status, Kind, Delete */}
              <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Thời gian</label>
                  <input
                    type="text"
                    value={step.date}
                    onChange={(event) =>
                      onChange({
                        ...data,
                        steps: updateItemAt(data.steps, index, (item) => ({
                          ...item,
                          date: event.target.value,
                        })),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className={labelClass}>Hạng mục</label>
                  <input
                    type="text"
                    value={step.title}
                    onChange={(event) =>
                      onChange({
                        ...data,
                        steps: updateItemAt(data.steps, index, (item) => ({
                          ...item,
                          title: event.target.value,
                        })),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Trạng thái</label>
                  <select
                    value={step.status}
                    onChange={(event) =>
                      onChange({
                        ...data,
                        steps: updateItemAt(data.steps, index, (item) => ({
                          ...item,
                          status: event.target.value as
                            | "completed"
                            | "ongoing"
                            | "upcoming",
                        })),
                      })
                    }
                    className={inputClass}
                  >
                    <option value="completed">Đã hoàn thành</option>
                    <option value="ongoing">Đang triển khai</option>
                    <option value="upcoming">Sắp tới</option>
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className={labelClass}>Loại mốc</label>
                  <select
                    value={step.kind ?? ""}
                    onChange={(event) => {
                      const raw = event.target.value;
                      const nextKind =
                        raw === "field_log" || raw === "milestone"
                          ? raw
                          : undefined;
                      onChange({
                        ...data,
                        steps: updateItemAt(data.steps, index, (item) =>
                          setOptionalProp(item, "kind", nextKind),
                        ),
                      });
                    }}
                    className={inputClass}
                  >
                    <option value="">Mặc định</option>
                    <option value="field_log">Khảo sát thực địa</option>
                    <option value="milestone">Mốc kế hoạch</option>
                  </select>
                </div>
                <div className="flex justify-end pt-5 sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        steps: removeItemAt(data.steps, index),
                      })
                    }
                    title="Xóa cột mốc"
                    className="rounded-lg p-2 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Row 2: Description */}
              <div>
                <label className={labelClass}>
                  Mô tả hiện trạng / ghi chú thực địa
                </label>
                <textarea
                  rows={2}
                  value={step.description ?? ""}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    onChange({
                      ...data,
                      steps: updateItemAt(data.steps, index, (item) =>
                        setOptionalProp(
                          item,
                          "description",
                          nextValue.length > 0 ? nextValue : undefined,
                        ),
                      ),
                    });
                  }}
                  placeholder="Ghi nhận tiến độ thực tế, số tầng đã cất nóc, tình trạng thi công..."
                  className={inputClass}
                />
              </div>

              {/* Row 3: Field Inspection Images (0-8) */}
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                    Ảnh thực địa của cột mốc ({stepImages.length}/
                    {MAX_TIMELINE_STEP_IMAGES})
                  </span>
                  <button
                    type="button"
                    disabled={!canAddImage}
                    onClick={() =>
                      updateStepImages(index, (images) => [
                        ...images,
                        { src: "" },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-2.5 py-1 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus size={13} aria-hidden="true" /> Thêm ảnh thực địa
                  </button>
                </div>

                {stepImages.length > 0 && (
                  <div className="space-y-2.5">
                    {stepImages.map((img, imageIndex) => (
                      <div
                        key={`${step.id}-img-${imageIndex}`}
                        className="grid grid-cols-1 items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-12"
                      >
                        <div className="md:col-span-6">
                          <label className={labelClass}>
                            Ảnh thực địa (R2 / URL)
                          </label>
                          <MediaPickerInput
                            value={img.src}
                            folder="projects"
                            assetKind="ACTUAL_PHOTO"
                            recommendedAspect="landscape-16-10"
                            onChange={(url) =>
                              updateStepImages(index, (images) =>
                                updateItemAt(images, imageIndex, (current) => ({
                                  ...current,
                                  src: url,
                                })),
                              )
                            }
                            onSelectAsset={(asset) =>
                              updateStepImages(index, (images) =>
                                updateItemAt(images, imageIndex, (current) => {
                                  const nextAlt =
                                    current.alt?.trim() ||
                                    asset.altText?.trim() ||
                                    asset.title?.trim() ||
                                    undefined;
                                  const nextCaption =
                                    current.caption?.trim() ||
                                    asset.caption?.trim() ||
                                    undefined;
                                  const nextCapturedAt =
                                    current.capturedAt?.trim() ||
                                    asset.capturedAt?.trim() ||
                                    undefined;

                                  let updated: TimelineStepImage = {
                                    ...current,
                                    src: asset.url,
                                  };
                                  updated = setOptionalProp(
                                    updated,
                                    "alt",
                                    nextAlt,
                                  );
                                  updated = setOptionalProp(
                                    updated,
                                    "caption",
                                    nextCaption,
                                  );
                                  updated = setOptionalProp(
                                    updated,
                                    "capturedAt",
                                    nextCapturedAt,
                                  );
                                  return updated;
                                }),
                              )
                            }
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className={labelClass}>
                            Chú thích góc chụp
                          </label>
                          <input
                            type="text"
                            value={img.caption ?? ""}
                            placeholder="Ví dụ: Mặt ngoài tòa M..."
                            onChange={(event) => {
                              const nextCaption = event.target.value;
                              updateStepImages(index, (images) =>
                                updateItemAt(images, imageIndex, (current) =>
                                  setOptionalProp(
                                    current,
                                    "caption",
                                    nextCaption.length > 0
                                      ? nextCaption
                                      : undefined,
                                  ),
                                ),
                              );
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className={labelClass}>Ngày chụp</label>
                          <input
                            type="text"
                            value={img.capturedAt ?? ""}
                            placeholder="T12/2026"
                            onChange={(event) => {
                              const nextCapturedAt = event.target.value;
                              updateStepImages(index, (images) =>
                                updateItemAt(images, imageIndex, (current) =>
                                  setOptionalProp(
                                    current,
                                    "capturedAt",
                                    nextCapturedAt.length > 0
                                      ? nextCapturedAt
                                      : undefined,
                                  ),
                                ),
                              );
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div className="flex justify-end pt-5 md:col-span-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateStepImages(index, (images) =>
                                removeItemAt(images, imageIndex),
                              )
                            }
                            title="Xóa ảnh thực địa"
                            className="rounded-lg p-2 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
