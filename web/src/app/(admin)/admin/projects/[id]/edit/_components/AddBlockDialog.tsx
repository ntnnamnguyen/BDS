"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProjectBlockType } from "@/features/projects/schemas";

import {
  CREATABLE_BLOCK_TYPES,
  isSingletonBlockPresent,
  SINGLETON_BLOCK_TYPES,
} from "./block-defaults";
import { getBlockIcon } from "./block-icons";

export function AddBlockDialog({
  open,
  onOpenChange,
  onSelectType,
  existingBlockTypes,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectType: (type: ProjectBlockType) => void;
  existingBlockTypes?: ReadonlySet<ProjectBlockType>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl bg-white p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-800">
            Thêm khối nội dung mới
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Chọn loại Block phù hợp để bổ sung vào trang chi tiết dự án. Các
            khối đơn nhất đã có sẽ mở thẳng để chỉnh sửa.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 max-h-[65vh] overflow-y-auto pr-1">
          {CREATABLE_BLOCK_TYPES.map((item) => {
            const isExistingSingleton = Boolean(
              existingBlockTypes &&
                SINGLETON_BLOCK_TYPES.has(item.type) &&
                isSingletonBlockPresent(existingBlockTypes, item.type),
            );
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => onSelectType(item.type)}
                className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-left hover:border-[#1F3A32] hover:bg-[#EDF3F0]/60 transition-all cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EDF3F0] text-[#1F3A32] flex items-center justify-center shrink-0 group-hover:bg-[#1F3A32] group-hover:text-white transition-colors">
                  {getBlockIcon(item.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-800 group-hover:text-[#1F3A32]">
                      {item.label}
                    </span>
                    {isExistingSingleton && (
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        Đã có · Bấm để mở sửa
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
