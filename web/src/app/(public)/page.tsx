import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Calculator, Scale } from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { getProjects } from "@/features/projects/api.server";
import { CompareProjectQuickButton } from "@/features/projects/components/CompareProjectQuickButton";
import { HomeHeroSection } from "@/features/projects/components/HomeHeroSection";
import { LegalProgressBar } from "@/features/projects/components/LegalProgressBar";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import {
  getProductTypeLabel,
  type ProjectSummary,
} from "@/features/projects/schemas";
import { absoluteUrl, siteConfig } from "@/config/site";
import { isPublicMockBadgeEnabled } from "@/lib/env.server";
import { serializeJsonLd } from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Thẩm định độc lập & Công cụ ra quyết định BĐS Hà Nội",
  description: siteConfig.description,
  path: "/",
});

function OrganizationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${absoluteUrl("/")}#organization`,
        name: siteConfig.name,
        url: absoluteUrl("/"),
        description: siteConfig.description,
        areaServed: { "@type": "City", name: siteConfig.areaServed },
        knowsAbout: [
          "Pháp lý bất động sản",
          "Phân tích dòng tiền và Stress-Test lãi suất bất động sản",
          "Thẩm định độc lập dự án bất động sản Hà Nội",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        name: siteConfig.name,
        url: absoluteUrl("/"),
        inLanguage: siteConfig.language,
        publisher: { "@id": `${absoluteUrl("/")}#organization` },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

function ProjectGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="space-y-4 rounded-[10px] border border-tlc-border bg-tlc-elevated p-4"
        >
          <div className="aspect-[16/9] animate-pulse rounded-[6px] bg-tlc-surface sm:aspect-[4/3]" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-tlc-surface" />
          <div className="h-6 w-3/4 animate-pulse rounded bg-tlc-surface" />
        </div>
      ))}
    </div>
  );
}

function QuickComparisonSkeleton() {
  return (
    <div className="h-72 animate-pulse rounded-[10px] border border-tlc-border bg-tlc-surface" />
  );
}

function getProjectRiskSummary(project: ProjectSummary): string {
  return (
    project.analysis?.notSuitableFor[0] ??
    project.analysis?.cons[0] ??
    "Đang cập nhật ghi chú rủi ro thực địa."
  );
}

async function QuickComparisonTable() {
  let rows: ProjectSummary[] = [];

  try {
    const response = await getProjects({ page: 1, limit: 5 });
    rows = response.data;
  } catch {
    rows = [];
  }

  if (rows.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="divide-y divide-tlc-border overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated md:hidden">
        {rows.map((project) => {
          const isLowRise = project.productType === "LOW_RISE";
          const warning = getProjectRiskSummary(project);
          const hasDossier =
            Boolean(project.legalDossier) &&
            (project.legalDossier?.milestones.length ?? 0) > 0;
          return (
            <div key={project.id} className="min-w-0 space-y-2.5 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/projects/${project.slug}`}
                  className="min-w-0 flex-1 font-heading text-sm font-semibold leading-snug text-tlc-ink hover:text-tlc-pine"
                >
                  {project.name}
                </Link>
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]",
                    isLowRise
                      ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
                      : "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine",
                  )}
                >
                  {getProductTypeLabel(project.productType)}
                </span>
              </div>

              <p className="font-mono text-xs font-semibold tabular-nums text-tlc-ink">
                {project.priceRange || "Đang cập nhật"}
              </p>

              {hasDossier ? (
                <LegalProgressBar legalDossier={project.legalDossier} compact />
              ) : (
                <p className="text-[11px] text-tlc-muted">
                  {project.legalStatus || "Chưa có dossier"}
                </p>
              )}

              <div className="min-w-0 rounded-[6px] border border-tlc-border bg-tlc-surface px-2.5 py-1.5">
                <p className="line-clamp-2 text-[11px] leading-snug text-tlc-body">
                  <span className="font-semibold text-tlc-warn">Lưu ý: </span>
                  {warning}
                </p>
              </div>

              <div className="flex min-w-0 items-center justify-between gap-2 pt-0.5">
                <CompareProjectQuickButton
                  projectId={project.id}
                  slug={project.slug}
                  name={project.name}
                  location={project.location}
                  priceRange={project.priceRange}
                  thumbnailUrl={project.thumbnailUrl}
                  className="h-8 min-w-0 px-2.5 text-[11px]"
                />
                <Link
                  href={`/projects/${project.slug}`}
                  className="ml-auto inline-flex h-8 shrink-0 items-center gap-1 rounded-[6px] border border-tlc-pine-border bg-tlc-pine-tint px-2.5 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
                >
                  Xem
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto rounded-[10px] border border-tlc-border bg-tlc-elevated md:block">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-tlc-border bg-tlc-surface text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
              <th className="px-5 py-3.5">Dự án · Loại hình · Khu vực</th>
              <th className="px-4 py-3.5">Giá thực tế</th>
              <th className="px-4 py-3.5">Thang 6 mốc pháp lý</th>
              <th className="px-4 py-3.5">Lợi suất / Khai thác</th>
              <th className="px-4 py-3.5">Điểm trừ thực tế</th>
              <th className="px-5 py-3.5 text-right">Hồ sơ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-tlc-border text-sm">
            {rows.map((project) => {
              const isLowRise = project.productType === "LOW_RISE";
              const warning = getProjectRiskSummary(project);
              return (
                <tr
                  key={project.id}
                  className="transition-colors hover:bg-tlc-surface/60"
                >
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="font-heading font-semibold text-tlc-ink hover:text-tlc-pine"
                        >
                          {project.name}
                        </Link>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]",
                            isLowRise
                              ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
                              : "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine",
                          )}
                        >
                          {getProductTypeLabel(project.productType)}
                        </span>
                      </div>
                      <span className="text-xs text-tlc-muted">
                        {project.location || "Hà Nội"}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-mono text-[13px] font-semibold tabular-nums text-tlc-ink">
                    {project.priceRange || "Đang cập nhật"}
                  </td>
                  <td className="w-44 px-4 py-4">
                    {project.legalDossier ? (
                      <LegalProgressBar
                        legalDossier={project.legalDossier}
                        compact
                      />
                    ) : (
                      <span className="text-xs text-tlc-muted">
                        {project.legalStatus || "Chưa có dossier"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-xs font-medium text-tlc-body">
                    {project.expectedYield || "Chưa công bố"}
                  </td>
                  <td className="max-w-xs px-4 py-4 text-xs text-tlc-body">
                    <span className="line-clamp-2">{warning}</span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex h-9 items-center gap-1 rounded-[6px] border border-tlc-pine-border bg-tlc-pine-tint px-3 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
                    >
                      Xem
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-tlc-muted">
        <p>
          Ghi chú: Giá bán cập nhật từ bảng hàng CĐT &amp; giao dịch thứ cấp
          thực tế.
        </p>
        <Link
          href="/projects/compare"
          className="inline-flex items-center gap-1.5 font-semibold text-tlc-pine hover:underline"
        >
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          Mở công cụ so sánh song song
        </Link>
      </div>
    </div>
  );
}

async function FeaturedProjects({ showMockData }: { showMockData: boolean }) {
  let featuredProjects: ProjectSummary[] = [];
  let projectsUnavailable = false;

  try {
    const response = await getProjects({ page: 1, limit: 3, featured: true });
    featuredProjects = response.data;
  } catch {
    projectsUnavailable = true;
  }

  return (
    <>
      {showMockData && (
        <MockDataBadge className="mb-6 border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
      )}
      {featuredProjects.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:gap-y-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-7">
          {featuredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              projectId={project.id}
              title={project.name}
              location={project.location || "Hà Nội"}
              price={project.priceRange || "Đang cập nhật giá"}
              image={project.thumbnailUrl || "/images/project-fallback.svg"}
              slug={project.slug}
              productType={project.productType}
              photoTakenAt={project.photoTakenAt}
              salesStatus={project.salesStatus}
              expectedYield={project.expectedYield}
              legalSummaryLabel={formatLegalDossierProgressLabel(
                project.legalDossier,
              )}
              legalDossier={project.legalDossier}
              notSuitableFor={
                project.analysis?.notSuitableFor[0] ??
                project.analysis?.cons[0] ??
                null
              }
              enableCompare
            />
          ))}
        </div>
      ) : (
        <p className="rounded-[10px] border border-tlc-border bg-tlc-surface py-12 text-center text-sm text-tlc-muted">
          {projectsUnavailable
            ? "Danh mục tiêu điểm đang được kết nối lại."
            : "Các dự án tiêu điểm đang được cập nhật."}
        </p>
      )}
    </>
  );
}

export default async function HomePage() {
  const showMockData = isPublicMockBadgeEnabled();

  let showcaseCount = 5;
  let spotlightDate = "T12/2026";
  let heroProjects: ProjectSummary[] = [];

  try {
    const firstList = await getProjects({ page: 1, limit: 24 });
    showcaseCount = firstList.meta.total;
    heroProjects = firstList.data;
    const firstProject = firstList.data[0];
    if (firstProject?.photoTakenAt) {
      spotlightDate = firstProject.photoTakenAt;
    }
  } catch {
    // Fallback cleanly to default showcase metadata
  }

  return (
    <main className="min-h-screen bg-tlc-canvas">
      <OrganizationSchema />

      {/* 1. HERO SPLIT SECTION (5/7): EMBEDDED FILTER + INTERACTIVE MAPBOX */}
      <HomeHeroSection
        projects={heroProjects}
        showcaseCount={showcaseCount}
        spotlightDate={spotlightDate}
      />

      {/* 2. QUICK 5-PROJECT COMPARISON TABLE */}
      <section
        className="border-b border-tlc-border bg-tlc-surface py-10 sm:py-14 lg:py-16"
        aria-labelledby="quick-compare-heading"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:mb-8 md:flex-row md:items-end md:gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                Bảng theo dõi nhanh · Dữ liệu tham khảo thị trường
              </p>
              <h2
                id="quick-compare-heading"
                className="mt-1.5 font-heading text-2xl font-semibold text-tlc-ink sm:text-[26px]"
              >
                So sánh giá thực tế &amp; pháp lý 5 dự án trọng điểm
              </h2>
            </div>
            <Link
              href="/methodology"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-tlc-pine hover:underline"
            >
              Phương pháp thẩm định 5 tiêu chí
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <Suspense fallback={<QuickComparisonSkeleton />}>
            <QuickComparisonTable />
          </Suspense>
        </div>
      </section>

      {/* 3. FEATURED PROJECTS GRID */}
      <section
        className="border-b border-tlc-border bg-tlc-canvas py-10 sm:py-14 lg:py-16"
        aria-label="Dự án tiêu điểm"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title="Hồ sơ Dự án Tiêu điểm"
            subtitle="Chọn + So sánh để đặt cạnh nhau"
            actions={
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-tlc-pine hover:underline"
              >
                Xem toàn bộ Danh mục
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            }
          />

          <Suspense fallback={<ProjectGridSkeleton />}>
            <FeaturedProjects showMockData={showMockData} />
          </Suspense>
        </div>
      </section>

      {/* 4. STRESS-TEST TEASER + 3 DECISION PILLARS */}
      <section
        className="bg-tlc-surface py-10 sm:py-14 lg:py-16"
        aria-labelledby="stress-test-teaser-heading"
      >
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:space-y-12 sm:px-6 lg:px-8">
          <div className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-5 sm:p-8">
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
              <div className="space-y-3 lg:col-span-7">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  Bộ não dòng tiền · Stress-Test sau ân hạn
                </p>
                <h2
                  id="stress-test-teaser-heading"
                  className="font-heading text-2xl font-semibold text-tlc-ink sm:text-[26px]"
                >
                  Hết ân hạn 0%, dòng tiền vay mua nhà và áp lực trả nợ ra sao?
                </h2>
                <p className="text-sm leading-relaxed text-tlc-body sm:text-[15px]">
                  Kiểm tra áp lực trả nợ gốc + lãi tại 3 mức lãi suất (8,5% ·
                  11,0% · 12,5%) hoặc tính ngược tầm giá mua an toàn từ vốn tự
                  có hiện tại — phù hợp cả nhu cầu mua ở thực lẫn đầu tư.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 lg:col-span-5 lg:justify-end">
                <Link
                  href="/analysis?mode=reverse"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-pine bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                >
                  Tính ngược tầm giá an toàn
                </Link>
                <Link
                  href="/analysis?price=4000000000"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-border bg-tlc-surface px-3.5 text-xs font-semibold tabular-nums text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  4 tỷ
                </Link>
                <Link
                  href="/analysis?price=7000000000"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-border bg-tlc-surface px-3.5 text-xs font-semibold tabular-nums text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  7 tỷ
                </Link>
                <Link
                  href="/analysis?price=10000000000"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-border bg-tlc-surface px-3.5 text-xs font-semibold tabular-nums text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  10 tỷ
                </Link>
                <Link
                  href="/analysis?price=18000000000"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-pine-border bg-tlc-pine-tint px-3.5 text-xs font-semibold tabular-nums text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
                >
                  18 tỷ+
                </Link>
              </div>
            </div>
          </div>

          <div>
            <SectionHeading
              title="Rủi ro được trình bày trước lợi nhuận kỳ vọng"
              subtitle="Khung ra quyết định"
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              {[
                [
                  "01",
                  "Pháp lý và văn bản gốc",
                  "Theo dõi đủ 6 cột mốc từ chấp thuận chủ trương đến nghiệm thu & Sổ hồng, kèm số hiệu hoặc file gốc.",
                ],
                [
                  "02",
                  "Dòng tiền sau ân hạn 0%",
                  "Tách rõ vốn tự có, LTV thực tế, tiền thuê thị trường (nếu cho thuê) và mức bù dòng tiền khi lãi suất về thả nổi.",
                ],
                [
                  "03",
                  "Công khai điểm bất lợi",
                  "Mỗi hồ sơ đều gắn thẻ 'Cân nhắc / Tránh nếu...' ngay đầu trang để người mua ở thực và nhà đầu tư loại nhanh dự án lệch nhu cầu.",
                ],
              ].map(([index, title, description]) => (
                <article
                  key={index}
                  className="grid grid-cols-1 grid-rows-subgrid row-span-3 gap-y-2.5 rounded-[10px] border border-tlc-border bg-tlc-elevated p-5 sm:p-6"
                >
                  <p className="pb-1 font-mono text-xs font-semibold tracking-[0.06em] text-tlc-pine">
                    {index}
                  </p>
                  <h3 className="font-heading text-lg font-semibold text-tlc-ink">
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed text-tlc-body">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
