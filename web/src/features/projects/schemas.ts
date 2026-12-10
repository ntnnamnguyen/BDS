import { z } from "zod";

import {
  createDataEnvelopeSchema,
  createListEnvelopeSchema,
  isoDateTimeSchema,
  jsonObjectSchema,
  jsonValueSchema,
  type ListEnvelope,
} from "@/lib/api/schemas";

export const PROJECT_BLOCK_TYPES = [
  "HERO",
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
                name: z.string(),
                value: z.string(),
                unit: z.enum(["min", "km", "m"]),
                coordinates: geoPointSchema,
                highlight: z.boolean().optional(),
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
          image: z.string().optional(),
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
    priceList: z.array(
      z
        .object({
          unitType: z.string(),
          minPrice: z.number().nonnegative(),
          maxPrice: z.number().nonnegative().optional(),
          areaRange: z.string().optional(),
          status: z.enum(["available", "booking", "sold-out"]),
        })
        .catchall(jsonValueSchema),
    ),
  })
  .catchall(jsonValueSchema);

export const salesPolicyBlockDataSchema = z
  .object({
    heading: z.string(),
    subHeading: z.string(),
    image: z.string().optional(),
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

export const heroBlockSchema = createOpaqueBlockSchema("HERO");
export const financialLabBlockSchema = createOpaqueBlockSchema("FINANCIAL_LAB");
export const richTextBlockSchema = createOpaqueBlockSchema("RICH_TEXT");
export const relatedProjectsBlockSchema =
  createOpaqueBlockSchema("RELATED_PROJECTS");

export const projectBlockSchema = z.discriminatedUnion("type", [
  heroBlockSchema,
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

export type LocationBlockData = z.output<typeof locationBlockDataSchema>;
export type FacilitiesBlockData = z.output<typeof facilitiesBlockDataSchema>;
export type FloorPlanImage = z.output<typeof floorPlanImageSchema>;
export type FloorPlanUnit = z.output<typeof floorPlanUnitSchema>;
export type FloorPlanPlate = z.output<typeof floorPlanPlateSchema>;
export type FloorPlanTower = z.output<typeof floorPlanTowerSchema>;
export type FloorPlanZone = z.output<typeof floorPlanZoneSchema>;
export type FloorPlanBlockData = z.output<typeof floorPlanBlockDataSchema>;
export type TimelineBlockData = z.output<typeof timelineBlockDataSchema>;
export type PricingBlockData = z.output<typeof pricingBlockDataSchema>;
export type SalesPolicyBlockData = z.output<typeof salesPolicyBlockDataSchema>;
export type GalleryBlockData = z.output<typeof galleryBlockDataSchema>;

export type LocationBlock = z.output<typeof locationBlockSchema>;
export type LocationMapBlock = z.output<typeof locationMapBlockSchema>;
export type FacilitiesBlock = z.output<typeof facilitiesBlockSchema>;
export type FloorPlanBlock = z.output<typeof floorPlanBlockSchema>;
export type TimelineBlock = z.output<typeof timelineBlockSchema>;
export type PricingBlock = z.output<typeof pricingBlockSchema>;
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

export const publicationStatusSchema = z.enum(PUBLICATION_STATUSES);
export type PublicationStatus = z.output<typeof publicationStatusSchema>;

export const SALES_STATUSES = [
  "OPEN_FOR_SALE",
  "COMING_SOON",
  "HANDED_OVER",
] as const;

export const salesStatusSchema = z.enum(SALES_STATUSES);
export type SalesStatus = z.output<typeof salesStatusSchema>;

export const projectAnalysisSchema = z.object({
  pros: z.array(z.string()),
  cons: z.array(z.string()),
  investmentTarget: z.string(),
});

export type ProjectAnalysis = z.output<typeof projectAnalysisSchema>;

const nullableTextSchema = z.string().nullable();

export const projectSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  slug: z.string(),
  description: nullableTextSchema,
  thumbnailUrl: nullableTextSchema,
  publicationStatus: publicationStatusSchema,
  contentVersion: z.number().int().min(1).optional().default(1),
  // Nullable remains accepted for legacy rows and the current UI fallback.
  salesStatus: salesStatusSchema.nullable(),
  location: nullableTextSchema,
  priceRange: nullableTextSchema,
  legalStatus: nullableTextSchema,
  legalSourceUrl: nullableTextSchema.optional(),
  legalCheckedAt: isoDateTimeSchema.nullable().optional(),
  priceAsOf: isoDateTimeSchema.nullable().optional(),
  expectedYield: nullableTextSchema,
  yieldAssumptions: nullableTextSchema.optional(),
  analystName: nullableTextSchema.optional(),
  reviewerName: nullableTextSchema.optional(),
  commercialDisclosure: nullableTextSchema.optional(),
  imageRightsConfirmed: z.boolean().optional().default(false),
  features: z.array(z.string()),
  analysis: projectAnalysisSchema.nullable(),
  featured: z.boolean(),
  sortOrder: z.number().int(),
  seoTitle: nullableTextSchema,
  seoDescription: nullableTextSchema,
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
    featured: z.boolean().optional(),
    salesStatus: salesStatusSchema.optional(),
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

const SALES_STATUS_LABELS = {
  OPEN_FOR_SALE: "Đang mở bán",
  COMING_SOON: "Sắp ra mắt",
  HANDED_OVER: "Đã bàn giao",
} satisfies Record<SalesStatus, string>;

export function getSalesStatusLabel(status: SalesStatus | null): string {
  return status ? SALES_STATUS_LABELS[status] : "Đang cập nhật";
}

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
    priceRange: z.string().trim().max(160).nullable().optional(),
    priceAsOf: nullableIsoDateInputSchema,
    salesStatus: salesStatusSchema.optional(),
    legalStatus: z.string().trim().max(300).nullable().optional(),
    legalSourceUrl: nullableHttpUrlInputSchema,
    legalCheckedAt: nullableIsoDateInputSchema,
    expectedYield: z.string().trim().max(160).nullable().optional(),
    yieldAssumptions: z.string().trim().max(2_000).nullable().optional(),
    analystName: z.string().trim().max(160).nullable().optional(),
    reviewerName: z.string().trim().max(160).nullable().optional(),
    commercialDisclosure: z.string().trim().max(2_000).nullable().optional(),
    imageRightsConfirmed: z.boolean().optional(),
    analysis: projectAnalysisSchema.nullable().optional(),
    seoTitle: z.string().trim().max(160).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
    featured: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(100_000).optional(),
    features: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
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

