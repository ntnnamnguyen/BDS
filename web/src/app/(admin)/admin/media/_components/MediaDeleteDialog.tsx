"use client";

import { adminSecondaryButtonClass } from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { MediaItem } from "@/features/media/schemas";

export function MediaDeleteDialog({
  target,
  onCancel,
  onConfirm,
}: {
  target: MediaItem | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="bg-white p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Xác nhận xóa tệp Media</DialogTitle>
          <DialogDescription>
            Bạn có chắc chắn muốn xóa tệp{" "}
            <strong className="text-slate-900">
              {target?.fileName || target?.publicId}
            </strong>{" "}
            khỏi Cloudflare R2 và cơ sở dữ liệu?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className={adminSecondaryButtonClass}
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
          >
            Xóa tệp
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
