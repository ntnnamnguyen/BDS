import Link from "next/link";
import { CheckCircle2, ChevronDown, XCircle } from "lucide-react";

import { MetaList, ScrollRail } from "@/components/ui/layout-primitives";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { ZaloShareButton } from "@/components/ui/zalo-share-button";
import { buildCompareProjectsHref } from "@/features/projects/compare";
import type { ProjectCompletenessIssue } from "@/features/projects/completeness";
import { CompareProjectQuickButton } from "@/features/projects/components/CompareProjectQuickButton";
import {
  ProjectHeroGallery,
  type HeroGalleryImage,
} from "@/features/projects/components/ProjectHeroGallery";
import { getProjectImageSource } from "@/features/projects/image";
import type { LegalDossierSummary } from "@/features/projects/legal-dossier";
import {
  getProductTypeLabel,
  getSalesStatusLabel,
  type ProjectDetail,
} from "@/features/projects/schemas";
import { normalizeProjectTags } from "@/features/projects/tags";
import { formatViDate } from "@/lib/format";

interface ProjectHeaderSectionProps {
  project: ProjectDetail;
  issues: readonly ProjectCompletenessIssue[];
  legalSummary: LegalDossierSummary | null;
  showMockData: boolean;
  preview: boolean;
  buildTagHref: (tag: string) => string;
}

function collectHeroGalleryImages(project: ProjectDetail): HeroGalleryImage[] {
  const images: HeroGalleryImage[] = [];
  const seenUrls = new Set<string>();
  const primaryImageUrl = getProjectImageSource(project.thumbnailUrl);

  seenUrls.add(primaryImageUrl);
  images.push({
    id: "hero-primary",
    url: primaryImageUrl,
    alt: `Ảnh khảo sát thực địa ${project.name}`,
    caption: `Thực địa ${project.name} · ${project.location || "Hà Nội"}`,
  });

  for (const block of project.page?.blocks ?? []) {
    if (block.type !== "IMAGE_GALLERY") continue;
    const galleryImages = Array.isArray(block.data?.images)
      ? block.data.images
      : [];
    for (const item of galleryImages) {
      if (!item || typeof item.url !== "string" || !item.url.trim()) continue;
      const normalizedUrl = getProjectImageSource(item.url);
      if (seenUrls.has(normalizedUrl)) continue;
      seenUrls.add(normalizedUrl);
      images.push({
        id: item.id || `hero-gal-${images.length}`,
        url: normalizedUrl,
        alt: item.alt || `Ảnh thực tế ${project.name}`,
        caption: item.caption || undefined,
      });
    }
  }

  return images;
}

function splitParentheticalNote(
  raw: string | null | undefined,
  fallback: string,
): { main: string; sub: string | null } {
  const trimmed = raw?.trim();
  if (!trimmed) return { main: fallback, sub: null };

  const match = trimmed.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (!match) return { main: trimmed, sub: null };

  const main = match[1]?.trim() ?? "";
  const sub = match[2]?.trim() ?? "";
  if (!main) return { main: trimmed, sub: null };

  return { main, sub: sub || null };
}

function buildKpiCards(
  project: ProjectDetail,
  legalSummary: LegalDossierSummary | null,
  salesLabel: string,
) {
  const priceDate = formatViDate(project.priceAsOf, "Chưa xác minh");
  const isLowRise = project.productType === "LOW_RISE";
  const priceMetric = splitParentheticalNote(project.priceRange, "Đang cập nhật");

  if (isLowRise) {
    return [
      {
        shortLabel: "Giá thực tế",
        label: "Giá thực tế (Đất + Xây)",
        value: priceMetric.main,
        subValue: priceMetric.sub,
        note: `Cập nhật ${priceDate}`,
      },
      {
        shortLabel: "Pháp lý",
        label: "Pháp lý & Sổ đỏ",
        value: legalSummary
          ? `${legalSummary.verifiedCount}/${legalSummary.applicableCount} mốc gốc`
          : "Đang chuẩn hóa",
        subValue: null,
        note: project.legalStatus || "Kiểm tra văn bản gốc",
      },
      {
        shortLabel: "Loại hình",
        label: "Chỉ số Thấp tầng",
        value: salesLabel,
        subValue: null,
        note: project.expectedYield || "Tài sản đất ở lâu dài",
      },
    ];
  }

  const yieldMetric = splitParentheticalNote(
    project.expectedYield,
    "Chưa công bố",
  );

  return [
    {
      shortLabel: "Giá thực tế",
      label: "Giá thực tế (gồm VAT)",
      value: priceMetric.main,
      subValue: priceMetric.sub,
      note: `Cập nhật ${priceDate}`,
    },
    {
      shortLabel: "Pháp lý",
      label: "Pháp lý & Bàn giao",
      value: legalSummary
        ? `${legalSummary.verifiedCount}/${legalSummary.applicableCount} mốc gốc`
        : salesLabel,
      subValue: null,
      note: project.legalStatus || salesLabel,
    },
    {
      shortLabel: "Khai thác",
      label: "Khai thác & Cho thuê",
      value: yieldMetric.main,
      subValue: yieldMetric.sub,
      note:
        project.yieldAssumptions ||
        "Tùy thuộc thời điểm bàn giao & nội thất",
    },
  ];
}

/** Split hero section with field gallery, 3 compact KPIs, and 10-second fit/caution summary. */
export function ProjectHeaderSection({
  project,
  issues,
  legalSummary,
  showMockData,
  preview,
  buildTagHref,
}: ProjectHeaderSectionProps) {
  const pros = project.analysis?.pros ?? [];
  const cons = project.analysis?.cons ?? [];
  const notSuitableFor = project.analysis?.notSuitableFor ?? [];
  const productLabel = getProductTypeLabel(project.productType);
  const salesLabel = getSalesStatusLabel(project.salesStatus);
  const projectTags = normalizeProjectTags(project.tags);
  const heroGalleryImages = collectHeroGalleryImages(project);
  const kpiCards = buildKpiCards(project, legalSummary, salesLabel);

  const fitSummary =
    pros[0] ??
    project.analysis?.investmentTarget ??
    "Đang hoàn thiện ghi chú nhóm khách hàng phù hợp.";
  const cautionSummary =
    notSuitableFor[0] ??
    cons[0] ??
    "Đang hoàn thiện ghi chú đối tượng cần cân nhắc kỹ.";
  const vibeSummary =
    project.description?.trim() ||
    project.analysis?.investmentTarget?.trim() ||
    pros[0] ||
    null;

  return (
    <section className="border-b border-tlc-border bg-tlc-canvas py-5 sm:py-10 lg:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 text-xs text-tlc-muted sm:mb-6"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="transition-colors hover:text-tlc-bronze">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/projects"
                className="transition-colors hover:text-tlc-bronze"
              >
                Danh mục Dự án
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-tlc-ink">
              {project.name}
            </li>
          </ol>
        </nav>

        {issues.length > 0 && (
          <aside className="mb-6 rounded-[8px] border border-tlc-warn-border bg-tlc-warn-bg p-4 text-tlc-ink sm:mb-8 sm:p-5">
            <h2 className="font-heading text-base font-semibold text-tlc-warn sm:text-lg">
              Hồ sơ chưa đủ điều kiện xuất bản công khai
            </h2>
            <p className="mt-1.5 text-sm text-tlc-body">
              Còn thiếu: {issues.map((issue) => issue.label).join(", ")}.
            </p>
          </aside>
        )}

        <div className="grid grid-cols-1 items-start gap-5 sm:gap-7 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="order-1 lg:order-2 lg:col-span-6">
            <ProjectHeroGallery
              images={heroGalleryImages}
              productLabel={productLabel}
              photoTakenAt={project.photoTakenAt}
              fallbackCaption={`Thực địa ${project.name} · ${project.location || "Hà Nội"}`}
            />
          </div>

          <div className="order-2 min-w-0 space-y-3.5 lg:order-1 lg:col-span-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="inline-flex shrink-0 items-center rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[11px] font-semibold text-tlc-ink">
                {salesLabel}
              </span>
              <span className="min-w-0 truncate text-tlc-muted">
                {project.location || "Hà Nội"}
              </span>
              {showMockData && (
                <MockDataBadge className="shrink-0" />
              )}
            </div>

            <div>
              <h1 className="font-heading text-2xl font-bold leading-tight text-tlc-ink sm:text-4xl">
                {project.name}
              </h1>
              {projectTags.length > 0 && (
                <ScrollRail
                  aria-label="Tag phong cách sống và phân loại"
                  wrapFrom="sm"
                  className="mt-2.5"
                  railClassName="gap-1.5"
                >
                  {projectTags.map((tag) => (
                    <Link
                      key={tag}
                      href={buildTagHref(tag)}
                      className="inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated pl-1.5 pr-2 text-[11px] font-medium leading-none text-tlc-body transition-colors hover:border-tlc-bronze-active-border hover:bg-tlc-bronze-active-bg hover:text-tlc-bronze"
                    >
                      <span
                        aria-hidden="true"
                        className="h-[5px] w-[5px] shrink-0 rounded-[1px] bg-tlc-brand-gold opacity-65"
                      />
                      <span>{tag}</span>
                    </Link>
                  ))}
                </ScrollRail>
              )}
              {vibeSummary && (
                <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-tlc-body sm:line-clamp-3">
                  {vibeSummary}
                </p>
              )}
            </div>

            <div className="overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-surface">
              <dl className="divide-y divide-tlc-border sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {kpiCards.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="flex items-start justify-between gap-3 px-3.5 py-2.5 sm:block sm:px-3.5 sm:py-3"
                  >
                    <dt className="shrink-0 pt-0.5 text-[11px] font-bold uppercase tracking-[0.05em] text-tlc-muted sm:pt-0">
                      {kpi.shortLabel}
                    </dt>
                    <dd className="min-w-0 text-right sm:mt-1 sm:text-left">
                      <span className="block whitespace-nowrap font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:text-[15px]">
                        {kpi.value}
                      </span>
                      {kpi.subValue && (
                        <span className="mt-0.5 block text-[11px] leading-snug text-tlc-muted">
                          {kpi.subValue}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <details className="group border-t border-tlc-border bg-tlc-elevated/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-surface/70 [&::-webkit-details-marker]:hidden">
                  <span>Xem diễn giải giá, pháp lý &amp; vận hành</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <dl className="space-y-2.5 border-t border-tlc-border px-3.5 py-3 text-xs">
                  {kpiCards.map((kpi) => (
                    <div key={kpi.label}>
                      <dt className="font-semibold text-tlc-ink">
                        {kpi.label}
                      </dt>
                      <dd className="mt-0.5 leading-relaxed text-tlc-body">
                        {kpi.note}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            </div>

            <div
              aria-label="Tóm tắt quyết định 10 giây"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              <div className="rounded-[8px] border border-tlc-safe-border border-l-4 border-l-tlc-safe bg-tlc-safe-bg px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.05em] text-tlc-safe">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Phù hợp nếu…
                </p>
                <p className="mt-1 text-xs leading-relaxed text-tlc-ink sm:text-[13px]">
                  {fitSummary}
                </p>
              </div>
              <div className="rounded-[8px] border border-tlc-risk-border border-l-4 border-l-tlc-risk bg-tlc-risk-bg px-3.5 py-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.05em] text-tlc-risk">
                  <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Cân nhắc / Tránh nếu…
                </p>
                <p className="mt-1 text-xs leading-relaxed text-tlc-ink sm:text-[13px]">
                  {cautionSummary}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-0.5">
              <div className="flex flex-nowrap items-center gap-2 sm:gap-3">
                {!preview && (
                  <>
                    <CompareProjectQuickButton
                      projectId={project.id}
                      slug={project.slug}
                      name={project.name}
                      location={project.location}
                      priceRange={project.priceRange}
                      thumbnailUrl={project.thumbnailUrl}
                    />
                    <ZaloShareButton
                      label="Copy Zalo"
                      copiedLabel="Đã copy"
                      size="sm"
                      toastMessage="Đã copy link dự án để gửi Zalo."
                      className="h-9 shrink-0 gap-1.5 whitespace-nowrap px-2.5 sm:h-10 sm:px-3.5"
                    />
                  </>
                )}
                <Link
                  href={buildCompareProjectsHref([project.slug])}
                  className="inline-flex h-9 shrink-0 items-center whitespace-nowrap text-xs font-semibold text-tlc-pine underline-offset-4 transition-colors hover:underline sm:h-10"
                >
                  Xem bảng →
                </Link>
              </div>

              {(project.analystName || project.updatedAt) && (
                <MetaList
                  showDotFrom="sm"
                  className="text-[11px] text-tlc-muted"
                  items={[
                    project.analystName ? (
                      <>
                        Phân tích:{" "}
                        <span className="font-medium text-tlc-ink">
                          {project.analystName}
                        </span>
                      </>
                    ) : null,
                    project.updatedAt ? (
                      <span className="tabular-nums">
                        Cập nhật{" "}
                        {formatViDate(project.updatedAt, "Chưa xác minh")}
                      </span>
                    ) : null,
                  ]}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
