"use client";

import { adminSecondaryButtonClass } from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmRevertToDraftDialogProps {
  open: boolean;
  entityLabel: string;
  entityTitle: string;
  publicPath: string;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function ConfirmRevertToDraftDialog({
  open,
  entityLabel,
  entityTitle,
  publicPath,
  isPending,
  onOpenChange,
  onConfirm,
}: ConfirmRevertToDraftDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Chuyển {entityLabel} về bản nháp?</DialogTitle>
          <DialogDescription>
            <strong className="font-semibold text-slate-900">
              {entityTitle}
            </strong>{" "}
            sẽ chuyển từ <span className="font-mono">PUBLISHED</span> về{" "}
            <span className="font-mono">DRAFT</span>. Đường dẫn công khai{" "}
            <code className="font-mono text-slate-900">{publicPath}</code> sẽ
            tạm ẩn khỏi website (trả về 404) và gỡ khỏi sitemap cho tới khi bạn
            xuất bản lại. Khi ở trạng thái bản nháp, cả quản trị viên và AI
            Agent (Internal MCP) đều có thể tiếp tục chỉnh sửa trước khi kiểm
            duyệt và xuất bản lại.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
            className={adminSecondaryButtonClass}
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "Đang chuyển..." : "Xác nhận chuyển về nháp"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
