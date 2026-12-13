"use client";

import type { InvestmentReportData } from "@/features/investment/calculator";
import { LazyReportDownloadButton } from "@/features/investment/components/LazyReportDownloadButton";

interface ReportDownloadButtonProps {
  data: InvestmentReportData;
  fileName: string;
}

export function ReportDownloadButton({
  data,
  fileName,
}: ReportDownloadButtonProps) {
  return <LazyReportDownloadButton data={data} fileName={fileName} />;
}
