import Link from "next/link";
import { CheckCircle2, ChevronDown, XCircle } from "lucide-react";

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

function buildKpiCards(
  project: ProjectDetail,
  legalSummary: LegalDossierSummary | null,
  salesLabel: string,
) {
  const priceDate = formatViDate(project.priceAsOf, "Chưa xác minh");
  const isLowRise = project.productType === "LOW_RISE";

  if (isLowRise) {
    return [
      {
        shortLabel: "Giá thực tế",
        label: "Giá thực tế (Đất + Xây)",
        value: project.priceRange || "Đang cập nhật",
        note: `Cập nhật ${priceDate}`,
      },
      {
        shortLabel: "Pháp lý",
        label: "Pháp lý & Sổ đỏ",
        value: legalSummary
          ? `${legalSummary.verifiedCount}/${legalSummary.applicableCount} mốc gốc`
          : "Đang chuẩn hóa",
        note: project.legalStatus || "Kiểm tra văn bản gốc",
      },
      {
        shortLabel: "Loại hình",
        label: "Chỉ số Thấp tầng",
        value: salesLabel,
        note: project.expectedYield || "Tài sản đất ở lâu dài",
      },
    ];
  }

  return [
    {
      shortLabel: "Giá thực tế",
      label: "Giá thực tế (gồm VAT)",
      value: project.priceRange || "Đang cập nhật",
      note: `Cập nhật ${priceDate}`,
    },
    {
      shortLabel: "Pháp lý",
      label: "Pháp lý & Bàn giao",
      value: legalSummary
        ? `${legalSummary.verifiedCount}/${legalSummary.applicableCount} mốc gốc`
        : salesLabel,
      note: project.legalStatus || salesLabel,
    },
    {
      shortLabel: "Khai thác",
      label: "Khai thác & Cho thuê",
      value: project.expectedYield || "Chưa công bố",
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
              <Link href="/" className="transition-colors hover:text-tlc-pine">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/projects"
                className="transition-colors hover:text-tlc-pine"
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
          <aside className="mb-6 rounded-[8px] border border-amber-600/30 bg-tlc-warn-bg p-4 text-tlc-ink sm:mb-8 sm:p-5">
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
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
              <span className="inline-flex items-center rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[11px] font-semibold text-tlc-ink">
                {salesLabel}
              </span>
              <span className="text-tlc-muted">
                {project.location || "Hà Nội"}
              </span>
              {showMockData && (
                <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
              )}
            </div>

            <div>
              <h1 className="font-heading text-2xl font-bold leading-tight text-tlc-ink sm:text-4xl">
                {project.name}
              </h1>
              {projectTags.length > 0 && (
                <div
                  aria-label="Tag phong cách sống và phân loại"
                  className="mt-2.5 flex flex-wrap items-center gap-1.5"
                >
                  {projectTags.map((tag) => (
                    <Link
                      key={tag}
                      href={buildTagHref(tag)}
                      className="inline-flex items-center rounded-full border border-tlc-bronze-border bg-tlc-bronze-tint px-2.5 py-0.5 text-[11px] font-medium text-tlc-bronze transition-colors hover:border-tlc-pine hover:bg-tlc-pine-tint hover:text-tlc-pine"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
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
                    className="flex items-baseline justify-between gap-3 px-3.5 py-2.5 sm:block sm:px-3.5 sm:py-3"
                  >
                    <dt className="shrink-0 text-[11px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                      {kpi.shortLabel}
                    </dt>
                    <dd className="min-w-0 text-right font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:mt-1 sm:text-left sm:text-[15px]">
                      {kpi.value}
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
              <div className="rounded-[8px] border border-tlc-pine-border border-l-4 border-l-tlc-safe bg-tlc-safe-bg px-3.5 py-3">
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

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5">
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
                    label="Copy link gửi Zalo"
                    toastMessage="Đã copy link dự án để gửi Zalo."
                  />
                </>
              )}
              <Link
                href={buildCompareProjectsHref([project.slug])}
                className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-tlc-pine underline-offset-4 transition-colors hover:underline"
              >
                Mở bảng so sánh →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
