import Link from "next/link";
import { AlertCircle, ChevronDown } from "lucide-react";

import { MetaList } from "@/components/ui/layout-primitives";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { ShareButton } from "@/components/ui/share-button";
import { buildCompareProjectsHref } from "@/features/projects/compare";
import type { ProjectCompletenessIssue } from "@/features/projects/completeness";
import { CompareProjectQuickButton } from "@/features/projects/components/CompareProjectQuickButton";
import { ProjectDetailTagList } from "@/features/projects/components/detail/ProjectDetailTagList";
import {
  ProjectHeroGallery,
  type HeroGalleryImage,
} from "@/features/projects/components/ProjectHeroGallery";
import {
  collectLatestFieldPhotos,
  resolveGallerySourceType,
} from "@/features/projects/field-log";
import { getProjectImageSource } from "@/features/projects/image";
import type { LegalDossierSummary } from "@/features/projects/legal-dossier";
import {
  formatSecondaryPriceLabel,
  resolveProjectPriceDisplay,
} from "@/features/projects/price-display";
import {
  formatProjectHandoverLabel,
  getProductTypeLabel,
  getSalesStatusLabel,
} from "@/features/projects/labels";
import type { ProjectDetail } from "@/features/projects/schemas";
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

const MAX_HERO_FIELD_PHOTOS = 3;

function collectHeroGalleryImages(project: ProjectDetail): HeroGalleryImage[] {
  const blocks = project.page?.blocks ?? [];
  const allFieldPhotos = collectLatestFieldPhotos(
    blocks,
    Number.MAX_SAFE_INTEGER,
  );
  const galleryItems: Array<{
    id?: string;
    url: string;
    alt?: string;
    caption?: string;
    category?: string;
    sourceType?: "actual" | "render";
    capturedAt?: string;
  }> = [];

  for (const block of blocks) {
    if (block.type !== "IMAGE_GALLERY") continue;
    const blockImages = Array.isArray(block.data?.images)
      ? block.data.images
      : [];
    for (const item of blockImages) {
      if (!item || typeof item.url !== "string" || !item.url.trim()) continue;
      galleryItems.push(item);
    }
  }

  const primaryImageUrl = getProjectImageSource(project.thumbnailUrl);
  const matchingFieldPrimary = allFieldPhotos.find(
    (photo) => getProjectImageSource(photo.src) === primaryImageUrl,
  );
  const matchingGalleryPrimary = matchingFieldPrimary
    ? null
    : galleryItems.find(
        (item) => getProjectImageSource(item.url) === primaryImageUrl,
      );

  const primarySourceType = matchingFieldPrimary
    ? "actual"
    : matchingGalleryPrimary
      ? resolveGallerySourceType(matchingGalleryPrimary)
      : null;
  const primaryCapturedAt = matchingFieldPrimary
    ? matchingFieldPrimary.capturedAt || matchingFieldPrimary.stepDate
    : matchingGalleryPrimary?.capturedAt?.trim() || null;

  const images: HeroGalleryImage[] = [];
  const seenUrls = new Set<string>();

  seenUrls.add(primaryImageUrl);
  images.push({
    id: "hero-primary",
    url: primaryImageUrl,
    alt: `Hình ảnh dự án ${project.name}`,
    caption: `${project.name} · ${project.location || "Hà Nội"}`,
    sourceType: primarySourceType,
    capturedAt: primaryCapturedAt,
  });

  let addedFieldPhotos = 0;
  for (const photo of allFieldPhotos) {
    if (addedFieldPhotos >= MAX_HERO_FIELD_PHOTOS) break;
    const normalizedUrl = getProjectImageSource(photo.src);
    if (seenUrls.has(normalizedUrl)) continue;
    seenUrls.add(normalizedUrl);
    addedFieldPhotos += 1;
    images.push({
      id: `hero-field-${photo.id}`,
      url: normalizedUrl,
      alt: photo.alt || `Ảnh thực địa ${project.name}`,
      caption: photo.caption || photo.stepTitle,
      sourceType: "actual",
      capturedAt: photo.capturedAt || photo.stepDate,
    });
  }

  for (const item of galleryItems) {
    const normalizedUrl = getProjectImageSource(item.url);
    if (seenUrls.has(normalizedUrl)) continue;
    seenUrls.add(normalizedUrl);
    images.push({
      id: item.id || `hero-gal-${images.length}`,
      url: normalizedUrl,
      alt: item.alt || `Hình ảnh ${project.name}`,
      caption: item.caption || undefined,
      sourceType: resolveGallerySourceType(item),
      capturedAt: item.capturedAt?.trim() || null,
    });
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
  const priceDisplay = resolveProjectPriceDisplay({
    priceRange: project.priceRange,
    productType: project.productType,
    fallback: "Đang cập nhật",
  });
  const priceSubValue = formatSecondaryPriceLabel(priceDisplay);

  if (isLowRise) {
    return [
      {
        shortLabel: "Giá thực tế",
        label: "Giá thực tế (Đất + Xây)",
        value: priceDisplay.primary,
        subValue: priceDisplay.secondary,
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
      shortLabel: priceDisplay.isPerSqmPrimary ? "Đơn giá / m²" : "Giá thực tế",
      label: priceDisplay.isPerSqmPrimary
        ? "Đơn giá thực tế (gồm VAT)"
        : "Giá thực tế (gồm VAT)",
      value: priceDisplay.primary,
      subValue: priceSubValue,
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

/** Split hero section with field gallery, 3 compact KPIs, and optional caution note strip. */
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
  const handoverLabel = formatProjectHandoverLabel({
    handoverTime: project.handoverTime,
    salesStatus: project.salesStatus,
    legalDossier: project.legalDossier,
  });
  const distinctHandoverLabel =
    handoverLabel && handoverLabel !== salesLabel ? handoverLabel : null;
  const projectTags = normalizeProjectTags(project.tags);
  const heroGalleryImages = collectHeroGalleryImages(project);
  const kpiCards = buildKpiCards(project, legalSummary, salesLabel);

  const cautionSummary = notSuitableFor[0]?.trim() || cons[0]?.trim() || null;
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

        {preview && issues.length > 0 && (
          <aside className="mb-6 rounded-[4px] border border-tlc-warn-border bg-tlc-warn-bg p-4 text-tlc-ink sm:mb-8 sm:p-5">
            <h2 className="font-heading text-base font-medium text-tlc-warn sm:text-lg">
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
              fallbackCaption={`${project.name} · ${project.location || "Hà Nội"}`}
            />
          </div>

          <div className="order-2 min-w-0 space-y-3.5 lg:order-1 lg:col-span-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <MetaList
                showDotFrom="sm"
                className="text-xs text-tlc-muted"
                items={[
                  <span key="loc" className="font-medium text-tlc-ink">
                    {project.location || "Hà Nội"}
                  </span>,
                  <span
                    key="type"
                    className={
                      project.productType === "LOW_RISE"
                        ? "font-medium text-tlc-bronze"
                        : "font-medium text-tlc-body"
                    }
                  >
                    {productLabel}
                  </span>,
                  <span key="sales" className="font-normal text-tlc-body">
                    {salesLabel}
                  </span>,
                  distinctHandoverLabel ? (
                    <span key="handover" className="font-medium text-tlc-ink">
                      {distinctHandoverLabel}
                    </span>
                  ) : null,
                ]}
              />
              {showMockData && <MockDataBadge className="shrink-0" />}
            </div>

            <div>
              <h1 className="font-heading text-2xl font-normal leading-[1.15] tracking-[-0.015em] text-tlc-ink sm:text-4xl">
                {project.name}
              </h1>
              {projectTags.length > 0 && (
                <ProjectDetailTagList
                  items={projectTags.map((tag) => ({
                    label: tag,
                    href: buildTagHref(tag),
                  }))}
                />
              )}
              {vibeSummary && (
                <p className="mt-3 line-clamp-2 font-heading text-sm italic leading-relaxed text-tlc-body sm:line-clamp-3 sm:text-[15px]">
                  {vibeSummary}
                </p>
              )}
            </div>

            <div className="overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-surface">
              <dl className="divide-y divide-tlc-border sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {kpiCards.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="flex min-w-0 items-start justify-between gap-3 px-3.5 py-2.5 sm:block sm:px-3.5 sm:py-3"
                  >
                    <dt className="shrink-0 pt-0.5 text-xs font-medium text-tlc-muted sm:pt-0">
                      {kpi.shortLabel}
                    </dt>
                    <dd className="min-w-0 text-right sm:mt-1 sm:text-left">
                      <span className="block break-words font-sans text-base font-semibold leading-snug tabular-nums text-tlc-ink sm:text-lg">
                        {kpi.value}
                      </span>
                      {kpi.subValue && (
                        <span className="mt-0.5 block text-[12px] leading-snug text-tlc-muted">
                          {kpi.subValue}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <details className="group border-t border-tlc-border bg-tlc-elevated/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-tlc-pine transition-colors hover:bg-tlc-surface/70 [&::-webkit-details-marker]:hidden">
                  <span>Xem diễn giải giá, pháp lý &amp; vận hành</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <dl className="space-y-2.5 border-t border-tlc-border px-3.5 py-3 text-xs">
                  {kpiCards.map((kpi) => (
                    <div key={kpi.label}>
                      <dt className="font-medium text-tlc-ink">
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

            {cautionSummary && (
              <div
                role="note"
                aria-label="Lưu ý nhanh"
                className="flex flex-col gap-2 rounded-[4px] border border-tlc-border border-l-2 border-l-tlc-risk bg-tlc-surface px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <p className="flex min-w-0 items-start gap-2 leading-relaxed text-tlc-ink sm:items-center">
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-tlc-risk sm:mt-0"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="font-semibold text-tlc-risk">
                      Lưu ý nhanh:
                    </span>{" "}
                    <span className="text-tlc-body">{cautionSummary}</span>
                  </span>
                </p>
                <a
                  href="#advisor-assessment"
                  className="shrink-0 self-start whitespace-nowrap pl-[22px] font-medium text-tlc-pine underline-offset-4 transition-colors hover:underline sm:self-center sm:pl-0"
                >
                  Thẩm định 2 chiều ↓
                </a>
              </div>
            )}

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
                    <ShareButton
                      label="Chia sẻ"
                      title={project.name}
                      size="sm"
                      className="h-9 shrink-0 gap-1.5 whitespace-nowrap px-2.5 sm:h-10 sm:px-3.5"
                    />
                  </>
                )}
                <Link
                  href={buildCompareProjectsHref([project.slug])}
                  className="inline-flex h-9 shrink-0 items-center whitespace-nowrap text-xs font-medium text-tlc-pine underline-offset-4 transition-colors hover:underline sm:h-10"
                >
                  Xem bảng →
                </Link>
              </div>

              {(project.analystName || project.reviewerName || project.updatedAt) && (
                <MetaList
                  showDotFrom="sm"
                  className="text-xs text-tlc-muted"
                  items={[
                    project.analystName ? (
                      <>
                        Phân tích:{" "}
                        <span className="font-medium text-tlc-ink">
                          {project.analystName}
                        </span>
                      </>
                    ) : null,
                    project.reviewerName ? (
                      <>
                        Kiểm duyệt:{" "}
                        <Link
                          href="/methodology"
                          className="font-medium text-tlc-ink underline-offset-4 transition-colors hover:text-tlc-pine hover:underline"
                        >
                          {project.reviewerName}
                        </Link>
                      </>
                    ) : null,
                    project.updatedAt ? (
                      <span className="font-heading italic tabular-nums">
                        Cập nhật{" "}
                        {formatViDate(project.updatedAt, "Chưa xác minh")}
                      </span>
                    ) : null,
                  ]}
                />
              )}

              {project.commercialDisclosure && (
                <p className="border-l-2 border-tlc-border-strong pl-2.5 text-[11px] leading-relaxed text-tlc-muted">
                  {project.commercialDisclosure}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
