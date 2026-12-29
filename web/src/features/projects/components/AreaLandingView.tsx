import Link from "next/link";

import { RelatedLinksGrid } from "@/components/ui/layout-compositions";
import { ActionBar } from "@/components/ui/layout-primitives";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import type { PostSummary } from "@/features/insights/schemas";
import {
  buildAreaPageHeading,
  getAreaPath,
  type AreaEditorialProfile,
  type AreaMarketSummary,
} from "@/features/projects/area-pages";
import type { HanoiAreaDefinition } from "@/features/projects/areas";
import { buildCompareProjectsHref } from "@/features/projects/compare";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import type { ProjectSummary } from "@/features/projects/schemas";
import { formatViDate } from "@/lib/format";

interface AreaLandingViewProps {
  area: HanoiAreaDefinition;
  profile: AreaEditorialProfile;
  market: AreaMarketSummary;
  projects: readonly ProjectSummary[];
  relatedArticles: readonly PostSummary[];
  siblingAreas: readonly HanoiAreaDefinition[];
  isIndexable: boolean;
  showMockData?: boolean;
}

function formatBillionRange(
  minBillion: number | null,
  maxBillion: number | null,
): string | null {
  if (minBillion === null || maxBillion === null) return null;
  const fmt = (value: number) =>
    (Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "")).replace(
      ".",
      ",",
    );
  return minBillion === maxBillion
    ? `~${fmt(minBillion)} tỷ`
    : `${fmt(minBillion)}–${fmt(maxBillion)} tỷ`;
}

/** Pure Server Component rendering an Editorial v4 area hub landing page (`/areas/[areaSlug]`). */
export function AreaLandingView({
  area,
  profile,
  market,
  projects,
  relatedArticles,
  siblingAreas,
  isIndexable,
  showMockData = false,
}: AreaLandingViewProps) {
  const priceRangeLabel = formatBillionRange(
    market.minPriceBillion,
    market.maxPriceBillion,
  );
  const latestPriceDateLabel = market.latestPriceAsOf
    ? formatViDate(new Date(market.latestPriceAsOf), "—")
    : "—";
  const mapHref = `/projects?area=${encodeURIComponent(area.label)}&view=map`;
  const compareHref =
    market.compareSlugs.length >= 2
      ? buildCompareProjectsHref(market.compareSlugs)
      : null;

  return (
    <main className="min-h-screen bg-tlc-canvas text-tlc-ink">
      <section className="mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-10 sm:pb-10 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-tlc-muted"
        >
          <Link href="/" className="hover:text-tlc-pine">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/projects" className="hover:text-tlc-pine">
            Dự án
          </Link>
          <span aria-hidden="true">/</span>
          <span className="min-w-0 break-words text-tlc-ink">{area.label}</span>
        </nav>

        <SectionHeading
          as="h1"
          size="compact"
          title={buildAreaPageHeading(area)}
          description={profile.summary}
          badge={showMockData ? <MockDataBadge /> : undefined}
        />

        <aside
          aria-label={`Trọng tâm kiểm tra tại ${area.label}`}
          className="mt-5 rounded-[4px] border border-tlc-border border-l-2 border-l-tlc-brand-gold bg-tlc-surface px-4 py-3 text-xs leading-relaxed text-tlc-body sm:text-sm"
        >
          <span className="font-semibold text-tlc-ink">Lưu ý kiểm tra: </span>
          {profile.dueDiligenceFocus}
        </aside>

        <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-4 dark:bg-tlc-surface">
            <dt className="text-xs text-tlc-muted">Hồ sơ đã kiểm chứng</dt>
            <dd className="metric-value mt-1 text-xl font-medium text-tlc-ink sm:text-2xl">
              {market.completeProjectCount}
            </dd>
          </div>
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-4 dark:bg-tlc-surface">
            <dt className="text-xs text-tlc-muted">Khung giá tham khảo</dt>
            <dd className="mt-1 min-w-0 break-words text-base font-medium tabular-nums text-tlc-ink sm:text-xl">
              {priceRangeLabel ?? "Đang cập nhật"}
            </dd>
          </div>
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-4 dark:bg-tlc-surface">
            <dt className="text-xs text-tlc-muted">Đạt ≥ 4/6 mốc pháp lý</dt>
            <dd className="metric-value mt-1 text-xl font-medium text-tlc-ink sm:text-2xl">
              {market.completeProjectCount > 0
                ? `${market.verifiedLegalMajorityCount}/${market.completeProjectCount}`
                : "—"}
            </dd>
          </div>
          <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-4 dark:bg-tlc-surface">
            <dt className="text-xs text-tlc-muted">Cập nhật giá mới nhất</dt>
            <dd className="metric-value mt-1 text-base font-medium text-tlc-ink sm:text-xl">
              {latestPriceDateLabel}
            </dd>
          </div>
        </dl>

        <ActionBar mobileLayout="stack" className="mt-5">
          <Link
            href={mapHref}
            className="inline-flex h-10 items-center justify-center rounded-[4px] bg-tlc-pine px-4 text-sm font-medium text-tlc-pine-on transition-opacity hover:opacity-90"
          >
            Xem trên bản đồ
          </Link>
          {compareHref && (
            <Link
              href={compareHref}
              className="inline-flex h-10 items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface"
            >
              So sánh {market.compareSlugs.length} dự án
            </Link>
          )}
        </ActionBar>
      </section>

      <section
        aria-labelledby="area-projects-heading"
        className="border-t border-tlc-border px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div className="mx-auto max-w-7xl space-y-5">
          <div className="min-w-0 space-y-1">
            <h2
              id="area-projects-heading"
              className="min-w-0 break-words font-heading text-xl font-medium text-tlc-ink sm:text-2xl"
            >
              Hồ sơ dự án tại {area.label}
            </h2>
            {!isIndexable && projects.length > 0 && (
              <p className="text-xs text-tlc-muted">
                Khu vực đang tiếp tục bổ sung thêm hồ sơ kiểm chứng độc lập.
              </p>
            )}
          </div>

          {projects.length === 0 ? (
            <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 text-sm text-tlc-body sm:p-8 dark:bg-tlc-surface">
              <p className="leading-relaxed">
                Hiện chưa có hồ sơ dự án đạt cổng kiểm chứng tại {area.label}.
              </p>
              <ActionBar mobileLayout="stack" className="mt-4">
                <Link
                  href="/projects"
                  className="inline-flex h-10 items-center justify-center rounded-[4px] bg-tlc-pine px-4 text-sm font-medium text-tlc-pine-on transition-opacity hover:opacity-90"
                >
                  Xem toàn bộ danh mục
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-10 items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-surface px-4 text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  Đề xuất thẩm định dự án
                </Link>
              </ActionBar>
            </div>
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project, index) => (
                <ProjectCard
                  key={project.id}
                  projectId={project.id}
                  title={project.name}
                  location={project.location || area.label}
                  price={project.priceRange || "Đang cập nhật giá thực tế"}
                  image={project.thumbnailUrl || "/images/project-fallback.svg"}
                  images={project.previewImages}
                  tags={project.tags}
                  slug={project.slug}
                  productType={project.productType}
                  photoTakenAt={project.photoTakenAt}
                  salesStatus={project.salesStatus}
                  handoverTime={project.handoverTime}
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
                  priority={index < 3}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {relatedArticles.length > 0 && (
        <section
          aria-labelledby="area-articles-heading"
          className="border-t border-tlc-border bg-tlc-surface/60 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
        >
          <div className="mx-auto max-w-7xl space-y-4">
            <h2
              id="area-articles-heading"
              className="min-w-0 break-words font-heading text-xl font-medium text-tlc-ink sm:text-2xl"
            >
              Phân tích chuyên sâu · {area.label}
            </h2>
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {relatedArticles.map((post) => (
                <Link
                  key={post.slug}
                  href={`/expert-insights/${post.slug}`}
                  className="flex min-w-0 flex-col justify-between gap-2.5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 transition-colors hover:border-tlc-pine dark:bg-tlc-surface"
                >
                  <div className="min-w-0 space-y-1.5">
                    <p className="text-xs text-tlc-muted">
                      <span>{post.category}</span>
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      <span className="tabular-nums">{post.readTime}</span>
                    </p>
                    <h3 className="break-words font-heading text-base font-medium leading-snug text-tlc-ink">
                      {post.title}
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-tlc-pine">
                    Đọc phân tích →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {siblingAreas.length > 0 && (
        <section
          aria-labelledby="area-siblings-heading"
          className="border-t border-tlc-border px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
        >
          <div className="mx-auto max-w-7xl space-y-3.5">
            <h2
              id="area-siblings-heading"
              className="font-heading text-lg font-medium text-tlc-ink sm:text-xl"
            >
              Khu vực lân cận
            </h2>
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {siblingAreas.map((sibling) => (
                <Link
                  key={sibling.key}
                  href={getAreaPath(sibling.key)}
                  className="flex min-w-0 items-center justify-between gap-2 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-3 text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface"
                >
                  <span className="min-w-0 break-words">{sibling.label}</span>
                  <span aria-hidden="true" className="shrink-0 text-tlc-muted">
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-tlc-brand-gold/40 bg-tlc-surface px-4 py-10 sm:px-6 lg:px-8">
        <RelatedLinksGrid
          ariaLabel="Nội dung liên quan"
          className="mx-auto max-w-7xl"
          links={[
            { href: "/projects", label: "Toàn bộ dự án Hà Nội" },
            { href: "/analysis", label: "Tính Stress-Test dòng tiền" },
            { href: "/projects/compare", label: "So sánh dự án song song" },
            { href: "/methodology", label: "Phương pháp 5 tiêu chí" },
          ]}
        />
      </section>
    </main>
  );
}
