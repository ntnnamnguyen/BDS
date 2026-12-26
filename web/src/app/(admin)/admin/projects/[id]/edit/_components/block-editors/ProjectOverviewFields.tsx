"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type {
  ProjectImageFit,
  ProjectOverviewBlockData,
} from "@/features/projects/schemas";
import { splitNonEmptyLines } from "@/lib/format";

import { removeItemAt, setOptionalProp, updateItemAt } from "./array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function ProjectOverviewFields({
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
            onChange={(event) =>
              onChange({ ...data, tagline: event.target.value })
            }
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
            onChange={(event) =>
              onChange({ ...data, heading: event.target.value })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Đoạn mở đầu nổi bật (Lead paragraph)</label>
        <textarea
          rows={2}
          value={data.leadParagraph}
          onChange={(event) =>
            onChange({ ...data, leadParagraph: event.target.value })
          }
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>
          Nội dung tổng quan chi tiết (phân tách đoạn bằng xuống dòng)
        </label>
        <textarea
          rows={5}
          value={data.content}
          onChange={(event) => onChange({ ...data, content: event.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Ảnh phối cảnh tổng thể (URL / R2)</label>
          <MediaPickerInput
            value={data.image ?? ""}
            folder="projects"
            recommendedAspect={
              data.imageFit === "contain" ? "contain-any" : "landscape-16-10"
            }
            onChange={(url) => onChange({ ...data, image: url })}
          />
        </div>
        <div>
          <label className={labelClass}>Mô tả ảnh (Alt)</label>
          <input
            type="text"
            value={data.imageAlt ?? ""}
            onChange={(event) =>
              onChange({ ...data, imageAlt: event.target.value })
            }
            placeholder="Phối cảnh tổng thể dự án"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Chế độ hiển thị ảnh</label>
        <select
          value={data.imageFit ?? "cover"}
          onChange={(event) =>
            onChange({
              ...data,
              imageFit: event.target.value as ProjectImageFit,
            })
          }
          className={inputClass}
        >
          <option value="cover">
            Lấp đầy khung 16:10 — Ảnh phối cảnh / hiện trạng sạch
          </option>
          <option value="contain">
            Hiển thị nguyên ảnh — Sơ đồ quy hoạch / slide có chữ (không cắt mép)
          </option>
        </select>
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
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-2.5 py-1 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={13} aria-hidden="true" /> Thêm thông số
          </button>
        </div>

        {data.keyFacts.map((fact, index) => (
          <div
            key={index}
            className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50/50 p-2.5"
          >
            <div className="col-span-4">
              <label className={labelClass}>Tên thông số</label>
              <input
                type="text"
                value={fact.label}
                onChange={(event) =>
                  onChange({
                    ...data,
                    keyFacts: updateItemAt(data.keyFacts, index, (item) => ({
                      ...item,
                      label: event.target.value,
                    })),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="col-span-4">
              <label className={labelClass}>Giá trị</label>
              <input
                type="text"
                value={fact.value}
                onChange={(event) =>
                  onChange({
                    ...data,
                    keyFacts: updateItemAt(data.keyFacts, index, (item) => ({
                      ...item,
                      value: event.target.value,
                    })),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="col-span-3">
              <label className={labelClass}>Ghi chú phụ</label>
              <input
                type="text"
                value={fact.note ?? ""}
                onChange={(event) =>
                  onChange({
                    ...data,
                    keyFacts: updateItemAt(data.keyFacts, index, (item) =>
                      setOptionalProp(
                        item,
                        "note",
                        event.target.value || undefined,
                      ),
                    ),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="col-span-1 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    keyFacts: removeItemAt(data.keyFacts, index),
                  })
                }
                className="rounded-lg p-2 text-slate-400 hover:text-red-600"
              >
                <Trash2 size={14} aria-hidden="true" />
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
          onChange={(event) =>
            onChange({
              ...data,
              highlights: splitNonEmptyLines(event.target.value),
            })
          }
          className={inputClass}
        />
      </div>
    </div>
  );
}
