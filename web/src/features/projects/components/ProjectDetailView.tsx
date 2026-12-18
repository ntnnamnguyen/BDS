import Link from "next/link";

import { isPublicAnalyticsEnabled } from "@/components/analytics/Analytics";
import { safeAbsoluteHttpUrl } from "@/config/site";
import ProjectDetailTabs from "@/features/projects/blocks/ProjectDetailTabs";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import { AdvisorAssessmentSection } from "@/features/projects/components/detail/AdvisorAssessmentSection";
import { ConsultationSidebar } from "@/features/projects/components/detail/ConsultationSidebar";
import { LegalDossierSection } from "@/features/projects/components/detail/LegalDossierSection";
import { ProjectHeaderSection } from "@/features/projects/components/detail/ProjectHeaderSection";
import { MobileProjectCtaBar } from "@/features/projects/components/MobileProjectCtaBar";
import { ProjectViewObserver } from "@/features/projects/components/ProjectViewObserver";
import {
  normalizeLegalDossier,
  summarizeLegalDossier,
} from "@/features/projects/legal-dossier";
import type { ProjectDetail } from "@/features/projects/schemas";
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
}

export function ProjectDetailView({
  project,
  showMockData = false,
  preview = false,
  initialTabSlug,
  initialUnitId,
}: ProjectDetailViewProps) {
  const issues = getProjectCompletenessIssues(project);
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
  const hasFinancialLab = blocks.some((block) => block.type === "FINANCIAL_LAB");
  const hasDetailTabs = blocks.some(
    (block) =>
      block.type !== "HERO" &&
      block.type !== "RICH_TEXT" &&
      block.type !== "RELATED_PROJECTS",
  );
  const hasAdvisorAssessment =
    pros.length > 0 || cons.length > 0 || notSuitableFor.length > 0;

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
            className="shrink-0 rounded-[6px] bg-tlc-on-scrim px-3 py-1.5 font-semibold text-tlc-scrim transition-opacity hover:opacity-90"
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

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <nav
          aria-label="Điều hướng nhanh các phần thẩm định"
          className="mb-10 flex flex-nowrap items-center gap-2 overflow-x-auto rounded-[8px] border border-tlc-border bg-tlc-surface p-3 text-xs sm:gap-2.5 sm:p-3.5"
        >
          <span className="mr-1 shrink-0 whitespace-nowrap font-bold uppercase tracking-[0.06em] text-tlc-muted">
            Đi tới:
          </span>
          <a
            href="#legal-dossier-heading"
            className="shrink-0 whitespace-nowrap rounded-[6px] border border-tlc-border bg-tlc-elevated px-3 py-1.5 font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
          >
            1. Hồ sơ pháp lý 6 mốc
          </a>
          {hasAdvisorAssessment && (
            <a
              href="#advisor-assessment"
              className="shrink-0 whitespace-nowrap rounded-[6px] border border-tlc-border bg-tlc-elevated px-3 py-1.5 font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
            >
              2. Thẩm định 2 chiều
            </a>
          )}
          {hasDetailTabs && (
            <a
              href="#project-detail-tabs"
              className="shrink-0 whitespace-nowrap rounded-[6px] border border-tlc-pine-border bg-tlc-pine-tint px-3 py-1.5 font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
            >
              3. Mặt bằng · Giá · Dòng tiền · Mapbox
            </a>
          )}
        </nav>

        <LegalDossierSection
          legalStatus={project.legalStatus}
          legalCheckedAt={project.legalCheckedAt}
          legalSourceUrl={legalSourceUrl}
          normalizedLegalDossier={normalizedLegalDossier}
          legalSummary={legalSummary}
        />
      </div>

      {/* Desktop grid places consultation sidebar in column 2 row 1 while keeping mobile DOM order natural */}
      <div className="flex flex-col lg:grid lg:grid-cols-[1fr_minmax(0,calc((min(100%_-_4rem,76rem)_-_2.5rem)_*_2_/_3))_2.5rem_minmax(0,calc((min(100%_-_4rem,76rem)_-_2.5rem)_/_3))_1fr]">
        <AdvisorAssessmentSection project={project} />

        <div className="lg:col-span-full lg:row-start-2">
          <ProjectDetailTabs
            blocks={project.page?.blocks}
            basePath={`/projects/${project.slug}`}
            initialTabSlug={initialTabSlug}
            initialUnitId={initialUnitId}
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
        </div>

        <ConsultationSidebar
          projectId={project.id}
          projectName={project.name}
          projectSlug={project.slug}
          preview={preview}
          leadMockConfig={leadMockConfig}
        />
      </div>

      <section className="border-t border-tlc-border bg-tlc-surface px-4 py-10 sm:px-6 lg:px-8">
        <nav
          className="mx-auto flex max-w-7xl flex-wrap gap-6 text-xs font-semibold text-tlc-pine"
          aria-label="Nội dung liên quan"
        >
          <Link href="/expert-insights" className="hover:underline">
            Báo cáo phân tích thực địa →
          </Link>
          <Link href="/analysis" className="hover:underline">
            Tính Stress-Test dòng tiền →
          </Link>
          <Link href="/projects/compare" className="hover:underline">
            So sánh dự án song song →
          </Link>
          <Link href="/methodology" className="hover:underline">
            Phương pháp 5 tiêu chí →
          </Link>
        </nav>
      </section>

      {!preview && <MobileProjectCtaBar hasFinancialLab={hasFinancialLab} />}
    </main>
  );
}
