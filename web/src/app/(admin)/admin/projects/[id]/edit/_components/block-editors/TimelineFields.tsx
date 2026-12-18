"use client";

import { Plus, Trash2 } from "lucide-react";

import type { TimelineBlockData } from "@/features/projects/schemas";

import { removeItemAt, updateItemAt } from "./array-helpers";
import { createDraftId } from "./floor-plan/id-helpers";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function TimelineFields({
  data,
  onChange,
}: {
  data: TimelineBlockData;
  onChange: (next: TimelineBlockData) => void;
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

        {data.steps.map((step, index) => (
          <div
            key={step.id || index}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50 items-start"
          >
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
            <div className="sm:col-span-3">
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
            <div className="sm:col-span-4">
              <label className={labelClass}>Mô tả</label>
              <input
                type="text"
                value={step.description ?? ""}
                onChange={(event) =>
                  onChange({
                    ...data,
                    steps: updateItemAt(data.steps, index, (item) => ({
                      ...item,
                      description: event.target.value,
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
            <div className="sm:col-span-1 flex justify-end pt-5">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...data,
                    steps: removeItemAt(data.steps, index),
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
