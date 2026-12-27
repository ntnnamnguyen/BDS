import "server-only";

import { isPostIndexable } from "@/features/insights/editorial";
import { isProjectComplete } from "@/features/projects/completeness";
import { isApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import {
  MAX_LLMS_FULL_ARTICLES,
  MAX_LLMS_FULL_PROJECTS,
  type GeoArticleMarkdownInput,
  type GeoProjectMarkdownInput,
  type LlmsFullInput,
  type LlmsIndexInput,
} from "@/lib/seo/geo-markdown";
import {
  findPublishedArticleBySlug,
  findPublishedArticles,
  findPublishedIndexableArticlesWithContent,
} from "@/server/articles/articles.service";
import {
  findPublishedCompleteProjectDetails,
  findPublishedProjectBySlug,
  findPublishedSitemapProjects,
} from "@/server/projects/projects.service";
import {
  getActiveProjectSalesPolicy,
  getActiveSalesPoliciesByProjectIds,
  toPublicProjectSalesPolicy,
} from "@/server/projects/sales-policy.service";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function getLlmsIndexData(): Promise<LlmsIndexInput> {
  if (isApiMockFallbackEnabled()) {
    return { projects: [], articles: [] };
  }

  const [rawProjects, rawArticles] = await Promise.all([
    findPublishedSitemapProjects(),
    findPublishedArticles(),
  ]);

  const projects = rawProjects.filter(
    (project) =>
      project.publicationStatus === "PUBLISHED" && isProjectComplete(project),
  );
  const articles = rawArticles.filter((post) => isPostIndexable(post));

  return { projects, articles };
}

export async function getLlmsFullData(): Promise<LlmsFullInput> {
  if (isApiMockFallbackEnabled()) {
    return { projects: [], articles: [] };
  }

  const [projects, articles] = await Promise.all([
    findPublishedCompleteProjectDetails(MAX_LLMS_FULL_PROJECTS),
    findPublishedIndexableArticlesWithContent(MAX_LLMS_FULL_ARTICLES),
  ]);

  const projectIds = projects.map((project) => project.id);
  const policyMap =
    projectIds.length > 0
      ? await getActiveSalesPoliciesByProjectIds(projectIds)
      : new Map();

  return {
    projects: projects.map((project) => {
      const rawPolicy = policyMap.get(project.id);
      return {
        project,
        activeSalesPolicy:
          rawPolicy && rawPolicy.status === "ACTIVE"
            ? toPublicProjectSalesPolicy(rawPolicy)
            : null,
      };
    }),
    articles,
  };
}

export async function getGeoProjectDataBySlug(
  rawSlug: string,
): Promise<GeoProjectMarkdownInput | null> {
  const slug = rawSlug.trim();
  if (!SLUG_PATTERN.test(slug) || isApiMockFallbackEnabled()) {
    return null;
  }

  let project;
  try {
    project = await findPublishedProjectBySlug(slug);
  } catch (error) {
    if (isApiError(error) && error.status === 404) {
      return null;
    }
    throw error;
  }

  if (
    project.publicationStatus !== "PUBLISHED" ||
    !isProjectComplete(project)
  ) {
    return null;
  }

  const rawPolicy = await getActiveProjectSalesPolicy(project.id);
  const activePolicy =
    rawPolicy && rawPolicy.status === "ACTIVE"
      ? toPublicProjectSalesPolicy(rawPolicy)
      : null;

  return {
    project,
    activeSalesPolicy: activePolicy,
  };
}

export async function getGeoArticleDataBySlug(
  rawSlug: string,
): Promise<GeoArticleMarkdownInput | null> {
  const slug = rawSlug.trim();
  if (!SLUG_PATTERN.test(slug) || isApiMockFallbackEnabled()) {
    return null;
  }

  const article = await findPublishedArticleBySlug(slug);
  if (!article || !isPostIndexable(article.metadata)) {
    return null;
  }

  return {
    slug,
    metadata: article.metadata,
    content: article.content,
  };
}
