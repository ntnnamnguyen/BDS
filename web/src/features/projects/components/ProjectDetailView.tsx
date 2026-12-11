import Image from "next/image";
import Link from "next/link";

import { ExternalLink, FileCheck2, ShieldAlert } from "lucide-react";

import { isPublicAnalyticsEnabled } from "@/components/analytics/Analytics";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { safeAbsoluteHttpUrl } from "@/config/site";
import { PrivateContactForm } from "@/features/leads/components/PrivateContactForm";
import { ProjectWatchlistWidget } from "@/features/leads/components/ProjectWatchlistWidget";
import ProjectDetailTabs from "@/features/projects/blocks/ProjectDetailTabs";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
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
  getSalesStatusLabel,
  type ProjectDetail,
} from "@/features/projects/schemas";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";

interface ProjectDetailViewProps {
  project: ProjectDetail;
  showMockData?: boolean;
  preview?: boolean;
  initialTabSlug?: string;
  initialUnitId?: string;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Chưa xác minh";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}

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

  return (
    <main
      className={`min-h-screen bg-luxury-base ${preview ? "" : "pb-24 md:pb-0"}`}
    >
      {!preview && isPublicAnalyticsEnabled() && (
        <ProjectViewObserver projectId={project.id} projectSlug={project.slug} />
      )}
      {preview && (
        <aside className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 bg-slate-950 px-6 py-3 text-sm text-white">
          <p>
            Bản xem trước bảo vệ · {project.publicationStatus} · nội dung v
            {project.contentVersion}
          </p>
          <Link
            href={`/admin/projects/${project.id}/edit`}
            className="rounded-md bg-white px-3 py-1.5 font-semibold text-slate-900"
          >
            Quay lại chỉnh sửa
          </Link>
        </aside>
      )}

      <section className="relative h-[46vh] min-h-[340px] max-h-[520px] w-full bg-luxury-taupe">
        <Image
          src={getProjectImageSource(project.thumbnailUrl)}
          alt={project.name}
          fill
          sizes="100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-luxury-ink/35" />
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.4em] text-white/80">
              {project.location || "Hà Nội"}
            </p>
            <h1 className="font-serif text-5xl text-white md:text-7xl">
              {project.name}
            </h1>
            {showMockData && (
              <MockDataBadge className="mx-auto border-white/40 bg-black/30 text-white" />
            )}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-6 py-20">
        <nav aria-label="Breadcrumb" className="mb-10 text-xs text-luxury-stone">
          <ol className="flex flex-wrap items-center gap-2">
            <li><Link href="/">Trang chủ</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/projects">Dự án</Link></li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-luxury-ink">{project.name}</li>
          </ol>
        </nav>

        {issues.length > 0 && (
          <aside className="mb-12 border border-amber-700/30 bg-amber-50 p-6 text-amber-950">
            <h2 className="font-serif text-2xl">Hồ sơ chưa đủ điều kiện xuất bản</h2>
            <p className="mt-3 text-sm">
              Còn thiếu: {issues.map((issue) => issue.label).join(", ")}.
            </p>
          </aside>
        )}

        <section className="mb-10 border-y border-luxury-taupe/40 py-10" aria-labelledby="project-facts-heading">
          <h2 id="project-facts-heading" className="font-serif text-3xl text-luxury-ink">
            Dữ kiện thẩm định
          </h2>
          <dl className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            <div><dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">Giá / trạng thái giá</dt><dd className="mt-2 font-serif text-xl">{project.priceRange || "Chưa đủ dữ liệu"}</dd><dd className="mt-1 text-xs text-luxury-stone">Cập nhật: {formatDate(project.priceAsOf)}</dd></div>
            <div><dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">Pháp lý</dt><dd className="mt-2 text-sm">{project.legalStatus || "Chưa xác minh"}</dd><dd className="mt-1 text-xs text-luxury-stone">Kiểm tra: {formatDate(project.legalCheckedAt)}{legalSourceUrl ? <> · <a href={legalSourceUrl} target="_blank" rel="noreferrer" className="underline">Nguồn</a></> : null}</dd></div>
            <div><dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">Trạng thái bán hàng</dt><dd className="mt-2 font-serif text-xl">{getSalesStatusLabel(project.salesStatus)}</dd></div>
            <div><dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">Lợi suất</dt><dd className="mt-2 font-serif text-xl">{project.expectedYield || "Chưa đủ dữ liệu"}</dd><dd className="mt-1 text-xs text-luxury-stone">{project.yieldAssumptions || "Chưa có giả định được kiểm duyệt."}</dd></div>
            <div><dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">Phân tích / kiểm duyệt</dt><dd className="mt-2 text-sm">{project.analystName || "Chưa xác minh"}</dd><dd className="mt-1 text-xs text-luxury-stone">Reviewer: {project.reviewerName || "Chưa xác minh"}</dd></div>
            <div><dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">Cập nhật nội dung</dt><dd className="mt-2 text-sm">{formatDate(project.updatedAt)}</dd><dd className="mt-1 text-xs text-luxury-stone">Xuất bản: {formatDate(project.publishedAt)}</dd></div>
          </dl>
          <div className="mt-8 border-t border-luxury-taupe/30 pt-6">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">Công bố quan hệ thương mại</h3>
            <p className="mt-2 max-w-3xl text-sm text-luxury-stone">
              {project.commercialDisclosure || "Chưa có công bố được kiểm duyệt."}
            </p>
          </div>
        </section>

        <nav
          aria-label="Điều hướng nhanh các phần thẩm định"
          className="mb-14 flex flex-wrap items-center gap-3 border border-luxury-taupe/35 bg-white/60 px-5 py-3.5 font-sans text-xs"
        >
          <span className="mr-1 font-medium uppercase tracking-[0.14em] text-luxury-stone">
            Đi tới:
          </span>
          <a
            href="#legal-dossier-heading"
            className="border border-luxury-taupe/60 bg-luxury-base/70 px-3 py-1.5 text-luxury-ink transition-colors hover:border-luxury-bronze hover:text-luxury-bronze"
          >
            Hồ sơ pháp lý 6 mốc
          </a>
          {hasAdvisorAssessment && (
            <a
              href="#advisor-assessment"
              className="border border-luxury-taupe/60 bg-luxury-base/70 px-3 py-1.5 text-luxury-ink transition-colors hover:border-luxury-bronze hover:text-luxury-bronze"
            >
              Đánh giá cố vấn
            </a>
          )}
          {hasDetailTabs && (
            <a
              href="#project-detail-tabs"
              className="border border-luxury-bronze/40 bg-luxury-bronze/10 px-3 py-1.5 font-medium text-luxury-bronze transition-colors hover:bg-luxury-bronze hover:text-white"
            >
              Mặt bằng · Giá · Dòng tiền
            </a>
          )}
          {!preview && (
            <a
              href="#project-private-consultation"
              className="border border-luxury-ink bg-luxury-ink px-3 py-1.5 font-medium text-white transition-colors hover:border-luxury-bronze hover:bg-luxury-bronze"
            >
              Trao đổi riêng tư
            </a>
          )}
        </nav>

        <section
          className="mb-16 scroll-mt-28 border border-luxury-taupe/35 bg-white/50 p-8 md:p-10"
          aria-labelledby="legal-dossier-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-luxury-taupe/30 pb-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-luxury-bronze">
                Thẩm định văn bản &amp; Minh chứng R2
              </p>
              <h2
                id="legal-dossier-heading"
                className="mt-1 scroll-mt-28 font-serif text-3xl text-luxury-ink"
              >
                Hồ sơ Pháp lý theo 6 cột mốc kiểm chứng
              </h2>
            </div>
            {legalSummary ? (
              <div className="text-left md:text-right">
                <p className="text-sm font-medium text-luxury-ink">
                  {legalSummary.verifiedCount}/{legalSummary.applicableCount} cột mốc đã xác minh văn bản
                </p>
                <p className="mt-1 text-xs text-luxury-stone">
                  Kiểm tra lần cuối ngày {formatDate(project.legalCheckedAt)}
                </p>
              </div>
            ) : (
              <span className="border border-luxury-taupe/40 bg-luxury-base px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-luxury-stone">
                Đang chuẩn hóa hồ sơ 6 mốc
              </span>
            )}
          </div>

          {normalizedLegalDossier && legalSummary ? (
            <>
              <div className="mt-6">
                <div className="h-2 w-full bg-luxury-taupe/20">
                  <div
                    className="h-full bg-emerald-800 transition-all"
                    style={{ width: `${legalSummary.completionPercent}%` }}
                  />
                </div>
                {normalizedLegalDossier.summaryNote && (
                  <p className="mt-3 text-sm leading-relaxed text-luxury-stone">
                    {normalizedLegalDossier.summaryNote}
                  </p>
                )}
              </div>

              <ol className="mt-8 grid gap-4 md:grid-cols-2">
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
                      className="flex flex-col justify-between border border-luxury-taupe/30 bg-white p-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-mono text-xs text-luxury-bronze">
                            Mốc 0{index + 1}
                          </span>
                          <span
                            className={`border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>
                        <h3 className="font-serif text-xl text-luxury-ink">
                          {milestone.label}
                        </h3>
                        {definition?.guidance && (
                          <p className="text-xs leading-relaxed text-luxury-stone">
                            {definition.guidance}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 space-y-1.5 border-t border-luxury-taupe/20 pt-3 text-xs text-luxury-stone">
                        {milestone.documentNumber && (
                          <p>
                            <span className="font-medium text-luxury-ink">
                              Số hiệu văn bản:
                            </span>{" "}
                            {milestone.documentNumber}
                          </p>
                        )}
                        {milestone.issuedAt && (
                          <p>
                            <span className="font-medium text-luxury-ink">
                              Ngày ban hành / ghi nhận:
                            </span>{" "}
                            {milestone.issuedAt}
                          </p>
                        )}
                        {milestone.note && (
                          <p className="leading-relaxed">{milestone.note}</p>
                        )}
                        {docHref && (
                          <div className="pt-1">
                            <a
                              href={docHref}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 border-b border-luxury-bronze pb-0.5 font-medium text-luxury-bronze hover:text-luxury-ink"
                            >
                              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Xem văn bản / tài liệu kiểm chứng
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          ) : (
            <div className="mt-6 space-y-2 text-sm text-luxury-stone">
              <p className="text-luxury-ink">
                {project.legalStatus || "Chưa có thông tin pháp lý được xác minh."}
              </p>
              <p className="text-xs">
                Kiểm tra lần cuối: {formatDate(project.legalCheckedAt)}
                {legalSourceUrl ? (
                  <>
                    {" "}
                    ·{" "}
                    <a
                      href={legalSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-luxury-ink"
                    >
                      Xem nguồn pháp lý
                    </a>
                  </>
                ) : null}
              </p>
            </div>
          )}
        </section>

        <div className="grid gap-16 lg:grid-cols-12">
          <div className="space-y-16 lg:col-span-8">
            {project.description && <p className="font-serif text-2xl leading-relaxed md:text-3xl">{project.description}</p>}
            {features.length > 0 && (
              <section className="border-t border-luxury-taupe/30 pt-10">
                <h2 className="font-serif text-2xl">Giá trị độc bản</h2>
                <ul className="mt-6 grid gap-3 md:grid-cols-2">
                  {features.map((feature) => <li key={feature} className="text-sm text-luxury-stone">/ {feature}</li>)}
                </ul>
              </section>
            )}
            {hasAdvisorAssessment && (
              <section
                id="advisor-assessment"
                className="scroll-mt-28 border border-luxury-taupe/20 bg-white/40 p-8 md:p-10"
              >
                <h2 className="text-center font-serif text-3xl">Đánh giá của cố vấn</h2>
                {(pros.length > 0 || cons.length > 0) && (
                  <div className="mt-8 grid gap-10 md:grid-cols-2">
                    <div>
                      <h3 className="text-xs uppercase tracking-widest text-emerald-800">Ưu điểm</h3>
                      {pros.map((item) => (
                        <p key={item} className="mt-3 text-sm text-luxury-stone">• {item}</p>
                      ))}
                    </div>
                    <div>
                      <h3 className="text-xs uppercase tracking-widest text-rose-800">Lưu ý</h3>
                      {cons.map((item) => (
                        <p key={item} className="mt-3 text-sm text-luxury-stone">• {item}</p>
                      ))}
                    </div>
                  </div>
                )}

                {notSuitableFor.length > 0 && (
                  <aside
                    aria-label="Đối tượng không phù hợp với dự án"
                    className="mt-8 border border-[#B8A99A]/60 bg-[#F6F1EA] p-6"
                  >
                    <div className="flex items-center gap-2 text-luxury-ink">
                      <ShieldAlert className="h-4 w-4 text-luxury-bronze" aria-hidden="true" />
                      <h3 className="text-xs font-semibold uppercase tracking-[0.18em]">
                        Dự án này KHÔNG phù hợp nếu anh/chị...
                      </h3>
                    </div>
                    <ul className="mt-3 space-y-2 text-sm leading-relaxed text-luxury-ink/85">
                      {notSuitableFor.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span aria-hidden="true" className="mt-2 h-1 w-2 shrink-0 bg-luxury-bronze" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </aside>
                )}
              </section>
            )}
          </div>

          <aside
            id="project-private-consultation"
            className="scroll-mt-28 lg:col-span-4"
          >
            <div className="sticky top-32 space-y-6">
              <div className="border border-luxury-bronze/20 bg-white/50 p-8">
                <h2 className="text-center font-serif text-2xl">Trao đổi về dự án</h2>
                {preview ? (
                  <p className="mt-4 text-center text-sm text-luxury-stone">Biểu mẫu liên hệ bị tắt trong chế độ xem trước.</p>
                ) : (
                  <div className="mt-6"><PrivateContactForm projectId={project.id} sourcePath={`/projects/${project.slug}`} /></div>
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
      </div>

      <ProjectDetailTabs
        blocks={project.page?.blocks}
        basePath={`/projects/${project.slug}`}
        initialTabSlug={initialTabSlug}
        initialUnitId={initialUnitId}
        leadContext={{
          projectId: project.id,
          projectName: project.name,
          sourcePath: `/projects/${project.slug}`,
          preview,
          leadMockConfig,
          salesStatus: project.salesStatus,
        }}
      />
      <section className="border-t border-luxury-taupe/30 px-6 py-14">
        <nav className="container mx-auto flex flex-wrap gap-6 text-sm text-luxury-stone" aria-label="Nội dung liên quan">
          <Link href="/expert-insights" className="border-b border-luxury-bronze">Báo cáo thị trường Hà Nội</Link>
          <Link href="/analysis" className="border-b border-luxury-bronze">Tự kiểm tra dòng tiền</Link>
          <Link href="/methodology" className="border-b border-luxury-bronze">Phương pháp và giới hạn</Link>
          <Link href="/contact" className="border-b border-luxury-bronze">Gửi dữ liệu thẩm định</Link>
        </nav>
      </section>
      {!preview && <MobileProjectCtaBar hasFinancialLab={hasFinancialLab} />}
    </main>
  );
}
