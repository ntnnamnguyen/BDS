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
import { createArticleAction } from "@/features/insights/actions";
import { ARTICLE_CATEGORIES } from "@/features/insights/schemas";

function CreateArticleDialogForm({ onClose }: { onClose: () => void }) {
  const { isPending, runAction, router } = useAdminAction();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(ARTICLE_CATEGORIES[0]);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    runAction(() => createArticleAction({ title, category }), {
      successMessage: "Đã tạo bản nháp bài viết mới.",
      showErrorToast: false,
      refresh: false,
      onSuccess: (result) => {
        onClose();
        router.push(`/admin/content/${result.id}/edit`);
      },
      onError: (result) => setError(result.error),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Tạo bài viết phân tích mới</DialogTitle>
        <DialogDescription>
          Nhập tiêu đề (3–200 ký tự) và danh mục. Bài viết khởi tạo ở trạng thái Bản nháp (DRAFT).
        </DialogDescription>
      </DialogHeader>

      <div>
        <label htmlFor="new-article-title" className={adminLabelClass}>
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
          className={adminInputClass}
        />
      </div>

      <div>
        <label htmlFor="new-article-category" className={adminLabelClass}>
          Danh mục
        </label>
        <select
          id="new-article-category"
          value={category}
          disabled={isPending}
          onChange={(event) => setCategory(event.target.value)}
          className={adminInputClass}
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
          onClick={onClose}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isPending || title.trim().length < 3}
          className={adminPrimaryButtonClass}
        >
          {isPending && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
          <span>Tạo bản nháp</span>
        </button>
      </DialogFooter>
    </form>
  );
}

export function CreateArticleButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={adminPrimaryButtonClass}
      >
        <Plus size={18} aria-hidden="true" />
        <span>Viết bài mới</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-white p-6 sm:max-w-md">
          {open && <CreateArticleDialogForm onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
