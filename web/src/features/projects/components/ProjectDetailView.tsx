import Link from "next/link";

import { isPublicAnalyticsEnabled } from "@/components/analytics/Analytics";
import { RelatedLinksGrid } from "@/components/ui/layout-compositions";
import { safeAbsoluteHttpUrl } from "@/config/site";
import type { PostSummary } from "@/features/insights/schemas";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import ProjectDetailTabs from "@/features/projects/blocks/ProjectDetailTabs";
import {
  getProjectCompletenessIssues,
  getProjectPublishReadinessIssues,
} from "@/features/projects/completeness";
import { AdvisorAssessmentSection } from "@/features/projects/components/detail/AdvisorAssessmentSection";
import { ConsultationSidebar } from "@/features/projects/components/detail/ConsultationSidebar";
import { FeaturedUnitsSection } from "@/features/projects/components/detail/FeaturedUnitsSection";
import { FieldInspectionSummarySection } from "@/features/projects/components/detail/FieldInspectionSummarySection";
import { LegalDossierSection } from "@/features/projects/components/detail/LegalDossierSection";
import { ProjectFaqSection } from "@/features/projects/components/detail/ProjectFaqSection";
import { ProjectHeaderSection } from "@/features/projects/components/detail/ProjectHeaderSection";
import { ProjectRelatedResourcesSection } from "@/features/projects/components/detail/ProjectRelatedResourcesSection";
import { MobileProjectCtaBar } from "@/features/projects/components/MobileProjectCtaBar";
import { ProjectViewObserver } from "@/features/projects/components/ProjectViewObserver";
import { extractLatestFieldInspection } from "@/features/projects/field-log";
import { normalizeProjectFaq } from "@/features/projects/faq";
import { collectFeaturedFloorPlanUnits } from "@/features/projects/floor-plan";
import {
  normalizeLegalDossier,
  summarizeLegalDossier,
} from "@/features/projects/legal-dossier";
import type { ProjectRelatedLinkItem } from "@/features/projects/related";
import type {
  FloorPlanBlockData,
  ProjectBlock,
  ProjectDetail,
} from "@/features/projects/schemas";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";
import { cn } from "@/lib/utils";

interface ProjectDetailViewProps {
  project: ProjectDetail;
  showMockData?: boolean;
  preview?: boolean;
  initialTabSlug?: string;
  initialUnitId?: string;
  salesPolicy?: ProjectSalesPolicyVersion | null;
  activePolicyVersionCode?: string | null;
  relatedProjects?: readonly ProjectRelatedLinkItem[];
  relatedArticles?: readonly PostSummary[];
}

export function ProjectDetailView({
  project,
  showMockData = false,
  preview = false,
  initialTabSlug,
  initialUnitId,
  salesPolicy = null,
  activePolicyVersionCode = null,
  relatedProjects = [],
  relatedArticles = [],
}: ProjectDetailViewProps) {
  const issues =
    preview && project.publicationStatus !== "PUBLISHED"
      ? getProjectPublishReadinessIssues(project)
      : getProjectCompletenessIssues(project);
  const pros = project.analysis?.pros ?? [];
  const cons = project.analysis?.cons ?? [];
  const notSuitableFor = project.analysis?.notSuitableFor ?? [];
  const legalSourceUrl = project.legalSourceUrl
    ? safeAbsoluteHttpUrl(project.legalSourceUrl)
    : null;
  const hasLegalDossier = Boolean(
    project.legalDossier && project.legalDossier.milestones.length > 0,
  );
  const normalizedLegalDossier = hasLegalDossier
    ? normalizeLegalDossier(project.legalDossier)
    : null;
  const legalSummary = normalizedLegalDossier
    ? summarizeLegalDossier(normalizedLegalDossier)
    : null;
  const leadMockConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };
  const blocks = project.page?.blocks ?? [];
  const latestFieldInspection = extractLatestFieldInspection(blocks);
  const hasFinancialLab = blocks.some((block) => block.type === "FINANCIAL_LAB");
  const featuredUnits = collectFeaturedFloorPlanUnits(
    blocks
      .filter(
        (block): block is Extract<ProjectBlock, { type: "FLOOR_PLAN" }> =>
          block.type === "FLOOR_PLAN",
      )
      .map((block) => block.data as FloorPlanBlockData),
  );
  const hasDetailTabs = blocks.some(
    (block) =>
      block.type !== "HERO" &&
      block.type !== "RICH_TEXT" &&
      block.type !== "RELATED_PROJECTS",
  );
  const hasAdvisorAssessment =
    pros.length > 0 || cons.length > 0 || notSuitableFor.length > 0;
  const faqItems = normalizeProjectFaq(project.analysis?.faq);
  const quickNavItems = [
    ...(latestFieldInspection !== null
      ? [{ href: "#field-inspection-summary", label: "Thực địa", highlight: false }]
      : []),
    {
      href: "#legal-dossier-heading",
      label: "Hồ sơ pháp lý",
      highlight: false,
    },
    ...(hasAdvisorAssessment
      ? [{ href: "#advisor-assessment", label: "Thẩm định 2 chiều", highlight: false }]
      : []),
    ...(featuredUnits.length > 0
      ? [{ href: "#featured-units", label: "Căn hộ nổi bật", highlight: false }]
      : []),
    ...(hasDetailTabs
      ? [
          {
            href: "#project-detail-tabs",
            label: "Mặt bằng · Giá · Dòng tiền · Mapbox",
            highlight: true,
          },
        ]
      : []),
    ...(faqItems.length > 0
      ? [{ href: "#project-faq", label: "Hỏi đáp", highlight: false }]
      : []),
  ];

  return (
    <main
      className={cn(
        "min-h-screen bg-tlc-canvas text-tlc-ink",
        preview ? "" : "pb-32 md:pb-0",
      )}
    >
      {!preview && isPublicAnalyticsEnabled() && (
        <ProjectViewObserver projectId={project.id} projectSlug={project.slug} />
      )}
      {preview && (
        <aside className="sticky top-0 z-50 flex min-h-[56px] flex-wrap items-center justify-between gap-2 bg-tlc-scrim px-4 py-2.5 text-xs text-tlc-on-scrim sm:gap-3 sm:px-6 sm:py-3 sm:text-sm">
          <p>
            Bản xem trước bảo vệ · {project.publicationStatus} · nội dung v
            {project.contentVersion}
          </p>
          <Link
            href={`/admin/projects/${project.id}/edit`}
            className="shrink-0 rounded-[4px] bg-tlc-on-scrim px-3 py-1.5 font-medium text-tlc-scrim transition-opacity hover:opacity-90"
          >
            Quay lại chỉnh sửa
          </Link>
        </aside>
      )}

      <ProjectHeaderSection
        project={project}
        issues={issues}
        legalSummary={legalSummary}
        showMockData={showMockData}
        preview={preview}
        buildTagHref={(tag) => `/projects?tag=${encodeURIComponent(tag)}`}
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 sm:pb-10 lg:px-8">
        <nav
          aria-label="Điều hướng nhanh các phần thẩm định"
          className="mb-6 flex flex-nowrap items-center gap-2 overflow-x-auto scrollbar-none border-y border-tlc-border py-2.5 text-xs sm:mb-8 sm:gap-2.5 sm:py-3"
        >
          <span className="mr-1 shrink-0 whitespace-nowrap font-medium text-tlc-muted">
            Đi tới
          </span>
          {quickNavItems.map((item, index) => (
            <a
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-[4px] border px-3 py-1.5 transition-colors",
                item.highlight
                  ? "border-tlc-pine-border bg-tlc-pine-tint font-medium text-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on"
                  : "border-tlc-border bg-tlc-elevated font-normal text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface",
              )}
            >
              {index + 1}. {item.label}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="min-w-0 space-y-6 sm:space-y-8 lg:col-span-8">
            <FieldInspectionSummarySection inspection={latestFieldInspection} />

            <LegalDossierSection
              projectName={project.name}
              legalStatus={project.legalStatus}
              legalCheckedAt={project.legalCheckedAt}
              legalSourceUrl={legalSourceUrl}
              normalizedLegalDossier={normalizedLegalDossier}
              legalSummary={legalSummary}
            />

            <AdvisorAssessmentSection project={project} />
          </div>

          <div className="min-w-0 lg:col-span-4 lg:sticky lg:top-24">
            <ConsultationSidebar
              projectId={project.id}
              projectName={project.name}
              projectSlug={project.slug}
              preview={preview}
              leadMockConfig={leadMockConfig}
            />
          </div>
        </div>
      </div>

      <FeaturedUnitsSection
        units={featuredUnits}
        hasFinancialLab={hasFinancialLab}
      />

      <ProjectDetailTabs
        blocks={project.page?.blocks}
        basePath={`/projects/${project.slug}`}
        initialTabSlug={initialTabSlug}
        initialUnitId={initialUnitId}
        salesPolicy={salesPolicy}
        activePolicyVersionCode={activePolicyVersionCode}
        isPreview={preview}
        leadContext={{
          projectId: project.id,
          projectName: project.name,
          sourcePath: `/projects/${project.slug}`,
          preview,
          leadMockConfig,
          salesStatus: project.salesStatus,
        }}
      />

      <ProjectFaqSection projectName={project.name} items={faqItems} />

      <ProjectRelatedResourcesSection
        currentProjectSlug={project.slug}
        currentProjectName={project.name}
        currentAreaKey={project.areaKey}
        relatedArticles={relatedArticles}
        relatedProjects={relatedProjects}
      />

      <section className="border-t border-tlc-brand-gold/40 bg-tlc-surface px-4 py-10 sm:px-6 lg:px-8">
        <RelatedLinksGrid
          ariaLabel="Nội dung liên quan"
          className="mx-auto max-w-7xl"
          links={[
            { href: "/expert-insights", label: "Phân tích & Thị trường" },
            { href: "/analysis", label: "Tính Stress-Test dòng tiền" },
            { href: "/projects/compare", label: "So sánh dự án song song" },
            { href: "/methodology", label: "Phương pháp 5 tiêu chí" },
          ]}
        />
      </section>

      {!preview && <MobileProjectCtaBar hasFinancialLab={hasFinancialLab} />}
    </main>
  );
}
