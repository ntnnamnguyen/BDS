"use client";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { FloorPlanBlockData } from "@/features/projects/schemas";

import { setOptionalProp } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";

export function FloorPlanHeaderFields({
  data,
  onChange,
}: {
  data: FloorPlanBlockData;
  onChange: (next: FloorPlanBlockData) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>Nhãn phụ (Tagline)</label>
          <input
            type="text"
            value={data.tagline ?? ""}
            placeholder="Quy hoạch & Mặt bằng kiến trúc"
            onChange={(event) =>
              onChange({ ...data, tagline: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div className="md:col-span-2">
          <label className={labelClass}>Tiêu đề chính (Heading)</label>
          <input
            type="text"
            value={data.heading}
            onChange={(event) =>
              onChange({ ...data, heading: event.target.value })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Mô tả tổng quan mặt bằng</label>
        <input
          type="text"
          value={data.description}
          onChange={(event) =>
            onChange({ ...data, description: event.target.value })
          }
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
                onChange(setOptionalProp(data, "masterPlanImage", undefined));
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
            onChange={(event) => {
              if (!data.masterPlanImage) return;
              onChange({
                ...data,
                masterPlanImage: {
                  ...data.masterPlanImage,
                  caption: event.target.value,
                },
              });
            }}
            className={inputClass}
          />
        </div>
      </div>
    </div>
  );
}
