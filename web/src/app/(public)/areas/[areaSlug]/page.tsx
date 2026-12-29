import { cache } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { getRelatedPostsForArea } from "@/features/insights/content.server";
import { getProjects } from "@/features/projects/api.server";
import {
  AREA_EDITORIAL_PROFILES,
  buildAreaSeoDescription,
  buildAreaSeoTitle,
  findHanoiAreaByRouteSlug,
  getAreaPath,
  getSiblingAreasInGroup,
  isAreaIndexable,
  summarizeAreaMarketData,
} from "@/features/projects/area-pages";
import { isProjectComplete } from "@/features/projects/completeness";
import { AreaLandingView } from "@/features/projects/components/AreaLandingView";
import {
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 300;

interface AreaPageProps {
  params: Promise<{ areaSlug: string }>;
}

const loadAreaProjects = cache(async (areaLabel: string) =>
  getProjects({ areas: [areaLabel], page: 1, limit: 48 }),
);

export async function generateMetadata({
  params,
}: AreaPageProps): Promise<Metadata> {
  const { areaSlug } = await params;
  const resolved = findHanoiAreaByRouteSlug(areaSlug);

  if (!resolved) {
    return {
      title: "Khu vực không tồn tại",
      robots: { index: false, follow: false },
    };
  }

  if (resolved.needsRedirect) {
    return {
      title: buildAreaSeoTitle(resolved.area),
      robots: { index: false, follow: true },
    };
  }

  const response = await loadAreaProjects(resolved.area.label);
  const completeProjects = response.data.filter(
    (project) =>
      project.publicationStatus === "PUBLISHED" && isProjectComplete(project),
  );
  const market = summarizeAreaMarketData(response.data);
  const isIndexable =
    !isApiMockFallbackEnabled() && isAreaIndexable(completeProjects.length);

  return createPageMetadata({
    title: buildAreaSeoTitle(resolved.area),
    description: buildAreaSeoDescription(resolved.area, market),
    path: getAreaPath(resolved.area.key),
    noIndex: !isIndexable,
    follow: true,
  });
}

export default async function AreaPage({ params }: AreaPageProps) {
  const { areaSlug } = await params;
  const resolved = findHanoiAreaByRouteSlug(areaSlug);

  if (!resolved) {
    notFound();
  }

  if (resolved.needsRedirect) {
    permanentRedirect(getAreaPath(resolved.area.key));
  }

  const response = await loadAreaProjects(resolved.area.label);
  const completeProjects = response.data.filter(
    (project) =>
      project.publicationStatus === "PUBLISHED" && isProjectComplete(project),
  );
  const market = summarizeAreaMarketData(response.data);
  const isIndexable =
    !isApiMockFallbackEnabled() && isAreaIndexable(completeProjects.length);
  const relatedArticles = await getRelatedPostsForArea({
    areaKey: resolved.area.key,
    projectSlugs: completeProjects.map((project) => project.slug),
    limit: 4,
  }).catch(() => []);

  const areaPath = getAreaPath(resolved.area.key);
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Trang chủ", path: "/" },
    { name: "Dự án", path: "/projects" },
    { name: resolved.area.label, path: areaPath },
  ]);
  const collectionSchema =
    isIndexable && completeProjects.length > 0
      ? createCollectionPageSchema({
          name: buildAreaSeoTitle(resolved.area),
          description: buildAreaSeoDescription(resolved.area, market),
          path: areaPath,
          items: completeProjects.map((project) => ({
            name: project.name,
            path: `/projects/${project.slug}`,
            description: project.description,
          })),
        })
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      {collectionSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
        />
      )}
      <AreaLandingView
        area={resolved.area}
        profile={AREA_EDITORIAL_PROFILES[resolved.area.key]}
        market={market}
        projects={completeProjects}
        relatedArticles={relatedArticles}
        siblingAreas={getSiblingAreasInGroup(resolved.area.key)}
        isIndexable={isIndexable}
        showMockData={isPublicMockBadgeEnabled()}
      />
    </>
  );
}
