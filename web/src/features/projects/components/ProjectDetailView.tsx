import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  ShieldAlert,
  XCircle,
} from "lucide-react";

import { isPublicAnalyticsEnabled } from "@/components/analytics/Analytics";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { safeAbsoluteHttpUrl } from "@/config/site";
import { PrivateContactForm } from "@/features/leads/components/PrivateContactForm";
import { ProjectWatchlistWidget } from "@/features/leads/components/ProjectWatchlistWidget";
import ProjectDetailTabs from "@/features/projects/blocks/ProjectDetailTabs";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import { CompareProjectQuickButton } from "@/features/projects/components/CompareProjectQuickButton";
import { LegalProgressBar } from "@/features/projects/components/LegalProgressBar";
import { MobileProjectCtaBar } from "@/features/projects/components/MobileProjectCtaBar";
import { ProjectViewObserver } from "@/features/projects/components/ProjectViewObserver";
import { getProjectImageSource } from "@/features/projects/image";
import {
  LEGAL_MILESTONE_DEFINITIONS,
  LEGAL_MILESTONE_STATUS_META,
  normalizeLegalDossier,
  resolveSafeLegalDocumentHref,
  summarizeLegalDossier,
} from "@/features/projects/legal-dossier";
import {
  getProductTypeLabel,
  getSalesStatusLabel,
  type ProjectDetail,
} from "@/features/projects/schemas";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";
import { formatViDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ProjectDetailViewProps {
  project: ProjectDetail;
  showMockData?: boolean;
  preview?: boolean;
  initialTabSlug?: string;
  initialUnitId?: string;
}

const formatDate = (value: string | null | undefined): string =>
  formatViDate(value, "Chưa xác minh");

export function ProjectDetailView({
  project,
  showMockData = false,
  preview = false,
  initialTabSlug,
  initialUnitId,
}: ProjectDetailViewProps) {
  const issues = getProjectCompletenessIssues(project);
  const features = project.features ?? [];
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
  const hasFinancialLab = (project.page?.blocks ?? []).some(
    (block) => block.type === "FINANCIAL_LAB",
  );
  const hasDetailTabs = (project.page?.blocks ?? []).some(
    (block) =>
      block.type !== "HERO" &&
      block.type !== "RICH_TEXT" &&
      block.type !== "RELATED_PROJECTS",
  );
  const hasAdvisorAssessment =
    pros.length > 0 || cons.length > 0 || notSuitableFor.length > 0;

  const isLowRise = project.productType === "LOW_RISE";
  const productLabel = getProductTypeLabel(project.productType);
  const salesLabel = getSalesStatusLabel(project.salesStatus);

  const fitSummary =
    pros[0] ??
    project.analysis?.investmentTarget ??
    "Đang hoàn thiện ghi chú nhóm khách hàng phù hợp.";
  const cautionSummary =
    notSuitableFor[0] ??
    cons[0] ??
    "Đang hoàn thiện ghi chú đối tượng cần cân nhắc kỹ.";

  const kpiCards = isLowRise
    ? [
        {
          label: "Giá thực tế (Đất + Xây)",
          value: project.priceRange || "Đang cập nhật",
          note: `Cập nhật ${formatDate(project.priceAsOf)}`,
        },
        {
          label: "Pháp lý & Sổ đỏ",
          value: legalSummary
            ? `${legalSummary.verifiedCount}/${legalSummary.applicableCount} mốc gốc`
            : "Đang chuẩn hóa",
          note: project.legalStatus || "Kiểm tra văn bản gốc",
        },
        {
          label: "Chỉ số Thấp tầng",
          value: salesLabel,
          note: project.expectedYield || "Tài sản đất ở lâu dài",
        },
      ]
    : [
        {
          label: "Giá thực tế (gồm VAT)",
          value: project.priceRange || "Đang cập nhật",
          note: `Cập nhật ${formatDate(project.priceAsOf)}`,
        },
        {
          label: "Pháp lý & Bàn giao",
          value: legalSummary
            ? `${legalSummary.verifiedCount}/${legalSummary.applicableCount} mốc gốc`
            : salesLabel,
          note: project.legalStatus || salesLabel,
        },
        {
          label: "Vận hành & Thuê Expat",
          value: project.expectedYield || "Chưa công bố",
          note:
            project.yieldAssumptions ||
            "Tùy thuộc thời điểm bàn giao & nội thất",
        },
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
            className="shrink-0 rounded-[6px] bg-tlc-on-scrim px-3 py-1.5 font-semibold text-tlc-scrim transition-opacity hover:opacity-90"
          >
            Quay lại chỉnh sửa
          </Link>
        </aside>
      )}

      {/* 1. SPLIT HEADER SÁNG (TƯƠNG THÍCH LIGHT & DARK) */}
      <section className="border-b border-tlc-border bg-tlc-canvas py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-tlc-muted">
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
            <aside className="mb-8 rounded-[8px] border border-amber-600/30 bg-tlc-warn-bg p-5 text-tlc-ink">
              <h2 className="font-heading text-lg font-semibold text-tlc-warn">
                Hồ sơ chưa đủ điều kiện xuất bản công khai
              </h2>
              <p className="mt-1.5 text-sm text-tlc-body">
                Còn thiếu: {issues.map((issue) => issue.label).join(", ")}.
              </p>
            </aside>
          )}

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Cột trái: Meta + Title + 3 KPI tách theo loại hình */}
            <div className="space-y-5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em]",
                    isLowRise
                      ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
                      : "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine",
                  )}
                >
                  {productLabel}
                </span>
                {legalSummary && (
                  <span className="inline-flex items-center rounded-full border border-tlc-pine-border bg-tlc-safe-bg px-3 py-1 text-[11px] font-bold uppercase tracking-[0.05em] text-tlc-safe">
                    {legalSummary.verifiedCount}/{legalSummary.applicableCount}{" "}
                    mốc pháp lý
                  </span>
                )}
                <span className="inline-flex items-center rounded-full border border-tlc-border bg-tlc-surface px-3 py-1 text-[11px] font-semibold text-tlc-body">
                  {salesLabel}
                </span>
                {showMockData && (
                  <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
                )}
              </div>

              <div>
                <h1 className="font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl">
                  {project.name}
                </h1>
                <p className="mt-2 text-sm text-tlc-body">
                  {project.location || "Hà Nội"}
                  {project.analystName ? ` · Thẩm định: ${project.analystName}` : ""}
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {kpiCards.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-[8px] border border-tlc-border bg-tlc-surface p-4"
                  >
                    <dt className="text-[11px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                      {kpi.label}
                    </dt>
                    <dd className="mt-1.5 font-heading text-lg font-bold tabular-nums text-tlc-ink">
                      {kpi.value}
                    </dd>
                    <dd className="mt-1 text-xs leading-snug text-tlc-body">
                      {kpi.note}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                {!preview && (
                  <CompareProjectQuickButton
                    projectId={project.id}
                    slug={project.slug}
                    name={project.name}
                    location={project.location}
                    priceRange={project.priceRange}
                    thumbnailUrl={project.thumbnailUrl}
                  />
                )}
                <Link
                  href={`/projects/compare?slugs=${encodeURIComponent(project.slug)}`}
                  className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-tlc-pine underline-offset-4 transition-colors hover:underline"
                >
                  Mở bảng so sánh →
                </Link>
              </div>
            </div>

            {/* Cột phải: Ảnh thực địa 4:3 + tem thời điểm */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated">
                <div className="relative aspect-[4/3] w-full bg-tlc-media">
                  <Image
                    src={getProjectImageSource(project.thumbnailUrl)}
                    alt={`Ảnh khảo sát thực địa ${project.name}`}
                    fill
                    sizes="(min-width: 1024px) 42vw, 100vw"
                    className="object-cover"
                    priority
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-tlc-scrim/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-tlc-on-scrim">
                      {productLabel}
                    </span>
                    {project.photoTakenAt && (
                      <span className="rounded-full bg-tlc-pine px-2.5 py-1 text-[10px] font-semibold text-tlc-pine-on">
                        Chụp: {project.photoTakenAt}
                      </span>
                    )}
                  </div>
                </div>
                <p className="border-t border-tlc-border bg-tlc-surface px-4 py-2.5 text-xs text-tlc-muted">
                  Ảnh khảo sát thực địa — {project.name} ({project.location || "Hà Nội"})
                </p>
              </div>
            </div>
          </div>

          {/* 2. HỘP TÓM TẮT QUYẾT ĐỊNH 10 GIÂY */}
          <div
            aria-label="Tóm tắt quyết định 10 giây"
            className="mt-8 rounded-[10px] border border-tlc-border bg-tlc-surface p-5 sm:p-6"
          >
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
              Tóm tắt quyết định 10 giây
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[8px] border border-tlc-pine-border border-l-4 border-l-tlc-safe bg-tlc-safe-bg p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] text-tlc-safe">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Phù hợp nếu anh/chị…
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-tlc-ink">
                  {fitSummary}
                </p>
              </div>
              <div className="rounded-[8px] border border-tlc-risk-border border-l-4 border-l-tlc-risk bg-tlc-risk-bg p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] text-tlc-risk">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Cân nhắc kỹ / Tránh nếu…
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-tlc-ink">
                  {cautionSummary}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. QUICK-JUMP & NỘI DUNG THẨM ĐỊNH */}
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

        {/* HỒ SƠ PHÁP LÝ 6 CỘT MỐC */}
        <section
          className="mb-12 scroll-mt-24 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8"
          aria-labelledby="legal-dossier-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-tlc-border pb-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                Thẩm định văn bản &amp; Minh chứng R2
              </p>
              <h2
                id="legal-dossier-heading"
                className="mt-1 scroll-mt-24 font-heading text-2xl font-semibold text-tlc-ink"
              >
                Hồ sơ Pháp lý theo 6 cột mốc kiểm chứng
              </h2>
            </div>
            <div className="text-left md:text-right">
              <p className="text-xs text-tlc-muted">
                Kiểm tra lần cuối ngày {formatDate(project.legalCheckedAt)}
              </p>
              {legalSourceUrl && (
                <a
                  href={legalSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-tlc-pine hover:underline"
                >
                  Nguồn đối chiếu gốc
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {normalizedLegalDossier && legalSummary ? (
            <div className="mt-5 space-y-5 sm:space-y-6">
              <LegalProgressBar legalDossier={normalizedLegalDossier} />

              {normalizedLegalDossier.summaryNote && (
                <p className="text-sm leading-relaxed text-tlc-body">
                  {normalizedLegalDossier.summaryNote}
                </p>
              )}

              <div>
                <input
                  id="legal-milestones-mobile-toggle"
                  type="checkbox"
                  className="peer sr-only md:hidden"
                />
                <label
                  htmlFor="legal-milestones-mobile-toggle"
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-tlc-border bg-tlc-surface px-4 py-3 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine peer-checked:border-tlc-pine-border peer-checked:bg-tlc-pine-tint peer-checked:text-tlc-pine peer-checked:[&_.legal-chevron]:rotate-180 peer-checked:[&_.legal-when-closed]:hidden peer-checked:[&_.legal-when-open]:inline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tlc-pine md:hidden"
                >
                  <span>
                    <span className="legal-when-closed">
                      Xem chi tiết {normalizedLegalDossier.milestones.length}{" "}
                      cột mốc ({legalSummary.verifiedCount}/
                      {legalSummary.applicableCount} đạt chuẩn)
                    </span>
                    <span className="legal-when-open hidden">
                      Thu gọn {normalizedLegalDossier.milestones.length} cột mốc
                      pháp lý
                    </span>
                  </span>
                  <ChevronDown
                    className="legal-chevron h-4 w-4 shrink-0 text-tlc-pine transition-transform"
                    aria-hidden="true"
                  />
                </label>

                <ol className="mt-4 hidden gap-4 peer-checked:grid md:mt-0 md:grid md:grid-cols-2">
                {normalizedLegalDossier.milestones.map((milestone, index) => {
                  const statusMeta = LEGAL_MILESTONE_STATUS_META[milestone.status];
                  const definition = LEGAL_MILESTONE_DEFINITIONS.find(
                    (def) => def.key === milestone.key,
                  );
                  const docHref = resolveSafeLegalDocumentHref(
                    milestone.sourceUrl,
                  );

                  return (
                    <li
                      key={milestone.key}
                      className="flex flex-col justify-between rounded-[8px] border border-tlc-border bg-tlc-surface p-4 sm:p-5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-mono text-xs font-bold text-tlc-pine">
                            Mốc 0{index + 1}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]",
                              statusMeta.badgeClass,
                            )}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <h3 className="font-heading text-base font-semibold text-tlc-ink">
                          {milestone.label}
                        </h3>
                        {definition?.guidance && (
                          <p className="text-xs leading-relaxed text-tlc-muted">
                            {definition.guidance}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 space-y-1.5 border-t border-tlc-border pt-3 text-xs text-tlc-body">
                        {milestone.documentNumber && (
                          <p>
                            <span className="font-medium text-tlc-muted">
                              Số hiệu văn bản:{" "}
                            </span>
                            <span className="font-semibold text-tlc-ink">
                              {milestone.documentNumber}
                            </span>
                          </p>
                        )}
                        {milestone.issuedAt && (
                          <p>
                            <span className="font-medium text-tlc-muted">
                              Ngày ban hành / ghi nhận:{" "}
                            </span>
                            <span className="tabular-nums text-tlc-ink">
                              {milestone.issuedAt}
                            </span>
                          </p>
                        )}
                        {milestone.note && (
                          <p className="leading-relaxed text-tlc-body">
                            {milestone.note}
                          </p>
                        )}
                        {docHref && (
                          <div className="pt-1">
                            <a
                              href={docHref}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 font-semibold text-tlc-pine hover:underline"
                            >
                              <FileCheck2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Xem văn bản / tài liệu kiểm chứng
                              <ExternalLink
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </a>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
                </ol>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-2 text-sm text-tlc-body">
              <p className="font-medium text-tlc-ink">
                {project.legalStatus || "Chưa có thông tin pháp lý được xác minh."}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* NỘI DUNG THẨM ĐỊNH 2 CHIỀU + TABS + SIDEBAR TƯ VẤN (DOM khớp mobile; lg đặt sidebar lên hàng 1 cột phải) */}
      <div className="flex flex-col lg:grid lg:grid-cols-[1fr_minmax(0,calc((min(100%_-_4rem,76rem)_-_2.5rem)_*_2_/_3))_2.5rem_minmax(0,calc((min(100%_-_4rem,76rem)_-_2.5rem)_/_3))_1fr]">
        <div className="mx-auto w-full max-w-7xl space-y-10 px-4 pb-10 sm:px-6 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:max-w-none lg:px-0 lg:pb-10">
            {project.description && (
              <section className="rounded-[10px] border border-tlc-border bg-tlc-surface p-6 sm:p-8">
                <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                  Bối cảnh &amp; Nhận định tổng thể
                </h2>
                <p className="text-base leading-relaxed text-tlc-ink sm:text-lg">
                  {project.description}
                </p>
                <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-tlc-border pt-5 text-xs sm:grid-cols-3">
                  <div>
                    <dt className="text-tlc-muted">Người phân tích / Kiểm duyệt</dt>
                    <dd className="mt-1 font-semibold text-tlc-ink">
                      {project.analystName || "Chưa rõ"} ·{" "}
                      {project.reviewerName || "Chưa kiểm duyệt"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-tlc-muted">Cập nhật / Xuất bản</dt>
                    <dd className="mt-1 tabular-nums text-tlc-ink">
                      {formatDate(project.updatedAt)} ·{" "}
                      {formatDate(project.publishedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-tlc-muted">Công bố xung đột lợi ích</dt>
                    <dd className="mt-1 text-tlc-body">
                      {project.commercialDisclosure || "Chưa có công bố."}
                    </dd>
                  </div>
                </dl>
              </section>
            )}

            {features.length > 0 && (
              <section className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8">
                <h2 className="font-heading text-xl font-semibold text-tlc-ink">
                  Điểm nổi bật &amp; Thông số thực tế
                </h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm text-tlc-body"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-tlc-pine"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {hasAdvisorAssessment && (
              <section
                id="advisor-assessment"
                className="scroll-mt-24 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8"
              >
                <h2 className="font-heading text-2xl font-semibold text-tlc-ink">
                  Thẩm định 2 chiều của Cố vấn
                </h2>
                {(pros.length > 0 || cons.length > 0) && (
                  <div className="mt-6 grid gap-6 md:grid-cols-2">
                    <div className="rounded-[8px] border border-tlc-pine-border bg-tlc-safe-bg p-5">
                      <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-tlc-safe">
                        Điểm cộng thực địa
                      </h3>
                      <ul className="mt-3 space-y-2 text-sm text-tlc-ink">
                        {pros.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-[8px] border border-tlc-risk-border bg-tlc-risk-bg p-5">
                      <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-tlc-risk">
                        Điểm trừ &amp; Lưu ý rủi ro
                      </h3>
                      <ul className="mt-3 space-y-2 text-sm text-tlc-ink">
                        {cons.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {notSuitableFor.length > 0 && (
                  <aside
                    aria-label="Đối tượng không phù hợp với dự án"
                    className="mt-6 rounded-[8px] border border-tlc-risk-border border-l-4 border-l-tlc-risk bg-tlc-risk-bg p-5"
                  >
                    <div className="flex items-center gap-2 text-tlc-risk">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <h3 className="text-xs font-bold uppercase tracking-[0.06em]">
                        Dự án này KHÔNG phù hợp nếu anh/chị…
                      </h3>
                    </div>
                    <ul className="mt-3 space-y-2 text-sm leading-relaxed text-tlc-ink">
                      {notSuitableFor.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-tlc-risk"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}
              </section>
            )}
          </div>

          {/* 4. HỆ BLOCK PHÂN TÍCH CHUYÊN SÂU 9 TAB (BẢO TOÀN SSR HIDDEN PANELS) */}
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

        <aside
          id="project-private-consultation"
          className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 lg:col-start-4 lg:row-start-1 lg:mx-0 lg:max-w-none lg:px-0 lg:pt-0 lg:pb-10"
        >
          <div className="space-y-6 lg:sticky lg:top-24">
            <div className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-6">
              <p className="text-center text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                Trao đổi độc lập 1-1
              </p>
              <h2 className="mt-1 text-center font-heading text-xl font-semibold text-tlc-ink">
                Nhận bảng giá &amp; dòng tiền dự án này
              </h2>
              {preview ? (
                <p className="mt-4 text-center text-sm text-tlc-muted">
                  Biểu mẫu liên hệ bị tắt trong chế độ xem trước.
                </p>
              ) : (
                <div className="mt-5">
                  <PrivateContactForm
                    projectId={project.id}
                    sourcePath={`/projects/${project.slug}`}
                  />
                </div>
              )}
            </div>

            {!preview && (
              <ProjectWatchlistWidget
                projectId={project.id}
                projectName={project.name}
                sourcePath={`/projects/${project.slug}`}
                mockConfig={leadMockConfig}
                variant="card"
              />
            )}
          </div>
        </aside>
      </div>

      <section className="border-t border-tlc-border bg-tlc-surface px-4 py-10 sm:px-6 lg:px-8">
        <nav
          className="mx-auto flex max-w-7xl flex-wrap gap-6 text-xs font-semibold text-tlc-pine"
          aria-label="Nội dung liên quan"
        >
          <Link href="/expert-insights" className="hover:underline">
            Báo cáo thực địa Tây Hồ →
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
