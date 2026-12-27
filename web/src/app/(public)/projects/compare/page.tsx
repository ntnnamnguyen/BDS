import type { Metadata } from "next";

import {
  getPublishedProjectOptions,
  getProjectsBySlugsForComparison,
} from "@/features/projects/api.server";
import {
  COMPARE_UNIT_CATEGORY_LABELS,
  computeComparisonBenchmark,
  extractProjectComparisonMetrics,
  normalizeCompareSlugs,
  normalizeCompareUnitCategory,
} from "@/features/projects/compare";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  normalizeCompareBudgetParam,
  normalizeComparePaymentMode,
  normalizeCompareSchemeOverrides,
  normalizeCompareUnitOverrides,
} from "@/features/projects/compare-cashflow";
import { ProjectComparisonMatrix } from "@/features/projects/components/ProjectComparisonMatrix";
import { CATALOG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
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

export const revalidate = 300;

interface ProjectComparePageProps {
  searchParams?: Promise<{
    slugs?: string | string[];
    unit?: string | string[];
    pay?: string | string[];
    units?: string | string[];
    schemes?: string | string[];
    budgetEq?: string | string[];
    budgetPay?: string | string[];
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
  const rawPayMode = normalizeComparePaymentMode(resolved.pay);
  const activePayMode =
    unitCategory !== "all" && rawPayMode !== "none" ? rawPayMode : "none";
  const payLabel =
    activePayMode !== "none" ? COMPARE_PAYMENT_MODE_LABELS[activePayMode] : null;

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
    ? unitLabel && payLabel
      ? `So sánh ${namesJoined} · ${unitLabel} · ${payLabel}`
      : unitLabel
        ? `So sánh ${namesJoined} (${unitLabel}) · Pháp lý & Giá thực tế`
        : `So sánh ${namesJoined} · Pháp lý & Giá thực tế`
    : "So sánh dự án chung cư Hà Nội";
  const description = hasComparisonPair
    ? `Đặt lên cùng một bàn cân ${namesJoined}${unitLabel ? ` (phân khúc ${unitLabel}${payLabel ? ` · ${payLabel}` : ""})` : ""}: đơn giá thực tế, hồ sơ pháp lý 6 cột mốc, mật độ tòa tháp và cảnh báo điểm trừ của từng dự án.`
    : "Đối chiếu song song đơn giá, hồ sơ pháp lý 6 cột mốc, mật độ tòa tháp và lưu ý rủi ro giữa các dự án tại Hà Nội.";
  const ogImage = buildOgImagePath(
    hasComparisonPair
      ? {
          title: unitLabel
            ? payLabel
              ? `So sánh ${namesJoined} · ${unitLabel} · ${payLabel}`
              : `So sánh ${namesJoined} · ${unitLabel}`
            : `So sánh ${namesJoined}`,
          subtitle: payLabel
            ? `Đối chiếu ${unitLabel} (${payLabel}) · Vốn tự có · Pháp lý 6 mốc & Điểm trừ`
            : "Đối chiếu đơn giá thực tế · Hồ sơ pháp lý 6 mốc · Mật độ & Điểm trừ",
          badge: payLabel
            ? `${comparedNames.length} dự án · ${payLabel}`
            : `So sánh ${comparedNames.length} dự án`,
          metrics: [
            {
              label: "Dự án đối chiếu",
              value: `${comparedNames.length} dự án Hà Nội`,
            },
            {
              label: "Tiêu chí thẩm định",
              value: payLabel
                ? `Dòng tiền · ${payLabel}`
                : "Giá · Pháp lý · Mật độ",
            },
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
    follow: true,
    omitCanonical: true,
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
  const initialPaymentMode = normalizeComparePaymentMode(resolved.pay);
  const initialUnitOverrides = normalizeCompareUnitOverrides(resolved.units);
  const initialSchemeOverrides = normalizeCompareSchemeOverrides(
    resolved.schemes,
  );
  const initialBudgetEquity = normalizeCompareBudgetParam(resolved.budgetEq);
  const initialBudgetMonthly = normalizeCompareBudgetParam(resolved.budgetPay);

  const [projects, availableOptions] = await Promise.all([
    getProjectsBySlugsForComparison(slugs),
    getPublishedProjectOptions(CATALOG_DISPLAY_LIMITS.selectorDropdownMax),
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
  const availableProjects = availableOptions.map((project) => ({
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
      initialPaymentMode={initialPaymentMode}
      initialUnitOverrides={initialUnitOverrides}
      initialSchemeOverrides={initialSchemeOverrides}
      initialBudgetEquity={initialBudgetEquity}
      initialBudgetMonthly={initialBudgetMonthly}
      showMockData={isPublicMockBadgeEnabled()}
      leadMockConfig={{
        enabled: isApiMockFallbackEnabled(),
        defaultOutcome: getMockLeadResult(),
      }}
    />
  );
}
