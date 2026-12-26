"use client";

import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type {
  ProjectImageFit,
  SalesPolicyBlockData,
} from "@/features/projects/schemas";

import { removeItemAt, setOptionalProp, updateItemAt } from "./array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function SalesPolicyFields({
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
          <label className={labelClass}>Tài liệu Chính sách (PDF)</label>
          <MediaPickerInput
            value={data.policyFileUrl ?? ""}
            folder="documents"
            accept="all"
            placeholder="/documents/sales-policy.pdf"
            onChange={(val) =>
              onChange(setOptionalProp(data, "policyFileUrl", val || undefined))
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>
            Ảnh minh họa / Bảng chính sách (URL / R2)
          </label>
          <MediaPickerInput
            value={data.image ?? ""}
            folder="projects"
            recommendedAspect={
              data.imageFit === "contain" ? "contain-any" : "landscape-16-10"
            }
            onChange={(url) =>
              onChange(setOptionalProp(data, "image", url || undefined))
            }
          />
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
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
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
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm chính sách
          </button>
        </div>

        {data.policies.map((policy, index) => (
          <div
            key={index}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-start"
          >
            <div className="sm:col-span-4">
              <label className={labelClass}>Tên chính sách</label>
              <input
                type="text"
                value={policy.title}
                onChange={(event) =>
                  onChange({
                    ...data,
                    policies: updateItemAt(data.policies, index, (item) => ({
                      ...item,
                      title: event.target.value,
                    })),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-5">
              <label className={labelClass}>Nội dung ưu đãi</label>
              <input
                type="text"
                value={policy.description}
                onChange={(event) =>
                  onChange({
                    ...data,
                    policies: updateItemAt(data.policies, index, (item) => ({
                      ...item,
                      description: event.target.value,
                    })),
                  })
                }
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Biểu tượng (Icon)</label>
              <select
                value={policy.iconName}
                onChange={(event) =>
                  onChange({
                    ...data,
                    policies: updateItemAt(data.policies, index, (item) => ({
                      ...item,
                      iconName: event.target.value,
                    })),
                  })
                }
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
                    policies: removeItemAt(data.policies, index),
                  })
                }
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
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
