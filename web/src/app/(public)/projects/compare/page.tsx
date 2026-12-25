import type { Metadata } from "next";

import {
  getProjects,
  getProjectsBySlugsForComparison,
} from "@/features/projects/api.server";
import {
  COMPARE_UNIT_CATEGORY_LABELS,
  computeComparisonBenchmark,
  extractProjectComparisonMetrics,
  normalizeCompareSlugs,
  normalizeCompareUnitCategory,
} from "@/features/projects/compare";
import { ProjectComparisonMatrix } from "@/features/projects/components/ProjectComparisonMatrix";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import { createPageMetadata } from "@/lib/seo/metadata";
import { buildOgImagePath } from "@/lib/seo/social-image";
import {
  getActiveSalesPoliciesByProjectIds,
  type ProjectSalesPolicyRecord,
} from "@/server/projects/sales-policy.service";

export const dynamic = "force-dynamic";

interface ProjectComparePageProps {
  searchParams?: Promise<{
    slugs?: string | string[];
    unit?: string | string[];
  }>;
}

export async function generateMetadata({
  searchParams,
}: ProjectComparePageProps): Promise<Metadata> {
  const resolved = (await searchParams) ?? {};
  const slugs = normalizeCompareSlugs(resolved.slugs);
  const unitCategory = normalizeCompareUnitCategory(resolved.unit);
  const unitLabel =
    unitCategory !== "all" ? COMPARE_UNIT_CATEGORY_LABELS[unitCategory] : null;

  let comparedNames: string[] = [];
  if (slugs.length >= 2) {
    try {
      const comparedProjects = await getProjectsBySlugsForComparison(slugs);
      comparedNames = comparedProjects.map((project) => project.name);
    } catch {
      comparedNames = [];
    }
  }

  const hasComparisonPair = comparedNames.length >= 2;
  const namesJoined = comparedNames.join(" vs. ");
  const title = hasComparisonPair
    ? unitLabel
      ? `So sánh ${namesJoined} (${unitLabel}) · Pháp lý & Giá thực tế`
      : `So sánh ${namesJoined} · Pháp lý & Giá thực tế`
    : "So sánh dự án bất động sản Hà Nội";
  const description = hasComparisonPair
    ? `Đặt lên cùng một bàn cân ${namesJoined}${unitLabel ? ` (phân khúc ${unitLabel})` : ""}: đơn giá thực tế, hồ sơ pháp lý 6 cột mốc, mật độ tòa tháp và cảnh báo điểm trừ của từng dự án.`
    : "Đối chiếu song song đơn giá, hồ sơ pháp lý 6 cột mốc, mật độ tòa tháp và lưu ý rủi ro giữa các dự án tại Hà Nội.";
  const ogImage = buildOgImagePath(
    hasComparisonPair
      ? {
          title: unitLabel
            ? `So sánh ${namesJoined} · ${unitLabel}`
            : `So sánh ${namesJoined}`,
          subtitle:
            "Đối chiếu đơn giá thực tế · Hồ sơ pháp lý 6 mốc · Mật độ & Điểm trừ",
          badge: `So sánh ${comparedNames.length} dự án`,
          metrics: [
            {
              label: "Dự án đối chiếu",
              value: `${comparedNames.length} dự án Hà Nội`,
            },
            { label: "Tiêu chí thẩm định", value: "Giá · Pháp lý · Mật độ" },
          ],
        }
      : {
          title: "Bảng So sánh Dự án & Định vị Giá",
          subtitle:
            "Đối chiếu song song đơn giá thực tế, 6 mốc pháp lý gốc và điểm trừ cần lưu ý",
          badge: "Ma trận so sánh",
          metrics: [
            { label: "Hồ sơ pháp lý", value: "Đối chiếu 6 cột mốc" },
            { label: "Tiêu chí chính", value: "Giá · Mật độ · Điểm trừ" },
          ],
        },
  );

  const base = createPageMetadata({
    title,
    description,
    path: "/projects/compare",
    image: ogImage,
    imageAlt: title,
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
  const initialUnitCategory = normalizeCompareUnitCategory(resolved.unit);

  const [projects, catalogResponse] = await Promise.all([
    getProjectsBySlugsForComparison(slugs),
    getProjects({ page: 1, limit: 24 }),
  ]);

  let activePoliciesByProjectId = new Map<string, ProjectSalesPolicyRecord>();
  if (projects.length > 0) {
    try {
      activePoliciesByProjectId = await getActiveSalesPoliciesByProjectIds(
        projects.map((project) => project.id),
      );
    } catch {
      activePoliciesByProjectId = new Map();
    }
  }

  const items = projects.map((project) =>
    extractProjectComparisonMetrics(
      project,
      activePoliciesByProjectId.get(project.id) ?? null,
    ),
  );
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
      initialUnitCategory={initialUnitCategory}
      showMockData={isPublicMockBadgeEnabled()}
      leadMockConfig={{
        enabled: isApiMockFallbackEnabled(),
        defaultOutcome: getMockLeadResult(),
      }}
    />
  );
}
