import Link from "next/link";

import type { PostSummary } from "@/features/insights/schemas";
import { getAreaPath } from "@/features/projects/area-pages";
import {
  findHanoiAreaByKeyOrLabel,
  type HanoiAreaKey,
} from "@/features/projects/areas";
import { buildCompareProjectsHref } from "@/features/projects/compare";
import {
  formatSecondaryPriceLabel,
  resolveProjectPriceDisplay,
} from "@/features/projects/price-display";
import type { ProjectRelatedLinkItem } from "@/features/projects/related";

interface ProjectRelatedResourcesSectionProps {
  currentProjectSlug: string;
  currentProjectName: string;
  currentAreaKey?: HanoiAreaKey | null;
  relatedArticles: readonly PostSummary[];
  relatedProjects: readonly ProjectRelatedLinkItem[];
}

/** Hub-and-spoke internal links connecting the project dossier to related articles, sibling projects, and its area hub. */
export function ProjectRelatedResourcesSection({
  currentProjectSlug,
  currentProjectName,
  currentAreaKey,
  relatedArticles,
  relatedProjects,
}: ProjectRelatedResourcesSectionProps) {
  const currentArea = findHanoiAreaByKeyOrLabel(currentAreaKey);

  if (
    relatedArticles.length === 0 &&
    relatedProjects.length === 0 &&
    !currentArea
  ) {
    return null;
  }

  const areaShortName = currentArea
    ? (currentArea.shortLabel ?? currentArea.label)
    : null;
  const areaHref = currentArea ? getAreaPath(currentArea.key) : null;

  return (
    <section
      aria-label="Phân tích và dự án liên quan"
      className="border-t border-tlc-border bg-tlc-canvas px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-8">
        {relatedArticles.length > 0 && (
          <div className="min-w-0 space-y-3.5">
            <h2 className="min-w-0 break-words font-heading text-lg font-medium text-tlc-ink sm:text-xl">
              Phân tích liên quan · {currentProjectName}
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
        )}

        {relatedProjects.length > 0 && (
          <div className="min-w-0 space-y-3.5">
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
              <h2 className="min-w-0 break-words font-heading text-lg font-medium text-tlc-ink sm:text-xl">
                Dự án cùng khu vực &amp; đối chiếu nhanh
              </h2>
              {areaHref && areaShortName && (
                <Link
                  href={areaHref}
                  className="shrink-0 text-xs font-medium text-tlc-pine hover:underline"
                >
                  Xem toàn bộ hồ sơ {areaShortName} →
                </Link>
              )}
            </div>
            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProjects.map((item) => {
                const priceDisplay = resolveProjectPriceDisplay({
                  priceRange: item.priceRange,
                  productType: item.productType,
                });
                const secondaryPrice = formatSecondaryPriceLabel(priceDisplay);
                const compareHref = buildCompareProjectsHref([
                  currentProjectSlug,
                  item.slug,
                ]);

                return (
                  <article
                    key={item.id}
                    className="flex min-w-0 flex-col justify-between gap-3 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 dark:bg-tlc-surface"
                  >
                    <Link
                      href={`/projects/${item.slug}`}
                      className="group block min-w-0 space-y-1.5"
                    >
                      <h3 className="break-words font-heading text-base font-medium leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine">
                        {item.name}
                      </h3>
                      {item.location && (
                        <p className="min-w-0 break-words text-xs text-tlc-muted">
                          {item.location}
                        </p>
                      )}
                      <div className="pt-1">
                        <p className="min-w-0 break-words text-sm font-semibold tabular-nums text-tlc-ink">
                          {priceDisplay.primary}
                        </p>
                        {secondaryPrice && (
                          <p className="min-w-0 break-words text-xs tabular-nums text-tlc-muted">
                            {secondaryPrice}
                          </p>
                        )}
                      </div>
                    </Link>

                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-tlc-border pt-2.5 text-xs">
                      <Link
                        href={compareHref}
                        className="min-w-0 break-words font-medium text-tlc-pine hover:underline"
                      >
                        So sánh với {currentProjectName} →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {relatedProjects.length === 0 && areaHref && areaShortName && (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-3 dark:bg-tlc-surface">
            <p className="min-w-0 break-words text-sm text-tlc-body">
              Xem thêm dữ liệu tổng hợp và hồ sơ khác tại {areaShortName}.
            </p>
            <Link
              href={areaHref}
              className="shrink-0 text-xs font-medium text-tlc-pine hover:underline"
            >
              Xem toàn bộ hồ sơ {areaShortName} →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
