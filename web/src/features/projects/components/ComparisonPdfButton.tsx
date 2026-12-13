"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { FileDown } from "lucide-react";

import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";

const ComparisonPdfDownloadLink = dynamic(
  () =>
    import("@/features/projects/components/ComparisonPdfDownloadLink").then(
      (module) => module.ComparisonPdfDownloadLink,
    ),
  {
    ssr: false,
    loading: () => (
      <span
        className="inline-flex h-10 items-center rounded-[6px] border border-tlc-border bg-tlc-surface px-4 text-xs font-medium text-tlc-muted"
        role="status"
      >
        Đang chuẩn bị PDF...
      </span>
    ),
  },
);

interface ComparisonPdfButtonProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
}

export function ComparisonPdfButton({
  items,
  benchmark,
}: ComparisonPdfButtonProps) {
  const [requested, setRequested] = useState(false);

  if (items.length < 2) return null;

  const fileName = `hanoi-estate-so-sanh-${items.map((item) => item.slug).join("-vs-")}.pdf`;

  if (requested) {
    return (
      <ComparisonPdfDownloadLink
        items={items}
        benchmark={benchmark}
        fileName={fileName}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRequested(true)}
      className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
    >
      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Xuất bảng so sánh PDF</span>
    </button>
  );
}
