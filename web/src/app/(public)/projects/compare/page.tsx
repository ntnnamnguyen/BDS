import type { Metadata } from "next";

import {
  getProjects,
  getProjectsBySlugsForComparison,
} from "@/features/projects/api.server";
import {
  computeComparisonBenchmark,
  extractProjectComparisonMetrics,
  normalizeCompareSlugs,
} from "@/features/projects/compare";
import { ProjectComparisonMatrix } from "@/features/projects/components/ProjectComparisonMatrix";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

interface ProjectComparePageProps {
  searchParams?: Promise<{
    slugs?: string | string[];
  }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const base = createPageMetadata({
    title: "So sánh dự án bất động sản Hà Nội",
    description:
      "Đối chiếu song song đơn giá, hồ sơ pháp lý 6 cột mốc, mật độ tòa tháp và lưu ý rủi ro giữa các dự án tại Hà Nội.",
    path: "/projects/compare",
    noIndex: true,
  });

  return {
    ...base,
    robots: { index: false, follow: true, nocache: true },
  };
}

export default async function ProjectComparePage({
  searchParams,
}: ProjectComparePageProps) {
  const resolved = (await searchParams) ?? {};
  const slugs = normalizeCompareSlugs(resolved.slugs);

  const [projects, catalogResponse] = await Promise.all([
    getProjectsBySlugsForComparison(slugs),
    getProjects({ page: 1, limit: 24 }),
  ]);

  const items = projects.map(extractProjectComparisonMetrics);
  const benchmark = computeComparisonBenchmark(items);
  const availableProjects = catalogResponse.data.map((project) => ({
    slug: project.slug,
    name: project.name,
    location: project.location,
  }));

  return (
    <ProjectComparisonMatrix
      items={items}
      benchmark={benchmark}
      availableProjects={availableProjects}
      showMockData={isPublicMockBadgeEnabled()}
      leadMockConfig={{
        enabled: isApiMockFallbackEnabled(),
        defaultOutcome: getMockLeadResult(),
      }}
    />
  );
}
