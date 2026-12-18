"use client";

import React, { useState } from "react";
import { Loader2, Plus } from "lucide-react";

import {
  adminInputClass,
  adminLabelClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createProjectAction } from "@/features/projects/actions";

function CreateProjectForm({ onClose }: { onClose: () => void }) {
  const { isPending, runAction, router } = useAdminAction();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    runAction(() => createProjectAction(name), {
      successMessage: "Đã tạo bản nháp dự án mới.",
      showErrorToast: false,
      refresh: false,
      onSuccess: (result) => {
        onClose();
        router.push(`/admin/projects/${result.id}/edit`);
      },
      onError: (result) => setError(result.error),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Tạo dự án mới (Bản nháp)</DialogTitle>
        <DialogDescription>
          Nhập tên dự án (2–160 ký tự). Hệ thống sẽ tạo bản nháp và chuyển sang trình chỉnh sửa.
        </DialogDescription>
      </DialogHeader>

      <div>
        <label htmlFor="new-project-name" className={adminLabelClass}>
          Tên dự án
        </label>
        <input
          id="new-project-name"
          type="text"
          required
          minLength={2}
          maxLength={160}
          value={name}
          disabled={isPending}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ví dụ: The Heritage West Lake"
          className={adminInputClass}
        />
        {error && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {error}
          </p>
        )}
      </div>

      <DialogFooter className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={onClose}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isPending || name.trim().length < 2}
          className={adminPrimaryButtonClass}
        >
          {isPending && (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          )}
          Tạo dự án
        </button>
      </DialogFooter>
    </form>
  );
}

export function CreateProjectButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={adminPrimaryButtonClass}
      >
        <Plus size={18} aria-hidden="true" />
        <span>Thêm dự án mới</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-white p-6 sm:max-w-md">
          {open && <CreateProjectForm onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
