import {
  HomeHeroSlide,
  type HomeHeroSlideItem,
} from "@/features/home/components/HomeHeroSlide";
import { HomeAudienceAndLiveIndex } from "@/features/home/components/HomeAudienceAndLiveIndex";
import { HomeBentoTools } from "@/features/home/components/HomeBentoTools";
import { HomeMapPreview } from "@/features/home/components/HomeMapPreview";
import { getProjects } from "@/features/projects/api.server";
import { CATALOG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import type { ProjectSummary } from "@/features/projects/schemas";
import { absoluteUrl, siteConfig, type ResolvedSiteContact } from "@/config/site";
import { isPublicMockBadgeEnabled } from "@/lib/env.server";
import { serializeJsonLd } from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getPublicSiteContact } from "@/server/site/contact-settings.service";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Hồ sơ pháp lý & Công cụ mua chung cư Hà Nội",
  description: siteConfig.description,
  path: "/",
});

function OrganizationSchema({ siteContact }: { siteContact: ResolvedSiteContact }) {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${absoluteUrl("/")}#organization`,
        name: siteConfig.name,
        url: absoluteUrl("/"),
        description: siteConfig.description,
        telephone: siteContact.phoneE164,
        ...(siteContact.email ? { email: siteContact.email } : {}),
        areaServed: { "@type": "City", name: siteConfig.areaServed },
        knowsAbout: [
          "Pháp lý dự án chung cư",
          "Phân tích dòng tiền và Stress-Test lãi suất mua chung cư",
          "Đối chiếu tiến độ, mặt bằng và hạ tầng khu vực chung cư Hà Nội",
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

function buildHeroSlides(projects: ProjectSummary[]): HomeHeroSlideItem[] {
  const withPhotos = projects.filter(
    (project) =>
      typeof project.thumbnailUrl === "string" &&
      project.thumbnailUrl.trim().length > 0,
  );
  const candidates = (withPhotos.length > 0 ? withPhotos : projects).slice(
    0,
    CATALOG_DISPLAY_LIMITS.homeHeroSlides,
  );

  return candidates.map((project) => ({
    id: project.id,
    name: project.name,
    slug: project.slug,
    location: project.location || "Hà Nội",
    imageUrl: project.thumbnailUrl || "/images/project-fallback.svg",
    photoTakenAt: project.photoTakenAt ?? null,
    legalLabel:
      formatLegalDossierProgressLabel(project.legalDossier) ||
      project.legalStatus ||
      null,
  }));
}

export default async function HomePage() {
  const showMockData = isPublicMockBadgeEnabled();
  const siteContact = await getPublicSiteContact();

  let showcaseCount = 5;
  let projects: ProjectSummary[] = [];

  try {
    const response = await getProjects({
      page: 1,
      limit: CATALOG_DISPLAY_LIMITS.homeShowcaseFetch,
    });
    showcaseCount = response.meta.total;
    projects = response.data;
  } catch {
    // Fallback cleanly to empty showcase when D1 is temporarily unavailable
  }

  const heroSlides = buildHeroSlides(projects);
  const recentProjects = projects.slice(
    0,
    CATALOG_DISPLAY_LIMITS.homeRecentIndex,
  );

  return (
    <main className="min-h-screen bg-tlc-canvas">
      <OrganizationSchema siteContact={siteContact} />

      {/* 1. FRAMED EDITORIAL HERO SLIDE (REAL FIELD PHOTOS) */}
      <HomeHeroSlide slides={heroSlides} showcaseCount={showcaseCount} />

      {/* 2. COMPACT MAPBOX PREVIEW (4 QUICK AREA CHIPS) */}
      <HomeMapPreview projects={projects} />

      {/* 3. BENTO 4 DECISION TOOLS */}
      <HomeBentoTools />

      {/* 4. 2 AUDIENCE TRACKS + COMPACT 3-ROW LIVE INDEX */}
      <HomeAudienceAndLiveIndex
        recentProjects={recentProjects}
        showMockData={showMockData}
      />
    </main>
  );
}
