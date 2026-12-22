"use client";

import { Plus, Trash2 } from "lucide-react";

import type { PricingBlockData } from "@/features/projects/schemas";
import { splitNonEmptyLines } from "@/lib/format";

import { removeItemAt, setOptionalProp, updateItemAt } from "./array-helpers";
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
        <div className="md:col-span-2">
          <label className={labelClass}>Lưu ý VAT &amp; chi phí</label>
          <input
            type="text"
            value={data.vatNote ?? ""}
            onChange={(event) => {
              const val = event.target.value;
              onChange(setOptionalProp(data, "vatNote", val || undefined));
            }}
            placeholder="Giá gồm VAT, chưa gồm 2% KPBT và chiết khấu thanh toán sớm."
            className={inputClass}
          />
        </div>
        <div className="md:col-span-2">
          <label className={labelClass}>
            Ghi chú phương pháp tối ưu chi phí (mỗi dòng 1 ý)
          </label>
          <textarea
            rows={3}
            value={(data.optimizationGuide ?? []).join("\n")}
            onChange={(event) => {
              const lines = splitNonEmptyLines(event.target.value);
              onChange(
                setOptionalProp(
                  data,
                  "optimizationGuide",
                  lines.length > 0 ? lines : undefined,
                ),
              );
            }}
            placeholder="Ưu tiên tầng trung hướng Đông Nam để giữ thanh khoản và giảm chi phí làm mát."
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
                    pricePerSqmRange: "86 – 95 tr/m²",
                    optimizationNote: "Thanh khoản ổn định · dễ cho thuê",
                    status: "available",
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} aria-hidden="true" /> Thêm dòng giá
          </button>
        </div>

        {data.priceList.map((row, index) => (
          <div
            key={index}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className={labelClass}>Loại hình (Unit Type)</label>
                <input
                  type="text"
                  value={row.unitType}
                  onChange={(event) =>
                    onChange({
                      ...data,
                      priceList: updateItemAt(data.priceList, index, (item) => ({
                        ...item,
                        unitType: event.target.value,
                      })),
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Diện tích</label>
                <input
                  type="text"
                  value={row.areaRange ?? ""}
                  onChange={(event) =>
                    onChange({
                      ...data,
                      priceList: updateItemAt(data.priceList, index, (item) => ({
                        ...item,
                        areaRange: event.target.value,
                      })),
                    })
                  }
                  placeholder="68–82 m²"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Giá từ (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  step={100_000_000}
                  value={row.minPrice}
                  onChange={(event) =>
                    onChange({
                      ...data,
                      priceList: updateItemAt(data.priceList, index, (item) => ({
                        ...item,
                        minPrice: Math.max(0, Number(event.target.value) || 0),
                      })),
                    })
                  }
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Giá đến (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  step={100_000_000}
                  value={row.maxPrice ?? ""}
                  onChange={(event) => {
                    const val = event.target.value.trim();
                    onChange({
                      ...data,
                      priceList: updateItemAt(data.priceList, index, (item) =>
                        setOptionalProp(
                          item,
                          "maxPrice",
                          val ? Math.max(0, Number(val)) : undefined,
                        ),
                      ),
                    });
                  }}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Trạng thái giỏ hàng</label>
                <select
                  value={row.status}
                  onChange={(event) =>
                    onChange({
                      ...data,
                      priceList: updateItemAt(data.priceList, index, (item) => ({
                        ...item,
                        status: event.target.value as
                          | "available"
                          | "booking"
                          | "sold-out",
                      })),
                    })
                  }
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
                      priceList: removeItemAt(data.priceList, index),
                    })
                  }
                  className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                  title="Xóa dòng giá"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className={labelClass}>Đơn giá / m²</label>
                <input
                  type="text"
                  value={row.pricePerSqmRange ?? ""}
                  onChange={(event) => {
                    const val = event.target.value;
                    onChange({
                      ...data,
                      priceList: updateItemAt(data.priceList, index, (item) =>
                        setOptionalProp(
                          item,
                          "pricePerSqmRange",
                          val || undefined,
                        ),
                      ),
                    });
                  }}
                  placeholder="187 – 225 tr/m²"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-8">
                <label className={labelClass}>Gợi ý tối ưu (ngắn gọn)</label>
                <input
                  type="text"
                  value={row.optimizationNote ?? ""}
                  onChange={(event) => {
                    const val = event.target.value;
                    onChange({
                      ...data,
                      priceList: updateItemAt(data.priceList, index, (item) =>
                        setOptionalProp(
                          item,
                          "optimizationNote",
                          val || undefined,
                        ),
                      ),
                    });
                  }}
                  placeholder="Dễ cho thuê · tối ưu vay HTLS"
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
