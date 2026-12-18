"use client";

import { useState } from "react";

import { adminSecondaryButtonClass } from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function DeleteDraftForm({
  slug,
  isPending,
  onCancel,
  onConfirm,
}: {
  slug: string;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [confirmation, setConfirmation] = useState("");

  return (
    <>
      <DialogHeader>
        <DialogTitle>Xóa vĩnh viễn bản nháp</DialogTitle>
        <DialogDescription>
          Thao tác này không thể hoàn tác. Nhập chính xác slug
          <strong className="mx-1 font-mono text-slate-900">{slug}</strong>
          để xác nhận.
        </DialogDescription>
      </DialogHeader>
      <input
        type="text"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        autoComplete="off"
        className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
        aria-label="Nhập slug để xác nhận xóa"
      />
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="button"
          disabled={isPending || confirmation !== slug}
          onClick={onConfirm}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Xóa vĩnh viễn
        </button>
      </div>
    </>
  );
}

export function DeleteDraftDialog({
  open,
  slug,
  isPending,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  slug: string;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white p-6 sm:max-w-lg">
        {open && (
          <DeleteDraftForm
            slug={slug}
            isPending={isPending}
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
