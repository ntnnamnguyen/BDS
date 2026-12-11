import Link from "next/link";
import { Suspense } from "react";
import { LuxuryButton } from "@/components/ui/luxury-button"
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { getProjects } from "@/features/projects/api.server";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import type { ProjectSummary } from "@/features/projects/schemas";
import { absoluteUrl, siteConfig } from "@/config/site";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { serializeJsonLd } from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Cố vấn đầu tư BĐS Hà Nội dựa trên dữ liệu",
  description: siteConfig.description,
  path: "/",
});

/** JSON-LD: Organization */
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
          "Kịch bản rủi ro đầu tư",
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

/** Skeleton cho project grid khi đang fetch */
function ProjectGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-5">
          <div className="aspect-[4/5] animate-pulse bg-luxury-taupe/30" />
          <div className="h-4 w-1/3 animate-pulse bg-luxury-taupe/30" />
          <div className="h-6 w-2/3 animate-pulse bg-luxury-taupe/30" />
        </div>
      ))}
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
        <MockDataBadge className="mb-8 border-amber-700/30 bg-amber-50 text-amber-800" />
      )}
      {featuredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
            {featuredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              projectId={project.id}
              title={project.name}
              location={project.location || "Hà Nội"}
              price={project.priceRange || "Liên hệ chuyên gia"}
              image={project.thumbnailUrl || "/window.svg"}
              slug={project.slug}
              salesStatus={project.salesStatus}
              expectedYield={project.expectedYield}
              legalSummaryLabel={formatLegalDossierProgressLabel(
                project.legalDossier,
              )}
            />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center font-serif text-xl text-luxury-stone">
          {projectsUnavailable
            ? "Danh mục tiêu điểm đang được kết nối lại."
            : "Các dự án tiêu điểm đang được tuyển chọn."}
        </p>
      )}
    </>
  );
}

export default async function HomePage() {
  const showMockData = isApiMockFallbackEnabled();

  return (
    <main className="min-h-screen bg-luxury-base">
      <OrganizationSchema />

      {/* 1. HERO SECTION */}
      <section className="relative flex min-h-[68vh] items-center justify-center pt-28 pb-20" aria-label="Giới thiệu">
        <div
          className="absolute inset-0 bg-luxury-taupe/20"
          aria-hidden="true"
        />

        <div className="relative container mx-auto max-w-5xl px-6 text-center">
          <p className="mb-6 font-sans text-[11px] font-medium uppercase tracking-[0.28em] text-luxury-stone">
            Pháp lý · Dòng tiền · Kịch bản rủi ro
          </p>
          <h1 className="mb-6 font-serif text-4xl leading-[1.1] text-luxury-ink sm:text-5xl md:text-7xl">
            Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu
          </h1>
          <p className="mx-auto mb-9 max-w-3xl font-sans text-base leading-relaxed text-luxury-stone md:text-lg">
            Phân tích pháp lý, dòng tiền và các kịch bản rủi ro để anh/chị
            hiểu tài sản trước khi đưa ra quyết định.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row sm:gap-6">
            <LuxuryButton asChild>
              <Link href="/projects">Xem dự án đã phân tích</Link>
            </LuxuryButton>
            <LuxuryButton asChild variant="outline">
              <Link href="/methodology">Xem phương pháp thẩm định</Link>
            </LuxuryButton>
          </div>
          <nav
            aria-label="Lối tắt nhu cầu đầu tư"
            className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-luxury-taupe/50 pt-6 font-sans text-xs text-luxury-stone"
          >
            <Link
              href="/projects"
              className="border-b border-transparent pb-0.5 transition-colors hover:border-luxury-bronze hover:text-luxury-ink"
            >
              Khám phá theo quận Hà Nội →
            </Link>
            <Link
              href="/analysis"
              className="border-b border-transparent pb-0.5 transition-colors hover:border-luxury-bronze hover:text-luxury-ink"
            >
              Mô phỏng bài toán dòng tiền →
            </Link>
            <Link
              href="/projects/compare"
              className="border-b border-transparent pb-0.5 transition-colors hover:border-luxury-bronze hover:text-luxury-ink"
            >
              So sánh dự án trực tiếp →
            </Link>
          </nav>
        </div>
      </section>

      {/* 2. INTRODUCTION */}
      <section className="py-32 bg-luxury-taupe/10" aria-label="Triết lý tư vấn">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            <SectionHeading
              title="Tư vấn dựa trên dữ liệu thực"
              subtitle="Triết lý làm việc"
            />
            <p className="font-sans text-luxury-stone leading-relaxed text-lg">
              Mỗi nhận định cần chỉ ra dữ liệu đầu vào, giả định, điểm chưa
              chắc chắn và trường hợp tài sản không phù hợp — thay vì chỉ mô
              tả tiềm năng tăng giá.
            </p>
          </div>
        </div>
      </section>

      {/* 3. METHODOLOGY */}
      <section className="border-y border-luxury-taupe/30 py-28" aria-labelledby="methodology-heading">
        <div className="container mx-auto px-6">
          <div className="mb-14 max-w-3xl">
            <p className="mb-4 font-sans text-[10px] uppercase tracking-[0.3em] text-luxury-stone">
              Khung ra quyết định
            </p>
            <h2 id="methodology-heading" className="font-serif text-4xl text-luxury-ink md:text-5xl">
              Rủi ro được trình bày trước lợi nhuận kỳ vọng
            </h2>
          </div>
          <div className="grid gap-px bg-luxury-taupe/30 md:grid-cols-3">
            {[
              ["01", "Pháp lý và nguồn", "Ghi rõ tình trạng hồ sơ, nguồn tham chiếu và thời điểm kiểm tra."],
              ["02", "Dòng tiền theo kịch bản", "Tách giả định giá, vốn vay, lãi suất, tiền thuê và chi phí sở hữu."],
              ["03", "Điểm bất lợi", "Nêu điều kiện có thể làm kết quả thay đổi và đối tượng không phù hợp."],
            ].map(([index, title, description]) => (
              <article key={index} className="bg-luxury-base p-8 md:p-10">
                <p className="mb-8 font-sans text-[10px] tracking-[0.3em] text-luxury-bronze">{index}</p>
                <h3 className="mb-4 font-serif text-2xl text-luxury-ink">{title}</h3>
                <p className="font-sans text-sm leading-relaxed text-luxury-stone">{description}</p>
              </article>
            ))}
          </div>
          <Link
            href="/methodology"
            className="mt-10 inline-block border-b border-luxury-bronze pb-1 font-sans text-[10px] uppercase tracking-widest text-luxury-ink transition-colors hover:text-luxury-bronze"
          >
            Đọc toàn bộ phương pháp
          </Link>
        </div>
      </section>

      {/* 4. PROJECT GRID */}
      <section className="py-32" aria-label="Dự án tiêu điểm">
        <div className="container mx-auto px-6">
          <SectionHeading
            title="Dự án Tiêu điểm"
            subtitle="Curated Collection"
          />
          <Suspense fallback={<ProjectGridSkeleton />}>
            <FeaturedProjects showMockData={showMockData} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
