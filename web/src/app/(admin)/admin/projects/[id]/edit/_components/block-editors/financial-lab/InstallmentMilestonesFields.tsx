"use client";

import { Plus, Trash2 } from "lucide-react";

import type { FinancialLabBlockData } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "../array-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";

type InstallmentMilestone = NonNullable<
  FinancialLabBlockData["paymentOptions"]["installmentMilestones"]
>[number];

export function InstallmentMilestonesFields({
  milestones,
  onChange,
}: {
  milestones: InstallmentMilestone[];
  onChange: (next: InstallmentMilestone[]) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className={labelClass}>
          Lịch thanh toán theo tiến độ ({milestones.length} đợt)
        </label>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...milestones,
              {
                label: `Đợt ${milestones.length + 1}`,
                monthOffset: milestones.length * 6,
                percent: 10,
              },
            ])
          }
          className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-2.5 py-1 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
        >
          <Plus size={13} aria-hidden="true" /> Thêm đợt
        </button>
      </div>

      {milestones.map((milestone, index) => (
        <div
          key={index}
          className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50/50 p-2.5"
        >
          <div className="col-span-6">
            <label className={labelClass}>Tên đợt</label>
            <input
              type="text"
              value={milestone.label}
              onChange={(event) =>
                onChange(
                  updateItemAt(milestones, index, (item) => ({
                    ...item,
                    label: event.target.value,
                  })),
                )
              }
              className={inputClass}
            />
          </div>
          <div className="col-span-3">
            <label className={labelClass}>Tháng thứ</label>
            <input
              type="number"
              min={0}
              value={milestone.monthOffset}
              onChange={(event) =>
                onChange(
                  updateItemAt(milestones, index, (item) => ({
                    ...item,
                    monthOffset: Math.max(0, Number(event.target.value) || 0),
                  })),
                )
              }
              className={inputClass}
            />
          </div>
          <div className="col-span-2">
            <label className={labelClass}>Tỷ lệ (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={milestone.percent}
              onChange={(event) =>
                onChange(
                  updateItemAt(milestones, index, (item) => ({
                    ...item,
                    percent: Math.max(0, Number(event.target.value) || 0),
                  })),
                )
              }
              className={inputClass}
            />
          </div>
          <div className="col-span-1 flex justify-end">
            <button
              type="button"
              onClick={() => onChange(removeItemAt(milestones, index))}
              className="rounded-lg p-2 text-slate-400 hover:text-red-600"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
