"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  adminInputClass,
  adminLabelClass,
} from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface PieChartSlice {
  name: string;
  value: number;
}

interface PieSliceDraft {
  id: string;
  label: string;
  value: string;
}

const DEFAULT_PIE_SLICES: PieSliceDraft[] = [
  { id: "slice-1", label: "Vốn tự có (Equity)", value: "50" },
  { id: "slice-2", label: "Vốn vay ngân hàng", value: "35" },
  { id: "slice-3", label: "Chi phí dự phòng & vận hành", value: "15" },
];

function PieChartForm({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: (payload: { title: string; unit: string; slices: PieChartSlice[] }) => void;
}) {
  const [title, setTitle] = useState("Cơ cấu nguồn vốn & chi phí kịch bản");
  const [unit, setUnit] = useState("%");
  const [slices, setSlices] = useState<PieSliceDraft[]>(DEFAULT_PIE_SLICES);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validSlices = slices
      .map((item) => ({ name: item.label.trim(), value: Number(item.value) }))
      .filter((item) => item.name.length > 0 && Number.isFinite(item.value) && item.value > 0);

    if (validSlices.length === 0) {
      toast.error("Vui lòng nhập ít nhất 1 lát cắt hợp lệ (tên và giá trị lớn hơn 0).");
      return;
    }

    onConfirm({
      title: title.trim() || "Biểu đồ tỷ trọng",
      unit: unit.trim(),
      slices: validSlices,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-2">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="pie-chart-title" className={adminLabelClass}>
            Tiêu đề biểu đồ
          </label>
          <input
            id="pie-chart-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="pie-chart-unit" className={adminLabelClass}>
            Đơn vị
          </label>
          <input
            id="pie-chart-unit"
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
            placeholder="%, tỷ VNĐ..."
            className={adminInputClass}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={adminLabelClass}>Các lát cắt dữ liệu</span>
          <button
            type="button"
            onClick={() =>
              setSlices((prev) => [
                ...prev,
                { id: `slice-${Date.now()}-${prev.length + 1}`, label: "", value: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:underline cursor-pointer"
          >
            <Plus size={13} aria-hidden="true" />
            Thêm lát cắt
          </button>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {slices.map((slice, index) => (
            <div key={slice.id} className="flex items-center gap-2">
              <input
                aria-label={`Tên lát cắt ${index + 1}`}
                value={slice.label}
                onChange={(event) =>
                  setSlices((prev) =>
                    prev.map((item) =>
                      item.id === slice.id ? { ...item, label: event.target.value } : item,
                    ),
                  )
                }
                placeholder="Tên mục (VD: Vốn tự có)"
                className={adminInputClass}
              />
              <input
                aria-label={`Giá trị lát cắt ${index + 1}`}
                type="number"
                step="any"
                min="0.01"
                value={slice.value}
                onChange={(event) =>
                  setSlices((prev) =>
                    prev.map((item) =>
                      item.id === slice.id ? { ...item, value: event.target.value } : item,
                    ),
                  )
                }
                placeholder="Giá trị"
                className={`${adminInputClass} w-28 shrink-0 tabular-nums`}
              />
              {slices.length > 1 && (
                <button
                  type="button"
                  aria-label={`Xóa lát cắt ${index + 1}`}
                  onClick={() =>
                    setSlices((prev) => prev.filter((item) => item.id !== slice.id))
                  }
                  className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <DialogFooter className="pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Hủy
        </button>
        <button
          type="submit"
          className="rounded-lg bg-[#1F3A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
        >
          Chèn biểu đồ tròn
        </button>
      </DialogFooter>
    </form>
  );
}

export function InsertPieChartDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (payload: { title: string; unit: string; slices: PieChartSlice[] }) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-800">
            Chèn biểu đồ tròn (Pie Chart)
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Nhập tiêu đề và các lát cắt dữ liệu; hệ thống sẽ chèn đúng thẻ
            biểu đồ tròn vào vị trí con trỏ trong bài viết.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <PieChartForm
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
