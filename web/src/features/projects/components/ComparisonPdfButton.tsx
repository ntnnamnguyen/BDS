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
import type {
  CompareUnitCategory,
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import type {
  ComparePaymentMode,
  ProjectComparisonCashflowResult,
  ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import { buildExportFileName } from "@/lib/export/brand-contract";
import { downloadReactPdfDocument } from "@/lib/pdf/download-pdf";
import { cn } from "@/lib/utils";

interface ComparisonPdfButtonProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  unitCategory?: CompareUnitCategory;
  unitCategoryLabel?: string | null;
  paymentMode?: ComparePaymentMode;
  cashflowBySlug?: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners?: ProjectComparisonCashflowWinners;
  label?: string;
  variant?: LuxuryButtonVariant;
  size?: LuxuryButtonSize;
  fit?: LuxuryButtonFit;
  className?: string;
}

export function ComparisonPdfButton({
  items,
  benchmark,
  unitCategory = "all",
  unitCategoryLabel = null,
  paymentMode = "none",
  cashflowBySlug,
  cashflowWinners,
  label = "Tải PDF",
  variant = "subtle",
  size = "md",
  fit = "nowrap",
  className,
}: ComparisonPdfButtonProps) {
  const { isGenerating, runDownload } = usePdfDownload();

  if (items.length < 2) return null;

  const baseSlug = items.map((item) => item.slug).join("-vs-");
  const unitSuffix =
    unitCategory && unitCategory !== "all" ? `-${unitCategory}` : "";
  const paySuffix =
    unitSuffix && paymentMode && paymentMode !== "none"
      ? `-${paymentMode}`
      : "";
  const fileSlug = `${baseSlug}${unitSuffix}${paySuffix}`;
  const fileName = buildExportFileName("comparison", fileSlug, "pdf");

  const handleDownload = () => {
    void runDownload(
      async () => {
        await downloadReactPdfDocument(async () => {
          const { ComparisonReportPdf } = await import(
            "@/features/projects/components/ComparisonReportPdf"
          );
          return createElement(ComparisonReportPdf, {
            items,
            benchmark,
            unitCategoryLabel,
            paymentMode,
            cashflowBySlug,
            cashflowWinners,
          });
        }, fileName);

        trackAnalyticsEventOnce("compare-pdf", "download_report", {
          report_type: "project_comparison",
        });
      },
      {
        successMessage: "Đã tạo và tải xuống bảng so sánh PDF.",
        errorMessage: "Không thể xuất bảng so sánh PDF lúc này. Vui lòng thử lại.",
        logContext: "Lỗi khi xuất bảng so sánh",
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
      className={cn("disabled:cursor-wait disabled:opacity-70", className)}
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
}
