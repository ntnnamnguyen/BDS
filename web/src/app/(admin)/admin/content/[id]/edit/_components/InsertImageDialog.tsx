"use client";

import React, { useState } from "react";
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
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";

function InsertImageForm({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: (payload: { src: string; alt: string; caption: string }) => void;
}) {
  const [src, setSrc] = useState("");
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanSrc = src.trim();
    if (!cleanSrc) {
      toast.error("Vui lòng chọn ảnh từ thư viện hoặc nhập đường dẫn ảnh hợp lệ.");
      return;
    }

    onConfirm({
      src: cleanSrc,
      alt: alt.trim() || caption.trim() || "Hình minh họa bài viết",
      caption: caption.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-2">
      <div>
        <label className={adminLabelClass}>Ảnh minh họa (R2 Media / URL)</label>
        <MediaPickerInput
          value={src}
          onChange={setSrc}
          folder="general"
          assetKind="EDITORIAL"
          placeholder="/api/media/... hoặc https://..."
          onSelectAsset={(asset) => {
            if (!alt.trim()) {
              const nextAlt = asset.altText?.trim() || asset.title?.trim();
              if (nextAlt) setAlt(nextAlt);
            }
            if (!caption.trim() && asset.caption?.trim()) {
              setCaption(asset.caption.trim());
            }
          }}
        />
      </div>

      <div>
        <label htmlFor="article-img-alt" className={adminLabelClass}>
          Mô tả ảnh (Alt text)
        </label>
        <input
          id="article-img-alt"
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          placeholder="VD: Trục đường Võ Chí Công và hạ tầng Tây Hồ Tây"
          className={adminInputClass}
        />
      </div>

      <div>
        <label htmlFor="article-img-caption" className={adminLabelClass}>
          Chú thích dưới ảnh (tùy chọn)
        </label>
        <input
          id="article-img-caption"
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          placeholder="VD: Phối cảnh dự án hoặc hiện trạng khu vực — T12/2026"
          className={adminInputClass}
        />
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
          Chèn ảnh
        </button>
      </DialogFooter>
    </form>
  );
}

export function InsertImageDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (payload: { src: string; alt: string; caption: string }) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-800">
            Chèn hình ảnh vào bài viết
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Chọn ảnh từ thư viện R2 hoặc dán URL ảnh, kèm mô tả và chú thích
            hiển thị dưới ảnh.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <InsertImageForm
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
