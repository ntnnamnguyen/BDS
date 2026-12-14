"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { ProjectOverviewBlockData } from "@/features/projects/schemas";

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
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-2.5 py-1 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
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
