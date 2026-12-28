import Link from "next/link";
import { ArrowRight, Check, Home, TrendingUp } from "lucide-react";

import { MetaList } from "@/components/ui/layout-primitives";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { ProductTypeBadge } from "@/features/projects/components/ProductTypeBadge";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import {
  formatSecondaryPriceLabel,
  resolveProjectPriceDisplay,
} from "@/features/projects/price-display";
import type { ProjectSummary } from "@/features/projects/schemas";

interface HomeAudienceAndLiveIndexProps {
  recentProjects: ProjectSummary[];
  showMockData: boolean;
}

export function HomeAudienceAndLiveIndex({
  recentProjects,
  showMockData,
}: HomeAudienceAndLiveIndexProps) {
  return (
    <section
      className="bg-tlc-canvas py-10 sm:py-14 lg:py-16"
      aria-label="Phân luồng nhu cầu và mục lục hồ sơ cập nhật gần nhất"
    >
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:space-y-14 sm:px-6 lg:px-8">
        {/* Part A: 2 Audience Tracks */}
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div className="space-y-2">
              <div
                className="h-[1.5px] w-9 rounded-none bg-tlc-brand-gold"
                aria-hidden="true"
              />
              <h2 className="pt-0.5 font-heading text-[length:var(--text-fluid-h2)] font-medium leading-[1.25] tracking-[-0.01em] text-tlc-ink">
                Mua ở thực hay đầu tư dòng tiền?
              </h2>
            </div>
            <Link
              href="/methodology"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-tlc-pine hover:underline"
            >
              <span>Phương pháp thẩm định 5 bước</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
            {/* Persona 1: Homebuyer */}
            <article className="flex flex-col justify-between gap-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 sm:p-6 dark:bg-tlc-surface">
              <div className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex size-9 items-center justify-center rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine">
                    <Home className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="font-heading text-[length:var(--text-fluid-h3)] font-medium text-tlc-ink">
                    Người mua ở thực
                  </h3>
                </div>
                <ul className="space-y-2 text-[length:var(--text-fluid-body)] text-tlc-body">
                  <li className="flex items-start gap-2">
                    <Check
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-tlc-pine"
                      aria-hidden="true"
                    />
                    <span>Kiểm tra 6 mốc pháp lý gốc &amp; vận hành thực tế.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-tlc-pine"
                      aria-hidden="true"
                    />
                    <span>Xem thẳng điểm trừ &ldquo;Không phù hợp nếu...&rdquo;.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-tlc-pine"
                      aria-hidden="true"
                    />
                    <span>So sánh 2–3 dự án &amp; lưu ảnh/PDF bàn gia đình.</span>
                  </li>
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-tlc-pine hover:underline"
                >
                  <span>Mở danh mục hồ sơ</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/projects/compare"
                  className="whitespace-nowrap text-sm font-normal text-tlc-muted transition-colors hover:text-tlc-pine"
                >
                  So sánh song song
                </Link>
              </div>
            </article>

            {/* Persona 2: Financial Investor */}
            <article className="flex flex-col justify-between gap-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 sm:p-6 dark:bg-tlc-surface">
              <div className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex size-9 items-center justify-center rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="font-heading text-[length:var(--text-fluid-h3)] font-medium text-tlc-ink">
                    Nhà đầu tư tài chính
                  </h3>
                </div>
                <ul className="space-y-2 text-[length:var(--text-fluid-body)] text-tlc-body">
                  <li className="flex items-start gap-2">
                    <Check
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-tlc-bronze"
                      aria-hidden="true"
                    />
                    <span>Stress-Test gốc + lãi sau ân hạn tại 8,5% · 11% · 12,5%.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-tlc-bronze"
                      aria-hidden="true"
                    />
                    <span>Tính ngược tầm giá an toàn từ vốn tự có &amp; trả góp/tháng.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check
                      className="mt-1 h-3.5 w-3.5 shrink-0 text-tlc-bronze"
                      aria-hidden="true"
                    />
                    <span>Đối chiếu giá thực tế, LTV và dòng tiền thuê kỳ vọng.</span>
                  </li>
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                <Link
                  href="/analysis"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-tlc-pine hover:underline"
                >
                  <span>Chạy Stress-Test dòng tiền</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/analysis?mode=reverse"
                  className="whitespace-nowrap text-sm font-normal text-tlc-muted transition-colors hover:text-tlc-pine"
                >
                  Tính ngược tầm giá
                </Link>
              </div>
            </article>
          </div>
        </div>

        {/* Part B: Compact 3-Row Live Index */}
        {recentProjects.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h2 className="font-heading text-[length:var(--text-fluid-h2)] font-medium leading-[1.25] tracking-[-0.01em] text-tlc-ink">
                Hồ sơ cập nhật gần nhất
              </h2>
              <Link
                href="/projects"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-tlc-pine hover:underline"
              >
                <span>Xem toàn bộ danh mục</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {showMockData && <MockDataBadge />}

            <ul className="divide-y divide-tlc-border overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">
              {recentProjects.map((project) => {
                const legalLabel =
                  formatLegalDossierProgressLabel(project.legalDossier) ||
                  project.legalStatus ||
                  "Đang cập nhật pháp lý";
                const priceDisplay = resolveProjectPriceDisplay({
                  priceRange: project.priceRange,
                  productType: project.productType,
                  fallback: "Đang cập nhật",
                });
                const priceSecondary = formatSecondaryPriceLabel(priceDisplay);
                return (
                  <li key={project.id}>
                    <Link
                      href={`/projects/${project.slug}`}
                      className="group flex flex-col gap-2.5 px-4 py-4 transition-colors hover:bg-tlc-surface/70 sm:px-5 md:grid md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto] md:items-center md:gap-5 dark:hover:bg-tlc-elevated/60"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-base font-medium text-tlc-ink transition-colors group-hover:text-tlc-pine sm:text-[17px]">
                            {project.name}
                          </span>
                          <ProductTypeBadge
                            productType={project.productType}
                            size="compact"
                          />
                        </div>
                        <MetaList
                          showDotFrom="sm"
                          className="text-xs text-tlc-muted"
                          items={[
                            project.location || "Hà Nội",
                            project.photoTakenAt ? (
                              <span key="photo-date" className="font-heading italic">
                                Cập nhật {project.photoTakenAt}
                              </span>
                            ) : null,
                          ]}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3 md:contents">
                        <div className="min-w-0 md:text-right">
                          <span
                            title={priceDisplay.primary}
                            className="metric-value block max-w-full truncate font-sans text-sm font-semibold text-tlc-ink"
                          >
                            {priceDisplay.primary}
                          </span>
                          {priceSecondary && (
                            <span
                              title={priceSecondary}
                              className="block truncate font-sans text-[11px] tabular-nums text-tlc-muted"
                            >
                              {priceSecondary}
                            </span>
                          )}
                        </div>

                        <div className="flex min-w-0 items-center gap-3 md:contents">
                          <span
                            title={legalLabel}
                            className="min-w-0 truncate font-sans text-xs font-medium tabular-nums text-tlc-body md:text-right"
                          >
                            {legalLabel}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-tlc-pine md:justify-end">
                            <span>Xem</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
