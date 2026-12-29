import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/config/site";
import { getAllPosts } from "@/features/insights/content.server";
import { isPostIndexable } from "@/features/insights/editorial";
import { getPublishedSitemapProjects } from "@/features/projects/api.server";
import { isProjectComplete } from "@/features/projects/completeness";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { resolveSocialRasterImageUrl } from "@/lib/seo/metadata";

const staticRoutes: MetadataRoute.Sitemap = [
  { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
  {
    url: absoluteUrl("/projects"),
    changeFrequency: "weekly",
    priority: 0.9,
  },
  {
    url: absoluteUrl("/analysis"),
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    url: absoluteUrl("/methodology"),
    changeFrequency: "monthly",
    priority: 0.7,
  },
  {
    url: absoluteUrl("/about"),
    changeFrequency: "monthly",
    priority: 0.6,
  },
  {
    url: absoluteUrl("/contact"),
    changeFrequency: "monthly",
    priority: 0.5,
  },
  {
    url: absoluteUrl("/privacy"),
    changeFrequency: "yearly",
    priority: 0.3,
  },
  {
    url: absoluteUrl("/disclaimer"),
    changeFrequency: "yearly",
    priority: 0.3,
  },
];

export const revalidate = 3600;

async function getProjectEntries(): Promise<MetadataRoute.Sitemap> {
  if (isApiMockFallbackEnabled()) return [];

  try {
    const projects = await getPublishedSitemapProjects();

    return projects
      .filter(
        (project) =>
          project.publicationStatus === "PUBLISHED" &&
          isProjectComplete(project),
      )
      .map((project) => {
        const imageSet = new Set<string>();
        const images: string[] = [];
        for (const raw of [
          project.thumbnailUrl,
          ...(project.previewImages ?? []),
        ]) {
          if (images.length >= 4) break;
          const resolved = raw ? resolveSocialRasterImageUrl(raw) : null;
          if (!resolved || imageSet.has(resolved)) continue;
          imageSet.add(resolved);
          images.push(resolved);
        }
        return {
          url: absoluteUrl(`/projects/${project.slug}`),
          ...(project.updatedAt ? { lastModified: project.updatedAt } : {}),
          changeFrequency: "weekly" as const,
          priority: 0.8,
          ...(images.length > 0 ? { images } : {}),
        };
      });
  } catch {
    // Static and editorial URLs remain discoverable if the projects API is
    // temporarily unavailable. No mock project is ever added to the sitemap.
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let insightEntries: MetadataRoute.Sitemap = [];
  let hasIndexablePosts = false;
  if (!isApiMockFallbackEnabled()) {
    try {
      const allPosts = await getAllPosts();
      const indexablePosts = allPosts.filter((post) => isPostIndexable(post));
      hasIndexablePosts = indexablePosts.length > 0;
      insightEntries = indexablePosts.map((post) => {
        const image = resolveSocialRasterImageUrl(post.cover);
        return {
          url: absoluteUrl(`/expert-insights/${post.slug}`),
          lastModified: post.updated || post.date,
          changeFrequency: "monthly",
          priority: 0.7,
          ...(image ? { images: [image] } : {}),
        };
      });
    } catch {
      insightEntries = [];
    }
  }

  const insightHubEntries: MetadataRoute.Sitemap = hasIndexablePosts
    ? [
        {
          url: absoluteUrl("/expert-insights"),
          changeFrequency: "weekly",
          priority: 0.8,
        },
      ]
    : [];

  return [
    ...staticRoutes,
    ...(await getProjectEntries()),
    ...insightHubEntries,
    ...insightEntries,
  ];
}
