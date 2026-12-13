"use client";

import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import { ComparisonPdfButton } from "@/features/projects/components/ComparisonPdfButton";

interface ComparisonPdfDownloadLinkProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  fileName?: string;
}

export function ComparisonPdfDownloadLink({
  items,
  benchmark,
}: ComparisonPdfDownloadLinkProps) {
  return <ComparisonPdfButton items={items} benchmark={benchmark} />;
}
