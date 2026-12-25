"use client";

import { Plus, Trash2 } from "lucide-react";

import { adminInputClass } from "@/components/admin/form-styles";
import type {
  DiscountBase,
  DiscountKind,
  PolicyDiscount,
} from "@/features/investment/policy-schema";

function parseFiniteNumber(raw: string, fallback = 0): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

interface SchemeDiscountsSectionProps {
  discounts: ReadonlyArray<PolicyDiscount>;
  onChange: (next: PolicyDiscount[]) => void;
}

export function SchemeDiscountsSection({
  discounts,
  onChange,
}: SchemeDiscountsSectionProps) {
  const handleAdd = () => {
    onChange([
      ...discounts,
      {
        order: discounts.length + 1,
        label: "Chiết khấu mới",
        kind: "PERCENT",
        value: 1,
        base: "WITH_VAT",
      },
    ]);
  };

  const handleUpdate = (idx: number, patch: Partial<PolicyDiscount>) => {
    onChange(
      discounts.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const handleRemove = (idx: number) => {
    onChange(
      discounts
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, order: i + 1 })),
    );
  };

  return (
    <div className="border-t border-slate-100 pt-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Chiết khấu ({discounts.length})
        </h5>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Plus size={12} aria-hidden="true" />
          <span>Thêm chiết khấu</span>
        </button>
      </div>
      {discounts.length === 0 ? (
        <p className="text-xs text-slate-500">Chưa có chiết khấu.</p>
      ) : (
        <div className="space-y-2">
          {discounts.map((discount, idx) => (
            <div
              key={`${idx}-${discount.order}`}
              className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 sm:grid-cols-12 items-center"
            >
              <input
                type="text"
                value={discount.label}
                onChange={(event) =>
                  handleUpdate(idx, { label: event.target.value })
                }
                aria-label="Tên chiết khấu"
                placeholder="Tên chiết khấu"
                className={`${adminInputClass} sm:col-span-4`}
              />
              <select
                value={discount.kind}
                onChange={(event) =>
                  handleUpdate(idx, {
                    kind: event.target.value as DiscountKind,
                  })
                }
                aria-label="Loại chiết khấu"
                className={`${adminInputClass} sm:col-span-2`}
              >
                <option value="PERCENT">%</option>
                <option value="FIXED_VND">VNĐ</option>
              </select>
              <input
                type="number"
                min={0}
                step={discount.kind === "PERCENT" ? 0.1 : 10_000_000}
                value={discount.value}
                onChange={(event) =>
                  handleUpdate(idx, {
                    value: Math.max(
                      0,
                      parseFiniteNumber(event.target.value, 0),
                    ),
                  })
                }
                aria-label="Giá trị chiết khấu"
                className={`${adminInputClass} sm:col-span-2 tabular-nums`}
              />
              <select
                value={discount.base}
                onChange={(event) =>
                  handleUpdate(idx, {
                    base: event.target.value as DiscountBase,
                  })
                }
                aria-label="Cơ sở tính chiết khấu"
                className={`${adminInputClass} sm:col-span-3`}
              >
                <option value="BEFORE_VAT">Trước VAT</option>
                <option value="WITH_VAT">Có VAT</option>
                <option value="AFTER_PREV_DISCOUNT">Sau CK trước</option>
              </select>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label="Xóa chiết khấu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 sm:col-span-1 cursor-pointer"
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
