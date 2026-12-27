import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getProjectBySlug } from "@/features/projects/api.server";
import {
  isProjectComplete,
} from "@/features/projects/completeness";
import { ProjectDetailView } from "@/features/projects/components/ProjectDetailView";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import type { ProjectDetail } from "@/features/projects/schemas";
import { isApiError } from "@/lib/api/errors";
import {
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import {
  createBreadcrumbSchema,
  createProjectListingSchema,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";
import {
  getActiveProjectSalesPolicy,
  getPublicProjectSalesPolicyByVersionCode,
  toPublicProjectSalesPolicy,
  type ProjectSalesPolicyRecord,
} from "@/server/projects/sales-policy.service";

export const revalidate = 300;

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ tab?: string; unitId?: string; pv?: string }>;
}

async function loadProject(slug: string): Promise<ProjectDetail> {
  try {
    return await getProjectBySlug(slug);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }
}

function buildProjectMetaDescription(project: ProjectDetail): string {
  const customSeoDescription = project.seoDescription?.trim();
  if (customSeoDescription) return customSeoDescription;

  const legalProgress = formatLegalDossierProgressLabel(project.legalDossier);
  const priceSegment = project.priceRange?.trim()
    ? `Giá ${project.priceRange.trim()}`
    : null;
  const normalizedDescription = project.description?.replace(/\s+/g, " ").trim();
  const shortDescription = normalizedDescription
    ? normalizedDescription.length > 140
      ? `${normalizedDescription.slice(0, 139).trimEnd()}…`
      : normalizedDescription
    : null;

  const segments = [legalProgress, priceSegment, shortDescription].filter(
    (segment): segment is string => Boolean(segment),
  );

  if (segments.length > 0) {
    return segments.join(" · ");
  }

  return `Phân tích pháp lý, dòng tiền và rủi ro của dự án ${project.name}.`;
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const project = await getProjectBySlug(slug);
    return createPageMetadata({
      title: project.seoTitle || `Phân tích dự án ${project.name}`,
      description: buildProjectMetaDescription(project),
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

export default async function ProjectDetailPage({
  params,
  searchParams,
}: ProjectPageProps) {
  const { slug } = await params;
  const resolvedSearch = (await searchParams) ?? {};
  const project = await loadProject(slug);
  const requestedPolicyVersion =
    typeof resolvedSearch.pv === "string" && resolvedSearch.pv.trim()
      ? resolvedSearch.pv.trim()
      : null;

  let activeSalesPolicy: ProjectSalesPolicyRecord | null = null;
  let requestedSalesPolicy: ProjectSalesPolicyRecord | null = null;
  try {
    const [active, requested] = await Promise.all([
      getActiveProjectSalesPolicy(project.id),
      requestedPolicyVersion
        ? getPublicProjectSalesPolicyByVersionCode(
            project.id,
            requestedPolicyVersion,
          )
        : Promise.resolve(null),
    ]);
    activeSalesPolicy = active ? toPublicProjectSalesPolicy(active) : null;
    requestedSalesPolicy = requested;
  } catch {
    activeSalesPolicy = null;
    requestedSalesPolicy = null;
  }

  const resolvedSalesPolicy = requestedSalesPolicy ?? activeSalesPolicy;
  const activePolicyVersionCode = activeSalesPolicy?.versionCode ?? null;
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Trang chủ", path: "/" },
    { name: "Dự án", path: "/projects" },
    { name: project.name, path: `/projects/${project.slug}` },
  ]);
  const listingSchema = createProjectListingSchema({
    project,
    activeSalesPolicy,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      {!isApiMockFallbackEnabled() && isProjectComplete(project) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(listingSchema) }}
        />
      )}
      <ProjectDetailView
        project={project}
        showMockData={isPublicMockBadgeEnabled()}
        initialTabSlug={resolvedSearch.tab}
        initialUnitId={resolvedSearch.unitId}
        salesPolicy={resolvedSalesPolicy}
        activePolicyVersionCode={activePolicyVersionCode}
      />
    </>
  );
}
