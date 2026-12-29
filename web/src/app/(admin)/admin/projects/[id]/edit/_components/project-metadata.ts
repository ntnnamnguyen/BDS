import { normalizeProjectAreaKeyInput } from "@/features/projects/areas";
import {
  cleanDraftFaqRowsForSubmit,
  normalizeProjectFaq,
} from "@/features/projects/faq";
import { normalizeLegalDossier } from "@/features/projects/legal-dossier";
import type {
  ProjectBlock,
  ProjectDetail,
  UpdateProjectEditorInput,
} from "@/features/projects/schemas";
import { normalizeProjectTags } from "@/features/projects/tags";
import { splitNonEmptyLines } from "@/lib/format";

import type { ProjectQualityDraft } from "./ProjectQualityEditor";

export function ensureStableBlockIds(blocks: readonly ProjectBlock[]): ProjectBlock[] {
  return blocks.map((block, index) => {
    if (block.id && block.id.trim().length > 0) return block;
    return {
      ...block,
      id: `block-${block.type.toLowerCase()}-${index + 1}`,
    };
  });
}

function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

function toIsoDate(value: string): string | null {
  return value ? `${value}T00:00:00.000Z` : null;
}

function toNullableBillion(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function createInitialQualityDraft(
  project: ProjectDetail,
): ProjectQualityDraft {
  return {
    description: project.description ?? "",
    location: project.location ?? "",
    areaKey: project.areaKey ?? "",
    productType: project.productType ?? "APARTMENT",
    priceRange: project.priceRange ?? "",
    minPriceBillion:
      project.minPriceBillion !== null && project.minPriceBillion !== undefined
        ? String(project.minPriceBillion)
        : "",
    maxPriceBillion:
      project.maxPriceBillion !== null && project.maxPriceBillion !== undefined
        ? String(project.maxPriceBillion)
        : "",
    photoTakenAt: project.photoTakenAt ?? "",
    priceAsOf: toDateInput(project.priceAsOf),
    salesStatus: project.salesStatus ?? "COMING_SOON",
    handoverTime: project.handoverTime ?? "",
    legalStatus: project.legalStatus ?? "",
    legalSourceUrl: project.legalSourceUrl ?? "",
    legalCheckedAt: toDateInput(project.legalCheckedAt),
    legalDossier: project.legalDossier
      ? normalizeLegalDossier(project.legalDossier)
      : null,
    expectedYield: project.expectedYield ?? "",
    yieldAssumptions: project.yieldAssumptions ?? "",
    analystName: project.analystName ?? "",
    reviewerName: project.reviewerName ?? "",
    pros: project.analysis?.pros.join("\n") ?? "",
    cons: project.analysis?.cons.join("\n") ?? "",
    notSuitableFor: (project.analysis?.notSuitableFor ?? []).join("\n"),
    investmentTarget: project.analysis?.investmentTarget ?? "",
    faq: normalizeProjectFaq(project.analysis?.faq),
    commercialDisclosure: project.commercialDisclosure ?? "",
    imageRightsConfirmed: project.imageRightsConfirmed,
    seoTitle: project.seoTitle ?? "",
    seoDescription: project.seoDescription ?? "",
    featured: project.featured,
    sortOrder: project.sortOrder,
    features: (project.features ?? []).join("\n"),
    tags: normalizeProjectTags(project.tags),
  };
}

export function buildProjectMetadataPayload({
  name,
  slug,
  thumbnailUrl,
  quality,
}: {
  name: string;
  slug: string;
  thumbnailUrl: string;
  quality: ProjectQualityDraft;
}): UpdateProjectEditorInput["metadata"] {
  const submittedFaq = cleanDraftFaqRowsForSubmit(quality.faq);

  return {
    name,
    slug,
    thumbnailUrl: thumbnailUrl.trim() || null,
    description: quality.description.trim() || null,
    location: quality.location.trim() || null,
    areaKey: normalizeProjectAreaKeyInput(quality.areaKey),
    productType: quality.productType,
    priceRange: quality.priceRange.trim() || null,
    minPriceBillion: toNullableBillion(quality.minPriceBillion),
    maxPriceBillion: toNullableBillion(quality.maxPriceBillion),
    photoTakenAt: quality.photoTakenAt.trim() || null,
    priceAsOf: toIsoDate(quality.priceAsOf),
    salesStatus: quality.salesStatus,
    handoverTime: quality.handoverTime.trim() || null,
    legalStatus: quality.legalStatus.trim() || null,
    legalSourceUrl: quality.legalSourceUrl.trim() || null,
    legalCheckedAt: toIsoDate(quality.legalCheckedAt),
    legalDossier: quality.legalDossier
      ? normalizeLegalDossier(quality.legalDossier)
      : null,
    expectedYield: quality.expectedYield.trim() || null,
    yieldAssumptions: quality.yieldAssumptions.trim() || null,
    analystName: quality.analystName.trim() || null,
    reviewerName: quality.reviewerName.trim() || null,
    commercialDisclosure: quality.commercialDisclosure.trim() || null,
    imageRightsConfirmed: quality.imageRightsConfirmed,
    analysis: {
      pros: splitNonEmptyLines(quality.pros),
      cons: splitNonEmptyLines(quality.cons),
      notSuitableFor: splitNonEmptyLines(quality.notSuitableFor),
      investmentTarget: quality.investmentTarget.trim(),
      ...(submittedFaq.length > 0 ? { faq: submittedFaq } : {}),
    },
    seoTitle: quality.seoTitle.trim() || null,
    seoDescription: quality.seoDescription.trim() || null,
    featured: quality.featured,
    sortOrder: quality.sortOrder,
    features: splitNonEmptyLines(quality.features),
    tags: normalizeProjectTags(quality.tags),
  };
}

export function buildCompletenessCandidate(
  project: ProjectDetail,
  identity: {
    name: string;
    slug: string;
    thumbnailUrl: string;
    publicationStatus?: ProjectDetail["publicationStatus"];
    publishedAt?: ProjectDetail["publishedAt"];
  },
  quality: ProjectQualityDraft,
): ProjectDetail {
  const metadata = buildProjectMetadataPayload({
    name: identity.name,
    slug: identity.slug,
    thumbnailUrl: identity.thumbnailUrl,
    quality,
  });

  return {
    ...project,
    ...metadata,
    ...(identity.publicationStatus !== undefined
      ? { publicationStatus: identity.publicationStatus }
      : {}),
    ...(identity.publishedAt !== undefined
      ? { publishedAt: identity.publishedAt }
      : {}),
  };
}
