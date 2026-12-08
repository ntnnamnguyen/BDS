import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { absoluteUrl, safeAbsoluteHttpUrl } from "@/config/site";
import { getProjectBySlug } from "@/features/projects/api.server";
import {
  isProjectComplete,
} from "@/features/projects/completeness";
import { ProjectDetailView } from "@/features/projects/components/ProjectDetailView";
import type { ProjectDetail } from "@/features/projects/schemas";
import { isApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { serializeJsonLd } from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

async function loadProject(slug: string): Promise<ProjectDetail> {
  try {
    return await getProjectBySlug(slug);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const project = await getProjectBySlug(slug);
    return createPageMetadata({
      title: project.seoTitle || `Phân tích dự án ${project.name}`,
      description:
        project.seoDescription ||
        project.description ||
        `Phân tích pháp lý, dòng tiền và rủi ro của dự án ${project.name}.`,
      path: `/projects/${project.slug}`,
      image: project.thumbnailUrl,
      imageAlt: `Dự án ${project.name}`,
      noIndex: isApiMockFallbackEnabled() || !isProjectComplete(project),
    });
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      return {
        title: "Dự án không tồn tại",
        robots: { index: false, follow: false },
      };
    }
    throw error;
  }
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = await loadProject(slug);
  const canonical = absoluteUrl(`/projects/${project.slug}`);
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Dự án", item: absoluteUrl("/projects") },
      { "@type": "ListItem", position: 3, name: project.name, item: canonical },
    ],
  };
  const listingSchema = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: project.name,
    description: project.description ?? undefined,
    url: canonical,
    ...(safeAbsoluteHttpUrl(project.thumbnailUrl || "")
      ? { image: safeAbsoluteHttpUrl(project.thumbnailUrl || "") }
      : {}),
    ...(project.publishedAt ? { datePosted: project.publishedAt } : {}),
    ...(project.updatedAt ? { dateModified: project.updatedAt } : {}),
    provider: { "@id": `${absoluteUrl("/")}#organization` },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      {isProjectComplete(project) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(listingSchema) }}
        />
      )}
      <ProjectDetailView
        project={project}
        showMockData={isApiMockFallbackEnabled()}
      />
    </>
  );
}
