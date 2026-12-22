"use client";

import { createElement } from "react";

import { ExportShareBar } from "@/components/ui/export-share-bar";
import { usePdfDownload } from "@/components/ui/use-pdf-download";
import {
  buildQuoteFileName,
  buildQuoteShareSummary,
  buildQuoteSummaryCardPayload,
} from "@/features/quotes/quote-export";
import type { PublicQuoteSnapshot } from "@/features/quotes/schemas";
import { downloadReactPdfDocument } from "@/lib/pdf/download-pdf";

export interface QuoteExportActionsProps {
  quote: PublicQuoteSnapshot;
  className?: string;
}

export function QuoteExportActions({
  quote,
  className,
}: QuoteExportActionsProps) {
  const { isGenerating, runDownload } = usePdfDownload();

  const handleDownloadPdf = async () => {
    await runDownload(
      async () => {
        await downloadReactPdfDocument(async () => {
          const { QuoteSheetPdf } = await import("./QuoteSheetPdf");
          return createElement(QuoteSheetPdf, { quote });
        }, buildQuoteFileName(quote, "pdf"));
      },
      {
        successMessage: "Đã tạo và tải xuống phiếu tính giá PDF (A4).",
        errorMessage: "Không thể tạo file PDF lúc này. Vui lòng thử lại.",
        logContext: "Lỗi khi xuất phiếu tính giá PDF",
      },
    );
  };

  return (
    <div
      className={
        className
          ? `rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 ${className}`
          : "rounded-[4px] border border-tlc-border bg-tlc-elevated p-4"
      }
    >
      <ExportShareBar
        size="sm"
        pdf={{
          label: "Tải PDF",
          loading: isGenerating,
          onClick: handleDownloadPdf,
        }}
        image={{
          label: "Lưu ảnh",
          fileName: buildQuoteFileName(quote, "png"),
          buildPayload: () => buildQuoteSummaryCardPayload(quote),
        }}
        share={{
          label: "Chia sẻ",
          title: `Phiếu tính giá ${quote.projectName} — Căn ${quote.unitCode}`,
          path: `/q/${quote.shortCode}`,
          buildSummaryText: (absoluteUrl) =>
            buildQuoteShareSummary(quote, absoluteUrl),
          copyLinkToast: "Đã sao chép liên kết phiếu tính giá.",
          copySummaryToast: "Đã sao chép tóm tắt phiếu tính giá kèm liên kết.",
        }}
      />
    </div>
  );
}
