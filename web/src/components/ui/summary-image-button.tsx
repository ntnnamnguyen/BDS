"use client";

import { useState } from "react";
import { Download, ImageDown, LoaderCircle, Share2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LuxuryButton } from "@/components/ui/luxury-button";
import {
  canShareImageFile,
  isInAppBrowser,
  shouldUseNativeMobileShare,
} from "@/lib/export/share-client";
import type { SummaryCardPayload } from "@/lib/share/summary-card";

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
  label = "Lưu ảnh",
  variant = "outline",
  size = "md",
  className,
  disabled = false,
}: SummaryImageButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>(label);

  const safeFileName = fileName.endsWith(".png") ? fileName : `${fileName}.png`;

  const openPreviewDialog = async (blob: Blob, title: string) => {
    const dataUrl = await blobToDataUrl(blob);
    setPreviewBlob(blob);
    setPreviewTitle(title);
    setPreviewDataUrl(dataUrl);
    setPreviewOpen(true);
  };

  const handleSharePreview = async () => {
    if (!previewBlob || typeof File === "undefined") return;
    const imageFile = new File([previewBlob], safeFileName, {
      type: "image/png",
    });
    if (!canShareImageFile(imageFile)) return;
    try {
      await navigator.share({
        files: [imageFile],
        title: previewTitle,
      });
    } catch (shareError) {
      if (
        (shareError instanceof DOMException &&
          shareError.name === "AbortError") ||
        (typeof shareError === "object" &&
          shareError !== null &&
          "name" in shareError &&
          (shareError as { name?: unknown }).name === "AbortError")
      ) {
        return;
      }
      toast.error("Không thể chia sẻ ảnh lúc này. Vui lòng nhấn giữ để lưu.");
    }
  };

  const canSharePreview =
    previewBlob !== null &&
    typeof File !== "undefined" &&
    canShareImageFile(
      new File([previewBlob], safeFileName, { type: "image/png" }),
    );

  const handleGenerate = async () => {
    if (disabled || isGenerating) return;
    setIsGenerating(true);

    try {
      const payload = buildPayload();
      const { renderSummaryCardPng } = await import("@/lib/share/summary-card");
      const blob = await renderSummaryCardPng(payload);
      const inApp = isInAppBrowser();

      if (inApp) {
        await openPreviewDialog(blob, payload.title);
        return;
      }

      if (shouldUseNativeMobileShare() && typeof File !== "undefined") {
        const imageFile = new File([blob], safeFileName, { type: "image/png" });
        if (canShareImageFile(imageFile)) {
          try {
            await navigator.share({
              files: [imageFile],
              title: payload.title,
            });
            toast.success("Đã sẵn sàng chia sẻ ảnh tóm tắt.");
            return;
          } catch (shareError) {
            if (
              (shareError instanceof DOMException &&
                shareError.name === "AbortError") ||
              (typeof shareError === "object" &&
                shareError !== null &&
                "name" in shareError &&
                (shareError as { name?: unknown }).name === "AbortError")
            ) {
              return;
            }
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

  const luxuryVariant = variant === "pine" ? "primary" : variant;

  return (
    <>
      <LuxuryButton
        type="button"
        variant={luxuryVariant}
        size={size}
        disabled={disabled || isGenerating}
        onClick={() => void handleGenerate()}
        className={className}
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
      </LuxuryButton>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto border-tlc-border bg-tlc-elevated p-4 text-tlc-ink sm:p-5">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-semibold text-tlc-ink">
              Ảnh tóm tắt sẵn sàng chia sẻ
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-tlc-body">
              Nhấn giữ vào ảnh bên dưới để lưu về máy hoặc chia sẻ.
            </DialogDescription>
          </DialogHeader>

          {previewDataUrl && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-none border border-tlc-border bg-tlc-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewDataUrl}
                  alt={previewTitle}
                  className="block h-auto w-full select-auto"
                />
              </div>
              <div className="flex flex-col gap-2">
                {canSharePreview ? (
                  <LuxuryButton
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => void handleSharePreview()}
                    className="w-full"
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Chia sẻ ảnh</span>
                  </LuxuryButton>
                ) : null}
                <a
                  href={previewDataUrl}
                  download={safeFileName}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[4px] bg-tlc-pine px-4 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tải ảnh về máy (.png)</span>
                </a>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
