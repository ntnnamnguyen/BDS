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
import { createArticleAction } from "@/features/insights/actions";

const ARTICLE_CATEGORIES = [
  "Thị trường",
  "Đầu tư",
  "Quy hoạch",
  "Pháp lý",
  "Phong thủy",
  "Phong cách sống",
];

export function CreateArticleButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Thị trường");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await createArticleAction({ title, category });
      if (result.success) {
        setOpen(false);
        setTitle("");
        toast.success("Đã tạo bản nháp bài viết mới.");
        router.push(`/admin/content/${result.id}/edit`);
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
        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 cursor-pointer"
      >
        <Plus size={18} aria-hidden="true" />
        <span>Viết bài mới</span>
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
              <DialogTitle>Tạo bài viết phân tích mới</DialogTitle>
              <DialogDescription>
                Nhập tiêu đề (3–200 ký tự) và danh mục. Bài viết khởi tạo ở trạng thái Bản nháp (DRAFT).
              </DialogDescription>
            </DialogHeader>

            <div>
              <label
                htmlFor="new-article-title"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Tiêu đề bài viết
              </label>
              <input
                id="new-article-title"
                type="text"
                required
                minLength={3}
                maxLength={200}
                value={title}
                disabled={isPending}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="VD: Phân tích tiềm năng bất động sản Tây Hồ 2026"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="new-article-category"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Danh mục
              </label>
              <select
                id="new-article-category"
                value={category}
                disabled={isPending}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {ARTICLE_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            <DialogFooter>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isPending || title.trim().length < 3}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                {isPending && <Loader2 size={14} className="animate-spin" />}
                <span>Tạo bản nháp</span>
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
