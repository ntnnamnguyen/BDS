"use client";

import { createElement } from "react";
import { FileDown, LoaderCircle } from "lucide-react";

import { ActionBar } from "@/components/ui/layout-primitives";
import { LuxuryButton } from "@/components/ui/luxury-button";
import { ScenarioShareBar } from "@/components/ui/scenario-share-bar";
import { SummaryImageButton } from "@/components/ui/summary-image-button";
import { usePdfDownload } from "@/components/ui/use-pdf-download";
import {
  buildQuoteFileName,
  buildQuoteSummaryCardPayload,
  buildQuoteZaloMessage,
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

  const handleDownloadPdf = () => {
    void runDownload(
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
          ? `space-y-3 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 ${className}`
          : "space-y-3 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4"
      }
    >
      <ActionBar mobileLayout="grid-2">
        <SummaryImageButton
          buildPayload={() => buildQuoteSummaryCardPayload(quote)}
          fileName={buildQuoteFileName(quote, "png")}
          label="Lưu ảnh PNG"
          variant="outline"
          size="sm"
          className="w-full justify-center"
        />
        <LuxuryButton
          type="button"
          variant="primary"
          size="sm"
          fit="truncate"
          disabled={isGenerating}
          onClick={handleDownloadPdf}
          className="w-full justify-center"
        >
          {isGenerating ? (
            <>
              <LoaderCircle
                className="h-3.5 w-3.5 shrink-0 animate-spin"
                aria-hidden="true"
              />
              <span>Đang tạo PDF...</span>
            </>
          ) : (
            <>
              <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Tải PDF A4</span>
            </>
          )}
        </LuxuryButton>
      </ActionBar>

      <ScenarioShareBar
        sharePath={`/q/${quote.shortCode}`}
        zaloText={(absoluteUrl) => buildQuoteZaloMessage(quote, absoluteUrl)}
        copyLabel="Copy link phiếu"
        zaloLabel="Copy lời nhắn"
        copyToastMessage="Đã copy link phiếu tính giá."
        zaloToastMessage="Đã copy lời nhắn kèm link phiếu gửi Zalo."
      />
    </div>
  );
}
