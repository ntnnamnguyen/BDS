"use client";

import { useState } from "react";
import { Download, ImageDown, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  isInAppBrowser,
  renderSummaryCardPng,
  type SummaryCardPayload,
} from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

export interface SummaryImageButtonProps {
  buildPayload: () => SummaryCardPayload;
  fileName: string;
  label?: string;
  variant?: "outline" | "pine" | "subtle";
  size?: "sm" | "md";
  className?: string;
  disabled?: boolean;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Không thể chuyển đổi ảnh PNG."));
      }
    };
    reader.onerror = () => reject(new Error("Không thể đọc dữ liệu ảnh PNG."));
    reader.readAsDataURL(blob);
  });
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.rel = "noopener";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 8000);
  }
}

export function SummaryImageButton({
  buildPayload,
  fileName,
  label = "Lưu ảnh gửi gia đình",
  variant = "outline",
  size = "md",
  className,
  disabled = false,
}: SummaryImageButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>(label);

  const safeFileName = fileName.endsWith(".png") ? fileName : `${fileName}.png`;

  const openPreviewDialog = async (blob: Blob, title: string) => {
    const dataUrl = await blobToDataUrl(blob);
    setPreviewTitle(title);
    setPreviewDataUrl(dataUrl);
    setPreviewOpen(true);
  };

  const handleGenerate = async () => {
    if (disabled || isGenerating) return;
    setIsGenerating(true);

    try {
      const payload = buildPayload();
      const blob = await renderSummaryCardPng(payload);
      const inApp = isInAppBrowser();

      if (inApp) {
        await openPreviewDialog(blob, payload.title);
        return;
      }

      const supportsFileShare =
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        typeof File !== "undefined";

      if (supportsFileShare) {
        const imageFile = new File([blob], safeFileName, { type: "image/png" });
        if (navigator.canShare({ files: [imageFile] })) {
          try {
            await navigator.share({
              files: [imageFile],
              title: payload.title,
            });
            toast.success("Đã sẵn sàng chia sẻ ảnh tóm tắt.");
            return;
          } catch (shareError) {
            if (
              shareError instanceof DOMException &&
              shareError.name === "AbortError"
            ) {
              return;
            }
            // Fall through to dialog preview when share fails unexpectedly
            await openPreviewDialog(blob, payload.title);
            return;
          }
        }
      }

      try {
        triggerBlobDownload(blob, safeFileName);
        toast.success("Đã tải ảnh tóm tắt (.png) về máy.");
      } catch {
        await openPreviewDialog(blob, payload.title);
      }
    } catch (error) {
      console.error("[SummaryCard] Lỗi khi tạo ảnh tóm tắt PNG:", error);
      toast.error("Không thể tạo ảnh tóm tắt lúc này. Vui lòng thử lại.");
    } finally {
      setIsGenerating(false);
    }
  };

  const variantClass =
    variant === "pine"
      ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover"
      : variant === "subtle"
        ? "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on"
        : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine";

  const sizeClass = size === "sm" ? "h-9 px-3 text-xs" : "h-10 px-3.5 text-xs";

  return (
    <>
      <button
        type="button"
        disabled={disabled || isGenerating}
        onClick={() => void handleGenerate()}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[6px] border font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine disabled:pointer-events-none disabled:opacity-50",
          variantClass,
          sizeClass,
          className,
        )}
      >
        {isGenerating ? (
          <>
            <LoaderCircle
              className="h-3.5 w-3.5 shrink-0 animate-spin"
              aria-hidden="true"
            />
            <span>Đang tạo ảnh...</span>
          </>
        ) : (
          <>
            <ImageDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </>
        )}
      </button>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto border-tlc-border bg-tlc-elevated p-4 text-tlc-ink sm:p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-semibold text-tlc-ink">
              Ảnh tóm tắt sẵn sàng gửi gia đình
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-tlc-body">
              Nhấn giữ vào ảnh bên dưới để Lưu về máy hoặc Gửi thẳng qua Zalo
              cho gia đình.
            </DialogDescription>
          </DialogHeader>

          {previewDataUrl && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-[8px] border border-tlc-border bg-tlc-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewDataUrl}
                  alt={previewTitle}
                  className="block h-auto w-full select-auto"
                />
              </div>
              <a
                href={previewDataUrl}
                download={safeFileName}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tải ảnh về máy (.png)</span>
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
