"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import type { InvestmentReportData } from "@/features/investment/calculator";

const ReportDownloadButton = dynamic(
  () =>
    import("@/features/investment/components/ReportDownloadButton").then(
      (module) => module.ReportDownloadButton,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="w-full bg-luxury-ink px-8 py-6 text-center text-xs uppercase tracking-luxury text-white"
        role="status"
      >
        Đang chuẩn bị công cụ xuất PDF...
      </div>
    ),
  },
);

interface LazyReportDownloadButtonProps {
  data: InvestmentReportData;
  fileName: string;
}

export function LazyReportDownloadButton({
  data,
  fileName,
}: LazyReportDownloadButtonProps) {
  const [requested, setRequested] = useState(false);

  if (requested) {
    return <ReportDownloadButton data={data} fileName={fileName} />;
  }

  return (
    <button
      type="button"
      onClick={() => setRequested(true)}
      className="w-full bg-luxury-bronze px-8 py-6 text-center text-xs font-semibold uppercase tracking-luxury text-white transition-colors hover:bg-luxury-ink"
    >
      Chuẩn bị báo cáo PDF
    </button>
  );
}
