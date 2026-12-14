"use client";

import { Plus, Trash2 } from "lucide-react";

import type { PricingBlockData } from "@/features/projects/schemas";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function PricingFields({
  data,
  onChange,
}: {
  data: PricingBlockData;
  onChange: (next: PricingBlockData) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tiêu đề bảng giá</label>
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
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
            Danh mục Giá theo Loại căn hộ ({data.priceList.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                priceList: [
                  ...data.priceList,
                  {
                    unitType: "Căn hộ 2 phòng ngủ",
                    minPrice: 6_000_000_000,
                    maxPrice: 7_500_000_000,
                    areaRange: "70–85 m²",
                    status: "available",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} /> Thêm dòng giá
          </button>
        </div>

        {data.priceList.map((row, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-end"
          >
            <div className="sm:col-span-3">
              <label className={labelClass}>Loại hình (Unit Type)</label>
              <input
                type="text"
                value={row.unitType}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = { ...row, unitType: e.target.value };
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Diện tích</label>
              <input
                type="text"
                value={row.areaRange ?? ""}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = { ...row, areaRange: e.target.value };
                  onChange({ ...data, priceList: next });
                }}
                placeholder="68–82 m²"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Giá từ (VNĐ)</label>
              <input
                type="number"
                min={0}
                step={100000000}
                value={row.minPrice}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = {
                    ...row,
                    minPrice: Math.max(0, Number(e.target.value) || 0),
                  };
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Giá đến (VNĐ)</label>
              <input
                type="number"
                min={0}
                step={100000000}
                value={row.maxPrice ?? ""}
                onChange={(e) => {
                  const next = [...data.priceList];
                  const val = e.target.value.trim();
                  const { maxPrice: _removed, ...restRow } = row;
                  void _removed;
                  next[idx] = val
                    ? { ...restRow, maxPrice: Math.max(0, Number(val)) }
                    : restRow;
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Trạng thái giỏ hàng</label>
              <select
                value={row.status}
                onChange={(e) => {
                  const next = [...data.priceList];
                  next[idx] = {
                    ...row,
                    status: e.target.value as "available" | "booking" | "sold-out",
                  };
                  onChange({ ...data, priceList: next });
                }}
                className={inputClass}
              >
                <option value="available">Còn hàng (Available)</option>
                <option value="booking">Đang nhận Booking</option>
                <option value="sold-out">Đã hết (Sold out)</option>
              </select>
            </div>
            <div className="sm:col-span-1 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    priceList: data.priceList.filter((_, i) => i !== idx),
                  })
                }
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                title="Xóa dòng giá"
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
