import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Calculator, Scale, ShieldCheck } from "lucide-react";

import { LuxuryButton } from "@/components/ui/luxury-button";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { getProjects } from "@/features/projects/api.server";
import { LegalProgressBar } from "@/features/projects/components/LegalProgressBar";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import {
  BUDGET_FILTER_OPTIONS,
  PRODUCT_TYPE_FILTER_OPTIONS,
  TAY_HO_AREA_CHIPS,
} from "@/features/projects/filters";
import { getProjectImageSource } from "@/features/projects/image";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import {
  getProductTypeLabel,
  type ProjectSummary,
} from "@/features/projects/schemas";
import { absoluteUrl, siteConfig } from "@/config/site";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { serializeJsonLd } from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Thẩm định BĐS Tây Hồ & Hà Nội bằng dữ liệu thực địa",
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
          "Phân tích dòng tiền bất động sản",
          "Thẩm định BĐS Tây Hồ Starlake Ciputra",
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
          <div className="aspect-[4/3] animate-pulse rounded-[6px] bg-tlc-surface" />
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
      <div className="overflow-x-auto rounded-[10px] border border-tlc-border bg-tlc-elevated">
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
              const warning =
                project.analysis?.notSuitableFor[0] ??
                project.analysis?.cons[0] ??
                "Đang cập nhật ghi chú rủi ro thực địa.";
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
                  <td className="px-4 py-4 font-semibold tabular-nums text-tlc-ink">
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
        <div className="grid grid-cols-1 gap-x-6 gap-y-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-7">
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
  const showMockData = isApiMockFallbackEnabled();

  let showcaseCount = 5;
  let spotlightThumb =
    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop";
  let spotlightCaption =
    "Khảo sát thực địa · Trục Võ Chí Công, Starlake K8 & KĐT Ciputra";
  let spotlightDate = "T12/2026";
  let spotlightSlug = "/projects";

  try {
    const firstList = await getProjects({ page: 1, limit: 1 });
    showcaseCount = firstList.meta.total;
    const firstProject = firstList.data[0];
    if (firstProject) {
      if (firstProject.thumbnailUrl) {
        spotlightThumb = firstProject.thumbnailUrl;
      }
      spotlightCaption = `${firstProject.name} · ${firstProject.location ?? "Tây Hồ, Hà Nội"}`;
      if (firstProject.photoTakenAt) {
        spotlightDate = firstProject.photoTakenAt;
      }
      spotlightSlug = `/projects/${firstProject.slug}`;
    }
  } catch {
    // Fallback cleanly to default showcase metadata
  }

  return (
    <main className="min-h-screen bg-tlc-canvas">
      <OrganizationSchema />

      {/* 1. HERO SPLIT SECTION + EMBEDDED FILTER */}
      <section
        className="border-b border-tlc-border bg-tlc-canvas py-10 sm:py-14 lg:py-16"
        aria-label="Giới thiệu và lọc nhanh hồ sơ"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-7">
              <p className="inline-flex items-center gap-2 rounded-full border border-tlc-pine-border bg-tlc-pine-tint px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Thẩm định độc lập · BĐS hạng sang Tây Hồ
              </p>

              <h1 className="font-heading text-3xl font-bold leading-[1.15] tracking-tight text-tlc-ink sm:text-4xl lg:text-[40px]">
                Thẩm định BĐS Tây Hồ bằng dữ liệu thực địa, không bằng lời sale.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-tlc-body">
                Đối chiếu đủ 6 mốc pháp lý gốc, công khai điểm trừ thực tế và
                chạy Stress-Test dòng tiền cho Căn hộ hạng sang &amp; Biệt thự
                Starlake, Ciputra.
              </p>

              {/* Embedded Quick-Filter Form -> /projects */}
              <form
                action="/projects"
                method="GET"
                className="rounded-[10px] border border-tlc-border bg-tlc-surface p-3.5 sm:p-5"
              >
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted sm:mb-3">
                  Lọc nhanh hồ sơ dự án theo nhu cầu thực tế
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-12 sm:gap-3">
                  <div className="col-span-2 sm:col-span-4 sm:order-2">
                    <label
                      htmlFor="hero-search"
                      className="sr-only sm:not-sr-only sm:mb-1 sm:block text-xs font-medium text-tlc-muted"
                    >
                      Khu vực / Dự án
                    </label>
                    <input
                      id="hero-search"
                      type="search"
                      name="search"
                      placeholder="Tìm Starlake, Ciputra, Quảng An..."
                      className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-xs font-medium text-tlc-ink placeholder:text-tlc-muted focus:border-tlc-pine focus:outline-none sm:h-11"
                    />
                  </div>

                  <div className="col-span-1 sm:col-span-4 sm:order-1">
                    <label
                      htmlFor="hero-product-type"
                      className="sr-only sm:not-sr-only sm:mb-1 sm:block text-xs font-medium text-tlc-muted"
                    >
                      Loại hình
                    </label>
                    <select
                      id="hero-product-type"
                      name="productType"
                      defaultValue=""
                      className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-2.5 text-xs font-medium leading-5 text-tlc-ink focus:border-tlc-pine focus:outline-none sm:min-h-11 sm:px-3 sm:py-2.5"
                    >
                      {PRODUCT_TYPE_FILTER_OPTIONS.map((option) => (
                        <option key={option.value || "all"} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-1 sm:col-span-4 sm:order-3">
                    <label
                      htmlFor="hero-budget"
                      className="sr-only sm:not-sr-only sm:mb-1 sm:block text-xs font-medium text-tlc-muted"
                    >
                      Tầm tài chính
                    </label>
                    <select
                      id="hero-budget"
                      name="budget"
                      defaultValue=""
                      className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-2.5 text-xs font-medium leading-5 text-tlc-ink focus:border-tlc-pine focus:outline-none sm:min-h-11 sm:px-3 sm:py-2.5"
                    >
                      {BUDGET_FILTER_OPTIONS.map((option) => (
                        <option key={option.value || "all"} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col gap-2.5 sm:mt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
                    <span className="shrink-0 whitespace-nowrap text-xs text-tlc-muted">
                      Phổ biến:
                    </span>
                    {TAY_HO_AREA_CHIPS.slice(0, 4).map((area) => (
                      <Link
                        key={area}
                        href={`/projects?search=${encodeURIComponent(area)}`}
                        className="shrink-0 whitespace-nowrap rounded-full border border-tlc-border bg-tlc-canvas px-2.5 py-1 text-[11px] font-medium text-tlc-body transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                      >
                        {area}
                      </Link>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-tlc-pine px-5 text-sm font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover sm:h-11"
                  >
                    Tìm hồ sơ
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>

              {/* 3 Trust Metrics */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-[8px] border border-tlc-border bg-tlc-surface px-4 py-3">
                  <p className="font-heading text-xl font-bold tabular-nums text-tlc-ink">
                    {showcaseCount} hồ sơ
                  </p>
                  <p className="text-xs text-tlc-muted">
                    Căn hộ &amp; Thấp tầng trọng điểm
                  </p>
                </div>
                <div className="rounded-[8px] border border-tlc-border bg-tlc-surface px-4 py-3">
                  <p className="font-heading text-xl font-bold text-tlc-pine">
                    100% có giá thật
                  </p>
                  <p className="text-xs text-tlc-muted">
                    Không để trống &quot;Liên hệ&quot;
                  </p>
                </div>
                <div className="rounded-[8px] border border-tlc-border bg-tlc-surface px-4 py-3">
                  <p className="font-heading text-xl font-bold text-tlc-ink">
                    {spotlightDate}
                  </p>
                  <p className="text-xs text-tlc-muted">
                    Kỳ đối chiếu thực địa mới nhất
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Field Evidence Spotlight Card */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated">
                <div className="relative aspect-[4/3] bg-tlc-media">
                  <Image
                    src={getProjectImageSource(spotlightThumb)}
                    alt={spotlightCaption}
                    fill
                    priority
                    sizes="(min-width: 1024px) 42vw, 100vw"
                    className="object-cover"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-tlc-scrim/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-tlc-on-scrim">
                      Starlake &amp; Ciputra
                    </span>
                    <span className="rounded-full bg-tlc-pine px-2.5 py-1 text-[10px] font-semibold text-tlc-pine-on">
                      Chụp {spotlightDate}
                    </span>
                  </div>
                </div>
                <div className="space-y-3 p-5">
                  <p className="text-xs font-medium text-tlc-muted">
                    {spotlightCaption}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <LuxuryButton asChild>
                      <Link href={spotlightSlug}>Xem hồ sơ tiêu điểm</Link>
                    </LuxuryButton>
                    <LuxuryButton asChild variant="outline">
                      <Link href="/methodology">Chuẩn 6 mốc pháp lý</Link>
                    </LuxuryButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. QUICK 5-PROJECT COMPARISON TABLE */}
      <section
        className="border-b border-tlc-border bg-tlc-surface py-14 sm:py-16"
        aria-labelledby="quick-compare-heading"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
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
        className="border-b border-tlc-border bg-tlc-canvas py-14 sm:py-16"
        aria-label="Dự án tiêu điểm"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              title="Hồ sơ Dự án Tiêu điểm"
              subtitle="Chọn + So sánh để đặt cạnh nhau"
            />
            <Link
              href="/projects"
              className="mb-8 inline-flex items-center gap-1.5 text-sm font-semibold text-tlc-pine hover:underline sm:mb-10"
            >
              Xem toàn bộ Danh mục
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <Suspense fallback={<ProjectGridSkeleton />}>
            <FeaturedProjects showMockData={showMockData} />
          </Suspense>
        </div>
      </section>

      {/* 4. STRESS-TEST TEASER + 3 DECISION PILLARS */}
      <section
        className="bg-tlc-surface py-14 sm:py-16"
        aria-labelledby="stress-test-teaser-heading"
      >
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  Bộ não dòng tiền · Stress-Test sau ân hạn
                </p>
                <h2
                  id="stress-test-teaser-heading"
                  className="font-heading text-2xl font-semibold text-tlc-ink sm:text-[26px]"
                >
                  Hết ân hạn 0%, dòng tiền đòn bẩy và bù thuê Expat ra sao?
                </h2>
                <p className="text-sm leading-relaxed text-tlc-body sm:text-[15px]">
                  Chọn nhanh tầm tài sản Tây Hồ để kiểm tra áp lực trả nợ gốc +
                  lãi tại 3 mức lãi suất (8,5% · 11,0% · 12,5%) và số tiền cần
                  bù mỗi tháng sau khi trừ giá thuê thực tế.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
                <Link
                  href="/analysis?price=10000000000"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-border bg-tlc-surface px-4 text-xs font-semibold tabular-nums text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  10 tỷ (2PN)
                </Link>
                <Link
                  href="/analysis?price=18000000000"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-pine bg-tlc-pine-tint px-4 text-xs font-semibold tabular-nums text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
                >
                  18 tỷ (3PN Starlake)
                </Link>
                <Link
                  href="/analysis?price=50000000000"
                  className="inline-flex h-11 items-center rounded-[6px] border border-tlc-bronze-border bg-tlc-bronze-tint px-4 text-xs font-semibold tabular-nums text-tlc-bronze transition-colors hover:border-tlc-bronze"
                >
                  50 tỷ+ (Biệt thự)
                </Link>
              </div>
            </div>
          </div>

          <div>
            <SectionHeading
              title="Rủi ro được trình bày trước lợi nhuận kỳ vọng"
              subtitle="Khung ra quyết định"
            />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                [
                  "01",
                  "Pháp lý và văn bản gốc",
                  "Theo dõi đủ 6 cột mốc từ chấp thuận chủ trương đến nghiệm thu & Sổ hồng, kèm số hiệu hoặc file gốc.",
                ],
                [
                  "02",
                  "Dòng tiền sau ân hạn 0%",
                  "Tách rõ vốn tự có, LTV thực tế, tiền thuê Expat khả thi và mức bù dòng tiền khi lãi suất về thả nổi.",
                ],
                [
                  "03",
                  "Công khai điểm bất lợi",
                  "Mỗi hồ sơ đều gắn thẻ 'Không phù hợp nếu...' ngay đầu trang để nhà đầu tư loại nhanh dự án lệch khẩu vị.",
                ],
              ].map(([index, title, description]) => (
                <article
                  key={index}
                  className="grid grid-cols-1 grid-rows-subgrid row-span-3 gap-y-2.5 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6"
                >
                  <p className="pb-1 font-sans text-xs font-bold tracking-[0.06em] text-tlc-pine">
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
