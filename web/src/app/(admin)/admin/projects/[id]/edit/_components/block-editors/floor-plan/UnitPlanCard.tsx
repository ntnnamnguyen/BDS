"use client";

import { Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { FloorPlanTower } from "@/features/projects/schemas";
import { splitNonEmptyLines } from "@/lib/format";

import { setOptionalProp } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";

export type UnitPlan = FloorPlanTower["plans"][number];

type OptionalNumericPlanKey =
  | "estimatedPrice"
  | "pricePerSqm"
  | "estimatedRentMonthly";

const OPTIONAL_PRICE_FIELDS: ReadonlyArray<{
  key: OptionalNumericPlanKey;
  label: string;
  step: number;
  placeholder: string;
}> = [
  {
    key: "estimatedPrice",
    label: "Giá ước tính (VNĐ)",
    step: 100_000_000,
    placeholder: "8500000000",
  },
  {
    key: "pricePerSqm",
    label: "Đơn giá (VNĐ/m²)",
    step: 1_000_000,
    placeholder: "115000000",
  },
  {
    key: "estimatedRentMonthly",
    label: "Giá thuê dự kiến / tháng (VNĐ)",
    step: 1_000_000,
    placeholder: "32000000",
  },
];

export function UnitPlanCard({
  plan,
  onPatch,
  onRemove,
}: {
  plan: UnitPlan;
  onPatch: (updater: (current: UnitPlan) => UnitPlan) => void;
  onRemove: () => void;
}) {
  const handleOptionalNumberChange = (
    key: OptionalNumericPlanKey,
    rawValue: string,
  ) => {
    const trimmed = rawValue.trim();
    const parsed = Number(trimmed);
    const nextValue =
      trimmed === "" || Number.isNaN(parsed) ? undefined : Math.max(0, parsed);
    onPatch((current) => setOptionalProp(current, key, nextValue));
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-2">
          <label className={labelClass}>Mã / Trục căn</label>
          <input
            type="text"
            value={plan.unitCode ?? ""}
            placeholder="A-02"
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                unitCode: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-4">
          <label className={labelClass}>Tên mặt bằng</label>
          <input
            type="text"
            value={plan.title}
            placeholder="Căn góc Suite 3PN"
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                title: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-3">
          <label className={labelClass}>Nhóm loại hình</label>
          <input
            type="text"
            value={plan.unitType ?? ""}
            placeholder="2 Phòng ngủ / Đơn lập"
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                unitType: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Phạm vi tầng</label>
          <input
            type="text"
            value={plan.floorRange ?? ""}
            placeholder="Tầng 6 – 30"
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                floorRange: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-1 flex justify-end">
          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg p-2 text-slate-400 hover:text-red-600"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-2">
          <label className={labelClass}>DT Thông thủy / Đất</label>
          <input
            type="text"
            value={plan.areaNet}
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                areaNet: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>DT Tim tường / Sàn</label>
          <input
            type="text"
            value={plan.areaGross}
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                areaGross: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Số PN</label>
          <input
            type="number"
            min={0}
            value={plan.bedroom}
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                bedroom: Math.max(
                  0,
                  Number.parseInt(event.target.value || "0", 10) || 0,
                ),
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Số WC</label>
          <input
            type="number"
            min={0}
            value={plan.bathroom}
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                bathroom: Math.max(
                  0,
                  Number.parseInt(event.target.value || "0", 10) || 0,
                ),
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Hướng</label>
          <input
            type="text"
            value={plan.direction}
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                direction: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelClass}>Tầm nhìn</label>
          <input
            type="text"
            value={plan.view ?? ""}
            placeholder="Trực diện hồ"
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                view: event.target.value,
              }))
            }
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {OPTIONAL_PRICE_FIELDS.map((field) => (
          <div key={field.key}>
            <label className={labelClass}>{field.label}</label>
            <input
              type="number"
              min={0}
              step={field.step}
              value={plan[field.key] ?? ""}
              placeholder={field.placeholder}
              onChange={(event) =>
                handleOptionalNumberChange(field.key, event.target.value)
              }
              className={inputClass}
            />
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(plan.isFeatured)}
            onChange={(event) =>
              onPatch((current) =>
                setOptionalProp(
                  current,
                  "isFeatured",
                  event.target.checked ? true : undefined,
                ),
              )
            }
            className="h-4 w-4 rounded border-slate-300 text-[#1F3A32] focus:ring-[#1F3A32]/20"
          />
          <span>Căn hộ nổi bật (hiển thị dạng cuộn ngang trên trang dự án)</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label className={labelClass}>Nhãn mục tiêu (≤ 28 ký tự)</label>
            <input
              type="text"
              maxLength={28}
              value={plan.featuredLabel ?? ""}
              placeholder="Tối ưu cho thuê"
              onChange={(event) =>
                onPatch((current) =>
                  setOptionalProp(
                    current,
                    "featuredLabel",
                    event.target.value === "" ? undefined : event.target.value,
                  ),
                )
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Lý do nổi bật (1 câu ngắn)</label>
            <input
              type="text"
              value={plan.featuredReason ?? ""}
              placeholder="Trục góc thoáng mát, dễ cho chuyên gia thuê dài hạn."
              onChange={(event) =>
                onPatch((current) =>
                  setOptionalProp(
                    current,
                    "featuredReason",
                    event.target.value === "" ? undefined : event.target.value,
                  ),
                )
              }
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>
            Điểm nhấn không gian (mỗi dòng 1 ý)
          </label>
          <textarea
            rows={2}
            value={(plan.highlights ?? []).join("\n")}
            placeholder={"Sảnh thang máy riêng\nLogia dài 6m kết nối phòng khách"}
            onChange={(event) =>
              onPatch((current) => ({
                ...current,
                highlights: splitNonEmptyLines(event.target.value),
              }))
            }
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Ảnh bản vẽ mặt bằng chính</label>
          <MediaPickerInput
            value={plan.images[0]?.src ?? ""}
            folder="floor-plans"
            onChange={(url) =>
              onPatch((current) => ({
                ...current,
                images: [
                  {
                    src: url,
                    alt:
                      current.images[0]?.alt || current.title || "Mặt bằng",
                    caption:
                      current.images[0]?.caption || "Bản vẽ mặt bằng 2D",
                  },
                  ...current.images.slice(1),
                ],
              }))
            }
          />
        </div>
      </div>
    </div>
  );
}
