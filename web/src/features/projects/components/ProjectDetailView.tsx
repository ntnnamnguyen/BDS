import Image from "next/image";
import Link from "next/link";

import { ProjectViewTracker } from "@/components/analytics/ProjectViewTracker";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { safeAbsoluteHttpUrl } from "@/config/site";
import { PrivateContactForm } from "@/features/leads/components/PrivateContactForm";
import ProjectDetailTabs from "@/features/projects/blocks/ProjectDetailTabs";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import { getProjectImageSource } from "@/features/projects/image";
import {
  getSalesStatusLabel,
  type ProjectDetail,
} from "@/features/projects/schemas";

interface ProjectDetailViewProps {
  project: ProjectDetail;
  showMockData?: boolean;
  preview?: boolean;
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
}: ProjectDetailViewProps) {
  const issues = getProjectCompletenessIssues(project);
  const features = project.features ?? [];
  const pros = project.analysis?.pros ?? [];
  const cons = project.analysis?.cons ?? [];
  const legalSourceUrl = project.legalSourceUrl
    ? safeAbsoluteHttpUrl(project.legalSourceUrl)
    : null;

  return (
    <main className="min-h-screen bg-luxury-base">
      {!preview && (
        <ProjectViewTracker projectId={project.id} projectSlug={project.slug} />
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

      <section className="relative h-[60vh] w-full bg-luxury-taupe">
        <Image
          src={getProjectImageSource(project.thumbnailUrl)}
          alt={project.name}
          fill
          sizes="100vw"
          className="object-cover grayscale-10"
          priority
        />
        <div className="absolute inset-0 bg-luxury-ink/30" />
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

        <section className="mb-16 border-y border-luxury-taupe/40 py-10" aria-labelledby="project-facts-heading">
          <h2 id="project-facts-heading" className="font-serif text-3xl text-luxury-ink">
            Dữ kiện thẩm định
          </h2>
          <dl className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            <div><dt className="text-[10px] uppercase tracking-widest text-luxury-stone">Giá / trạng thái giá</dt><dd className="mt-2 font-serif text-xl">{project.priceRange || "Chưa đủ dữ liệu"}</dd><dd className="mt-1 text-xs text-luxury-stone">Cập nhật: {formatDate(project.priceAsOf)}</dd></div>
            <div><dt className="text-[10px] uppercase tracking-widest text-luxury-stone">Pháp lý</dt><dd className="mt-2 text-sm">{project.legalStatus || "Chưa xác minh"}</dd><dd className="mt-1 text-xs text-luxury-stone">Kiểm tra: {formatDate(project.legalCheckedAt)}{legalSourceUrl ? <> · <a href={legalSourceUrl} target="_blank" rel="noreferrer" className="underline">Nguồn</a></> : null}</dd></div>
            <div><dt className="text-[10px] uppercase tracking-widest text-luxury-stone">Trạng thái bán hàng</dt><dd className="mt-2 font-serif text-xl">{getSalesStatusLabel(project.salesStatus)}</dd></div>
            <div><dt className="text-[10px] uppercase tracking-widest text-luxury-stone">Lợi suất</dt><dd className="mt-2 font-serif text-xl">{project.expectedYield || "Chưa đủ dữ liệu"}</dd><dd className="mt-1 text-xs text-luxury-stone">{project.yieldAssumptions || "Chưa có giả định được kiểm duyệt."}</dd></div>
            <div><dt className="text-[10px] uppercase tracking-widest text-luxury-stone">Phân tích / kiểm duyệt</dt><dd className="mt-2 text-sm">{project.analystName || "Chưa xác minh"}</dd><dd className="mt-1 text-xs text-luxury-stone">Reviewer: {project.reviewerName || "Chưa xác minh"}</dd></div>
            <div><dt className="text-[10px] uppercase tracking-widest text-luxury-stone">Cập nhật nội dung</dt><dd className="mt-2 text-sm">{formatDate(project.updatedAt)}</dd><dd className="mt-1 text-xs text-luxury-stone">Xuất bản: {formatDate(project.publishedAt)}</dd></div>
          </dl>
          <div className="mt-8 border-t border-luxury-taupe/30 pt-6">
            <h3 className="text-[10px] uppercase tracking-widest text-luxury-stone">Công bố quan hệ thương mại</h3>
            <p className="mt-2 max-w-3xl text-sm text-luxury-stone">
              {project.commercialDisclosure || "Chưa có công bố được kiểm duyệt."}
            </p>
          </div>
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
            {(pros.length > 0 || cons.length > 0) && (
              <section className="border border-luxury-taupe/20 bg-white/40 p-10">
                <h2 className="text-center font-serif text-3xl">Đánh giá của cố vấn</h2>
                <div className="mt-8 grid gap-10 md:grid-cols-2">
                  <div><h3 className="text-xs uppercase tracking-widest text-emerald-800">Ưu điểm</h3>{pros.map((item) => <p key={item} className="mt-3 text-sm text-luxury-stone">• {item}</p>)}</div>
                  <div><h3 className="text-xs uppercase tracking-widest text-rose-800">Lưu ý</h3>{cons.map((item) => <p key={item} className="mt-3 text-sm text-luxury-stone">• {item}</p>)}</div>
                </div>
              </section>
            )}
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-32 border border-luxury-bronze/20 bg-white/50 p-8">
              <h2 className="text-center font-serif text-2xl">Trao đổi về dự án</h2>
              {preview ? (
                <p className="mt-4 text-center text-sm text-luxury-stone">Biểu mẫu liên hệ bị tắt trong chế độ xem trước.</p>
              ) : (
                <div className="mt-6"><PrivateContactForm projectId={project.id} sourcePath={`/projects/${project.slug}`} /></div>
              )}
            </div>
          </aside>
        </div>
      </div>

      <ProjectDetailTabs blocks={project.page?.blocks} />
      <section className="border-t border-luxury-taupe/30 px-6 py-14">
        <nav className="container mx-auto flex flex-wrap gap-6 text-sm text-luxury-stone" aria-label="Nội dung liên quan">
          <Link href="/expert-insights" className="border-b border-luxury-bronze">Báo cáo thị trường Hà Nội</Link>
          <Link href="/analysis" className="border-b border-luxury-bronze">Tự kiểm tra dòng tiền</Link>
          <Link href="/methodology" className="border-b border-luxury-bronze">Phương pháp và giới hạn</Link>
          <Link href="/contact" className="border-b border-luxury-bronze">Gửi dữ liệu thẩm định</Link>
        </nav>
      </section>
    </main>
  );
}
