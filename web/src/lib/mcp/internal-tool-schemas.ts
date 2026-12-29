import { z } from "zod";

import { ARTICLE_CATEGORIES } from "@/features/insights/schemas";
import {
  MEDIA_AI_STATUSES,
  MEDIA_ASSET_KINDS,
  MEDIA_ENTITY_TYPES,
  MEDIA_FOLDERS,
} from "@/features/media/schemas";

export const MCP_AI_WRITABLE_MEDIA_STATUSES = [
  "PENDING",
  "ANALYZED",
  "SKIPPED",
] as const;
import { POI_CATEGORIES } from "@/features/pois/schemas";
import { POI_OPERATIONAL_STATUSES } from "@/features/pois/visuals";
import { HANOI_AREA_KEYS } from "@/features/projects/areas";
import {
  MAX_PROJECT_FAQ_ITEMS,
  PROJECT_FAQ_ANSWER_MAX_CHARS,
  PROJECT_FAQ_ANSWER_MIN_CHARS,
  PROJECT_FAQ_QUESTION_MAX_CHARS,
  PROJECT_FAQ_QUESTION_MIN_CHARS,
} from "@/features/projects/faq";
import {
  PROJECT_PRODUCT_TYPES,
  SALES_STATUSES,
} from "@/features/projects/labels";
import type { McpToolAnnotations } from "@/lib/mcp/protocol";

export const MCP_CREATABLE_BLOCK_TYPES = [
  "PROJECT_OVERVIEW",
  "LOCATION",
  "IMAGE_GALLERY",
  "PRICING_TABLE",
  "FACILITIES_GRID",
  "FLOOR_PLAN",
  "TIMELINE_PROGRESS",
  "FINANCIAL_LAB",
  "SALES_POLICY",
] as const;

export type McpCreatableBlockType =
  (typeof MCP_CREATABLE_BLOCK_TYPES)[number];

const READ_ONLY_ANNOTATIONS: McpToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const WRITE_DRAFT_ANNOTATIONS: McpToolAnnotations = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};

const WRITE_UPDATE_ANNOTATIONS: McpToolAnnotations = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

export const mcpBlockWireSchema = z.object({
  id: z.string().trim().min(1).max(120).optional(),
  type: z.enum(MCP_CREATABLE_BLOCK_TYPES),
  data: z.record(z.string(), z.unknown()),
});

export const mcpProjectMetadataWireSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().max(180).optional(),
  thumbnailUrl: z.string().trim().max(2000).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  location: z.string().trim().max(300).nullable().optional(),
  areaKey: z.enum(HANOI_AREA_KEYS).nullable().optional(),
  productType: z.enum(PROJECT_PRODUCT_TYPES).optional(),
  priceRange: z.string().trim().max(160).nullable().optional(),
  minPriceBillion: z.number().nonnegative().nullable().optional(),
  maxPriceBillion: z.number().nonnegative().nullable().optional(),
  photoTakenAt: z.string().trim().max(40).nullable().optional(),
  priceAsOf: z.string().trim().max(64).nullable().optional(),
  salesStatus: z.enum(SALES_STATUSES).optional(),
  handoverTime: z.string().trim().max(40).nullable().optional(),
  legalStatus: z.string().trim().max(300).nullable().optional(),
  legalSourceUrl: z.string().trim().max(2000).nullable().optional(),
  legalCheckedAt: z.string().trim().max(64).nullable().optional(),
  legalDossier: z
    .record(z.string(), z.unknown())
    .nullable()
    .optional()
    .describe("See hosochungcu://specs/project-completeness"),
  expectedYield: z.string().trim().max(160).nullable().optional(),
  yieldAssumptions: z.string().trim().max(2000).nullable().optional(),
  analystName: z.string().trim().max(160).nullable().optional(),
  reviewerName: z.string().trim().max(160).nullable().optional(),
  commercialDisclosure: z.string().trim().max(2000).nullable().optional(),
  imageRightsConfirmed: z.boolean().optional(),
  analysis: z
    .object({
      pros: z.array(z.string()),
      cons: z.array(z.string()),
      investmentTarget: z.string(),
      notSuitableFor: z.array(z.string()).optional(),
      faq: z
        .array(
          z.object({
            question: z
              .string()
              .trim()
              .min(PROJECT_FAQ_QUESTION_MIN_CHARS)
              .max(PROJECT_FAQ_QUESTION_MAX_CHARS),
            answer: z
              .string()
              .trim()
              .min(PROJECT_FAQ_ANSWER_MIN_CHARS)
              .max(PROJECT_FAQ_ANSWER_MAX_CHARS),
          }),
        )
        .max(MAX_PROJECT_FAQ_ITEMS)
        .optional(),
    })
    .nullable()
    .optional(),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
  featured: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
  features: z.array(z.string()).max(30).optional(),
  tags: z.array(z.string()).max(6).optional(),
});

// 1. list_projects
export const listProjectsInputSchema = z.object({
  publicationStatus: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  completeness: z.enum(["complete", "incomplete"]).optional(),
  search: z.string().trim().max(160).optional(),
  area: z.string().trim().max(120).optional(),
  productType: z.enum(PROJECT_PRODUCT_TYPES).optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(50).default(20),
});

// 2. get_project_dossier
export const getProjectDossierInputSchema = z.object({
  projectId: z.string().trim().min(1),
});

// 3. check_project_completeness
export const checkProjectCompletenessInputSchema = z
  .object({
    projectId: z.string().trim().min(1).optional(),
    candidate: z
      .record(z.string(), z.unknown())
      .optional()
      .describe("Partial project summary; see project-completeness spec"),
  })
  .refine((v) => Boolean(v.projectId || v.candidate), {
    message: "Provide either projectId or candidate.",
  });

// 4. create_project_draft
export const createProjectDraftInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
});

// 5. update_project_draft
export const updateProjectDraftInputSchema = z.object({
  projectId: z.string().trim().min(1),
  expectedProjectVersion: z.number().int().min(1),
  expectedPageVersion: z.number().int().min(1),
  metadata: mcpProjectMetadataWireSchema.optional(),
  blocks: z
    .array(mcpBlockWireSchema)
    .max(100)
    .optional()
    .describe("Omit to keep current blocks; see specs/project-blocks"),
});

// 6. list_project_sales_policies
export const listProjectSalesPoliciesInputSchema = z.object({
  projectId: z.string().trim().min(1),
});

// 7. validate_sales_policy_math
export const validateSalesPolicyMathInputSchema = z.object({
  listedPriceWithVat: z.number().positive(),
  schemes: z
    .array(z.record(z.string(), z.unknown()))
    .min(1)
    .max(20)
    .describe("See hosochungcu://specs/sales-policy-schema"),
  unitType: z.string().trim().max(60).optional(),
  opportunityRatePercent: z.number().min(0).max(50).optional(),
  referenceDate: z.string().trim().max(20).optional(),
});

// 8. create_sales_policy_draft
export const createSalesPolicyDraftInputSchema = z.object({
  projectId: z.string().trim().min(1),
  cloneFromPolicyId: z.string().trim().min(1).optional(),
  versionCode: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(200),
  effectiveFrom: z.string().trim().max(64).nullable().optional(),
  effectiveTo: z.string().trim().max(64).nullable().optional(),
  sourceDocumentUrl: z.string().trim().max(500).nullable().optional(),
  sourceDocumentName: z.string().trim().max(240).nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  schemes: z
    .array(z.record(z.string(), z.unknown()))
    .max(20)
    .optional()
    .describe("Required when not cloning; see specs/sales-policy-schema"),
  defaultParams: z.record(z.string(), z.unknown()).nullable().optional(),
});

// 9. update_sales_policy_draft
export const updateSalesPolicyDraftInputSchema = z.object({
  policyId: z.string().trim().min(1),
  versionCode: z.string().trim().min(1).max(64).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  effectiveFrom: z.string().trim().max(64).nullable().optional(),
  effectiveTo: z.string().trim().max(64).nullable().optional(),
  sourceDocumentUrl: z.string().trim().max(500).nullable().optional(),
  sourceDocumentName: z.string().trim().max(240).nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  schemes: z
    .array(z.record(z.string(), z.unknown()))
    .min(1)
    .max(20)
    .optional()
    .describe("See hosochungcu://specs/sales-policy-schema"),
  defaultParams: z.record(z.string(), z.unknown()).nullable().optional(),
});

// 10. list_articles
export const listArticlesInputSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  category: z.enum(ARTICLE_CATEGORIES).optional(),
  search: z.string().trim().max(160).optional(),
  limit: z.number().int().min(1).max(50).default(20),
});

// 11. get_article
export const getArticleInputSchema = z.object({
  articleId: z.string().trim().min(1),
});

// 12. check_article_editorial_gate
export const checkArticleEditorialGateInputSchema = z
  .object({
    articleId: z.string().trim().min(1).optional(),
    candidate: z
      .record(z.string(), z.unknown())
      .optional()
      .describe("Metadata + optional content; see article-editorial-guidelines"),
  })
  .refine((v) => Boolean(v.articleId || v.candidate), {
    message: "Provide either articleId or candidate.",
  });

const articleSourceWireSchema = z.object({
  title: z.string().trim().min(1),
  url: z.string().trim().min(1),
  publisher: z.string().trim().min(1).optional(),
  publishedAt: z.string().trim().max(20).optional(),
  accessedAt: z.string().trim().max(20).optional(),
});

// 13. upsert_article_draft
export const upsertArticleDraftInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  title: z.string().trim().min(3).max(200).optional(),
  slug: z.string().trim().max(180).optional(),
  category: z.enum(ARTICLE_CATEGORIES).optional(),
  readTime: z.string().trim().min(1).max(60).optional(),
  cover: z.string().trim().min(1).max(1000).optional(),
  excerpt: z.string().trim().max(600).optional(),
  summary: z.string().trim().max(2000).optional(),
  methodology: z.string().trim().max(2000).optional(),
  content: z
    .string()
    .min(1)
    .max(150000)
    .optional()
    .describe("GFM Markdown; see specs/article-editorial-guidelines"),
  author: z.string().trim().max(160).nullable().optional(),
  authorUrl: z.string().trim().max(500).nullable().optional(),
  reviewer: z.string().trim().max(160).nullable().optional(),
  reviewerUrl: z.string().trim().max(500).nullable().optional(),
  sources: z.array(articleSourceWireSchema).max(30).optional(),
});

// 14. list_pois
export const listPoisInputSchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.enum(POI_CATEGORIES).optional(),
  status: z.enum(POI_OPERATIONAL_STATUSES).optional(),
  limit: z.number().int().min(1).max(100).default(30),
});

// 15. upsert_poi_landmark
export const upsertPoiLandmarkInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().min(1).max(180).optional(),
  category: z.enum(POI_CATEGORIES).optional(),
  status: z.enum(POI_OPERATIONAL_STATUSES).optional(),
  address: z.string().trim().max(300).nullable().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  note: z.string().trim().max(500).nullable().optional(),
  isRegional: z.boolean().optional(),
  verifyCoordinates: z.boolean().default(true),
});

const mcpMediaScopeSchema = z.object({
  entityType: z.enum(MEDIA_ENTITY_TYPES),
  entityId: z.string().trim().min(1).max(120),
});

// 16. list_media_assets
export const listMediaAssetsInputSchema = z
  .object({
    entityType: z.enum(MEDIA_ENTITY_TYPES).optional(),
    entityId: z.string().trim().min(1).max(120).optional(),
    unscoped: z.boolean().optional(),
    assetKind: z.enum(MEDIA_ASSET_KINDS).optional(),
    folder: z.enum(MEDIA_FOLDERS).optional(),
    aiStatus: z.enum(MEDIA_AI_STATUSES).optional(),
    usage: z.enum(["all", "unused", "used"]).optional(),
    search: z.string().trim().max(160).optional(),
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(30).default(20),
    includeUsage: z.boolean().default(false),
  })
  .superRefine((val, ctx) => {
    if (val.entityId && !val.entityType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["entityType"],
        message: "Truyền entityId bắt buộc phải kèm entityType.",
      });
    }
    if (val.unscoped === true && (val.entityType || val.entityId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["unscoped"],
        message: "unscoped=true không được kết hợp với entityType hoặc entityId.",
      });
    }
  });

// 17. inspect_media_asset
export const inspectMediaAssetInputSchema = z.object({
  mediaId: z.string().uuid(),
});

// 18. update_media_metadata
export const updateMediaMetadataInputSchema = z.object({
  mediaId: z.string().uuid(),
  assetKind: z.enum(MEDIA_ASSET_KINDS).optional(),
  title: z.string().trim().max(200).optional(),
  altText: z.string().trim().max(300).optional(),
  caption: z.string().trim().max(500).optional(),
  aiSummary: z.string().trim().max(1000).optional(),
  aiTags: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  aiStatus: z.enum(MCP_AI_WRITABLE_MEDIA_STATUSES).optional(),
  capturedAt: z.string().trim().max(40).optional(),
  sourceCredit: z.string().trim().max(200).optional(),
  addScopes: z.array(mcpMediaScopeSchema).max(10).optional(),
  removeScopes: z.array(mcpMediaScopeSchema).max(10).optional(),
});

export interface InternalMcpToolSpec {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  annotations: McpToolAnnotations;
}

export const INTERNAL_MCP_TOOL_SPECS: readonly InternalMcpToolSpec[] = [
  {
    name: "list_projects",
    description: "List projects with status, area, and completeness filters.",
    inputSchema: listProjectsInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "get_project_dossier",
    description:
      "Read full project dossier, versions, completeness issues, and sales policies.",
    inputSchema: getProjectDossierInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "check_project_completeness",
    description: "Check publication readiness and legal milestones for a project.",
    inputSchema: checkProjectCompletenessInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "create_project_draft",
    description: "Create a new DRAFT project record for human review.",
    inputSchema: createProjectDraftInputSchema,
    annotations: WRITE_DRAFT_ANNOTATIONS,
  },
  {
    name: "update_project_draft",
    description:
      "Update a DRAFT project atomically with optimistic version checks. Blocks non-DRAFT rows and SVG URLs.",
    inputSchema: updateProjectDraftInputSchema,
    annotations: WRITE_UPDATE_ANNOTATIONS,
  },
  {
    name: "list_project_sales_policies",
    description: "List sales policy versions for a project.",
    inputSchema: listProjectSalesPoliciesInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "validate_sales_policy_math",
    description:
      "Run deterministic policy engine math, installment 100% check, KPBT, and PV cost.",
    inputSchema: validateSalesPolicyMathInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "create_sales_policy_draft",
    description:
      "Create or clone a DRAFT sales policy version on a DRAFT or PUBLISHED project.",
    inputSchema: createSalesPolicyDraftInputSchema,
    annotations: WRITE_DRAFT_ANNOTATIONS,
  },
  {
    name: "update_sales_policy_draft",
    description: "Update an existing DRAFT sales policy version.",
    inputSchema: updateSalesPolicyDraftInputSchema,
    annotations: WRITE_UPDATE_ANNOTATIONS,
  },
  {
    name: "list_articles",
    description: "List article summaries without body content.",
    inputSchema: listArticlesInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "get_article",
    description: "Read full article with editorial gate issues and guideline lint.",
    inputSchema: getArticleInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "check_article_editorial_gate",
    description: "Check editorial readiness and CONTENT_GUIDELINES Markdown lint.",
    inputSchema: checkArticleEditorialGateInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "upsert_article_draft",
    description:
      "Create or update a DRAFT article (strictly draft-only, enforces guideline lint).",
    inputSchema: upsertArticleDraftInputSchema,
    annotations: WRITE_DRAFT_ANNOTATIONS,
  },
  {
    name: "list_pois",
    description: "List shared Hanoi POI landmarks with capped results.",
    inputSchema: listPoisInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "upsert_poi_landmark",
    description:
      "Create or update a shared POI landmark with coordinate quality check.",
    inputSchema: upsertPoiLandmarkInputSchema,
    annotations: WRITE_UPDATE_ANNOTATIONS,
  },
  {
    name: "list_media_assets",
    description:
      "List ACTIVE R2 media filtered by scope, assetKind, aiStatus, or usage.",
    inputSchema: listMediaAssetsInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "inspect_media_asset",
    description:
      "Inspect a media asset metadata and preview image for AI vision tagging.",
    inputSchema: inspectMediaAssetInputSchema,
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "update_media_metadata",
    description:
      "Update media taxonomy, SEO text, AI summary/tags, and scopes (cannot set VERIFIED).",
    inputSchema: updateMediaMetadataInputSchema,
    annotations: WRITE_UPDATE_ANNOTATIONS,
  },
] as const;
