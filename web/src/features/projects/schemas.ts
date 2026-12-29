import { z } from "zod";

import { POI_OPERATIONAL_STATUSES } from "@/features/pois/visuals";
import {
  createDataEnvelopeSchema,
  createListEnvelopeSchema,
  isoDateTimeSchema,
  jsonObjectSchema,
  jsonValueSchema,
  type ListEnvelope,
} from "@/lib/api/schemas";
import {
  HANOI_AREA_KEYS,
  HANOI_AREA_NAMES,
} from "@/features/projects/areas";
import {
  MAX_PROJECT_FAQ_ITEMS,
  PROJECT_FAQ_ANSWER_MAX_CHARS,
  PROJECT_FAQ_ANSWER_MIN_CHARS,
  PROJECT_FAQ_QUESTION_MAX_CHARS,
  PROJECT_FAQ_QUESTION_MIN_CHARS,
  type ProjectFaqItem,
} from "@/features/projects/faq";
import {
  PROJECT_PRODUCT_TYPES,
  SALES_STATUSES,
  formatProjectHandoverLabel,
  getProductTypeLabel,
  getSalesStatusLabel,
  type ProjectProductType,
  type SalesStatus,
} from "@/features/projects/labels";
import {
  MAX_PROJECT_TAG_LENGTH,
  PRESET_PROJECT_LIFESTYLE_TAGS,
} from "@/features/projects/tags";

export const PROJECT_BLOCK_TYPES = [
  "HERO",
  "PROJECT_OVERVIEW",
  "LOCATION",
  "LOCATION_MAP",
  "PRICING_TABLE",
  "FINANCIAL_LAB",
  "RICH_TEXT",
  "IMAGE_GALLERY",
  "FACILITIES_GRID",
  "FLOOR_PLAN",
  "TIMELINE_PROGRESS",
  "RELATED_PROJECTS",
  "SALES_POLICY",
] as const;

export const projectBlockTypeSchema = z.enum(PROJECT_BLOCK_TYPES);
export type ProjectBlockType = z.output<typeof projectBlockTypeSchema>;

const blockIdentityShape = {
  // Optional until persisted legacy blocks have stable identifiers backfilled.
  id: z.string().min(1).optional(),
};

const geoPointSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  })
  .catchall(jsonValueSchema);

export const locationBlockDataSchema = z
  .object({
    tagline: z.string(),
    heading: z.string(),
    description: z.string(),
    mapConfig: z
      .object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
        zoom: z.number().min(0).max(24),
        style: z.enum(["luxury-dark", "minimal-light", "satellite"]),
        address: z.string(),
      })
      .catchall(jsonValueSchema),
    poiGroups: z.array(
      z
        .object({
          groupName: z.string(),
          items: z.array(
            z
              .object({
                poiId: z.string().min(1).max(120).optional(),
                name: z.string(),
                value: z.string(),
                unit: z.enum(["min", "km", "m"]),
                coordinates: geoPointSchema,
                highlight: z.boolean().optional(),
                category: z.string().trim().max(80).optional(),
                status: z.enum(POI_OPERATIONAL_STATUSES).optional(),
              })
              .catchall(jsonValueSchema),
          ),
        })
        .catchall(jsonValueSchema),
    ),
    highlights: z.array(
      z
        .object({
          title: z.string(),
          content: z.string(),
        })
        .catchall(jsonValueSchema),
    ),
  })
  .catchall(jsonValueSchema);

export const facilitiesBlockDataSchema = z
  .object({
    heading: z.string(),
    subHeading: z.string(),
    layout: z.enum(["grid", "scroll", "feature"]),
    items: z.array(
      z
        .object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          image: z.string().optional(),
          iconName: z.string().optional(),
          category: z.string().optional(),
        })
        .catchall(jsonValueSchema),
    ),
  })
  .catchall(jsonValueSchema);

export const floorPlanImageSchema = z
  .object({
    src: z.string(),
    alt: z.string(),
    caption: z.string().optional(),
  })
  .catchall(jsonValueSchema);

export const floorPlanUnitSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    unitCode: z.string().optional(),
    unitType: z.string().optional(),
    floorRange: z.string().optional(),
    view: z.string().optional(),
    images: z.array(floorPlanImageSchema),
    areaNet: z.string(),
    areaGross: z.string(),
    bedroom: z.number().int().nonnegative(),
    bathroom: z.number().int().nonnegative(),
    direction: z.string(),
    highlights: z.array(z.string()),
    estimatedPrice: z.number().nonnegative().optional(),
    pricePerSqm: z.number().nonnegative().optional(),
    estimatedRentMonthly: z.number().nonnegative().optional(),
    isFeatured: z.boolean().optional(),
    featuredLabel: z.string().optional(),
    featuredReason: z.string().optional(),
  })
  .catchall(jsonValueSchema);

export const floorPlanPlateSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    floorRange: z.string().optional(),
    image: floorPlanImageSchema,
  })
  .catchall(jsonValueSchema);

export const floorPlanTowerSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    shortCode: z.string().optional(),
    summary: z.string().optional(),
    floors: z.string().optional(),
    unitsPerFloor: z.string().optional(),
    elevators: z.string().optional(),
    handoverStandard: z.string().optional(),
    floorPlates: z.array(floorPlanPlateSchema).optional(),
    plans: z.array(floorPlanUnitSchema),
  })
  .catchall(jsonValueSchema);

export const floorPlanZoneSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    zoneType: z.string().optional(),
    summary: z.string().optional(),
    masterPlanImage: floorPlanImageSchema.optional(),
    towers: z.array(floorPlanTowerSchema),
  })
  .catchall(jsonValueSchema);

export const floorPlanLegacyTabSchema = z
  .object({
    tabName: z.string(),
    plans: z.array(floorPlanUnitSchema),
  })
  .catchall(jsonValueSchema);

export const floorPlanBlockDataSchema = z
  .object({
    tagline: z.string().optional(),
    heading: z.string(),
    description: z.string(),
    masterPlanImage: floorPlanImageSchema.optional(),
    zones: z.array(floorPlanZoneSchema).optional(),
    tabs: z.array(floorPlanLegacyTabSchema).default([]),
  })
  .catchall(jsonValueSchema);

export const TIMELINE_STEP_KINDS = ["field_log", "milestone"] as const;
export type TimelineStepKind = (typeof TIMELINE_STEP_KINDS)[number];

export const timelineStepImageSchema = z
  .object({
    src: z.string(),
    alt: z.string().optional(),
    caption: z.string().optional(),
    capturedAt: z.string().optional(),
  })
  .catchall(jsonValueSchema);

export const timelineBlockDataSchema = z
  .object({
    heading: z.string(),
    subHeading: z.string(),
    currentStatus: z.string(),
    steps: z.array(
      z
        .object({
          id: z.string(),
          date: z.string(),
          title: z.string(),
          description: z.string().optional(),
          status: z.enum(["completed", "ongoing", "upcoming"]),
          kind: z.enum(TIMELINE_STEP_KINDS).optional(),
          image: z.string().optional(),
          images: z.array(timelineStepImageSchema).max(8).optional(),
        })
        .catchall(jsonValueSchema),
    ),
  })
  .catchall(jsonValueSchema);

export const pricingBlockDataSchema = z
  .object({
    heading: z.string(),
    subHeading: z.string(),
    image: z.string().optional(),
    vatNote: z.string().optional(),
    optimizationGuide: z.array(z.string()).optional(),
    priceList: z.array(
      z
        .object({
          unitType: z.string(),
          minPrice: z.number().nonnegative(),
          maxPrice: z.number().nonnegative().optional(),
          areaRange: z.string().optional(),
          pricePerSqmRange: z.string().optional(),
          optimizationNote: z.string().optional(),
          status: z.enum(["available", "booking", "sold-out"]),
        })
        .catchall(jsonValueSchema),
    ),
  })
  .catchall(jsonValueSchema);

export const projectImageFitSchema = z.enum(["cover", "contain"]);
export type ProjectImageFit = z.output<typeof projectImageFitSchema>;

export const salesPolicyBlockDataSchema = z
  .object({
    heading: z.string(),
    subHeading: z.string(),
    image: z.string().optional(),
    imageFit: projectImageFitSchema.optional(),
    policies: z.array(
      z
        .object({
          title: z.string(),
          description: z.string(),
          iconName: z.string(),
        })
        .catchall(jsonValueSchema),
    ),
    policyFileUrl: z.string().optional(),
  })
  .catchall(jsonValueSchema);

export const GALLERY_IMAGE_SOURCE_TYPES = ["actual", "render"] as const;
export type GalleryImageSourceType =
  (typeof GALLERY_IMAGE_SOURCE_TYPES)[number];

export const galleryBlockDataSchema = z
  .object({
    heading: z.string().optional(),
    subHeading: z.string().optional(),
    layout: z.enum(["grid", "carousel", "masonry", "fullscreen-slider"]),
    aspectRatio: z.enum(["square", "video", "portrait"]),
    images: z.array(
      z
        .object({
          id: z.string(),
          url: z.string(),
          alt: z.string(),
          caption: z.string().optional(),
          category: z.string().optional(),
          sourceType: z.enum(GALLERY_IMAGE_SOURCE_TYPES).optional(),
          capturedAt: z.string().optional(),
        })
        .catchall(jsonValueSchema),
    ),
  })
  .catchall(jsonValueSchema);

export const locationBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("LOCATION"),
    data: locationBlockDataSchema,
  })
  .catchall(jsonValueSchema);

/** Legacy discriminator accepted while existing page JSON is migrated. */
export const locationMapBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("LOCATION_MAP"),
    data: locationBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const facilitiesBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("FACILITIES_GRID"),
    data: facilitiesBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const floorPlanBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("FLOOR_PLAN"),
    data: floorPlanBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const timelineBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("TIMELINE_PROGRESS"),
    data: timelineBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const pricingBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("PRICING_TABLE"),
    data: pricingBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const salesPolicyBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("SALES_POLICY"),
    data: salesPolicyBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const galleryBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("IMAGE_GALLERY"),
    data: galleryBlockDataSchema,
  })
  .catchall(jsonValueSchema);

function createOpaqueBlockSchema<TType extends string>(type: TType) {
  return z
    .object({
      ...blockIdentityShape,
      type: z.literal(type),
      // These persisted block kinds do not have a render contract yet.
      data: jsonObjectSchema,
    })
    .catchall(jsonValueSchema);
}

export const projectOverviewFactItemSchema = z
  .object({
    label: z.string().trim().min(1).max(120),
    value: z.string().trim().min(1).max(240),
    note: z.string().trim().max(240).optional(),
  })
  .catchall(jsonValueSchema);

export const projectOverviewBlockDataSchema = z
  .object({
    tagline: z.string().optional(),
    heading: z.string().default("Tổng quan quy hoạch & định vị dự án"),
    leadParagraph: z.string().default(""),
    content: z.string().default(""),
    image: z.string().optional(),
    imageFit: projectImageFitSchema.optional(),
    imageAlt: z.string().optional(),
    keyFacts: z.array(projectOverviewFactItemSchema).default([]),
    highlights: z.array(z.string()).default([]),
  })
  .catchall(jsonValueSchema);

export const projectOverviewBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("PROJECT_OVERVIEW"),
    data: projectOverviewBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const financialLabInstallmentSchema = z
  .object({
    label: z.string().trim().min(1).max(160),
    monthOffset: z.number().int().min(0).max(120),
    percent: z.number().min(0).max(100),
    timingLabel: z.string().trim().max(120).optional(),
  })
  .catchall(jsonValueSchema);

export const financialLabPaymentOptionsSchema = z
  .object({
    earlyDiscountPercent: z.number().min(0).max(50).default(10),
    gracePeriodMonths: z.number().int().min(0).max(120).default(24),
    maxLtvPercent: z.number().min(0).max(100).default(70),
    promoInterestRate: z.number().min(0).max(30).default(0),
    floatingInterestRate: z.number().min(0).max(30).default(10.5),
    loanTermYears: z.number().int().min(1).max(40).default(20),
    installmentMilestones: z.array(financialLabInstallmentSchema).optional(),
  })
  .catchall(jsonValueSchema);

export const financialLabBlockDataSchema = z
  .object({
    tagline: z.string().optional(),
    heading: z.string().default("Bài toán dòng tiền & Stress-test sau ân hạn"),
    description: z
      .string()
      .default(
        "Mô phỏng 3 phương án thanh toán và áp lực nghĩa vụ trả nợ sau khi hết thời gian hỗ trợ lãi suất 0%.",
      ),
    defaultPropertyPrice: z.number().nonnegative().default(6_500_000_000),
    defaultMonthlyRent: z.number().nonnegative().default(24_000_000),
    paymentOptions: financialLabPaymentOptionsSchema.default({
      earlyDiscountPercent: 10,
      gracePeriodMonths: 24,
      maxLtvPercent: 70,
      promoInterestRate: 0,
      floatingInterestRate: 10.5,
      loanTermYears: 20,
    }),
    riskNotes: z.array(z.string()).optional(),
  })
  .catchall(jsonValueSchema);

export const financialLabBlockSchema = z
  .object({
    ...blockIdentityShape,
    type: z.literal("FINANCIAL_LAB"),
    data: financialLabBlockDataSchema,
  })
  .catchall(jsonValueSchema);

export const heroBlockSchema = createOpaqueBlockSchema("HERO");
export const richTextBlockSchema = createOpaqueBlockSchema("RICH_TEXT");
export const relatedProjectsBlockSchema =
  createOpaqueBlockSchema("RELATED_PROJECTS");

export const projectBlockSchema = z.discriminatedUnion("type", [
  heroBlockSchema,
  projectOverviewBlockSchema,
  locationBlockSchema,
  locationMapBlockSchema,
  pricingBlockSchema,
  financialLabBlockSchema,
  richTextBlockSchema,
  galleryBlockSchema,
  facilitiesBlockSchema,
  floorPlanBlockSchema,
  timelineBlockSchema,
  relatedProjectsBlockSchema,
  salesPolicyBlockSchema,
]);

export const projectBlocksSchema = z.array(projectBlockSchema).max(100);

export const projectPageContentSchema = z.object({
  blocks: projectBlocksSchema,
  version: z.number().int().min(1),
});

export const projectPagePayloadSchema = z
  .union([
    projectPageContentSchema,
    createDataEnvelopeSchema(projectPageContentSchema),
  ])
  .transform((payload) => ("data" in payload ? payload.data : payload));

export type ProjectOverviewFactItem = z.output<
  typeof projectOverviewFactItemSchema
>;
export type ProjectOverviewBlockData = z.output<
  typeof projectOverviewBlockDataSchema
>;
export type LocationBlockData = z.output<typeof locationBlockDataSchema>;
export type FacilitiesBlockData = z.output<typeof facilitiesBlockDataSchema>;
export type FloorPlanImage = z.output<typeof floorPlanImageSchema>;
export type FloorPlanUnit = z.output<typeof floorPlanUnitSchema>;
export type FloorPlanPlate = z.output<typeof floorPlanPlateSchema>;
export type FloorPlanTower = z.output<typeof floorPlanTowerSchema>;
export type FloorPlanZone = z.output<typeof floorPlanZoneSchema>;
export type FloorPlanBlockData = z.output<typeof floorPlanBlockDataSchema>;
export type TimelineStepImage = z.output<typeof timelineStepImageSchema>;
export type TimelineBlockData = z.output<typeof timelineBlockDataSchema>;
export type PricingBlockData = z.output<typeof pricingBlockDataSchema>;
export type FinancialLabInstallment = z.output<
  typeof financialLabInstallmentSchema
>;
export type FinancialLabPaymentOptions = z.output<
  typeof financialLabPaymentOptionsSchema
>;
export type FinancialLabBlockData = z.output<typeof financialLabBlockDataSchema>;
export type SalesPolicyBlockData = z.output<typeof salesPolicyBlockDataSchema>;
export type GalleryBlockData = z.output<typeof galleryBlockDataSchema>;

export type ProjectOverviewBlock = z.output<typeof projectOverviewBlockSchema>;
export type LocationBlock = z.output<typeof locationBlockSchema>;
export type LocationMapBlock = z.output<typeof locationMapBlockSchema>;
export type FacilitiesBlock = z.output<typeof facilitiesBlockSchema>;
export type FloorPlanBlock = z.output<typeof floorPlanBlockSchema>;
export type TimelineBlock = z.output<typeof timelineBlockSchema>;
export type PricingBlock = z.output<typeof pricingBlockSchema>;
export type FinancialLabBlock = z.output<typeof financialLabBlockSchema>;
export type SalesPolicyBlock = z.output<typeof salesPolicyBlockSchema>;
export type PolicyBlock = SalesPolicyBlock;
export type GalleryBlock = z.output<typeof galleryBlockSchema>;
export type ProjectBlock = z.output<typeof projectBlockSchema>;
export type ProjectBlockData = ProjectBlock["data"];
export type ProjectBlockOfType<TType extends ProjectBlockType> = Extract<
  ProjectBlock,
  { type: TType }
>;
export type ProjectBlockDataOfType<TType extends ProjectBlockType> =
  ProjectBlockOfType<TType>["data"];
export type ProjectPageContent = z.output<typeof projectPageContentSchema>;

export function parseProjectBlock(input: unknown): ProjectBlock {
  return projectBlockSchema.parse(input);
}

export function safeParseProjectBlock(input: unknown) {
  return projectBlockSchema.safeParse(input);
}

export function isProjectBlock(input: unknown): input is ProjectBlock {
  return projectBlockSchema.safeParse(input).success;
}

export function parseProjectBlocks(input: unknown): ProjectBlock[] {
  return projectBlocksSchema.parse(input);
}

export function safeParseProjectBlocks(input: unknown) {
  return projectBlocksSchema.safeParse(input);
}

export function parseProjectPageContent(input: unknown): ProjectPageContent {
  return projectPageContentSchema.parse(input);
}

export function safeParseProjectPageContent(input: unknown) {
  return projectPageContentSchema.safeParse(input);
}

export const PUBLICATION_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
] as const;

export {
  PROJECT_PRODUCT_TYPES,
  SALES_STATUSES,
  type ProjectProductType,
  type SalesStatus,
};

export const publicationStatusSchema = z.enum(PUBLICATION_STATUSES);
export type PublicationStatus = z.output<typeof publicationStatusSchema>;

export const projectProductTypeSchema = z.enum(PROJECT_PRODUCT_TYPES);

export const projectAreaKeySchema = z.enum(HANOI_AREA_KEYS);
export type ProjectAreaKey = z.output<typeof projectAreaKeySchema>;

export const PROJECT_BUDGET_BUCKETS = [
  "under_3",
  "3_5",
  "under_5",
  "5_10",
  "10_15",
  "under_15",
  "15_30",
  "30_50",
  "over_50",
] as const;
export const projectBudgetBucketSchema = z.enum(PROJECT_BUDGET_BUCKETS);
export type ProjectBudgetBucket = z.output<typeof projectBudgetBucketSchema>;

export const salesStatusSchema = z.enum(SALES_STATUSES);

export const LEGAL_MILESTONE_KEYS = [
  "INVESTMENT_POLICY",
  "MASTER_PLAN_1_500",
  "LAND_ALLOCATION_TAX",
  "CONSTRUCTION_PERMIT",
  "FUTURE_HOME_ELIGIBILITY",
  "HANDOVER_AND_TITLE",
] as const;

export const legalMilestoneKeySchema = z.enum(LEGAL_MILESTONE_KEYS);
export type LegalMilestoneKey = z.output<typeof legalMilestoneKeySchema>;

export const LEGAL_MILESTONE_STATUSES = [
  "VERIFIED",
  "PENDING",
  "UNAVAILABLE",
  "NOT_APPLICABLE",
] as const;

export const legalMilestoneStatusSchema = z.enum(LEGAL_MILESTONE_STATUSES);
export type LegalMilestoneStatus = z.output<typeof legalMilestoneStatusSchema>;

export function isHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidLegalDocumentUrl(
  value: string | null | undefined,
): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/api/media/")) return trimmed.length > "/api/media/".length;
  return isHttpUrl(trimmed);
}

/** Allows only HTTP(S) URLs or root-relative paths (rejecting `//` protocol-relative URLs). */
export function resolveSafeDocumentHref(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  return isHttpUrl(trimmed) ? trimmed : null;
}

export const legalMilestoneSchema = z.object({
  key: legalMilestoneKeySchema,
  label: z.string().trim().min(1).max(240),
  status: legalMilestoneStatusSchema.default("UNAVAILABLE"),
  documentNumber: z.string().trim().max(160).optional(),
  issuedAt: z.string().trim().max(64).optional(),
  sourceUrl: z.string().trim().max(2_000).optional(),
  note: z.string().trim().max(1_000).optional(),
});

export type LegalMilestone = z.output<typeof legalMilestoneSchema>;

export const legalDossierSchema = z.object({
  milestones: z.array(legalMilestoneSchema).max(6),
  summaryNote: z.string().trim().max(1_000).optional(),
});

export type LegalDossier = z.output<typeof legalDossierSchema>;

export function hasLegalMilestoneEvidence(milestone: LegalMilestone): boolean {
  const hasDocNumber =
    typeof milestone.documentNumber === "string" &&
    milestone.documentNumber.trim().length >= 2;
  return hasDocNumber || isValidLegalDocumentUrl(milestone.sourceUrl);
}

const legalMilestoneInputSchema = legalMilestoneSchema.superRefine(
  (milestone, ctx) => {
    if (
      milestone.sourceUrl &&
      milestone.sourceUrl.trim().length > 0 &&
      !isValidLegalDocumentUrl(milestone.sourceUrl)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceUrl"],
        message: "URL tài liệu pháp lý phải là HTTP(S) hoặc đường dẫn R2 /api/media/...",
      });
    }
    if (
      milestone.status === "VERIFIED" &&
      !hasLegalMilestoneEvidence(milestone)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["documentNumber"],
        message: `Mốc "${milestone.label}" ở trạng thái Đã xác minh bắt buộc phải có số hiệu văn bản hoặc tài liệu nguồn hợp lệ.`,
      });
    }
  },
);

export const legalDossierInputSchema = z.object({
  milestones: z.array(legalMilestoneInputSchema).max(6),
  summaryNote: z.string().trim().max(1_000).optional(),
});

export type { ProjectFaqItem };

export const projectFaqItemSchema = z.object({
  question: z.string().trim().min(1).max(PROJECT_FAQ_QUESTION_MAX_CHARS),
  answer: z.string().trim().min(1).max(PROJECT_FAQ_ANSWER_MAX_CHARS),
});

export const projectFaqItemInputSchema = z.object({
  question: z
    .string()
    .trim()
    .min(
      PROJECT_FAQ_QUESTION_MIN_CHARS,
      `Câu hỏi cần ít nhất ${PROJECT_FAQ_QUESTION_MIN_CHARS} ký tự.`,
    )
    .max(
      PROJECT_FAQ_QUESTION_MAX_CHARS,
      `Câu hỏi tối đa ${PROJECT_FAQ_QUESTION_MAX_CHARS} ký tự.`,
    ),
  answer: z
    .string()
    .trim()
    .min(
      PROJECT_FAQ_ANSWER_MIN_CHARS,
      `Câu trả lời cần ít nhất ${PROJECT_FAQ_ANSWER_MIN_CHARS} ký tự.`,
    )
    .max(
      PROJECT_FAQ_ANSWER_MAX_CHARS,
      `Câu trả lời tối đa ${PROJECT_FAQ_ANSWER_MAX_CHARS} ký tự.`,
    ),
});

export const projectAnalysisSchema = z.object({
  pros: z.array(z.string()),
  cons: z.array(z.string()),
  investmentTarget: z.string(),
  notSuitableFor: z.array(z.string()).default([]),
  faq: z.array(projectFaqItemSchema).max(MAX_PROJECT_FAQ_ITEMS).optional(),
});

export const projectAnalysisInputSchema = projectAnalysisSchema.extend({
  faq: z
    .array(projectFaqItemInputSchema)
    .max(
      MAX_PROJECT_FAQ_ITEMS,
      `Tối đa ${MAX_PROJECT_FAQ_ITEMS} câu hỏi cho mỗi dự án.`,
    )
    .optional(),
});

export type ProjectAnalysis = z.output<typeof projectAnalysisSchema>;

const nullableTextSchema = z.string().nullable();

export const projectCoordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: nullableTextSchema.optional(),
  approximate: z.boolean().optional(),
});

export type ProjectCoordinates = z.output<typeof projectCoordinatesSchema>;

export const projectSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  slug: z.string(),
  description: nullableTextSchema,
  thumbnailUrl: nullableTextSchema,
  previewImages: z.array(z.string()).optional(),
  publicationStatus: publicationStatusSchema,
  contentVersion: z.number().int().min(1).optional().default(1),
  productType: projectProductTypeSchema.optional().default("APARTMENT"),
  // Nullable remains accepted for legacy rows and the current UI fallback.
  salesStatus: salesStatusSchema.nullable(),
  handoverTime: nullableTextSchema.optional(),
  location: nullableTextSchema,
  areaKey: projectAreaKeySchema.nullable().optional(),
  priceRange: nullableTextSchema,
  minPriceBillion: z.number().nonnegative().nullable().optional().default(null),
  maxPriceBillion: z.number().nonnegative().nullable().optional().default(null),
  photoTakenAt: nullableTextSchema.optional().default(null),
  legalStatus: nullableTextSchema,
  legalSourceUrl: nullableTextSchema.optional(),
  legalCheckedAt: isoDateTimeSchema.nullable().optional(),
  legalDossier: legalDossierSchema.nullable().optional().default(null),
  priceAsOf: isoDateTimeSchema.nullable().optional(),
  expectedYield: nullableTextSchema,
  yieldAssumptions: nullableTextSchema.optional(),
  analystName: nullableTextSchema.optional(),
  reviewerName: nullableTextSchema.optional(),
  commercialDisclosure: nullableTextSchema.optional(),
  imageRightsConfirmed: z.boolean().optional().default(false),
  features: z.array(z.string()),
  tags: z.array(z.string()).optional().default([]),
  analysis: projectAnalysisSchema.nullable(),
  featured: z.boolean(),
  sortOrder: z.number().int(),
  seoTitle: nullableTextSchema,
  seoDescription: nullableTextSchema,
  coordinates: projectCoordinatesSchema.nullable().optional(),
  publishedAt: isoDateTimeSchema.nullable().optional(),
  // Development mock projects predate this response field.
  updatedAt: isoDateTimeSchema.optional(),
});

export type ProjectSummary = z.output<typeof projectSummarySchema>;

export const projectDetailSchema = projectSummarySchema.extend({
  page: projectPageContentSchema.nullable(),
  createdAt: isoDateTimeSchema.optional(),
});

export type ProjectDetail = z.output<typeof projectDetailSchema>;

/**
 * Response contract: normalizes direct ProjectDetail or `{ data: project }` envelopes.
 */
export const projectDetailPayloadSchema = z
  .union([
    projectDetailSchema,
    createDataEnvelopeSchema(projectDetailSchema),
  ])
  .transform((payload) => ("data" in payload ? payload.data : payload));

export const projectListResponseSchema =
  createListEnvelopeSchema(projectSummarySchema);

export type ProjectListResponse = ListEnvelope<ProjectSummary>;

export const projectListQuerySchema = z
  .object({
    page: z.number().int().min(1).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    search: z.string().optional(),
    area: z.string().trim().min(1).max(80).optional(),
    areas: z
      .array(z.string().trim().min(1).max(80))
      .max(HANOI_AREA_NAMES.length)
      .optional(),
    featured: z.boolean().optional(),
    salesStatus: salesStatusSchema.optional(),
    productType: projectProductTypeSchema.optional(),
    budget: projectBudgetBucketSchema.optional(),
    minLegalMilestones: z.number().int().min(1).max(6).optional(),
    tag: z.string().trim().min(1).max(MAX_PROJECT_TAG_LENGTH).optional(),
    tags: z
      .array(z.string().trim().min(1).max(MAX_PROJECT_TAG_LENGTH))
      .max(PRESET_PROJECT_LIFESTYLE_TAGS.length)
      .optional(),
  })
  .strict();

export type ProjectListQuery = z.output<typeof projectListQuerySchema>;

export const COMPLETENESS_FILTERS = ["complete", "incomplete"] as const;
export const completenessFilterSchema = z.enum(COMPLETENESS_FILTERS);
export type CompletenessFilter = z.output<typeof completenessFilterSchema>;

export const adminProjectListQuerySchema = projectListQuerySchema
  .extend({
    publicationStatus: publicationStatusSchema.optional(),
    completeness: completenessFilterSchema.optional(),
  })
  .strict();

export type AdminProjectListQuery = z.output<typeof adminProjectListQuerySchema>;

export const createProjectInputSchema = z
  .object({
    name: z.string().trim().min(2).max(160),
  })
  .strict();

export type CreateProjectInput = z.output<typeof createProjectInputSchema>;

export {
  formatProjectHandoverLabel,
  getProductTypeLabel,
  getSalesStatusLabel,
};

export function parseProjectSummary(input: unknown): ProjectSummary {
  return projectSummarySchema.parse(input);
}

export function safeParseProjectSummary(input: unknown) {
  return projectSummarySchema.safeParse(input);
}

export function parseProjectDetail(input: unknown): ProjectDetail {
  return projectDetailSchema.parse(input);
}

export function safeParseProjectDetail(input: unknown) {
  return projectDetailSchema.safeParse(input);
}

export function parseProjectDetailPayload(input: unknown): ProjectDetail {
  return projectDetailPayloadSchema.parse(input);
}

export function safeParseProjectDetailPayload(input: unknown) {
  return projectDetailPayloadSchema.safeParse(input);
}

export function parseProjectListResponse(input: unknown): ProjectListResponse {
  return projectListResponseSchema.parse(input);
}

export function safeParseProjectListResponse(input: unknown) {
  return projectListResponseSchema.safeParse(input);
}

export function parseProjectListQuery(input: unknown): ProjectListQuery {
  return projectListQuerySchema.parse(input);
}

export function parseAdminProjectListQuery(
  input: unknown,
): AdminProjectListQuery {
  return adminProjectListQuerySchema.parse(input);
}

export function parseCreateProjectInput(input: unknown): CreateProjectInput {
  return createProjectInputSchema.parse(input);
}

export const updateProjectPageInputSchema = z
  .object({
    blocks: projectBlocksSchema,
    expectedVersion: z.number().int().min(1),
  })
  .strict();

export type UpdateProjectPageInput = z.output<
  typeof updateProjectPageInputSchema
>;

export function parseUpdateProjectPageInput(
  input: unknown,
): UpdateProjectPageInput {
  return updateProjectPageInputSchema.parse(input);
}

const emptyStringToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

const nullableHttpUrlInputSchema = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .url()
    .refine((value) => /^https?:\/\//.test(value), "Chỉ chấp nhận URL HTTP(S).")
    .nullable()
    .optional(),
);

const nullableIsoDateInputSchema = z.preprocess(
  emptyStringToNull,
  isoDateTimeSchema.nullable().optional(),
);

export const updateProjectMetadataInputSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    slug: z
      .string()
      .trim()
      .max(180)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    thumbnailUrl: z.string().trim().max(2_000).nullable().optional(),
    description: z.string().trim().max(5_000).nullable().optional(),
    location: z.string().trim().max(300).nullable().optional(),
    areaKey: z.preprocess(
      emptyStringToNull,
      projectAreaKeySchema.nullable().optional(),
    ),
    productType: projectProductTypeSchema.optional(),
    priceRange: z.string().trim().max(160).nullable().optional(),
    minPriceBillion: z.preprocess(
      emptyStringToNull,
      z.coerce.number().nonnegative().max(10_000).nullable().optional(),
    ),
    maxPriceBillion: z.preprocess(
      emptyStringToNull,
      z.coerce.number().nonnegative().max(10_000).nullable().optional(),
    ),
    photoTakenAt: z.string().trim().max(40).nullable().optional(),
    priceAsOf: nullableIsoDateInputSchema,
    salesStatus: salesStatusSchema.optional(),
    handoverTime: z.string().trim().max(40).nullable().optional(),
    legalStatus: z.string().trim().max(300).nullable().optional(),
    legalSourceUrl: nullableHttpUrlInputSchema,
    legalCheckedAt: nullableIsoDateInputSchema,
    legalDossier: legalDossierInputSchema.nullable().optional(),
    expectedYield: z.string().trim().max(160).nullable().optional(),
    yieldAssumptions: z.string().trim().max(2_000).nullable().optional(),
    analystName: z.string().trim().max(160).nullable().optional(),
    reviewerName: z.string().trim().max(160).nullable().optional(),
    commercialDisclosure: z.string().trim().max(2_000).nullable().optional(),
    imageRightsConfirmed: z.boolean().optional(),
    analysis: projectAnalysisInputSchema.nullable().optional(),
    seoTitle: z.string().trim().max(160).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
    featured: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(100_000).optional(),
    features: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
    tags: z.array(z.string().trim().min(1).max(48)).max(6).optional(),
  })
  .strict();

export type UpdateProjectMetadataInput = z.output<
  typeof updateProjectMetadataInputSchema
>;

export function parseUpdateProjectMetadataInput(
  input: unknown,
): UpdateProjectMetadataInput {
  return updateProjectMetadataInputSchema.parse(input);
}

export const PROJECT_PUBLICATION_ACTIONS = [
  "NONE",
  "PUBLISH",
  "ARCHIVE",
  "RESTORE_DRAFT",
] as const;

export const projectPublicationActionSchema = z.enum(
  PROJECT_PUBLICATION_ACTIONS,
);
export type ProjectPublicationAction = z.output<
  typeof projectPublicationActionSchema
>;

export const updateProjectEditorInputSchema = z
  .object({
    expectedProjectVersion: z.number().int().min(1),
    expectedPageVersion: z.number().int().min(1),
    blocks: projectBlocksSchema,
    metadata: updateProjectMetadataInputSchema.optional(),
    requestedPublicationAction: projectPublicationActionSchema,
  })
  .strict();

export type UpdateProjectEditorInput = z.output<
  typeof updateProjectEditorInputSchema
>;

export function parseUpdateProjectEditorInput(
  input: unknown,
): UpdateProjectEditorInput {
  return updateProjectEditorInputSchema.parse(input);
}

