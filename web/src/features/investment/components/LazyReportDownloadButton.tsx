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
        className="inline-flex h-11 w-full items-center justify-center rounded-[6px] bg-tlc-surface px-5 text-xs font-semibold text-tlc-muted"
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
      className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[6px] bg-tlc-pine px-5 text-center text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
    >
      Xuất báo cáo PDF (Luôn in nền trắng)
    </button>
  );
}
