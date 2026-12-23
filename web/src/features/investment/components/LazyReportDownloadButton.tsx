"use client";

import { createElement } from "react";
import { FileDown, LoaderCircle } from "lucide-react";

import {
  LuxuryButton,
  type LuxuryButtonFit,
  type LuxuryButtonSize,
} from "@/components/ui/luxury-button";
import { usePdfDownload } from "@/components/ui/use-pdf-download";
import type { InvestmentReportData } from "@/features/investment/calculator";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import { buildExportFileName } from "@/lib/export/brand-contract";
import { downloadReactPdfDocument } from "@/lib/pdf/download-pdf";
import { cn } from "@/lib/utils";

interface LazyReportDownloadButtonProps {
  data: InvestmentReportData;
  fileName: string;
  label?: string;
  size?: LuxuryButtonSize;
  fit?: LuxuryButtonFit;
  className?: string;
}

export function LazyReportDownloadButton({
  data,
  fileName,
  label = "Tải PDF",
  size = "lg",
  fit = "nowrap",
  className,
}: LazyReportDownloadButtonProps) {
  const { isGenerating, runDownload } = usePdfDownload();

  const normalizedFileName = /^ho-so-chung-cu-[a-z0-9-]+\.pdf$/i.test(fileName)
    ? fileName
    : buildExportFileName(
        "analysis",
        fileName.replace(/\.pdf$/i, ""),
        "pdf",
      );

  const handleDownload = () => {
    void runDownload(
      async () => {
        await downloadReactPdfDocument(async () => {
          const { InvestmentReport } = await import(
            "@/features/investment/components/InvestmentReport"
          );
          return createElement(InvestmentReport, { data });
        }, normalizedFileName);

        trackAnalyticsEventOnce("investment-pdf", "download_report", {
          report_type: "investment_scenario",
        });
      },
      {
        successMessage: "Đã tạo và tải xuống báo cáo PDF dòng tiền.",
        errorMessage: "Không thể tạo báo cáo PDF lúc này. Vui lòng thử lại.",
        logContext: "Lỗi khi xuất báo cáo dòng tiền",
      },
    );
  };

  return (
    <LuxuryButton
      type="button"
      variant="primary"
      size={size}
      fit={fit}
      disabled={isGenerating}
      onClick={handleDownload}
      className={cn(
        "w-full justify-center disabled:cursor-wait disabled:opacity-70",
        className,
      )}
    >
      {isGenerating ? (
        <>
          <LoaderCircle
            className="h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span>Đang xuất PDF...</span>
        </>
      ) : (
        <>
          <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </LuxuryButton>
  );
}
