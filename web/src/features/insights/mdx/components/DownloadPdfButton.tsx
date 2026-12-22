"use client";

import { createElement } from "react";
import { FileDown, LoaderCircle } from "lucide-react";

import {
  LuxuryButton,
  type LuxuryButtonFit,
  type LuxuryButtonSize,
  type LuxuryButtonVariant,
} from "@/components/ui/luxury-button";
import { usePdfDownload } from "@/components/ui/use-pdf-download";
import type { PostMetadata } from "@/features/insights/schemas";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import { buildExportFileName } from "@/lib/export/brand-contract";
import { downloadReactPdfDocument } from "@/lib/pdf/download-pdf";
import { cn } from "@/lib/utils";

interface DownloadPdfButtonProps {
  slug?: string;
  metadata?: PostMetadata;
  rawContent?: string;
  label?: string;
  variant?: LuxuryButtonVariant;
  size?: LuxuryButtonSize;
  fit?: LuxuryButtonFit;
  className?: string;
}

export const DownloadPdfButton = ({
  slug,
  metadata,
  rawContent = "",
  label = "Tải PDF",
  variant = "outline",
  size = "md",
  fit = "nowrap",
  className,
}: DownloadPdfButtonProps) => {
  const { isGenerating, runDownload } = usePdfDownload();

  const handleDownload = () => {
    if (!metadata) {
      window.print();
      return;
    }

    const safeSlug = slug?.trim() || "bao-cao-thuc-dia";
    const fileName = buildExportFileName("article", safeSlug, "pdf");

    void runDownload(
      async () => {
        await downloadReactPdfDocument(async () => {
          const { ArticleReportPdf } = await import(
            "@/features/insights/mdx/components/ArticleReportPdf"
          );
          return createElement(ArticleReportPdf, { metadata, rawContent });
        }, fileName);

        trackAnalyticsEventOnce(`article-pdf-${safeSlug}`, "download_report", {
          report_type: "editorial_article",
        });
      },
      {
        successMessage: "Đã tạo và tải xuống báo cáo PDF lưu trữ.",
        errorMessage: "Không thể tạo file PDF lúc này. Vui lòng thử lại.",
        logContext: "Lỗi khi xuất bài viết PDF",
      },
    );
  };

  return (
    <LuxuryButton
      type="button"
      variant={variant}
      size={size}
      fit={fit}
      disabled={isGenerating}
      onClick={handleDownload}
      className={cn(
        "disabled:cursor-wait disabled:opacity-70 print:hidden",
        className,
      )}
    >
      {isGenerating ? (
        <>
          <LoaderCircle
            className="h-3.5 w-3.5 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span>Đang xuất PDF...</span>
        </>
      ) : (
        <>
          <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </LuxuryButton>
  );
};
