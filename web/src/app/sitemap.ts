import type { MetadataRoute } from "next";

import { absoluteUrl, safeAbsoluteHttpUrl } from "@/config/site";
import { getAllPosts } from "@/features/insights/content.server";
import { isPostIndexable } from "@/features/insights/editorial";
import { getProjects } from "@/features/projects/api.server";
import { isProjectComplete } from "@/features/projects/completeness";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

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
    const firstPage = await getProjects({ page: 1, limit: 100 });
    const remainingPageNumbers = Array.from(
      { length: Math.max(0, Math.min(firstPage.meta.totalPages, 499) - 1) },
      (_, index) => index + 2,
    );
    const remainingPages = await Promise.all(
      remainingPageNumbers.map((page) => getProjects({ page, limit: 100 })),
    );
    const projects = [
      ...firstPage.data,
      ...remainingPages.flatMap((page) => page.data),
    ];

    return projects
      .filter(
        (project) =>
          project.publicationStatus === "PUBLISHED" &&
          isProjectComplete(project),
      )
      .map((project) => {
        const image = project.thumbnailUrl
          ? safeAbsoluteHttpUrl(project.thumbnailUrl)
          : null;
        return {
          url: absoluteUrl(`/projects/${project.slug}`),
          ...(project.updatedAt ? { lastModified: project.updatedAt } : {}),
          changeFrequency: "weekly" as const,
          priority: 0.8,
          ...(image ? { images: [image] } : {}),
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
        const image = safeAbsoluteHttpUrl(post.cover);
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
