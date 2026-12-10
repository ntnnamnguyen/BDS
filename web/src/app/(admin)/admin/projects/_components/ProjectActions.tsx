"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createProjectAction } from "@/features/projects/actions";

export function CreateProjectButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await createProjectAction(name);
      if (result.success) {
        setOpen(false);
        setName("");
        toast.success("Đã tạo bản nháp dự án mới.");
        router.push(`/admin/projects/${result.id}/edit`);
        return;
      }

      setError(result.error);
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer"
      >
        <Plus size={18} aria-hidden="true" />
        <span>Thêm dự án mới</span>
      </button>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!isPending) {
            setOpen(nextOpen);
            if (!nextOpen) setError(null);
          }
        }}
      >
        <DialogContent className="bg-white p-6 sm:max-w-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Tạo dự án mới (Bản nháp)</DialogTitle>
              <DialogDescription>
                Nhập tên dự án (2–160 ký tự). Hệ thống sẽ tạo bản nháp và chuyển sang trình chỉnh sửa.
              </DialogDescription>
            </DialogHeader>

            <div>
              <label
                htmlFor="new-project-name"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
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
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: The Heritage West Lake"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isPending || name.trim().length < 2}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {isPending && (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                )}
                Tạo dự án
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
