"use client";

import React, { useState } from "react";
import { Code2, FormInput } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  projectBlockSchema,
  type FacilitiesBlockData,
  type FinancialLabBlockData,
  type FloorPlanBlockData,
  type GalleryBlockData,
  type LocationBlockData,
  type PricingBlockData,
  type ProjectBlock,
  type ProjectOverviewBlockData,
  type SalesPolicyBlockData,
  type TimelineBlockData,
} from "@/features/projects/schemas";

import { FacilitiesFields } from "./block-editors/FacilitiesFields";
import { FinancialLabFields } from "./block-editors/FinancialLabFields";
import { FloorPlanFields } from "./block-editors/FloorPlanFields";
import { GalleryFields } from "./block-editors/GalleryFields";
import { GenericOpaqueFields } from "./block-editors/GenericOpaqueFields";
import { LocationFields } from "./block-editors/LocationFields";
import { PricingFields } from "./block-editors/PricingFields";
import { ProjectOverviewFields } from "./block-editors/ProjectOverviewFields";
import { SalesPolicyFields } from "./block-editors/SalesPolicyFields";
import { blockEditorLabelClass as labelClass } from "./block-editors/styles";
import { TimelineFields } from "./block-editors/TimelineFields";

interface BlockEditorDialogProps {
  block: ProjectBlock | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updatedBlock: ProjectBlock) => void;
}

export function BlockEditorDialog({
  block,
  open,
  onOpenChange,
  onSave,
}: BlockEditorDialogProps) {
  if (!block) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden bg-white">
        <BlockEditorForm
          key={block.id || block.type}
          initialBlock={block}
          onCancel={() => onOpenChange(false)}
          onSave={(updated) => {
            onSave(updated);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function BlockEditorForm({
  initialBlock,
  onCancel,
  onSave,
}: {
  initialBlock: ProjectBlock;
  onCancel: () => void;
  onSave: (updatedBlock: ProjectBlock) => void;
}) {
  const [draft, setDraft] = useState<ProjectBlock>(() =>
    structuredClone(initialBlock),
  );
  const [mode, setMode] = useState<"visual" | "json">("visual");
  const [jsonText, setJsonText] = useState<string>(() =>
    JSON.stringify(initialBlock.data, null, 2),
  );

  const switchMode = (nextMode: "visual" | "json") => {
    if (nextMode === mode) return;
    if (nextMode === "json") {
      setJsonText(JSON.stringify(draft.data, null, 2));
      setMode("json");
      return;
    }

    try {
      const parsedData = JSON.parse(jsonText);
      const validated = projectBlockSchema.parse({
        ...draft,
        data: parsedData,
      });
      setDraft(validated);
      setMode("visual");
    } catch {
      toast.error(
        "JSON không đúng cấu trúc schema của Block. Vui lòng sửa lỗi trước khi chuyển sang chế độ biểu mẫu.",
      );
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const candidateData =
        mode === "json" ? JSON.parse(jsonText) : draft.data;
      const validated = projectBlockSchema.parse({
        ...draft,
        data: candidateData,
      });
      onSave(validated);
      toast.success(`Đã cập nhật cấu hình khối ${draft.type}.`);
    } catch {
      toast.error(
        "Dữ liệu khối chưa hợp lệ. Vui lòng kiểm tra các trường bắt buộc.",
      );
    }
  };

  const updateData = <TData extends ProjectBlock["data"]>(
    updater: (prev: TData) => TData,
  ) => {
    setDraft(
      (prev) =>
        ({
          ...prev,
          data: updater(prev.data as TData),
        }) as ProjectBlock,
    );
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col max-h-[90vh]">
      <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100 flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2">
            <span className="rounded-md bg-[#EDF3F0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#1F3A32] border border-[#C5D8CF]">
              {draft.type}
            </span>
            <DialogTitle className="text-lg font-bold text-slate-800">
              Chỉnh sửa nội dung Block
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500 mt-1">
            Cập nhật thông số chi tiết cho khối nội dung. Nhấn &quot;Áp dụng vào
            trang&quot; rồi bấm &quot;Lưu thay đổi&quot; ngoài trang chính để
            lưu lên máy chủ.
          </DialogDescription>
        </div>

        <div className="flex items-center rounded-lg bg-slate-100 p-1 shrink-0 mr-6">
          <button
            type="button"
            onClick={() => switchMode("visual")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
              mode === "visual"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <FormInput size={13} />
            Biểu mẫu
          </button>
          <button
            type="button"
            onClick={() => switchMode("json")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
              mode === "json"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Code2 size={13} />
            JSON
          </button>
        </div>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {mode === "json" ? (
          <div>
            <label className={labelClass}>
              Dữ liệu JSON của Block ({draft.type})
            </label>
            <textarea
              rows={18}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-emerald-400 focus:border-[#63A68B] focus:outline-none"
            />
          </div>
        ) : (
          <>
            {draft.type === "PROJECT_OVERVIEW" && (
              <ProjectOverviewFields
                data={draft.data}
                onChange={(next) =>
                  updateData<ProjectOverviewBlockData>(() => next)
                }
              />
            )}

            {(draft.type === "LOCATION" || draft.type === "LOCATION_MAP") && (
              <LocationFields
                data={draft.data}
                onChange={(next) => updateData<LocationBlockData>(() => next)}
              />
            )}

            {draft.type === "IMAGE_GALLERY" && (
              <GalleryFields
                data={draft.data}
                onChange={(next) => updateData<GalleryBlockData>(() => next)}
              />
            )}

            {draft.type === "PRICING_TABLE" && (
              <PricingFields
                data={draft.data}
                onChange={(next) => updateData<PricingBlockData>(() => next)}
              />
            )}

            {draft.type === "FACILITIES_GRID" && (
              <FacilitiesFields
                data={draft.data}
                onChange={(next) => updateData<FacilitiesBlockData>(() => next)}
              />
            )}

            {draft.type === "FLOOR_PLAN" && (
              <FloorPlanFields
                data={draft.data}
                onChange={(next) => updateData<FloorPlanBlockData>(() => next)}
              />
            )}

            {draft.type === "TIMELINE_PROGRESS" && (
              <TimelineFields
                data={draft.data}
                onChange={(next) => updateData<TimelineBlockData>(() => next)}
              />
            )}

            {draft.type === "FINANCIAL_LAB" && (
              <FinancialLabFields
                data={draft.data}
                onChange={(next) =>
                  updateData<FinancialLabBlockData>(() => next)
                }
              />
            )}

            {draft.type === "SALES_POLICY" && (
              <SalesPolicyFields
                data={draft.data}
                onChange={(next) =>
                  updateData<SalesPolicyBlockData>(() => next)
                }
              />
            )}

            {(draft.type === "HERO" ||
              draft.type === "RICH_TEXT" ||
              draft.type === "RELATED_PROJECTS") && (
              <GenericOpaqueFields
                data={draft.data as Record<string, unknown>}
                onChange={(next) =>
                  setDraft(
                    (prev) =>
                      ({
                        ...prev,
                        data: next,
                      }) as ProjectBlock,
                  )
                }
              />
            )}
          </>
        )}
      </div>

      <DialogFooter className="mx-0 mb-0 px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Hủy
        </button>
        <button
          type="submit"
          className="rounded-lg bg-[#1F3A32] px-5 py-2 text-sm font-semibold text-white hover:bg-[#162B25] shadow-sm transition-colors"
        >
          Áp dụng vào trang
        </button>
      </DialogFooter>
    </form>
  );
}
