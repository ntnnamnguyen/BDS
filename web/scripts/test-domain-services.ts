import assert from "node:assert/strict";
import test from "node:test";

import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
  createGlobalSiteGraphSchema,
  resolveArticleAuthorType,
  resolveSafeSchemaImageUrl,
} from "@/lib/seo/json-ld";
import {
  createPageMetadata,
  resolveSocialRasterImageUrl,
} from "@/lib/seo/metadata";
import {
  buildOgImagePath,
  STATIC_OG_IMAGE_PATH,
} from "@/lib/seo/social-image";
import { isKnownProjectBlock } from "@/features/projects/block-guards";
import {
  buildQueryHref,
  formatViDate,
  isPlainRecord,
  normalizeNullableText,
  slugifyVietnamese,
} from "@/lib/format";
import { getPostIndexabilityIssues, isPostIndexable } from "@/features/insights/editorial";
import {
  rankRelatedArticlesForArea,
  rankRelatedArticlesForProject,
} from "@/features/insights/related";
import type { PostSummary } from "@/features/insights/schemas";
import {
  AREA_EDITORIAL_PROFILES,
  AREA_INDEXABLE_MIN_PROJECTS,
  buildAreaPageHeading,
  buildAreaSeoDescription,
  buildAreaSeoTitle,
  collectIndexableAreas,
  findHanoiAreaByRouteSlug,
  getAreaPath,
  getAreaSlugFromKey,
  getSiblingAreasInGroup,
  isAreaIndexable,
  summarizeAreaMarketData,
} from "@/features/projects/area-pages";
import { rankRelatedProjects } from "@/features/projects/related";
import {
  cleanDraftFaqRowsForSubmit,
  MAX_PROJECT_FAQ_ITEMS,
  normalizeProjectFaq,
} from "@/features/projects/faq";
import {
  ANALYSIS_PARAM_BOUNDS,
  buildAnalysisSharePath,
  buildFinancialLabSharePath,
  buildFinancialLabZaloSummary,
  calculateInterestStressScenarios,
  calculateInvestment,
  calculateProjectPaymentComparison,
  calculateReverseSafeBudget,
  createInvestmentReportData,
  FINANCIAL_LAB_QUERY_KEYS,
  parseAnalysisSearchParams,
  parseFinancialLabSearchParams,
  type FinancialLabShareScenario,
} from "@/features/investment/calculator";
import {
  buildMappableProjects,
  buildProjectNamesGeoJsonCollection,
  PROJECT_NAME_MIN_ZOOM,
} from "@/features/projects/components/map/map-markers";
import { buildLocationPoiGeoJsonCollection } from "@/features/pois/map-layers";
import { computeStepZoom } from "@/lib/mapbox/camera";
import {
  getSurfaceLabelPaint,
  resolveMapStyleKey,
  resolveMapSurface,
} from "@/lib/mapbox/styles";
import {
  EQUITY_PRESETS,
  MONTHLY_PAYMENT_PRESETS,
  PRIMARY_BUDGET_BUCKETS,
  PROPERTY_PRICE_PRESETS,
  resolvePrimaryBudgetBucketForPrice,
} from "@/features/investment/money-presets";
import {
  CATALOG_DISPLAY_LIMITS,
  TAG_DISPLAY_LIMITS,
} from "@/features/projects/display-limits";
import {
  formatSecondaryPriceLabel,
  resolveProjectPriceDisplay,
} from "@/features/projects/price-display";
import {
  AREA_FILTER_OPTIONS,
  BUDGET_FILTER_OPTIONS,
  getBudgetBucketLabel,
  LIFESTYLE_TAG_FILTER_OPTIONS,
  matchesProjectArea,
  matchesProjectQueryFilters,
  matchesProjectSearch,
  normalizeQueryAreaList,
  normalizeQueryTagList,
  orderAreaChipsWithActiveFirst,
  orderLifestyleTagsWithActiveFirst,
  resolveBudgetBucketForPrice,
  TAY_HO_AREA_CHIPS,
} from "@/features/projects/filters";
import {
  matchesProjectTag,
  normalizeProjectTags,
  PRESET_PROJECT_LIFESTYLE_TAGS,
  QUICK_PROJECT_LIFESTYLE_TAGS,
} from "@/features/projects/tags";
import {
  findHanoiAreaByKeyOrLabel,
  HANOI_AREA_GROUPS,
  HANOI_AREA_NAMES,
  HANOI_AREAS,
  QUICK_HANOI_AREA_CHIPS,
} from "@/features/projects/areas";
import {
  areCoordinatesDistinct,
  buildCrowFliesLineFeature,
  calculateCrowFliesMeters,
  extractCoordinatesFromBlocks,
  formatCompactPricePill,
  formatCrowFliesDistance,
  inferAreaViewport,
  isCoordinateInBounds,
  resolveAreaFocusViewport,
  resolveProjectCoordinates,
} from "@/features/projects/location";
import {
  adminLeadSchema,
  createLeadInputSchema,
  submitWorkFeedbackFormSchema,
  subscribeWatchlistInputSchema,
} from "@/features/leads/schemas";
import { buildResolvedSiteContact } from "@/config/site";
import { siteContactSettingsInputSchema } from "@/features/site-contact/schemas";
import {
  applyUnitCategoryToComparison,
  buildCompareProjectsHref,
  buildSuggestedComparisonPairs,
  classifyCompareUnitCategory,
  computeComparisonBenchmark,
  computeComparisonTagsDiff,
  extractProjectComparisonMetrics,
  getAvailableCompareUnitCategories,
  normalizeCompareSlugs,
  normalizeCompareUnitCategory,
  parseAreaRangeText,
  parseAreaSqmValue,
  parsePricePerSqmRangeText,
} from "@/features/projects/compare";
import {
  getProjectCompletenessIssues,
  getProjectPublishReadinessIssues,
  isProjectComplete,
  isProjectReadyToPublish,
} from "@/features/projects/completeness";
import {
  findExistingSingletonBlockIndex,
  isSingletonBlockPresent,
  SINGLETON_BLOCK_TYPES,
} from "@/app/(admin)/admin/projects/[id]/edit/_components/block-defaults";
import {
  FACILITY_CATEGORY_PRESETS,
  FACILITY_ICON_OPTIONS,
  getDefaultFacilityIconForCategory,
  resolveFacilityGroup,
} from "@/features/projects/facilities";
import {
  collectFeaturedFloorPlanUnits,
  collectFloorPlanUnits,
  collectTowerUnitTypes,
  normalizeFloorPlanZones,
  summarizeFloorPlanStructure,
} from "@/features/projects/floor-plan";
import {
  formatLegalDossierProgressLabel,
  LEGAL_MILESTONE_DEFINITIONS,
  normalizeLegalDossier,
} from "@/features/projects/legal-dossier";
import {
  evaluatePoiCoordinateQuality,
  findNearestPeerPoi,
} from "@/features/pois/coordinate-quality";
import {
  bulkImportPoisInputSchema,
  createPoiLandmarkInputSchema,
  DEFAULT_SEED_POI_LANDMARKS,
  estimateDrivingMinutesFromMeters,
  POI_CATEGORIES,
  poiCategorySchema,
  poiLandmarkSchema,
  poiOperationalStatusSchema,
  rankPoiSuggestionsForProject,
  recalculatePoiDistancesInputSchema,
  suggestPoisInputSchema,
  updatePoiLandmarkInputSchema,
  verifyPoiCoordinateInputSchema,
} from "@/features/pois/schemas";
import {
  inferPoiStatusFromNote,
  normalizePoiOperationalStatus,
  POI_CATEGORY_COLORS,
  resolvePoiCategoryColor,
  resolvePoiGroupCategories,
  resolvePoiItemCategory,
  resolvePoiItemStatus,
} from "@/features/pois/visuals";
import {
  collectLatestFieldPhotos,
  extractLatestFieldInspection,
  GALLERY_CATEGORY_PRESETS,
  normalizeTimelineStepImages,
  resolveGallerySourceType,
} from "@/features/projects/field-log";
import {
  financialLabBlockDataSchema,
  floorPlanBlockDataSchema,
  formatProjectHandoverLabel,
  galleryBlockDataSchema,
  legalDossierInputSchema,
  locationBlockDataSchema,
  projectAnalysisSchema,
  projectAreaKeySchema,
  projectBlockSchema,
  projectListQuerySchema,
  projectOverviewBlockDataSchema,
  timelineBlockDataSchema,
  updateProjectMetadataInputSchema,
  type ProjectBlock,
  type ProjectDetail,
  type ProjectSummary,
} from "@/features/projects/schemas";
import { hasAdminPermission } from "@/lib/rbac";
import { redactAuditPayload } from "@/server/audit/audit-redaction";
import { scryptSync } from "node:crypto";
import {
  hashPassword,
  needsPasswordRehash,
  verifyPassword,
} from "@/server/auth/password";
import {
  resolveLeadReopen,
  resolveLeadStatusTransition,
} from "@/server/leads/lead-lifecycle.policy";
import { findMediaReferencesInContent } from "@/server/media/media-usage";
import { validateMediaUpload } from "@/server/media/media-validation";
import { resolveArticlePublicationTransition } from "@/server/articles/publication-policy";
import { resolvePublicationTransition } from "@/server/projects/publication-policy";

function buildCompleteProject(overrides: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "The Heritage West Lake",
    slug: "the-heritage-west-lake",
    description:
      "Tổ hợp căn hộ hạng sang bên Hồ Tây với phân tích pháp lý, dòng tiền và rủi ro chi tiết cho nhà đầu tư.",
    thumbnailUrl: "/api/media/ho-so-chung-cu/projects/cover.png",
    publicationStatus: "PUBLISHED",
    contentVersion: 1,
    productType: "APARTMENT",
    salesStatus: "OPEN_FOR_SALE",
    location: "Tây Hồ, Hà Nội",
    priceRange: "Từ 140 triệu/m²",
    minPriceBillion: 18,
    maxPriceBillion: 28,
    photoTakenAt: "T12/2026",
    legalStatus: "Sổ hồng lâu dài",
    legalSourceUrl: "https://hosochungcu.com/phap-ly/heritage",
    legalCheckedAt: "2026-10-01T00:00:00.000Z",
    legalDossier: null,
    priceAsOf: "2026-10-01T00:00:00.000Z",
    expectedYield: "5.5%",
    yieldAssumptions: "Giả định công suất lấp đầy 85% trong 12 tháng đầu.",
    analystName: "Nguyễn Minh Anh",
    reviewerName: "Trần Quốc Bảo",
    commercialDisclosure: "Không nhận hoa hồng độc quyền từ chủ đầu tư.",
    imageRightsConfirmed: true,
    features: ["View Hồ Tây"],
    tags: ["Siêu sang", "Ven hồ Tây"],
    analysis: {
      pros: ["Vị trí ven hồ"],
      cons: ["Tổng giá trị tài sản lớn"],
      notSuitableFor: [],
      investmentTarget: "Nhà đầu tư tích sản dài hạn",
    },
    featured: true,
    sortOrder: 1,
    seoTitle: null,
    seoDescription: null,
    publishedAt: "2026-10-02T00:00:00.000Z",
    updatedAt: "2026-10-03T00:00:00.000Z",
    ...overrides,
  };
}

test("project-publication-policy transitions DRAFT -> PUBLISHED -> ARCHIVED -> DRAFT and direct PUBLISHED -> DRAFT", () => {
  const pub = resolvePublicationTransition("DRAFT", null, "PUBLISH");
  assert.equal(pub.publicationStatus, "PUBLISHED");
  assert.ok(pub.publishedAt instanceof Date);

  const directDraft = resolvePublicationTransition(
    "PUBLISHED",
    pub.publishedAt,
    "RESTORE_DRAFT",
  );
  assert.equal(directDraft.publicationStatus, "DRAFT");
  assert.equal(directDraft.publishedAt, null);

  const arch = resolvePublicationTransition("PUBLISHED", pub.publishedAt, "ARCHIVE");
  assert.equal(arch.publicationStatus, "ARCHIVED");
  assert.equal(arch.publishedAt, null);

  const restored = resolvePublicationTransition("ARCHIVED", null, "RESTORE_DRAFT");
  assert.equal(restored.publicationStatus, "DRAFT");
  assert.equal(restored.publishedAt, null);

  assert.throws(
    () => resolvePublicationTransition("DRAFT", null, "ARCHIVE"),
    /Không thể chuyển trạng thái/,
  );
});

test("article-publication-policy supports PUBLISHED -> DRAFT and preserves transition guards", () => {
  const fixedNow = new Date("2026-12-29T05:00:00.000Z");

  const pub = resolveArticlePublicationTransition("DRAFT", null, "PUBLISH", fixedNow);
  assert.equal(pub.publicationStatus, "PUBLISHED");
  assert.deepEqual(pub.publishedAt, fixedNow);

  const unchanged = resolveArticlePublicationTransition(
    "PUBLISHED",
    pub.publishedAt,
    "NONE",
    fixedNow,
  );
  assert.equal(unchanged.publicationStatus, "PUBLISHED");
  assert.deepEqual(unchanged.publishedAt, fixedNow);

  const directDraft = resolveArticlePublicationTransition(
    "PUBLISHED",
    pub.publishedAt,
    "RESTORE_DRAFT",
    fixedNow,
  );
  assert.equal(directDraft.publicationStatus, "DRAFT");
  assert.equal(directDraft.publishedAt, null);

  const arch = resolveArticlePublicationTransition(
    "PUBLISHED",
    pub.publishedAt,
    "ARCHIVE",
    fixedNow,
  );
  assert.equal(arch.publicationStatus, "ARCHIVED");
  assert.equal(arch.publishedAt, null);

  const restoredFromArchived = resolveArticlePublicationTransition(
    "ARCHIVED",
    null,
    "RESTORE_DRAFT",
    fixedNow,
  );
  assert.equal(restoredFromArchived.publicationStatus, "DRAFT");
  assert.equal(restoredFromArchived.publishedAt, null);

  const republished = resolveArticlePublicationTransition(
    "ARCHIVED",
    null,
    "PUBLISH",
    fixedNow,
  );
  assert.equal(republished.publicationStatus, "PUBLISHED");
  assert.deepEqual(republished.publishedAt, fixedNow);

  assert.throws(
    () => resolveArticlePublicationTransition("DRAFT", null, "RESTORE_DRAFT", fixedNow),
    (err: unknown) =>
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code: string }).code === "ARTICLE_TRANSITION_INVALID",
  );
  assert.throws(
    () => resolveArticlePublicationTransition("DRAFT", null, "ARCHIVE", fixedNow),
    (err: unknown) =>
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code: string }).code === "ARTICLE_TRANSITION_INVALID",
  );
});

test("project-completeness accepts R2 /api/media/... thumbnailUrl and reports missing fields", () => {
  assert.deepEqual(getProjectCompletenessIssues(buildCompleteProject()), []);

  const missingIssues = getProjectCompletenessIssues(
    buildCompleteProject({
      thumbnailUrl: "ftp://invalid.local/a.png",
      legalSourceUrl: null,
    }),
  );
  assert.ok(missingIssues.some((item) => item.field === "thumbnailUrl"));
  assert.ok(missingIssues.some((item) => item.field === "legalSourceUrl"));
});

test("project-completeness separates publish readiness from published SEO completeness", () => {
  const draftReady = buildCompleteProject({
    publicationStatus: "DRAFT",
    publishedAt: null,
    updatedAt: undefined,
  });

  // Publish readiness ignores system-managed timestamps so drafts can be published in Admin
  assert.deepEqual(getProjectPublishReadinessIssues(draftReady), []);
  assert.equal(isProjectReadyToPublish(draftReady), true);

  // Strict default remains required for published/SEO/sitemap completeness
  const strictIssues = getProjectCompletenessIssues(draftReady);
  assert.equal(isProjectComplete(draftReady), false);
  assert.ok(strictIssues.some((item) => item.field === "publishedAt"));
  assert.ok(strictIssues.some((item) => item.field === "updatedAt"));

  // Missing editorial/legal fields still block publish readiness
  const draftMissingEditorial = buildCompleteProject({
    publicationStatus: "DRAFT",
    publishedAt: null,
    updatedAt: undefined,
    description: "Quá ngắn",
    legalSourceUrl: null,
  });
  const readinessIssues = getProjectPublishReadinessIssues(draftMissingEditorial);
  assert.equal(isProjectReadyToPublish(draftMissingEditorial), false);
  assert.ok(readinessIssues.some((item) => item.field === "description"));
  assert.ok(readinessIssues.some((item) => item.field === "legalSourceUrl"));
});

test("lead-lifecycle.policy enforces status transitions and reopen rules", () => {
  assert.equal(
    resolveLeadStatusTransition({
      currentStatus: "NEW",
      nextStatus: "CONTACTED",
      expectedStatus: "NEW",
    }),
    "CONTACTED",
  );

  assert.throws(
    () =>
      resolveLeadStatusTransition({
        currentStatus: "CONTACTED",
        nextStatus: "CLOSED",
      }),
    /Không thể chuyển trạng thái lead/,
  );

  assert.throws(
    () =>
      resolveLeadStatusTransition({
        currentStatus: "CONTACTED",
        nextStatus: "FOLLOWING",
        expectedStatus: "NEW",
      }),
    /tải lại/,
  );

  const reopened = resolveLeadReopen({
    currentStatus: "CLOSED",
    targetStatus: "FOLLOWING",
    reason: "Khách hàng liên hệ lại để hỏi căn góc",
  });
  assert.equal(reopened.nextStatus, "FOLLOWING");
});

test("media-validation rejects SVG and accepts valid PNG with dimensions", () => {
  assert.throws(
    () =>
      validateMediaUpload({
        originalname: "malicious.svg",
        mimetype: "image/svg+xml",
        size: 32,
        buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
      }),
    /SVG/,
  );

  // Valid 1x1 PNG header + IHDR chunk (width=1, height=1)
  const pngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00,
  ]);
  const validated = validateMediaUpload({
    originalname: "../Tổng quan.png",
    mimetype: "image/png",
    size: pngBuffer.length,
    buffer: pngBuffer,
  });
  assert.equal(validated.mimeType, "image/png");
  assert.equal(validated.width, 1);
  assert.equal(validated.height, 1);
  assert.ok(validated.fileName.endsWith(".png"));
});

test("media-usage detects references in both Projects and Articles", () => {
  const refs = findMediaReferencesInContent(
    {
      id: "m1",
      url: "/api/media/ho-so-chung-cu/general/hero.webp",
      publicId: "ho-so-chung-cu/general/hero.webp",
    },
    [],
    [
      {
        id: "a1",
        title: "Phân tích Tây Hồ",
        slug: "phan-tich-tay-ho",
        status: "PUBLISHED",
        coverUrl: "/api/media/ho-so-chung-cu/general/hero.webp",
        content: "Nội dung bài viết",
      },
    ],
  );
  assert.equal(refs.length, 1);
  assert.ok(refs[0]?.locations.includes("coverUrl"));
});

test("audit-redaction redacts PII and secrets recursively", () => {
  const redacted = redactAuditPayload({
    password: "secret",
    phone: "0901234567",
    email: "test@example.com",
    nested: { interestData: { capital: 5000 }, safeKey: "ok" },
  }) as Record<string, unknown>;

  assert.equal(redacted.password, "[REDACTED]");
  assert.equal(redacted.phone, "[REDACTED]");
  assert.equal(redacted.email, "[REDACTED]");
  assert.deepEqual(redacted.nested, {
    interestData: "[REDACTED]",
    safeKey: "ok",
  });
});

test("password hashing uses Web Crypto PBKDF2, verifies passwords, and supports legacy scrypt fallback", async () => {
  const hash = await hashPassword("StrongPass#2026");
  assert.ok(hash.startsWith("pbkdf2-sha256$100000$"));
  assert.equal(needsPasswordRehash(hash), false);
  assert.equal(await verifyPassword("StrongPass#2026", hash), true);
  assert.equal(await verifyPassword("WrongPass", hash), false);

  const legacySalt = "00112233445566778899aabbccddeeff";
  const legacyHash = `scrypt$${legacySalt}$${scryptSync("StrongPass#2026", legacySalt, 64).toString("hex")}`;
  assert.equal(needsPasswordRehash(legacyHash), true);
  assert.equal(await verifyPassword("StrongPass#2026", legacyHash), true);
  assert.equal(await verifyPassword("WrongPass", legacyHash), false);
});

test("editorial gate requires reviewer on high-risk categories and RBAC stays 2-role", () => {
  const missingReviewer = getPostIndexabilityIssues({
    title: "Phân tích pháp lý dự án",
    date: "2026-10-01",
    updated: "2026-10-02",
    category: "Pháp lý",
    author: "Nguyễn Văn A",
    authorUrl: "/about",
    readTime: "6 phút đọc",
    excerpt: "Tóm tắt",
    summary: "Đây là tóm tắt kết luận tối thiểu 40 ký tự để kiểm tra điều kiện duyệt SEO.",
    methodology: "Phương pháp đối chiếu hồ sơ pháp lý.",
    sources: [{ title: "Nghị định", url: "https://chinhphu.vn" }],
    indexable: true,
    cover: "/window.svg",
  });
  assert.ok(missingReviewer.some((item) => item.includes("reviewer")));

  const valid = isPostIndexable({
    title: "Phân tích pháp lý dự án",
    date: "2026-10-01",
    updated: "2026-10-02",
    category: "Pháp lý",
    author: "Nguyễn Văn A",
    authorUrl: "/about",
    reviewer: "Luật sư B",
    readTime: "6 phút đọc",
    excerpt: "Tóm tắt",
    summary: "Đây là tóm tắt kết luận tối thiểu 40 ký tự để kiểm tra điều kiện duyệt SEO.",
    methodology: "Phương pháp đối chiếu hồ sơ pháp lý.",
    sources: [{ title: "Nghị định", url: "https://chinhphu.vn" }],
    indexable: true,
    cover: "/window.svg",
  });
  assert.equal(valid, true);

  assert.equal(hasAdminPermission("ADMIN", "content:publish"), true);
  assert.equal(hasAdminPermission("EDITOR", "content:publish"), false);
  assert.equal(hasAdminPermission("EDITOR", "content:write"), true);
});

test("floorPlan hierarchy normalizes legacy tabs and validates multi-zone / multi-tower blocks", () => {
  const legacyUnitGroups = floorPlanBlockDataSchema.parse({
    heading: "Mặt bằng cũ",
    description: "Dữ liệu lưu theo định dạng tabs cũ",
    tabs: [
      {
        tabName: "Căn hộ 2 phòng ngủ",
        plans: [
          {
            id: "legacy-2br",
            title: "Căn 2PN A1",
            images: [{ src: "/window.svg", alt: "2PN" }],
            areaNet: "70 m²",
            areaGross: "78 m²",
            bedroom: 2,
            bathroom: 2,
            direction: "Đông Nam",
            highlights: ["Vuông vắn"],
          },
        ],
      },
      {
        tabName: "Căn hộ 3 phòng ngủ",
        plans: [
          {
            id: "legacy-3br",
            title: "Căn 3PN B1",
            images: [{ src: "/window.svg", alt: "3PN" }],
            areaNet: "105 m²",
            areaGross: "115 m²",
            bedroom: 3,
            bathroom: 2,
            direction: "Đông Bắc",
            highlights: ["Căn góc"],
          },
        ],
      },
    ],
  });

  const normalizedLegacy = normalizeFloorPlanZones(legacyUnitGroups);
  assert.equal(normalizedLegacy.length, 1);
  assert.equal(normalizedLegacy[0]?.towers.length, 1);
  assert.deepEqual(
    collectTowerUnitTypes(normalizedLegacy[0]!.towers[0]!),
    ["Căn hộ 2 phòng ngủ", "Căn hộ 3 phòng ngủ"],
  );

  const legacyTowerTabs = floorPlanBlockDataSchema.parse({
    heading: "Mặt bằng theo tòa kiểu cũ",
    description: "Tab đặt tên theo Tòa",
    tabs: [
      {
        tabName: "Tòa A",
        plans: [
          {
            id: "ta-1",
            title: "Căn A1",
            images: [{ src: "/window.svg", alt: "A1" }],
            areaNet: "68 m²",
            areaGross: "75 m²",
            bedroom: 2,
            bathroom: 2,
            direction: "Nam",
            highlights: [],
          },
        ],
      },
      {
        tabName: "Tòa B",
        plans: [
          {
            id: "tb-1",
            title: "Căn B1",
            images: [{ src: "/window.svg", alt: "B1" }],
            areaNet: "98 m²",
            areaGross: "108 m²",
            bedroom: 3,
            bathroom: 2,
            direction: "Đông",
            highlights: [],
          },
        ],
      },
    ],
  });
  assert.equal(normalizeFloorPlanZones(legacyTowerTabs)[0]?.towers.length, 2);

  const hierarchical = floorPlanBlockDataSchema.parse({
    tagline: "Quy hoạch phân khu",
    heading: "Mặt bằng Khu & Tòa",
    description: "Hỗ trợ đa phân khu và đa tòa",
    masterPlanImage: {
      src: "/api/media/ho-so-chung-cu/floor-plans/master.png",
      alt: "Tổng mặt bằng",
    },
    zones: [
      {
        id: "zone-1",
        name: "Phân khu Cao tầng",
        zoneType: "Cao tầng",
        towers: [
          {
            id: "tower-l1",
            shortCode: "TÒA L1",
            name: "Tháp L1",
            floors: "36 tầng",
            floorPlates: [
              {
                id: "plate-1",
                label: "Mặt bằng tầng 6-28",
                image: {
                  src: "/api/media/ho-so-chung-cu/floor-plans/l1-plate.png",
                  alt: "Mặt sàn L1",
                },
              },
            ],
            plans: [
              {
                id: "plan-1",
                unitCode: "L1-02",
                unitType: "2 Phòng ngủ",
                title: "Căn 2PN",
                images: [
                  {
                    src: "/api/media/ho-so-chung-cu/floor-plans/l1-02.png",
                    alt: "L1-02",
                  },
                ],
                areaNet: "76 m²",
                areaGross: "84 m²",
                bedroom: 2,
                bathroom: 2,
                direction: "Đông Nam",
                highlights: ["Sảnh thang riêng"],
              },
            ],
          },
        ],
      },
      {
        id: "zone-2",
        name: "Phân khu Thấp tầng",
        zoneType: "Thấp tầng",
        towers: [
          {
            id: "cluster-v1",
            shortCode: "KHU V1",
            name: "Tiểu khu Biệt thự",
            plans: [
              {
                id: "villa-1",
                unitCode: "V1-01",
                unitType: "Đơn lập",
                title: "Biệt thự Đơn lập",
                images: [{ src: "/window.svg", alt: "V1" }],
                areaNet: "300 m² đất",
                areaGross: "500 m² sàn",
                bedroom: 5,
                bathroom: 6,
                direction: "Đông Nam",
                highlights: ["Sân vườn riêng"],
              },
            ],
          },
        ],
      },
    ],
  });

  const stats = summarizeFloorPlanStructure(hierarchical);
  assert.deepEqual(stats, {
    zoneCount: 2,
    towerCount: 2,
    plateCount: 1,
    planCount: 2,
  });

  const plateMediaRefs = findMediaReferencesInContent(
    {
      id: "m-plate",
      url: "/api/media/ho-so-chung-cu/floor-plans/l1-plate.png",
      publicId: "ho-so-chung-cu/floor-plans/l1-plate.png",
    },
    [
      {
        id: "p1",
        name: "Dự án A",
        slug: "du-an-a",
        publicationStatus: "PUBLISHED",
        thumbnailUrl: null,
        page: {
          blocks: [{ id: "b-fp", type: "FLOOR_PLAN", data: hierarchical }],
        },
      },
    ],
  );
  assert.equal(plateMediaRefs.length, 1);
});

test("financial-lab comparison calculates 2-stage HTLS, +2%/+4% stress-test, early discount and boundaries", () => {
  const result = calculateProjectPaymentComparison({
    propertyPrice: 10_000_000_000,
    monthlyRent: 35_000_000,
    opexPercent: 0,
    earlyDiscountPercent: 10,
    gracePeriodMonths: 24,
    ltvPercent: 70,
    promoInterestRate: 0,
    floatingInterestRate: 10,
    loanTermYears: 20,
  });

  assert.equal(result.earlyPayment.effectivePrice, 9_000_000_000);
  assert.equal(result.earlyPayment.discountAmount, 1_000_000_000);
  assert.equal(result.htlsLoan.loanAmount, 7_000_000_000);
  assert.equal(result.htlsLoan.equityRequired, 3_000_000_000);
  assert.equal(result.htlsLoan.promoMonthlyPayment, 0);
  assert.equal(result.htlsLoan.promoNetMonthlyCashflow, 35_000_000);
  assert.ok(result.htlsLoan.postGraceBase.monthlyPayment > 60_000_000);
  assert.ok(
    result.htlsLoan.postGracePlus2.monthlyPayment >
      result.htlsLoan.postGraceBase.monthlyPayment,
  );
  assert.ok(
    result.htlsLoan.postGracePlus4.monthlyPayment >
      result.htlsLoan.postGracePlus2.monthlyPayment,
  );
  assert.equal(
    result.htlsLoan.paymentJumpAmount,
    result.htlsLoan.postGraceBase.monthlyPayment,
  );

  // Boundary: zero property price, zero LTV, zero grace period
  const zeroPrice = calculateProjectPaymentComparison({
    propertyPrice: 0,
    monthlyRent: 0,
    earlyDiscountPercent: 10,
    gracePeriodMonths: 0,
    ltvPercent: 0,
    promoInterestRate: 0,
    floatingInterestRate: 10,
    loanTermYears: 20,
  });
  assert.equal(zeroPrice.earlyPayment.effectivePrice, 0);
  assert.equal(zeroPrice.htlsLoan.loanAmount, 0);
  assert.equal(zeroPrice.htlsLoan.postGraceBase.monthlyPayment, 0);
  assert.equal(zeroPrice.htlsLoan.postGracePlus4.monthlyPayment, 0);
  assert.equal(zeroPrice.earlyPayment.paybackYears, null);

  // Boundary: LTV 0% on non-zero price -> no bank debt
  const zeroLoan = calculateProjectPaymentComparison({
    propertyPrice: 5_000_000_000,
    monthlyRent: 20_000_000,
    earlyDiscountPercent: 8,
    gracePeriodMonths: 0,
    ltvPercent: 0,
    promoInterestRate: 0,
    floatingInterestRate: 11,
    loanTermYears: 15,
  });
  assert.equal(zeroLoan.htlsLoan.equityRequired, 5_000_000_000);
  assert.equal(zeroLoan.htlsLoan.postGraceBase.monthlyPayment, 0);
  assert.equal(zeroLoan.htlsLoan.postGracePlus2.monthlyPayment, 0);

  // Backward-compatible FINANCIAL_LAB block parsing for legacy opaque objects
  const legacyParsed = financialLabBlockDataSchema.parse({
    heading: "Legacy Lab",
  });
  assert.equal(legacyParsed.paymentOptions.gracePeriodMonths, 24);
  assert.equal(legacyParsed.paymentOptions.maxLtvPercent, 70);

  // collectFloorPlanUnits extracts pricing metadata for FloorPlan -> FinancialLab sync
  const floorPlanSample = floorPlanBlockDataSchema.parse({
    heading: "Mặt bằng",
    description: "Mô tả",
    zones: [
      {
        id: "z1",
        name: "Phân khu A",
        towers: [
          {
            id: "t1",
            name: "Tòa T1",
            plans: [
              {
                id: "u1",
                unitCode: "T1-01",
                title: "Căn 2PN",
                images: [],
                areaNet: "75 m²",
                areaGross: "82 m²",
                bedroom: 2,
                bathroom: 2,
                direction: "Đông Nam",
                highlights: [],
                estimatedPrice: 7_500_000_000,
                pricePerSqm: 100_000_000,
                estimatedRentMonthly: 28_000_000,
              },
            ],
          },
        ],
      },
    ],
  });
  const selectableUnits = collectFloorPlanUnits([floorPlanSample]);
  assert.equal(selectableUnits.length, 1);
  assert.equal(selectableUnits[0]?.estimatedPrice, 7_500_000_000);
  assert.equal(selectableUnits[0]?.estimatedRentMonthly, 28_000_000);
});

test("legal-dossier rejects VERIFIED milestones without evidence and detects R2 PDF usage", () => {
  // Backward compatibility: legacy analysis without notSuitableFor defaults to []
  const legacyAnalysis = projectAnalysisSchema.parse({
    pros: ["Ưu điểm 1"],
    cons: ["Rủi ro 1"],
    investmentTarget: "Tích sản",
  });
  assert.deepEqual(legacyAnalysis.notSuitableFor, []);

  const unverifiedGreenDossier = normalizeLegalDossier({
    milestones: [
      {
        key: "CONSTRUCTION_PERMIT",
        label: "Giấy phép xây dựng",
        status: "VERIFIED",
      },
    ],
  });

  // Completeness gate rejects VERIFIED milestone lacking documentNumber & sourceUrl
  const incompleteIssues = getProjectCompletenessIssues(
    buildCompleteProject({ legalDossier: unverifiedGreenDossier }),
  );
  assert.ok(incompleteIssues.some((issue) => issue.field === "legalDossier"));

  // Input schema also rejects VERIFIED milestone lacking evidence
  const inputCheck = legalDossierInputSchema.safeParse(unverifiedGreenDossier);
  assert.equal(inputCheck.success, false);

  // Valid R2 PDF URL satisfies evidence requirement and is detected by media-usage
  const r2LegalDossier = normalizeLegalDossier({
    milestones: [
      {
        key: "CONSTRUCTION_PERMIT",
        label: "Giấy phép xây dựng",
        status: "VERIFIED",
        sourceUrl: "/api/media/ho-so-chung-cu/legal/gpxd-so-68.pdf",
      },
    ],
  });
  const completeIssues = getProjectCompletenessIssues(
    buildCompleteProject({ legalDossier: r2LegalDossier }),
  );
  assert.equal(completeIssues.length, 0);
  assert.equal(legalDossierInputSchema.safeParse(r2LegalDossier).success, true);

  const legalMediaRefs = findMediaReferencesInContent(
    {
      id: "m-legal",
      url: "/api/media/ho-so-chung-cu/legal/gpxd-so-68.pdf",
      publicId: "ho-so-chung-cu/legal/gpxd-so-68.pdf",
    },
    [
      {
        id: "p-legal",
        name: "Dự án Pháp lý",
        slug: "du-an-phap-ly",
        publicationStatus: "PUBLISHED",
        thumbnailUrl: null,
        legalDossier: r2LegalDossier,
      },
    ],
  );
  assert.equal(legalMediaRefs.length, 1);
  assert.ok(
    legalMediaRefs[0]?.locations.some((loc) => loc.startsWith("legalDossier.")),
  );
});

test("project-compare extracts metrics from modern/legacy FLOOR_PLAN, legalDossier, and minimal projects", () => {
  assert.equal(parseAreaSqmValue("76,5 m²"), 76.5);
  assert.equal(parseAreaSqmValue("320,0 m² đất"), 320);
  assert.equal(parseAreaSqmValue(null), null);

  assert.deepEqual(
    normalizeCompareSlugs(" heritage-west-lake , metropole, heritage-west-lake, third, fourth "),
    ["heritage-west-lake", "metropole", "third"],
  );

  const modernProject: ProjectDetail = {
    ...buildCompleteProject({
      slug: "heritage-west-lake",
      legalDossier: normalizeLegalDossier({
        milestones: [
          {
            key: "INVESTMENT_POLICY",
            label: "Chấp thuận chủ trương đầu tư",
            status: "VERIFIED",
            documentNumber: "QĐ 218",
          },
          {
            key: "CONSTRUCTION_PERMIT",
            label: "Giấy phép xây dựng",
            status: "VERIFIED",
            documentNumber: "GPXD 68",
          },
        ],
      }),
      analysis: {
        pros: ["Ven hồ"],
        cons: ["Giá cao"],
        notSuitableFor: ["Lướt sóng ngắn hạn"],
        investmentTarget: "Tích sản",
      },
    }),
    page: {
      version: 1,
      blocks: [
        {
          id: "fp-modern",
          type: "FLOOR_PLAN",
          data: {
            heading: "Mặt bằng",
            description: "Chi tiết",
            tabs: [],
            zones: [
              {
                id: "z1",
                name: "Cao tầng",
                towers: [
                  {
                    id: "t1",
                    name: "Tòa L1",
                    floors: "36 tầng",
                    unitsPerFloor: "8 căn / sàn",
                    elevators: "6 thang khách",
                    plans: [
                      {
                        id: "p1",
                        title: "2PN",
                        unitType: "2 Phòng ngủ",
                        images: [],
                        areaNet: "76,5 m²",
                        areaGross: "84 m²",
                        bedroom: 2,
                        bathroom: 2,
                        direction: "Đông Nam",
                        highlights: [],
                        pricePerSqm: 150_000_000,
                      },
                      {
                        id: "p2",
                        title: "3PN",
                        unitType: "3 Phòng ngủ",
                        images: [],
                        areaNet: "118,4 m²",
                        areaGross: "129 m²",
                        bedroom: 3,
                        bathroom: 3,
                        direction: "Đông Bắc",
                        highlights: [],
                        estimatedPrice: 18_944_000_000,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        },
      ],
    },
  };

  const legacyProject: ProjectDetail = {
    ...buildCompleteProject({
      id: "22222222-2222-4222-8222-222222222222",
      slug: "legacy-project",
      name: "Legacy Tower",
      legalDossier: null,
    }),
    page: {
      version: 1,
      blocks: [
        {
          id: "fp-legacy",
          type: "FLOOR_PLAN",
          data: {
            heading: "Mặt bằng cũ",
            description: "Legacy tabs",
            tabs: [
              {
                tabName: "Tòa A",
                plans: [
                  {
                    id: "lp1",
                    title: "Căn 1PN",
                    images: [],
                    areaNet: "54,2 m²",
                    areaGross: "60 m²",
                    bedroom: 1,
                    bathroom: 1,
                    direction: "Nam",
                    highlights: [],
                    pricePerSqm: 90_000_000,
                  },
                ],
              },
            ],
          },
        },
      ],
    },
  };

  const minimalProject: ProjectDetail = {
    ...buildCompleteProject({
      id: "33333333-3333-4333-8333-333333333333",
      slug: "minimal-project",
      name: "Minimal Project",
      legalDossier: null,
      analysis: null,
    }),
    page: null,
  };

  const m1 = extractProjectComparisonMetrics(modernProject);
  assert.equal(m1.zoneCount, 1);
  assert.equal(m1.towerCount, 1);
  assert.equal(m1.unitDensitySummary, "8 căn / sàn");
  assert.equal(m1.elevatorSummary, "6 thang khách");
  assert.equal(m1.areaRangeLabel, "76,5 – 118,4 m²");
  assert.equal(m1.legalVerifiedCount, 2);
  assert.equal(m1.legalApplicableCount, 6);
  assert.equal(m1.referencePricePerSqm, 155_000_000);
  assert.deepEqual(m1.notSuitableFor, ["Lướt sóng ngắn hạn"]);

  const m2 = extractProjectComparisonMetrics(legacyProject);
  assert.equal(m2.towerCount, 1);
  assert.equal(m2.areaRangeLabel, "54,2 m²");
  assert.equal(m2.legalVerifiedCount, null);
  assert.equal(m2.referencePricePerSqm, 90_000_000);

  const m3 = extractProjectComparisonMetrics(minimalProject);
  assert.equal(m3.towerCount, 0);
  assert.equal(m3.areaRangeLabel, null);
  assert.equal(m3.referencePricePerSqm, null);

  const benchmark = computeComparisonBenchmark([m1, m2, m3]);
  assert.equal(benchmark.itemsWithPriceCount, 2);
  assert.equal(benchmark.minPricePerSqm, 90_000_000);
  assert.equal(benchmark.maxPricePerSqm, 155_000_000);
  assert.equal(benchmark.averagePricePerSqm, 122_500_000);
  assert.equal(benchmark.bestPriceSlug, "legacy-project");
  assert.equal(benchmark.bestLegalSlug, null);
  assert.equal(benchmark.bestDiscountSlug, null);
  assert.equal(benchmark.bestHtlsSlug, null);
  assert.equal(benchmark.highlights.length, 1);
  assert.equal(benchmark.highlights[0]?.key, "price");
  assert.equal(benchmark.highlights[0]?.projectSlug, "legacy-project");
  assert.equal(m3.salesPolicySummary, null);

  const projectWithPolicyBlock: ProjectDetail = {
    ...legacyProject,
    slug: "block-policy-project",
    name: "Block Policy Tower",
    page: {
      version: 1,
      blocks: [
        ...(legacyProject.page?.blocks ?? []),
        {
          id: "sp-block-1",
          type: "SALES_POLICY",
          data: {
            heading: "Chính sách bán hàng",
            subHeading: "Áp dụng quý 4",
            policies: [
              {
                title: "Chiết khấu thanh toán sớm 8%",
                description: "Áp dụng trong 15 ngày",
                iconName: "percent",
              },
              {
                title: "Hỗ trợ lãi suất 0% trong 18 tháng",
                description: "Tối đa 70% GTCH",
                iconName: "landmark",
              },
            ],
          },
        },
      ],
    },
  };

  const mBlockPolicy = extractProjectComparisonMetrics(projectWithPolicyBlock);
  assert.equal(mBlockPolicy.salesPolicySummary?.source, "PAGE_BLOCK");
  assert.equal(mBlockPolicy.salesPolicySummary?.maxEarlyDiscountPercent, null);
  assert.deepEqual(mBlockPolicy.salesPolicySummary?.highlights, [
    "Chiết khấu thanh toán sớm 8%",
    "Hỗ trợ lãi suất 0% trong 18 tháng",
  ]);

  const mActivePolicy = extractProjectComparisonMetrics(modernProject, {
    versionCode: "CSBH-2026-Q4",
    title: "CSBH Quý 4/2026",
    status: "ACTIVE",
    effectiveTo: "2026-12-31T00:00:00.000Z",
    schemes: [
      {
        code: "TTS_10",
        name: "Thanh toán sớm 95%",
        category: "EARLY_PAYMENT",
        applicableUnitTypes: [],
        depositAmount: 100_000_000,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [
          {
            order: 1,
            label: "Chiết khấu TTS",
            kind: "PERCENT",
            value: 10.5,
            base: "BEFORE_VAT",
          },
          {
            order: 2,
            label: "Quà tặng cư dân",
            kind: "PERCENT",
            value: 1.5,
            base: "BEFORE_VAT",
          },
        ],
        loanConfig: null,
        installments: [
          {
            order: 1,
            label: "Đợt 1",
            timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 7 },
            buyerPercent: 95,
            bankPercent: 0,
            includeKpbt: false,
          },
        ],
        notes: [],
      },
      {
        code: "HTLS_24",
        name: "Vay HTLS 24 tháng",
        category: "HTLS_LOAN",
        applicableUnitTypes: [],
        depositAmount: 100_000_000,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [],
        loanConfig: {
          maxLtvPercent: 70,
          htlsLtvPercent: 65,
          htlsMonths: 24,
          htlsRate: 0,
          floatingInterestRate: 10.5,
          loanTermYears: 20,
          prepaymentFeePercent: 0,
        },
        installments: [
          {
            order: 1,
            label: "Đợt 1",
            timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 7 },
            buyerPercent: 30,
            bankPercent: 65,
            includeKpbt: false,
          },
        ],
        notes: [],
      },
    ],
  });
  assert.equal(mActivePolicy.salesPolicySummary?.source, "ACTIVE_POLICY");
  assert.equal(mActivePolicy.salesPolicySummary?.versionLabel, "CSBH-2026-Q4");
  assert.equal(mActivePolicy.salesPolicySummary?.maxEarlyDiscountPercent, 12);
  assert.equal(mActivePolicy.salesPolicySummary?.maxHtlsMonths, 24);
  assert.equal(mActivePolicy.salesPolicySummary?.maxHtlsLtvPercent, 65);
  assert.equal(mActivePolicy.salesPolicySummary?.maxLtvPercent, 70);
  assert.deepEqual(mActivePolicy.salesPolicySummary?.highlights, [
    "Chiết khấu TTS đến 12%",
    "HTLS 0% trong 24 tháng (vay 65%)",
    "Hỗ trợ vay tối đa 70%",
  ]);

  const mActivePolicyRunnerUp = {
    ...m2,
    slug: "runner-up",
    name: "Runner Up",
    referencePricePerSqm: 120_000_000,
    legalVerifiedCount: 1,
    legalApplicableCount: 6,
    legalCompletionPercent: 17,
    salesPolicySummary: {
      source: "ACTIVE_POLICY" as const,
      versionLabel: "CSBH-RU",
      effectiveTo: null,
      maxEarlyDiscountPercent: 8,
      maxHtlsMonths: 18,
      maxHtlsLtvPercent: 60,
      maxLtvPercent: 70,
      highlights: ["Chiết khấu TTS đến 8%"],
    },
  };

  const fullBenchmark = computeComparisonBenchmark([
    mActivePolicy,
    mActivePolicyRunnerUp,
  ]);
  assert.equal(fullBenchmark.bestPriceSlug, "runner-up");
  assert.equal(fullBenchmark.bestLegalSlug, mActivePolicy.slug);
  assert.equal(fullBenchmark.bestDiscountSlug, mActivePolicy.slug);
  assert.equal(fullBenchmark.bestHtlsSlug, mActivePolicy.slug);
  assert.equal(fullBenchmark.highlights.length, 3);
  assert.equal(fullBenchmark.highlights[2]?.label, "Chiết khấu TTS cao nhất");
  assert.equal(fullBenchmark.highlights[2]?.metric, "Đến 12%");

  const tiedBenchmark = computeComparisonBenchmark([
    mActivePolicy,
    {
      ...mActivePolicy,
      slug: "tied-project",
      name: "Tied Project",
    },
  ]);
  assert.equal(tiedBenchmark.bestPriceSlug, null);
  assert.equal(tiedBenchmark.bestLegalSlug, null);
  assert.equal(tiedBenchmark.bestDiscountSlug, null);
  assert.equal(tiedBenchmark.bestHtlsSlug, null);
  assert.equal(tiedBenchmark.highlights.length, 0);

  assert.deepEqual(buildSuggestedComparisonPairs([]), []);
  assert.deepEqual(
    buildSuggestedComparisonPairs([
      { slug: "only-one", name: "Only One", location: "Tây Hồ, Hà Nội" },
    ]),
    [],
  );

  const areaPairs = buildSuggestedComparisonPairs(
    [
      { slug: "p-a", name: "Project A", location: "Phường Xuân La, Tây Hồ, Hà Nội" },
      { slug: "p-b", name: "Project B", location: "Cầu Giấy, Hà Nội" },
      { slug: "p-c", name: "Project C", location: "Tây Hồ, Hà Nội" },
      { slug: "p-d", name: "Project D", location: "Nam Từ Liêm, Hà Nội" },
    ],
    2,
  );
  assert.equal(areaPairs.length, 2);
  assert.deepEqual(areaPairs[0]?.slugs, ["p-a", "p-c"]);
  assert.equal(areaPairs[0]?.reason, "Cùng khu vực Tây Hồ");
  assert.deepEqual(areaPairs[1]?.slugs, ["p-a", "p-b"]);
  assert.equal(areaPairs[1]?.reason, null);

  // Unit category classification & low-rise precedence over bedroom count
  assert.equal(
    classifyCompareUnitCategory({ unitType: "Studio", bedroom: 0 }),
    "1pn",
  );
  assert.equal(
    classifyCompareUnitCategory({ unitType: "1PN + 1", bedroom: 1 }),
    "1pn",
  );
  assert.equal(
    classifyCompareUnitCategory({ unitType: "2 Phòng ngủ", bedroom: 2 }),
    "2pn",
  );
  assert.equal(
    classifyCompareUnitCategory({ unitType: "Căn 3PN góc", bedroom: 3 }),
    "3pn",
  );
  assert.equal(
    classifyCompareUnitCategory({ unitType: "Penthouse", bedroom: 4 }),
    "4pn_plus",
  );
  assert.equal(
    classifyCompareUnitCategory({ unitType: "Biệt thự Đơn lập", bedroom: 5 }),
    "low_rise",
  );
  assert.equal(
    classifyCompareUnitCategory({ unitType: "Boutique Shophouse", bedroom: 3 }),
    "low_rise",
  );

  // PRICING_TABLE text range parsers
  assert.deepEqual(parseAreaRangeText("68–82 m²"), { min: 68, max: 82 });
  assert.deepEqual(parseAreaRangeText("140–180 m² đất"), { min: 140, max: 180 });
  assert.deepEqual(parsePricePerSqmRangeText("94 – 98 tr/m²"), {
    min: 94_000_000,
    max: 98_000_000,
  });
  assert.deepEqual(parsePricePerSqmRangeText("Từ 104 tr/m²"), {
    min: 104_000_000,
    max: 104_000_000,
  });

  // URL param normalization & href building
  assert.equal(normalizeCompareUnitCategory("2PN"), "2pn");
  assert.equal(normalizeCompareUnitCategory("invalid"), "all");
  assert.equal(
    buildCompareProjectsHref(["a", "b"], "all"),
    "/projects/compare?slugs=a,b",
  );
  assert.equal(
    buildCompareProjectsHref(["a", "b"], "2pn"),
    "/projects/compare?slugs=a,b&unit=2pn",
  );

  // Breakdown extraction from FLOOR_PLAN (with equity ratio from ACTIVE_POLICY vs default 30%)
  assert.equal(mActivePolicy.unitBreakdowns["2pn"]?.source, "FLOOR_PLAN");
  assert.equal(
    mActivePolicy.unitBreakdowns["2pn"]?.totalPriceLabel,
    "11,5 tỷ",
  );
  assert.equal(mActivePolicy.unitBreakdowns["2pn"]?.equityRatioPercent, 30);
  assert.equal(
    mActivePolicy.unitBreakdowns["2pn"]?.equitySource,
    "ACTIVE_POLICY",
  );
  assert.equal(
    mActivePolicy.unitBreakdowns["2pn"]?.estimatedEquityLabel,
    "~3,4 tỷ",
  );
  assert.equal(mActivePolicy.unitBreakdowns["2pn"]?.representativeUnitId, "p1");

  // Pricing table fallback + REFERENCE_30 equity estimate
  const pricingFallbackProject: ProjectDetail = {
    ...minimalProject,
    slug: "pt-fallback",
    name: "Pricing Fallback Tower",
    page: {
      version: 1,
      blocks: [
        {
          id: "pt-1",
          type: "PRICING_TABLE",
          data: {
            heading: "Bảng giá",
            subHeading: "Tham khảo",
            priceList: [
              {
                unitType: "Căn hộ 2 phòng ngủ",
                minPrice: 6_500_000_000,
                maxPrice: 7_800_000_000,
                areaRange: "68–82 m²",
                pricePerSqmRange: "94 – 98 tr/m²",
                status: "available",
              },
            ],
          },
        },
        {
          id: "fl-1",
          type: "FINANCIAL_LAB",
          data: {
            heading: "Tính dòng tiền",
            description: "Mô phỏng dòng tiền dự kiến",
            defaultPropertyPrice: 7_000_000_000,
            defaultMonthlyRent: 28_000_000,
            paymentOptions: {
              earlyDiscountPercent: 8,
              gracePeriodMonths: 18,
              maxLtvPercent: 65,
              promoInterestRate: 0,
              floatingInterestRate: 10.5,
              loanTermYears: 20,
            },
          },
        },
      ],
    },
  };
  const mPricingFallback = extractProjectComparisonMetrics(
    pricingFallbackProject,
  );
  assert.equal(mPricingFallback.hasFinancialLab, true);
  assert.equal(mPricingFallback.unitBreakdowns["2pn"]?.source, "PRICING_TABLE");
  assert.equal(
    mPricingFallback.unitBreakdowns["2pn"]?.totalPriceLabel,
    "6,5 – 7,8 tỷ",
  );
  assert.equal(
    mPricingFallback.unitBreakdowns["2pn"]?.equitySource,
    "REFERENCE_30",
  );
  assert.equal(
    mPricingFallback.unitBreakdowns["2pn"]?.estimatedEquityLabel,
    "~2 – 2,3 tỷ",
  );
  assert.equal(
    mPricingFallback.unitBreakdowns["2pn"]?.referencePricePerSqm,
    96_000_000,
  );
  assert.equal(
    mPricingFallback.unitBreakdowns["2pn"]?.areaRangeLabel,
    "68 – 82 m²",
  );

  // Unit category options & projection
  const unitOptions = getAvailableCompareUnitCategories([
    mActivePolicy,
    mPricingFallback,
    m3,
  ]);
  const option2pn = unitOptions.find((option) => option.category === "2pn");
  assert.equal(option2pn?.matchedProjectCount, 2);
  assert.equal(option2pn?.totalProjectCount, 3);

  const projected2pn = applyUnitCategoryToComparison(
    [mActivePolicy, mPricingFallback, m3],
    "2pn",
  );
  assert.equal(projected2pn.effectiveUnitCategory, "2pn");
  assert.equal(projected2pn.matchedProjectCount, 2);
  assert.equal(projected2pn.benchmark.itemsWithPriceCount, 2);
  assert.equal(projected2pn.benchmark.bestPriceSlug, "pt-fallback");
  assert.equal(
    projected2pn.benchmark.highlights.find((h) => h.key === "price")?.label,
    "Đơn giá 2PN mềm nhất",
  );
  assert.equal(projected2pn.items[2]?.activeUnitBreakdown, null);
  assert.equal(projected2pn.items[2]?.referencePricePerSqm, null);

  // Single-project match hides bestPriceSlug / highlights for price
  const projected3pn = applyUnitCategoryToComparison(
    [mActivePolicy, mPricingFallback],
    "3pn",
  );
  assert.equal(projected3pn.effectiveUnitCategory, "3pn");
  assert.equal(projected3pn.matchedProjectCount, 1);
  assert.equal(projected3pn.benchmark.bestPriceSlug, null);

  // Zero-project match falls back gracefully to "all"
  const projectedLowRise = applyUnitCategoryToComparison(
    [mActivePolicy, mPricingFallback],
    "low_rise",
  );
  assert.equal(projectedLowRise.effectiveUnitCategory, "all");
  assert.equal(projectedLowRise.activeUnitLabel, null);
});

test("watchlist lead schemas enforce intent rules, email-or-phone requirement, and backward-compatible AdminLead", () => {
  // CONSULTATION still requires valid phone
  assert.equal(
    createLeadInputSchema.safeParse({
      fullName: "Nguyễn Văn A",
      email: "a@example.com",
      phone: "",
    }).success,
    false,
  );

  // WATCHLIST allows email alone or phone alone, rejects when both missing
  const emailOnlyWatchlist = createLeadInputSchema.safeParse({
    fullName: "Khách theo dõi",
    intent: "WATCHLIST",
    email: "watch@example.com",
    watchlistTopics: ["PRICE_UPDATE", "LEGAL_MILESTONE"],
  });
  assert.equal(emailOnlyWatchlist.success, true);

  const phoneOnlyWatchlist = subscribeWatchlistInputSchema.safeParse({
    phone: "0912345678",
    projectId: "11111111-1111-4111-8111-111111111111",
    watchlistTopics: ["CONSTRUCTION_PROGRESS"],
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(phoneOnlyWatchlist.success, true);
  if (phoneOnlyWatchlist.success) {
    assert.equal(phoneOnlyWatchlist.data.fullName, "Khách theo dõi dự án");
  }

  const missingContactWatchlist = subscribeWatchlistInputSchema.safeParse({
    projectId: "11111111-1111-4111-8111-111111111111",
    watchlistTopics: ["PRICE_UPDATE"],
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(missingContactWatchlist.success, false);

  const emptyTopicsWatchlist = subscribeWatchlistInputSchema.safeParse({
    email: "watch@example.com",
    projectId: "11111111-1111-4111-8111-111111111111",
    watchlistTopics: [],
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(emptyTopicsWatchlist.success, false);

  // Legacy AdminLead row without intent/watchlistTopics defaults cleanly
  const legacyLead = adminLeadSchema.parse({
    id: "92c88ec3-0f14-4706-9a86-36cbf68e1cdb",
    fullName: "Legacy Lead",
    phone: "0901234567",
    status: "NEW",
    createdAt: "2026-10-01T00:00:00.000Z",
  });
  assert.equal(legacyLead.intent, "CONSULTATION");
  assert.equal(legacyLead.watchlistTopics, null);

  // work_feedback allows email-only or phone-only without forcing mandatory phone
  const emailOnlyFeedback = submitWorkFeedbackFormSchema.safeParse({
    fullName: "Ban Quản trị Tòa A",
    email: "bqt@example.com",
    message: "Phí quản lý thực tế đã điều chỉnh lên 14.000đ/m2 từ T1/2027.",
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(emailOnlyFeedback.success, true);

  const missingContactFeedback = submitWorkFeedbackFormSchema.safeParse({
    fullName: "Ban Quản trị",
    message: "Gửi nội dung góp ý nhưng thiếu email và số điện thoại.",
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(missingContactFeedback.success, false);

  const workFeedbackLead = createLeadInputSchema.safeParse({
    fullName: "Đối tác CĐT",
    email: "partner@example.com",
    phone: "",
    intent: "CONSULTATION",
    interestData: { kind: "work_feedback" },
  });
  assert.equal(workFeedbackLead.success, true);

  // Site contact settings validation & resolution
  const parsedSiteContact = siteContactSettingsInputSchema.parse({
    phoneDisplay: "0912 345 678",
    email: "TEAM@HOSOCHUNGCU.COM",
    zaloUrl: "https://zalo.me/0912345678",
    facebookUrl: "",
  });
  assert.equal(parsedSiteContact.email, "team@hosochungcu.com");
  assert.equal(parsedSiteContact.facebookUrl, null);

  const resolvedContact = buildResolvedSiteContact(parsedSiteContact);
  assert.equal(resolvedContact.phoneRaw, "0912345678");
  assert.equal(resolvedContact.phoneE164, "+84912345678");
  assert.equal(resolvedContact.mailtoHref, "mailto:team@hosochungcu.com");
  assert.equal(resolvedContact.socialLinks.length, 1);

  const invalidSiteContact = siteContactSettingsInputSchema.safeParse({
    phoneDisplay: "123",
    email: "invalid-email",
  });
  assert.equal(invalidSiteContact.success, false);
});

test("PROJECT_OVERVIEW block schema parses full overview and defaults safely", () => {
  const minimal = projectOverviewBlockDataSchema.parse({});
  assert.ok(minimal.heading.length > 0);
  assert.deepEqual(minimal.keyFacts, []);
  assert.deepEqual(minimal.highlights, []);

  const block = projectBlockSchema.parse({
    id: "ov-1",
    type: "PROJECT_OVERVIEW",
    data: {
      tagline: "Tổng quan",
      heading: "Quy hoạch tổng thể",
      leadParagraph: "Mô tả nổi bật",
      content: "Đoạn 1\n\nĐoạn 2",
      keyFacts: [{ label: "Chủ đầu tư", value: "CapitaLand" }],
      highlights: ["Mật độ thấp"],
    },
  });
  assert.equal(block.type, "PROJECT_OVERVIEW");
  if (block.type === "PROJECT_OVERVIEW") {
    assert.equal(block.data.keyFacts.length, 1);
    assert.equal(block.data.highlights[0], "Mật độ thấp");
  }
});

test("SEO JSON-LD builders emit valid BreadcrumbList and CollectionPage schemas", () => {
  const breadcrumb = createBreadcrumbSchema([
    { name: "Trang chủ", path: "/" },
    { name: "Dự án", path: "/projects" },
  ]);
  assert.equal(breadcrumb["@type"], "BreadcrumbList");
  assert.equal(breadcrumb.itemListElement.length, 2);
  assert.equal(breadcrumb.itemListElement[0]?.position, 1);
  assert.ok(breadcrumb.itemListElement[1]?.item.endsWith("/projects"));

  const collection = createCollectionPageSchema({
    name: "Danh mục",
    description: "Mô tả",
    path: "/projects",
    items: [{ name: "Dự án A", path: "/projects/du-an-a", description: "Chi tiết" }],
  });
  assert.equal(collection["@type"], "CollectionPage");
  assert.equal(collection.mainEntity["@type"], "ItemList");
  assert.equal(collection.mainEntity.numberOfItems, 1);
  assert.ok(collection.mainEntity.itemListElement[0]?.url.endsWith("/projects/du-an-a"));
});

test("formatLegalDossierProgressLabel returns formatted milestone count or null", () => {
  assert.equal(formatLegalDossierProgressLabel(null), null);
  assert.equal(
    formatLegalDossierProgressLabel({ milestones: [], summaryNote: "" }),
    null,
  );
  const label = formatLegalDossierProgressLabel({
    milestones: [
      {
        key: "INVESTMENT_POLICY",
        label: "Chủ trương",
        status: "VERIFIED",
        documentNumber: "QD-123",
      },
      {
        key: "MASTER_PLAN_1_500",
        label: "1/500",
        status: "PENDING",
      },
    ],
  });
  assert.ok(label && label.includes("1/"));
});

test("Tay Ho filters: matchesProjectQueryFilters filters productType, budget, minLegalMilestones, and search", () => {
  const fullLegalDossier = normalizeLegalDossier({
    summaryNote: "Đủ 6/6 mốc",
    milestones: LEGAL_MILESTONE_DEFINITIONS.map((def) => ({
      key: def.key,
      label: def.label,
      status: "VERIFIED" as const,
    })),
  });
  const fiveLegalDossier = normalizeLegalDossier({
    summaryNote: "Đạt 5/6 mốc",
    milestones: LEGAL_MILESTONE_DEFINITIONS.slice(0, 5).map((def) => ({
      key: def.key,
      label: def.label,
      status: "VERIFIED" as const,
    })),
  });

  const villa = {
    ...buildCompleteProject({
      name: "Biệt thự Ciputra Khu K-T",
      slug: "biet-thu-ciputra-khu-k-t",
      location: "KĐT Ciputra, Tây Hồ, Hà Nội",
    }),
    productType: "LOW_RISE" as const,
    minPriceBillion: 48,
    maxPriceBillion: 85,
    legalDossier: fullLegalDossier,
  };

  const apartment = {
    ...buildCompleteProject({
      name: "Starlake The Prime K8CT1",
      slug: "starlake-the-prime-k8ct1",
      location: "Starlake Tây Hồ Tây, Hà Nội",
    }),
    productType: "APARTMENT" as const,
    minPriceBillion: 14,
    maxPriceBillion: 24,
    legalDossier: fiveLegalDossier,
  };

  assert.equal(matchesProjectQueryFilters(villa, { productType: "LOW_RISE" }), true);
  assert.equal(matchesProjectQueryFilters(apartment, { productType: "LOW_RISE" }), false);
  assert.equal(matchesProjectQueryFilters(apartment, { budget: "under_15" }), true);
  assert.equal(matchesProjectQueryFilters(apartment, { budget: "over_50" }), false);
  assert.equal(matchesProjectQueryFilters(villa, { budget: "over_50" }), true);
  assert.equal(matchesProjectQueryFilters(apartment, { minLegalMilestones: 5 }), true);
  assert.equal(matchesProjectQueryFilters(apartment, { minLegalMilestones: 6 }), false);
  assert.equal(matchesProjectQueryFilters(villa, { minLegalMilestones: 6 }), true);
  assert.equal(matchesProjectQueryFilters(villa, { search: "ciputra" }), true);
  assert.equal(matchesProjectQueryFilters(villa, { search: "starlake" }), false);
});

test("Stress-test engine: calculateInterestStressScenarios returns 8.5%, 11%, 12.5% tiers with safety levels", () => {
  const highLeverage = calculateInterestStressScenarios({
    loanAmount: 10_000_000_000,
    loanTermYears: 20,
    netMonthlyRent: 35_000_000,
  });

  assert.equal(highLeverage.length, 3);
  assert.deepEqual(
    highLeverage.map((item) => item.rate),
    [8.5, 11, 12.5],
  );
  const [promo, float, stress] = highLeverage;
  assert.ok(promo && float && stress);
  assert.ok(stress.monthlyPayment > float.monthlyPayment);
  assert.ok(float.monthlyPayment > promo.monthlyPayment);
  assert.equal(stress.safetyLevel, "RISK");
  assert.ok(stress.monthlyGap > promo.monthlyGap);

  const conservative = calculateInterestStressScenarios({
    loanAmount: 2_000_000_000,
    loanTermYears: 20,
    netMonthlyRent: 40_000_000,
  });
  const [lowPromo, , lowStress] = conservative;
  assert.ok(lowPromo && lowStress);
  assert.equal(lowPromo.monthlyGap, 0);
  assert.equal(lowPromo.safetyLevel, "SAFE");
  assert.equal(lowStress.monthlyGap, 0);
  assert.equal(lowStress.safetyLevel, "SAFE");
});

test("PDF report data: createInvestmentReportData rounds ROE to at most 2 decimals", () => {
  const input = {
    price: 18_000_000_000,
    loanPcnt: 50,
    interest: 10.5,
    loanTerm: 20,
    rent: 55_000_000,
    appreciation: 5,
    opexPcnt: 10,
    forecastYears: 5,
  };
  const calculation = calculateInvestment(input);
  const report = createInvestmentReportData(input, calculation);

  assert.equal(report.roe, Number(calculation.roe.toFixed(2)));
  assert.ok(!String(report.roe).includes("00000"), "ROE must not leak raw float precision");
});

test("Mapbox location helpers: extracts coordinates, resolves fallbacks, formats compact price pills, and checks bounds", () => {
  const fromBlocks = extractCoordinatesFromBlocks([
    { id: "overview", type: "PROJECT_OVERVIEW", data: {} },
    {
      id: "loc",
      type: "LOCATION",
      data: {
        mapConfig: {
          lat: 21.057,
          lng: 105.788,
          address: "Lô K8CT1, Starlake Tây Hồ Tây",
        },
      },
    },
  ]);
  assert.deepEqual(fromBlocks, {
    lat: 21.057,
    lng: 105.788,
    address: "Lô K8CT1, Starlake Tây Hồ Tây",
    approximate: false,
  });

  assert.equal(
    extractCoordinatesFromBlocks([
      { id: "bad", type: "LOCATION", data: { mapConfig: { lat: 99, lng: 105.8 } } },
    ]),
    null,
  );

  const fallback = resolveProjectCoordinates({
    location: "Ciputra, Phú Thượng, Tây Hồ, Hà Nội",
  });
  assert.ok(fallback);
  assert.equal(fallback.approximate, true);
  assert.equal(fallback.lat, 21.077);

  assert.equal(
    formatCompactPricePill({ minPriceBillion: 21.2, maxPriceBillion: 27.4 }),
    "21,2–27,4 tỷ",
  );
  assert.equal(
    formatCompactPricePill({ minPriceBillion: 62, maxPriceBillion: 98 }),
    "62–98 tỷ",
  );
  assert.equal(formatCompactPricePill({ priceRange: null }), "Xem giá");

  assert.equal(
    isCoordinateInBounds(
      { lat: 21.06, lng: 105.8 },
      { north: 21.08, south: 21.04, east: 105.83, west: 105.78 },
    ),
    true,
  );
  assert.equal(
    isCoordinateInBounds(
      { lat: 21.02, lng: 105.85 },
      { north: 21.08, south: 21.04, east: 105.83, west: 105.78 },
    ),
    false,
  );

  const overlapping = buildMappableProjects([
    buildCompleteProject({ id: "p1", slug: "p1", location: "Ciputra, Tây Hồ" }),
    buildCompleteProject({ id: "p2", slug: "p2", location: "Ciputra, Phú Thượng" }),
  ]);
  assert.equal(overlapping.length, 2);
  assert.notDeepEqual(
    overlapping[0]?.displayCoords,
    overlapping[1]?.displayCoords,
    "Overlapping fallback pins must be deterministically separated",
  );
});

test("Investment calculator consistency: amortizing monthly payment matches stress-test and ROE excludes principal payoff as expense", () => {
  const input = {
    price: 18_000_000_000,
    loanPcnt: 50,
    interest: 8.5,
    loanTerm: 20,
    rent: 55_000_000,
    appreciation: 6,
    opexPcnt: 10,
    forecastYears: 5,
  };
  const calc = calculateInvestment(input);
  const stress = calculateInterestStressScenarios({
    loanAmount: calc.loanAmount,
    loanTermYears: input.loanTerm,
    netMonthlyRent: calc.netRentMonthly,
  });
  const promo85 = stress.find((s) => s.rate === 8.5);
  assert.ok(promo85);
  assert.equal(
    Math.round(calc.totalMonthlyPayment),
    Math.round(promo85.monthlyPayment),
    "KPI monthly payment must match 8.5% stress-test card",
  );
  assert.equal(
    Math.round(calc.netCashflow),
    Math.round(promo85.netMonthlyCashflow),
    "KPI net cashflow must match 8.5% stress-test card",
  );
  assert.equal(
    Math.round(calc.totalProfit),
    Math.round(calc.totalCapitalGain + calc.totalNetRentAccumulated),
  );
  // Principal payoff builds equity rather than reducing net profit
  const naiveProfitSubtractingPrincipal =
    calc.totalCapitalGain + calc.netCashflow * 12 * input.forecastYears;
  assert.ok(
    calc.totalProfit > naiveProfitSubtractingPrincipal,
    "Total profit must not count repaid loan principal as an expense",
  );
});

test("Shared format helpers handle Vietnamese slugs, safe dates, nullable text, records, and query hrefs", () => {
  assert.equal(slugifyVietnamese("Đường Võ Chí Công — Tây Hồ!"), "duong-vo-chi-cong-tay-ho");
  assert.equal(isPlainRecord({ a: 1 }), true);
  assert.equal(isPlainRecord([]), false);
  assert.equal(isPlainRecord(null), false);
  assert.equal(normalizeNullableText("  abc  "), "abc");
  assert.equal(normalizeNullableText("   "), null);
  assert.equal(normalizeNullableText(undefined), undefined);
  assert.equal(formatViDate("not-a-date", "N/A"), "N/A");
  assert.equal(formatViDate(null, "Chưa rõ"), "Chưa rõ");
  assert.ok(formatViDate("2026-10-01T00:00:00.000Z").includes("2026"));
  assert.equal(
    buildQueryHref("/projects", { search: "Starlake", page: 1, empty: "", missing: undefined }),
    "/projects?search=Starlake",
  );
  assert.equal(
    buildQueryHref("/admin/projects", { featured: false, page: 2 }),
    "/admin/projects?featured=false&page=2",
  );
  assert.equal(buildQueryHref("/projects", { page: 1 }), "/projects");
});


test("Project lifestyle tags: normalize deduplicates/caps tags and filters match exact tag & search", () => {
  const normalized = normalizeProjectTags([
    "  Hạng   sang ",
    "hạng sang",
    "Không gian sống xanh",
    "",
    "Mật độ thấp",
    "Ven hồ Tây",
    "Cộng đồng Expat",
    "Gần tuyến Metro",
    "Tag thứ 7 bị cắt",
  ]);
  assert.deepEqual(normalized, [
    "Hạng sang",
    "Không gian sống xanh",
    "Mật độ thấp",
    "Ven hồ Tây",
    "Cộng đồng Expat",
    "Gần tuyến Metro",
  ]);
  assert.equal(matchesProjectTag(normalized, "hạng sang"), true);
  assert.equal(matchesProjectTag(normalized, "Siêu sang"), false);
  assert.equal(
    matchesProjectQueryFilters(
      {
        name: "Starlake K8CT1",
        tags: normalized,
        productType: "APARTMENT",
      },
      { tag: "Không gian sống xanh" },
    ),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(
      {
        name: "Starlake K8CT1",
        tags: normalized,
        productType: "APARTMENT",
      },
      { search: "sống xanh" },
    ),
    true,
  );
});

import {
  createArticleInputSchema,
  updateArticleInputSchema,
} from "@/features/insights/schemas";
import {
  mediaItemPayloadSchema,
  mediaListQuerySchema,
  mediaUsageSummarySchema,
} from "@/features/media/schemas";
import {
  createProjectInputSchema,
  parseAdminProjectListQuery,
  parseUpdateProjectEditorInput,
  parseUpdateProjectMetadataInput,
  parseUpdateProjectPageInput,
} from "@/features/projects/schemas";
import {
  addLeadNoteInputSchema,
  parseAdminLeadListQuery,
  parseUpdateLeadStatusInput,
  reopenLeadInputSchema,
  updateLeadFollowUpInputSchema,
} from "@/features/leads/schemas";
import {
  createAdminUserInputSchema,
  updateAdminUserInputSchema,
} from "@/features/users/schemas";

test("Admin project schemas & policies enforce transitions, completeness, and optimistic versions", () => {
  assert.equal(createProjectInputSchema.safeParse({ name: "A" }).success, false);
  const created = createProjectInputSchema.parse({ name: "  Starlake K8  " });
  assert.equal(created.name, "Starlake K8");

  const adminQuery = parseAdminProjectListQuery({
    publicationStatus: "DRAFT",
    completeness: "incomplete",
    featured: true,
    page: 1,
    limit: 20,
  });
  assert.equal(adminQuery.completeness, "incomplete");

  const meta = parseUpdateProjectMetadataInput({
    name: "Starlake K8 Updated",
    slug: "starlake-k8-updated",
    minPriceBillion: "",
    maxPriceBillion: "35.5",
    legalSourceUrl: "",
    tags: ["Hạng sang", "Ven hồ Tây"],
  });
  assert.equal(meta.minPriceBillion, null);
  assert.equal(meta.maxPriceBillion, 35.5);
  assert.equal(meta.legalSourceUrl, null);

  const pageUpdate = parseUpdateProjectPageInput({
    expectedVersion: 1,
    blocks: [],
  });
  assert.equal(pageUpdate.expectedVersion, 1);

  const editorPayload = parseUpdateProjectEditorInput({
    expectedProjectVersion: 2,
    expectedPageVersion: 2,
    blocks: [],
    requestedPublicationAction: "PUBLISH",
  });
  assert.equal(editorPayload.requestedPublicationAction, "PUBLISH");

  assert.throws(
    () => resolvePublicationTransition("DRAFT", null, "RESTORE_DRAFT"),
    /Không thể chuyển trạng thái/,
  );
  assert.throws(
    () => resolvePublicationTransition("ARCHIVED", null, "PUBLISH"),
    /Không thể chuyển trạng thái/,
  );

  const draftProject = buildCompleteProject({
    publicationStatus: "DRAFT",
    publishedAt: null,
    description: "Quá ngắn",
  });
  assert.ok(getProjectCompletenessIssues(draftProject).length >= 2);
});

test("Admin lead schemas & lifecycle enforce status transitions, conflicts, reopen, and follow-up", () => {
  const query = parseAdminLeadListQuery({
    status: "NEW",
    intent: "WATCHLIST",
    followUp: "today",
    search: "Tây Hồ",
  });
  assert.equal(query.followUp, "today");

  const statusInput = parseUpdateLeadStatusInput({
    status: "CONTACTED",
    expectedStatus: "NEW",
    note: "Đã gọi xác nhận lịch xem nhà",
  });
  assert.equal(statusInput.status, "CONTACTED");

  assert.equal(
    resolveLeadStatusTransition({
      currentStatus: "CONTACTED",
      nextStatus: "FOLLOWING",
      expectedStatus: "CONTACTED",
    }),
    "FOLLOWING",
  );
  assert.equal(
    resolveLeadStatusTransition({
      currentStatus: "FOLLOWING",
      nextStatus: "CLOSED",
      expectedStatus: "FOLLOWING",
    }),
    "CLOSED",
  );
  assert.equal(
    resolveLeadStatusTransition({
      currentStatus: "NEW",
      nextStatus: "CANCELLED",
    }),
    "CANCELLED",
  );
  assert.throws(
    () =>
      resolveLeadStatusTransition({
        currentStatus: "CLOSED",
        nextStatus: "FOLLOWING",
      }),
    /Không thể chuyển trạng thái lead/,
  );
  assert.throws(
    () =>
      resolveLeadStatusTransition({
        currentStatus: "NEW",
        nextStatus: "CONTACTED",
        expectedStatus: "FOLLOWING",
      }),
    /409|tải lại/,
  );

  assert.throws(
    () =>
      resolveLeadReopen({
        currentStatus: "NEW",
        targetStatus: "FOLLOWING",
        reason: "Khách hỏi thêm",
      }),
    /Chỉ lead đã chốt hoặc đã hủy/,
  );
  assert.throws(
    () =>
      resolveLeadReopen({
        currentStatus: "CANCELLED",
        targetStatus: "FOLLOWING",
        reason: "ngắn",
      }),
    /tối thiểu 5 ký tự/,
  );

  assert.equal(
    addLeadNoteInputSchema.safeParse({ note: "a" }).success,
    false,
  );
  assert.equal(
    addLeadNoteInputSchema.safeParse({ note: "Khách chốt lịch gặp thứ 5" }).success,
    true,
  );

  const followUp = updateLeadFollowUpInputSchema.parse({
    assignedTo: "Nguyễn Thế Nam",
    followUpAt: "2026-12-20T09:30:00.000Z",
    priority: "HIGH",
  });
  assert.equal(followUp.priority, "HIGH");
  assert.equal(reopenLeadInputSchema.safeParse({ targetStatus: "CLOSED", reason: "Lý do hợp lệ" }).success, false);
});

test("Admin media validation, usage tracking, and schemas guard uploads & deletions", () => {
  const query = mediaListQuerySchema.parse({
    page: 1,
    limit: 24,
    folder: "projects",
    status: "ACTIVE",
  });
  assert.equal(query.folder, "projects");

  // Reject oversized or mismatched mime/extension
  assert.throws(
    () =>
      validateMediaUpload({
        originalname: "doc.pdf",
        mimetype: "application/pdf",
        size: 16 * 1024 * 1024,
        buffer: Buffer.from("%PDF-1.4"),
      }),
    /15MB|dung lượng/i,
  );

  const refs = findMediaReferencesInContent(
    {
      id: "m-shared",
      url: "/api/media/ho-so-chung-cu/projects/shared.webp",
      publicId: "ho-so-chung-cu/projects/shared.webp",
    },
    [
      {
        id: "11111111-1111-4111-8111-111111111112",
        name: "Dự án A",
        slug: "du-an-a",
        publicationStatus: "PUBLISHED",
        thumbnailUrl: "/api/media/ho-so-chung-cu/projects/shared.webp",
        page: null,
      },
    ],
    [
      {
        id: "11111111-1111-4111-8111-111111111113",
        title: "Bài viết B",
        slug: "bai-viet-b",
        status: "PUBLISHED",
        coverUrl: "/api/media/ho-so-chung-cu/general/other.webp",
        content: "Nhúng ảnh ![alt](/api/media/ho-so-chung-cu/projects/shared.webp)",
      },
    ],
  );
  assert.equal(refs.length, 2);

  const summary = mediaUsageSummarySchema.parse({
    mediaId: "11111111-1111-4111-8111-111111111111",
    inUse: true,
    referenceCount: refs.length,
    references: refs,
  });
  assert.equal(summary.referenceCount, 2);

  const unwrapped = mediaItemPayloadSchema.parse({
    data: {
      id: "11111111-1111-4111-8111-111111111111",
      publicId: "ho-so-chung-cu/projects/cover.png",
      url: "/api/media/ho-so-chung-cu/projects/cover.png",
      status: "DELETE_FAILED",
      deleteError: "R2 timeout",
      createdAt: "2026-10-01T00:00:00.000Z",
    },
  });
  assert.equal(unwrapped.status, "DELETE_FAILED");
});

test("Admin article & user schemas enforce editorial fields, password length, and RBAC", () => {
  assert.equal(
    createArticleInputSchema.safeParse({ title: "Ab", category: "Thị trường" }).success,
    false,
  );
  const articleCreate = createArticleInputSchema.parse({
    title: "Phân tích dòng tiền Tây Hồ 2026",
    category: "Đầu tư",
  });
  assert.equal(articleCreate.category, "Đầu tư");

  const validArticleUpdate = updateArticleInputSchema.safeParse({
    title: "Phân tích dòng tiền Tây Hồ 2026",
    slug: "phan-tich-dong-tien-tay-ho-2026",
    category: "Pháp lý",
    readTime: "7 phút đọc",
    cover: "/api/media/ho-so-chung-cu/general/cover.webp",
    excerpt: "Tóm tắt phân tích pháp lý và dòng tiền khu vực Tây Hồ.",
    summary:
      "Kết luận thẩm định chi tiết về pháp lý, tiến độ bàn giao và biên an toàn tài chính cho nhà đầu tư.",
    methodology: "Đối chiếu văn bản pháp lý công khai và mô hình dòng tiền chuẩn hóa.",
    content: "## Tổng quan\n\nNội dung phân tích chi tiết.",
    author: "Nguyễn Thế Nam",
    reviewer: "Lê Minh Châu",
    sources: [{ title: "Cổng thông tin quy hoạch", url: "https://hanoi.gov.vn" }],
    indexable: true,
    requestedAction: "PUBLISH",
  });
  assert.equal(validArticleUpdate.success, true);

  const highRiskNoReviewerIssues = getPostIndexabilityIssues({
    title: "Phân tích pháp lý dự án",
    date: "2026-10-01",
    category: "Pháp lý",
    readTime: "6 phút đọc",
    excerpt: "Tóm tắt",
    summary: "Đây là tóm tắt kết luận tối thiểu 40 ký tự cho bài phân tích pháp lý.",
    methodology: "Phương pháp đối chiếu hồ sơ pháp lý.",
    sources: [{ title: "Văn bản pháp luật", url: "https://chinhphu.vn" }],
    indexable: true,
    cover: "/window.svg",
  });
  assert.ok(highRiskNoReviewerIssues.length > 0);

  assert.equal(
    createAdminUserInputSchema.safeParse({
      email: "editor@hosochungcu.com",
      name: "Biên tập viên",
      role: "EDITOR",
      password: "short",
    }).success,
    false,
  );
  assert.equal(
    createAdminUserInputSchema.safeParse({
      email: "editor@hosochungcu.com",
      name: "Biên tập viên",
      role: "EDITOR",
      password: "SecurePassword#2026",
    }).success,
    true,
  );
  assert.equal(
    updateAdminUserInputSchema.parse({ role: "ADMIN", isActive: false }).isActive,
    false,
  );
  assert.equal(hasAdminPermission("ADMIN", "users:manage"), true);
  assert.equal(hasAdminPermission("EDITOR", "users:manage"), false);
});

test("Reverse safe budget: calculateReverseSafeBudget solves amortizing loan capacity and LTV <= 50% cap", () => {
  // Case 1: High monthly capacity -> maxSafeLoan exceeds equity, so recommendedLoan caps at equity (LTV 50%)
  const highCapacity = calculateReverseSafeBudget({
    equity: 4_000_000_000,
    maxMonthlyPayment: 55_000_000,
    stressInterestRate: 11,
    loanTermYears: 20,
    estimatedRent: 20_000_000,
  });

  const expectedCapacity = 55_000_000 + 20_000_000 * 0.9;
  assert.equal(highCapacity.effectiveMonthlyCapacity, expectedCapacity);
  assert.ok(highCapacity.maxSafeLoan > highCapacity.equity);
  assert.equal(highCapacity.recommendedLoan, highCapacity.equity);
  assert.equal(highCapacity.safeBudgetMin, 8_000_000_000);
  assert.equal(
    highCapacity.safeBudgetMax,
    highCapacity.equity + highCapacity.maxSafeLoan,
  );
  assert.ok(highCapacity.safeBudgetMax > highCapacity.safeBudgetMin);
  assert.ok(highCapacity.effectiveLtvPercent > 50);

  // Verify exact inverse with forward 11% stress-test amortizing formula
  const roundTripStress = calculateInterestStressScenarios({
    loanAmount: highCapacity.maxSafeLoan,
    loanTermYears: 20,
    netMonthlyRent: 0,
  });
  const tier11 = roundTripStress.find((tier) => tier.rate === 11);
  assert.ok(tier11);
  assert.ok(
    Math.abs(tier11.monthlyPayment - expectedCapacity) < 1,
    `Expected amortizing payment ${tier11.monthlyPayment} to match ${expectedCapacity}`,
  );

  // Case 2: High equity, modest monthly payment -> maxSafeLoan < equity
  const conservative = calculateReverseSafeBudget({
    equity: 12_000_000_000,
    maxMonthlyPayment: 30_000_000,
    stressInterestRate: 11,
    loanTermYears: 20,
  });
  assert.ok(conservative.maxSafeLoan < conservative.equity);
  assert.equal(conservative.recommendedLoan, conservative.maxSafeLoan);
  assert.equal(conservative.safeBudgetMin, conservative.safeBudgetMax);
  assert.ok(conservative.effectiveLtvPercent > 0 && conservative.effectiveLtvPercent < 50);

  // Case 3: Zero monthly capacity & zero rent -> 0 loan, safe budget equals equity
  const cashOnly = calculateReverseSafeBudget({
    equity: 5_000_000_000,
    maxMonthlyPayment: 0,
    stressInterestRate: 11,
    loanTermYears: 20,
  });
  assert.equal(cashOnly.maxSafeLoan, 0);
  assert.equal(cashOnly.recommendedLoan, 0);
  assert.equal(cashOnly.safeBudgetMin, 5_000_000_000);
  assert.equal(cashOnly.safeBudgetMax, 5_000_000_000);
  assert.equal(cashOnly.effectiveLtvPercent, 0);

  // Case 4: Coupled 12-month emergency reserve + 2% KPBT with cashflow bottleneck (6B equity, 40M/mo, 11%/20y)
  const bufferedCashflow = calculateReverseSafeBudget({
    equity: 6_000_000_000,
    maxMonthlyPayment: 40_000_000,
    stressInterestRate: 11,
    loanTermYears: 20,
    reserveMonths: 12,
    hiddenCostPercent: 2,
  });
  assert.equal(bufferedCashflow.limitingFactor, "cashflow");
  assert.ok(Math.abs(bufferedCashflow.reserveAtMax - 480_000_000) < 1);
  assert.equal(bufferedCashflow.recommendedLoan, bufferedCashflow.maxSafeLoan);
  assert.equal(bufferedCashflow.safeBudgetMin, bufferedCashflow.safeBudgetMax);
  assert.ok(
    Math.abs(
      bufferedCashflow.usableEquityForMin +
        bufferedCashflow.hiddenCostMin +
        bufferedCashflow.reserveAtMin -
        6_000_000_000,
    ) < 1,
  );
  assert.ok(bufferedCashflow.recommendedLtvPercent < 50);
  assert.ok(bufferedCashflow.decliningFirstMonthAtRecommended > 50_000_000);

  // Case 5: Coupled 12-month reserve + 2% KPBT on high-income first-time buyer (2B equity, 120M/mo, 8.5%/20y)
  // Must hit 70% bank LTV cap with realistic actual-payment reserve & unlocked 12-month roadmap
  const highEarner70 = calculateReverseSafeBudget({
    equity: 2_000_000_000,
    maxMonthlyPayment: 120_000_000,
    stressInterestRate: 8.5,
    loanTermYears: 20,
    reserveMonths: 12,
    hiddenCostPercent: 2,
    maxBankLtvPercent: 70,
  });
  assert.equal(highEarner70.limitingFactor, "ltv_cap");
  assert.ok(Math.abs(highEarner70.recommendedLtvPercent - 50) < 0.0001);
  assert.ok(Math.abs(highEarner70.effectiveLtvPercent - 70) < 0.0001);
  assert.ok(
    highEarner70.safeBudgetMin > 3_400_000_000 &&
      highEarner70.safeBudgetMin < 3_600_000_000,
  );
  assert.ok(
    highEarner70.safeBudgetMax > 5_000_000_000 &&
      highEarner70.safeBudgetMax < 5_200_000_000,
  );
  assert.ok(
    Math.abs(
      highEarner70.usableEquityForMax +
        highEarner70.hiddenCostMax +
        highEarner70.reserveAtMax -
        2_000_000_000,
    ) < 1,
  );
  assert.ok(highEarner70.reserveAtMax > highEarner70.reserveAtMin);
  assert.ok(highEarner70.monthlySurplusAtMax > 80_000_000);
  assert.ok(highEarner70.unlockedBudgetIn12Months > highEarner70.safeBudgetMax);

  const highEarner80 = calculateReverseSafeBudget({
    equity: 2_000_000_000,
    maxMonthlyPayment: 120_000_000,
    stressInterestRate: 8.5,
    loanTermYears: 20,
    reserveMonths: 12,
    hiddenCostPercent: 2,
    maxBankLtvPercent: 80,
  });
  assert.equal(highEarner80.limitingFactor, "ltv_cap");
  assert.ok(Math.abs(highEarner80.effectiveLtvPercent - 80) < 0.0001);
  assert.ok(highEarner80.safeBudgetMax > highEarner70.safeBudgetMax);

  // Case 6: Coupled formula automatically downsizes loan on small equity (500M) without zero-shortfall dead-end
  const smallEquityCoupled = calculateReverseSafeBudget({
    equity: 500_000_000,
    maxMonthlyPayment: 50_000_000,
    stressInterestRate: 11,
    loanTermYears: 20,
    reserveMonths: 12,
    hiddenCostPercent: 2,
  });
  assert.equal(smallEquityCoupled.limitingFactor, "ltv_cap");
  assert.ok(Math.abs(smallEquityCoupled.effectiveLtvPercent - 70) < 0.0001);
  assert.ok(smallEquityCoupled.safeBudgetMax > 1_000_000_000);
  assert.ok(
    Math.abs(
      smallEquityCoupled.usableEquityForMax +
        smallEquityCoupled.hiddenCostMax +
        smallEquityCoupled.reserveAtMax -
        500_000_000,
    ) < 1,
  );
  assert.ok(smallEquityCoupled.monthlyPaymentAtMax < 15_000_000);
});

test("Analysis shareable URL: parseAnalysisSearchParams clamps bounds and round-trips buildAnalysisSharePath", () => {
  // Invalid & out-of-range values should safely clamp or fallback
  const clamped = parseAnalysisSearchParams({
    mode: "unknown",
    price: "500000000", // below 1.5B min
    loan: "95", // above 80% max
    rate: "25", // above 15% max
    term: "2", // below 5y min
    rent: "999000000", // above 250M max
    equity: "100000000", // below 500M min
    cap: "500000000", // above 200M max
    ref: `   Starlake   3PN   ${"A".repeat(100)}   `,
  });

  assert.equal(clamped.mode, "forward");
  assert.equal(clamped.price, 1_500_000_000);
  assert.equal(clamped.loan, 80);
  assert.equal(clamped.rate, 15);
  assert.equal(clamped.term, 5);
  assert.equal(clamped.rent, 250_000_000);
  assert.equal(clamped.equity, 500_000_000);
  assert.equal(clamped.cap, 200_000_000);
  assert.ok(clamped.ref && clamped.ref.length === 80);
  assert.ok(clamped.ref.startsWith("Starlake 3PN A"));

  // Round-trip forward mode
  const forwardPath = buildAnalysisSharePath({
    mode: "forward",
    price: 10_000_000_000,
    loan: 45,
    rate: 9.2,
    term: 15,
    rent: 42_000_000,
    ref: "Heritage West Lake - Căn 2PN",
  });
  assert.ok(forwardPath.startsWith("/analysis?"));
  const parsedForward = parseAnalysisSearchParams(
    new URLSearchParams(forwardPath.split("?")[1]),
  );
  assert.equal(parsedForward.mode, "forward");
  assert.equal(parsedForward.price, 10_000_000_000);
  assert.equal(parsedForward.loan, 45);
  assert.equal(parsedForward.rate, 9.2);
  assert.equal(parsedForward.term, 15);
  assert.equal(parsedForward.rent, 42_000_000);
  assert.equal(parsedForward.ref, "Heritage West Lake - Căn 2PN");

  // Round-trip reverse mode (including default 11% stress rate when omitted)
  const reverseDefaults = parseAnalysisSearchParams({ mode: "reverse" });
  assert.equal(reverseDefaults.mode, "reverse");
  assert.equal(reverseDefaults.rate, 11);
  assert.equal(reverseDefaults.rent, 0);
  assert.equal(reverseDefaults.buffer, true);
  assert.equal(reverseDefaults.maxLtv, 70);

  const reversePath = buildAnalysisSharePath({
    mode: "reverse",
    equity: 8_000_000_000,
    cap: 60_000_000,
    rate: 12.5,
    term: 25,
    rent: 25_000_000,
    buffer: false,
    maxLtv: 80,
    ref: "Gia đình anh Nam",
  });
  const parsedReverse = parseAnalysisSearchParams(
    new URLSearchParams(reversePath.split("?")[1]),
  );
  assert.equal(parsedReverse.mode, "reverse");
  assert.equal(parsedReverse.equity, 8_000_000_000);
  assert.equal(parsedReverse.cap, 60_000_000);
  assert.equal(parsedReverse.rate, 12.5);
  assert.equal(parsedReverse.term, 25);
  assert.equal(parsedReverse.rent, 25_000_000);
  assert.equal(parsedReverse.buffer, false);
  assert.equal(parsedReverse.maxLtv, 80);
  assert.equal(parsedReverse.ref, "Gia đình anh Nam");
});

test("Expanded budget buckets: under_5, 5_10, 10_15 filter accurately, preserve under_15, and map via resolveBudgetBucketForPrice", () => {
  const studio4B = {
    name: "Căn hộ 1PN Tây Hồ",
    productType: "APARTMENT" as const,
    minPriceBillion: 3.6,
    maxPriceBillion: 4.8,
  };
  const mid8B = {
    name: "Căn hộ 2PN Ngoại Giao Đoàn",
    productType: "APARTMENT" as const,
    minPriceBillion: 6.5,
    maxPriceBillion: 9.2,
  };
  const upper12B = {
    name: "Căn hộ 3PN Starlake",
    productType: "APARTMENT" as const,
    minPriceBillion: 10.5,
    maxPriceBillion: 14.5,
  };

  assert.equal(matchesProjectQueryFilters(studio4B, { budget: "under_5" }), true);
  assert.equal(matchesProjectQueryFilters(studio4B, { budget: "5_10" }), false);
  assert.equal(matchesProjectQueryFilters(studio4B, { budget: "under_15" }), true);

  assert.equal(matchesProjectQueryFilters(mid8B, { budget: "under_5" }), false);
  assert.equal(matchesProjectQueryFilters(mid8B, { budget: "5_10" }), true);
  assert.equal(matchesProjectQueryFilters(mid8B, { budget: "10_15" }), false);
  assert.equal(matchesProjectQueryFilters(mid8B, { budget: "under_15" }), true);

  assert.equal(matchesProjectQueryFilters(upper12B, { budget: "5_10" }), false);
  assert.equal(matchesProjectQueryFilters(upper12B, { budget: "10_15" }), true);
  assert.equal(matchesProjectQueryFilters(upper12B, { budget: "15_30" }), false);
  assert.equal(matchesProjectQueryFilters(upper12B, { budget: "under_15" }), true);

  // BUDGET_FILTER_OPTIONS labels and legacy under_15 label resolution
  assert.deepEqual(
    BUDGET_FILTER_OPTIONS.map((item) => item.value),
    ["", "under_3", "3_5", "5_10", "10_15", "15_30", "30_50", "over_50"],
  );
  assert.equal(getBudgetBucketLabel("under_5"), "Dưới 5 tỷ");
  assert.equal(getBudgetBucketLabel("5_10"), "5 – 10 tỷ");
  assert.equal(getBudgetBucketLabel("10_15"), "10 – 15 tỷ");
  assert.equal(getBudgetBucketLabel("under_15"), "Dưới 15 tỷ");

  // Price VND -> ProjectBudgetBucket mapping
  assert.equal(resolveBudgetBucketForPrice(4_200_000_000), "3_5");
  assert.equal(resolveBudgetBucketForPrice(5_000_000_000), "5_10");
  assert.equal(resolveBudgetBucketForPrice(9_900_000_000), "5_10");
  assert.equal(resolveBudgetBucketForPrice(10_000_000_000), "10_15");
  assert.equal(resolveBudgetBucketForPrice(14_900_000_000), "10_15");
  assert.equal(resolveBudgetBucketForPrice(18_000_000_000), "15_30");
  assert.equal(resolveBudgetBucketForPrice(35_000_000_000), "30_50");
  assert.equal(resolveBudgetBucketForPrice(65_000_000_000), "over_50");
});

test("Budget alert watchlist schema: allows omitting projectId with budgetTier, equityBillion, and defaults watchlistTopics", () => {
  const budgetOnlyZalo = subscribeWatchlistInputSchema.safeParse({
    phone: "0987654321",
    budgetTier: "5 – 10 tỷ",
    equityBillion: 3.5,
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(budgetOnlyZalo.success, true);
  if (budgetOnlyZalo.success) {
    assert.equal(budgetOnlyZalo.data.projectId, undefined);
    assert.equal(budgetOnlyZalo.data.budgetTier, "5 – 10 tỷ");
    assert.equal(budgetOnlyZalo.data.equityBillion, 3.5);
    assert.deepEqual(budgetOnlyZalo.data.watchlistTopics, ["PRICE_UPDATE"]);
    assert.equal(budgetOnlyZalo.data.fullName, "Khách theo dõi dự án");
  }

  const budgetEmailOnly = subscribeWatchlistInputSchema.safeParse({
    email: "investor@example.com",
    fullName: "Chị Lan",
    budgetTier: "Dưới 5 tỷ",
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(budgetEmailOnly.success, true);

  const missingContact = subscribeWatchlistInputSchema.safeParse({
    budgetTier: "10 – 15 tỷ",
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(missingContact.success, false);

  const invalidEquity = subscribeWatchlistInputSchema.safeParse({
    phone: "0987654321",
    budgetTier: "5 – 10 tỷ",
    equityBillion: 999,
    clientRequestId: "8a7ab1af-5ad1-4cdd-aec9-c1a558b1b78d",
  });
  assert.equal(invalidEquity.success, false);
});

test("Location crow-flies helpers: computes distance, formats units, and builds GeoJSON LineString", () => {
  const project = { lat: 21.0772, lng: 105.8041 };
  const unis = { lat: 21.0748, lng: 105.8075 };
  const lotte = { lat: 21.0731, lng: 105.8124 };

  assert.equal(areCoordinatesDistinct(project, project), false);
  assert.equal(areCoordinatesDistinct(project, unis), true);
  assert.equal(areCoordinatesDistinct(project, null), false);

  const unisMeters = calculateCrowFliesMeters(project, unis);
  assert.ok(unisMeters > 400 && unisMeters < 500);
  assert.equal(formatCrowFliesDistance(unisMeters), "440 m");

  const lotteMeters = calculateCrowFliesMeters(project, lotte);
  assert.ok(lotteMeters >= 900 && lotteMeters <= 1100);
  assert.equal(formatCrowFliesDistance(1460), "1,5 km");
  assert.equal(formatCrowFliesDistance(18400), "18 km");

  const emptyGeo = buildCrowFliesLineFeature(project, project);
  assert.deepEqual(emptyGeo.features, []);

  const lineGeo = buildCrowFliesLineFeature(project, lotte);
  assert.equal(lineGeo.type, "FeatureCollection");
  assert.equal(lineGeo.features.length, 1);
  assert.deepEqual(lineGeo.features[0]?.geometry, {
    type: "LineString",
    coordinates: [
      [project.lng, project.lat],
      [lotte.lng, lotte.lat],
    ],
  });
});

test("POI catalog schemas validate seed data, inputs, coordinates, and update payloads", () => {
  assert.equal(POI_CATEGORIES.length, 6);
  for (const category of POI_CATEGORIES) {
    assert.equal(poiCategorySchema.safeParse(category).success, true);
  }
  assert.equal(poiCategorySchema.safeParse("Danh mục không hợp lệ").success, false);

  // All default seed landmarks conform to poiLandmarkSchema with unique slugs and regional hubs
  assert.ok(DEFAULT_SEED_POI_LANDMARKS.length >= 20);
  const slugs = new Set<string>();
  let regionalCount = 0;
  for (const landmark of DEFAULT_SEED_POI_LANDMARKS) {
    const parsed = poiLandmarkSchema.parse(landmark);
    assert.ok(!slugs.has(parsed.slug), `Duplicate seed slug: ${parsed.slug}`);
    slugs.add(parsed.slug);
    if (parsed.isRegional) regionalCount += 1;
  }
  assert.ok(regionalCount >= 2, "Seed catalog must include regional hubs (e.g., Nội Bài, Hồ Hoàn Kiếm)");

  // Create schema accepts valid Vietnamese POI and rejects short name or out-of-range coords
  const validCreate = createPoiLandmarkInputSchema.safeParse({
    name: "Công viên Starlake",
    category: "Công viên & Cảnh quan",
    address: "KĐT Tây Hồ Tây, Bắc Từ Liêm, Hà Nội",
    lat: 21.057,
    lng: 105.793,
    note: "Hồ điều hòa trung tâm",
    isRegional: false,
  });
  assert.equal(validCreate.success, true);

  assert.equal(
    createPoiLandmarkInputSchema.safeParse({
      name: "A",
      category: "Hạ tầng kết nối",
      lat: 21.05,
      lng: 105.8,
    }).success,
    false,
  );
  assert.equal(
    createPoiLandmarkInputSchema.safeParse({
      name: "Invalid Lat POI",
      category: "Hạ tầng kết nối",
      lat: 95,
      lng: 105.8,
    }).success,
    false,
  );
  assert.equal(
    createPoiLandmarkInputSchema.safeParse({
      name: "Invalid Lng POI",
      category: "Hạ tầng kết nối",
      lat: 21.05,
      lng: 185,
    }).success,
    false,
  );

  // Update schema requires at least one field
  assert.equal(updatePoiLandmarkInputSchema.safeParse({}).success, false);
  assert.equal(
    updatePoiLandmarkInputSchema.safeParse({ isRegional: true }).success,
    true,
  );

  // Suggest & recalculate schemas validate coordinate bounds and limits
  assert.equal(
    suggestPoisInputSchema.safeParse({
      lat: 21.0772,
      lng: 105.8041,
      maxRadiusKm: 5,
      useLiveRouting: false,
    }).success,
    true,
  );
  assert.equal(
    suggestPoisInputSchema.safeParse({
      lat: 21.0772,
      lng: 105.8041,
      maxRadiusKm: -1,
    }).success,
    false,
  );
  assert.equal(
    recalculatePoiDistancesInputSchema.safeParse({
      projectCoords: { lat: 21.0772, lng: 105.8041 },
      items: [{ key: "0:0", lat: 21.0757, lng: 105.8135 }],
    }).success,
    true,
  );
  assert.equal(
    recalculatePoiDistancesInputSchema.safeParse({
      projectCoords: { lat: 21.0772, lng: 105.8041 },
      items: [{ key: "", lat: 21.0757, lng: 105.8135 }],
    }).success,
    false,
  );
});

test("POI auto-distance estimation and ranking sort by proximity and always include regional hubs", () => {
  // Boundary & edge inputs always return at least 1 minute
  assert.equal(estimateDrivingMinutesFromMeters(0), 1);
  assert.equal(estimateDrivingMinutesFromMeters(-500), 1);
  assert.equal(estimateDrivingMinutesFromMeters(Number.NaN), 1);

  // Realistic monotonic Hanoi driving times across urban/arterial/corridor legs
  const shortMin = estimateDrivingMinutesFromMeters(450);
  const mediumMin = estimateDrivingMinutesFromMeters(2_500);
  const crossDistrictMin = estimateDrivingMinutesFromMeters(6_500);
  const airportMin = estimateDrivingMinutesFromMeters(16_000);
  assert.ok(shortMin >= 1 && shortMin <= 3, `Expected 1-3 min for 450m, got ${shortMin}`);
  assert.ok(mediumMin > shortMin && mediumMin <= 12, `Unexpected 2.5km estimate: ${mediumMin}`);
  assert.ok(
    crossDistrictMin > mediumMin && crossDistrictMin <= 25,
    `Unexpected 6.5km estimate: ${crossDistrictMin}`,
  );
  assert.ok(
    airportMin > crossDistrictMin && airportMin >= 30 && airportMin <= 50,
    `Unexpected 16km airport estimate: ${airportMin}`,
  );

  // Ciputra / Tay Ho project coordinate
  const ciputraCoords = { lat: 21.0772, lng: 105.8041 };

  // Tight 2 km radius excludes distant non-regional POIs (e.g., Bệnh viện E ~3.3 km)
  // while STILL including regional hubs (Sân bay Nội Bài ~16 km, Hồ Hoàn Kiếm ~7.4 km)
  const tightRanked = rankPoiSuggestionsForProject(
    ciputraCoords,
    DEFAULT_SEED_POI_LANDMARKS,
    { maxRadiusKm: 2 },
  );
  assert.ok(tightRanked.length > 0);

  // Strictly non-decreasing distanceMeters
  for (let i = 1; i < tightRanked.length; i += 1) {
    assert.ok(
      tightRanked[i]!.distanceMeters >= tightRanked[i - 1]!.distanceMeters,
      "Suggestions must be sorted by ascending distanceMeters",
    );
  }

  // Nearest landmark from Ciputra should be UNIS Hanoi (~120m) or SIS Ciputra
  assert.equal(tightRanked[0]?.landmark.slug, "unis-hanoi");
  assert.equal(tightRanked[0]?.suggestedUnit, "min");
  assert.ok(Number(tightRanked[0]?.suggestedValue) >= 1);
  assert.ok(tightRanked[0]?.crowFliesLabel.length > 0);

  const slugsInTight = new Set(tightRanked.map((entry) => entry.landmark.slug));
  assert.equal(
    slugsInTight.has("san-bay-quoc-te-noi-bai"),
    true,
    "Regional hub Nội Bài must be included even beyond maxRadiusKm",
  );
  assert.equal(
    slugsInTight.has("ho-hoan-kiem"),
    true,
    "Regional hub Hồ Hoàn Kiếm must be included even beyond maxRadiusKm",
  );
  assert.equal(
    slugsInTight.has("benh-vien-e"),
    false,
    "Non-regional POI outside maxRadiusKm must be filtered out",
  );

  // Limit option truncates results cleanly
  const top3 = rankPoiSuggestionsForProject(
    ciputraCoords,
    DEFAULT_SEED_POI_LANDMARKS,
    { maxRadiusKm: 10, limit: 3 },
  );
  assert.equal(top3.length, 3);
});

test("locationBlockDataSchema stays backward-compatible with legacy POIs and accepts catalog-linked poiId", () => {
  const mixedLocationBlock = locationBlockDataSchema.parse({
    tagline: "Vị trí chiến lược",
    heading: "Tâm điểm kết nối Tây Hồ",
    description: "Kết nối nhanh tới trường quốc tế và sân bay Nội Bài.",
    mapConfig: {
      lat: 21.0772,
      lng: 105.8041,
      zoom: 15,
      style: "luxury-dark",
      address: "KĐT Ciputra, Tây Hồ, Hà Nội",
    },
    poiGroups: [
      {
        groupName: "Giáo dục & Tiện ích",
        items: [
          {
            // Legacy manual item without poiId
            name: "Trường mầm non nội khu",
            value: "2",
            unit: "min",
            coordinates: { lat: 21.0775, lng: 105.8045 },
            highlight: true,
          },
          {
            // Catalog-linked item with poiId and custom per-project override
            poiId: "10000000-0000-4000-8000-000000000001",
            name: "UNIS Hanoi (Cổng chính)",
            value: "3",
            unit: "min",
            coordinates: { lat: 21.0762, lng: 105.8035 },
            highlight: false,
          },
        ],
      },
    ],
    highlights: [{ title: "Cận giang", content: "Cách bờ Hồ Tây 5 phút." }],
  });

  const legacyItem = mixedLocationBlock.poiGroups[0]?.items[0];
  const catalogItem = mixedLocationBlock.poiGroups[0]?.items[1];
  assert.equal(legacyItem?.poiId, undefined);
  assert.equal(catalogItem?.poiId, "10000000-0000-4000-8000-000000000001");

  // Empty string poiId must be rejected
  const invalidPoiId = locationBlockDataSchema.safeParse({
    tagline: "Vị trí",
    heading: "Tiêu đề",
    description: "Mô tả",
    mapConfig: {
      lat: 21.0772,
      lng: 105.8041,
      zoom: 15,
      style: "minimal-light",
      address: "Hà Nội",
    },
    poiGroups: [
      {
        groupName: "Nhóm 1",
        items: [
          {
            poiId: "",
            name: "Invalid",
            value: "5",
            unit: "min",
            coordinates: { lat: 21.07, lng: 105.8 },
          },
        ],
      },
    ],
    highlights: [],
  });
  assert.equal(invalidPoiId.success, false);
});

test("POI coordinate quality evaluator, bulk import schema, and ADMIN-only pois:import RBAC", () => {
  assert.equal(hasAdminPermission("ADMIN", "pois:import"), true);
  assert.equal(hasAdminPermission("EDITOR", "pois:import"), false);

  assert.equal(
    verifyPoiCoordinateInputSchema.safeParse({
      lat: 21.0288,
      lng: 105.8525,
      address: "Phố Đinh Tiên Hoàng, Hoàn Kiếm",
    }).success,
    true,
  );
  assert.equal(
    verifyPoiCoordinateInputSchema.safeParse({ lat: 95, lng: 105.8 }).success,
    false,
  );

  assert.equal(bulkImportPoisInputSchema.safeParse([]).success, false);
  assert.equal(
    bulkImportPoisInputSchema.safeParse([
      {
        name: "Ga Metro Cát Linh",
        category: "Hạ tầng kết nối",
        lat: 21.0281,
        lng: 105.8272,
        isRegional: false,
      },
    ]).success,
    true,
  );

  const peers = [
    {
      id: "peer-1",
      name: "UNIS Hanoi",
      slug: "unis-hanoi",
      lat: 21.076006,
      lng: 105.80786,
    },
    {
      id: "peer-2",
      name: "Lotte Mall West Lake",
      slug: "lotte-mall-west-lake",
      lat: 21.0757,
      lng: 105.8135,
    },
  ];

  // Excludes self when editing peer-1
  const nearestExcludingSelf = findNearestPeerPoi(
    { lat: 21.076006, lng: 105.80786 },
    peers,
    "peer-1",
  );
  assert.equal(nearestExcludingSelf?.id, "peer-2");
  assert.ok((nearestExcludingSelf?.distanceMeters ?? 0) > 400);

  // Clean GREEN case
  const green = evaluatePoiCoordinateQuality({
    coords: { lat: 21.0757, lng: 105.8135 },
    address: "272 Võ Chí Công, Phường Tây Hồ, Hà Nội",
    nearestPeer: {
      id: "peer-1",
      name: "UNIS Hanoi",
      slug: "unis-hanoi",
      distanceMeters: 580,
    },
    snappedCoords: { lat: 21.0758, lng: 105.8136 },
    waypointName: "Đường Võ Chí Công",
    anchorMetrics: [
      {
        anchorSlug: "ho-hoan-kiem",
        anchorName: "Hồ Hoàn Kiếm",
        durationMinutes: 18,
        drivingDistanceMeters: 8500,
        crowDistanceMeters: 6600,
        detourRatio: 1.29,
      },
    ],
    hasNullDuration: false,
    routingSource: "mapbox",
  });
  assert.equal(green.status, "GREEN");
  assert.equal(green.inSuggestedBounds, true);
  assert.equal(green.flags.length, 0);

  // Outside Hanoi bounds produces YELLOW warning (still savable), not RED
  const outsideBounds = evaluatePoiCoordinateQuality({
    coords: { lat: 20.75, lng: 106.15 },
    address: "KĐT Ecopark, Văn Giang, Hưng Yên",
    nearestPeer: null,
    snappedCoords: null,
    waypointName: "",
    anchorMetrics: [],
    hasNullDuration: false,
    routingSource: "estimate",
  });
  assert.equal(outsideBounds.status, "YELLOW");
  assert.equal(outsideBounds.inSuggestedBounds, false);
  assert.ok(
    outsideBounds.flags.some((f) => f.code === "OUT_OF_HANOI_BOUNDS"),
  );

  // Duplicate peer < 5m, snap > 120m, and null duration trigger RED
  const red = evaluatePoiCoordinateQuality({
    coords: { lat: 21.0288, lng: 105.8525 },
    address: "Phố Đinh Tiên Hoàng, Hoàn Kiếm",
    nearestPeer: {
      id: "peer-x",
      name: "Điểm trùng",
      slug: "diem-trung",
      distanceMeters: 2,
    },
    snappedCoords: { lat: 21.0305, lng: 105.8525 },
    waypointName: "Phố Hàng Bài",
    anchorMetrics: [],
    hasNullDuration: true,
    routingSource: "mapbox",
  });
  assert.equal(red.status, "RED");
  assert.ok(red.flags.some((f) => f.code === "PEER_DUPLICATE_LT_5M"));
  assert.ok(red.flags.some((f) => f.code === "SNAP_GT_120M"));
  assert.ok(red.flags.some((f) => f.code === "UNROUTABLE_NULL_DURATION"));
  assert.ok(red.flags.some((f) => f.code === "ROAD_MISMATCH"));
});

test("POI 3-tier operational status, note inference, 6-category palette, and LocationBlock backward compatibility", () => {
  for (const status of ["OPERATIONAL", "UNDER_CONSTRUCTION", "PLANNED"]) {
    assert.equal(poiOperationalStatusSchema.safeParse(status).success, true);
  }
  assert.equal(poiOperationalStatusSchema.safeParse("CANCELLED").success, false);
  assert.equal(normalizePoiOperationalStatus("UNKNOWN"), "OPERATIONAL");
  assert.equal(normalizePoiOperationalStatus("PLANNED"), "PLANNED");

  assert.equal(
    inferPoiStatusFromNote("[Đang thi công] Cầu Tứ Liên (~27,3%)"),
    "UNDER_CONSTRUCTION",
  );
  assert.equal(
    inferPoiStatusFromNote("[Đang hoàn thiện] Hồ Thiên Nga 32 ha"),
    "UNDER_CONSTRUCTION",
  );
  assert.equal(
    inferPoiStatusFromNote("[Đang triển khai] Thành phố Thông minh Bắc Hà Nội"),
    "UNDER_CONSTRUCTION",
  );
  assert.equal(
    inferPoiStatusFromNote("[Quy hoạch] Dự án Trụ sở mới Bộ Ngoại giao"),
    "PLANNED",
  );
  assert.equal(
    inferPoiStatusFromNote("[Chuẩn bị triển khai] TTTM Hoàng Mai"),
    "PLANNED",
  );
  assert.equal(
    inferPoiStatusFromNote("Trường Quốc tế Liên Hợp Quốc Hà Nội"),
    "OPERATIONAL",
  );

  // Every canonical category resolves to its distinct editorial color pair
  const lightColors = new Set(
    POI_CATEGORIES.map((category) => resolvePoiCategoryColor(category, false)),
  );
  assert.equal(lightColors.size, POI_CATEGORIES.length);
  assert.equal(
    resolvePoiCategoryColor("Hạ tầng kết nối", true),
    POI_CATEGORY_COLORS["Hạ tầng kết nối"].dark,
  );
  // Keyword inference for legacy project group names & fallback
  assert.equal(
    resolvePoiCategoryColor("Giao thông & Metro", false),
    POI_CATEGORY_COLORS["Hạ tầng kết nối"].light,
  );
  assert.equal(
    resolvePoiCategoryColor("Nhóm tùy biến khác", false),
    POI_CATEGORY_COLORS["Trung tâm & Hành chính"].light,
  );
  // Specific domain rules win over generic group labels like "giao thông" or "kết nối"
  assert.equal(
    resolvePoiItemCategory(
      null,
      "Trường Quốc tế Dewey Starlake",
      "Giáo dục & Giao thông công cộng",
    ),
    "Giáo dục & Tiện ích",
  );
  assert.equal(
    resolvePoiItemCategory(
      null,
      "Ga Metro số 2 Starlake (dự kiến)",
      "Giáo dục & Giao thông công cộng",
    ),
    "Hạ tầng kết nối",
  );
  assert.equal(
    resolvePoiItemCategory(null, "Hồ Tây (Lạc Long Quân)", "Kết nối vùng"),
    "Công viên & Cảnh quan",
  );
  assert.equal(
    resolvePoiItemCategory(null, "KĐT Starlake Tây Hồ Tây", "Công viên & Hồ nước"),
    "Trung tâm & Hành chính",
  );
  assert.equal(
    resolvePoiItemCategory(null, "Lotte Mall West Lake", "Mua sắm & Giao thông"),
    "Mua sắm & Giải trí",
  );
  assert.equal(
    resolvePoiItemCategory("Y tế & Sức khỏe", "Cổng Khu đô thị", "Kết nối vùng"),
    "Y tế & Sức khỏe",
  );
  assert.deepEqual(
    resolvePoiGroupCategories(
      [
        { name: "Trường Quốc tế Dewey Starlake" },
        { name: "Ga Metro số 2 Starlake (dự kiến)" },
      ],
      "Giáo dục & Giao thông công cộng",
    ),
    ["Giáo dục & Tiện ích", "Hạ tầng kết nối"],
  );
  assert.equal(
    resolvePoiItemStatus(undefined, "Ga Metro số 2 Starlake (dự kiến)"),
    "PLANNED",
  );
  assert.equal(
    resolvePoiItemStatus("OPERATIONAL", "Ga Metro số 2 Starlake (dự kiến)"),
    "OPERATIONAL",
  );
  assert.equal(
    resolvePoiItemStatus(undefined, "Cầu Tứ Liên [Đang thi công]"),
    "UNDER_CONSTRUCTION",
  );

  // LocationBlock accepts both legacy items and status/category-enriched items
  const parsedBlock = locationBlockDataSchema.parse({
    tagline: "Vị trí",
    heading: "Liên kết vùng",
    description: "Kết nối đa tầng.",
    mapConfig: {
      lat: 21.0772,
      lng: 105.8041,
      zoom: 14,
      style: "luxury-dark",
      address: "Hà Nội",
    },
    poiGroups: [
      {
        groupName: "Hạ tầng kết nối",
        items: [
          {
            name: "Cầu Nhật Tân",
            value: "5",
            unit: "min",
            coordinates: { lat: 21.0938, lng: 105.8211 },
          },
          {
            poiId: "10000000-0000-4000-8000-000000000156",
            name: "Cầu Tứ Liên",
            value: "8",
            unit: "min",
            coordinates: { lat: 21.08484, lng: 105.868744 },
            category: "Hạ tầng kết nối",
            status: "UNDER_CONSTRUCTION",
          },
        ],
      },
    ],
    highlights: [],
  });
  assert.equal(parsedBlock.poiGroups[0]?.items[0]?.status, undefined);
  assert.equal(parsedBlock.poiGroups[0]?.items[1]?.status, "UNDER_CONSTRUCTION");
});

test("calculateProjectPaymentComparison supports 100% HTLS LTV with finite numbers while reverse budget keeps 50% LTV cap", () => {
  const fullLtv = calculateProjectPaymentComparison({
    propertyPrice: 12_000_000_000,
    monthlyRent: 40_000_000,
    opexPercent: 10,
    earlyDiscountPercent: 10,
    gracePeriodMonths: 24,
    ltvPercent: 100,
    promoInterestRate: 0,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
  });

  assert.equal(fullLtv.htlsLoan.ltvPercent, 100);
  assert.equal(fullLtv.htlsLoan.loanAmount, 12_000_000_000);
  assert.equal(fullLtv.htlsLoan.equityRequired, 0);
  assert.equal(fullLtv.htlsLoan.promoMonthlyPayment, 0);
  assert.ok(Number.isFinite(fullLtv.htlsLoan.promoNetMonthlyCashflow));
  assert.ok(
    Number.isFinite(fullLtv.htlsLoan.postGraceBase.monthlyPayment) &&
      fullLtv.htlsLoan.postGraceBase.monthlyPayment > 0,
  );
  assert.ok(
    Number.isFinite(fullLtv.htlsLoan.postGracePlus2.monthlyPayment) &&
      fullLtv.htlsLoan.postGracePlus2.monthlyPayment >
        fullLtv.htlsLoan.postGraceBase.monthlyPayment,
  );
  assert.ok(
    Number.isFinite(fullLtv.htlsLoan.postGracePlus4.monthlyPayment) &&
      fullLtv.htlsLoan.postGracePlus4.monthlyPayment >
        fullLtv.htlsLoan.postGracePlus2.monthlyPayment,
  );
  assert.ok(Number.isFinite(fullLtv.htlsLoan.postGraceBase.netMonthlyCashflow));
  assert.ok(Number.isFinite(fullLtv.htlsLoan.postGracePlus2.netMonthlyCashflow));
  assert.ok(Number.isFinite(fullLtv.htlsLoan.postGracePlus4.netMonthlyCashflow));
  assert.ok(
    Number.isFinite(fullLtv.htlsLoan.paymentJumpAmount) &&
      fullLtv.htlsLoan.paymentJumpAmount > 0,
  );

  // Over-100% LTV input clamps cleanly to 100% with 0 equity
  const clampedOverLtv = calculateProjectPaymentComparison({
    propertyPrice: 8_000_000_000,
    monthlyRent: 25_000_000,
    earlyDiscountPercent: 5,
    gracePeriodMonths: 12,
    ltvPercent: 140,
    promoInterestRate: 0,
    floatingInterestRate: 10,
    loanTermYears: 15,
  });
  assert.equal(clampedOverLtv.htlsLoan.ltvPercent, 100);
  assert.equal(clampedOverLtv.htlsLoan.loanAmount, 8_000_000_000);
  assert.equal(clampedOverLtv.htlsLoan.equityRequired, 0);

  // Zero price + 100% LTV produces finite zero outputs
  const zeroPriceFullLtv = calculateProjectPaymentComparison({
    propertyPrice: 0,
    monthlyRent: 0,
    earlyDiscountPercent: 10,
    gracePeriodMonths: 24,
    ltvPercent: 100,
    promoInterestRate: 0,
    floatingInterestRate: 10,
    loanTermYears: 20,
  });
  assert.equal(zeroPriceFullLtv.htlsLoan.loanAmount, 0);
  assert.equal(zeroPriceFullLtv.htlsLoan.equityRequired, 0);
  assert.equal(zeroPriceFullLtv.htlsLoan.postGraceBase.monthlyPayment, 0);
  assert.equal(zeroPriceFullLtv.htlsLoan.paymentJumpAmount, 0);

  // Reverse safe budget retains strict <= 50% recommended LTV safety cap (recommendedLoan <= equity)
  const reverseSafe = calculateReverseSafeBudget({
    equity: 5_000_000_000,
    maxMonthlyPayment: 200_000_000,
    stressInterestRate: 11,
    loanTermYears: 20,
    estimatedRent: 50_000_000,
  });
  assert.equal(reverseSafe.recommendedLoan, reverseSafe.equity);
  assert.equal(reverseSafe.safeBudgetMin, reverseSafe.equity * 2);
  assert.ok(
    reverseSafe.recommendedLoan / reverseSafe.safeBudgetMin <= 0.5,
    "Expected reverse safe budget recommended LTV <= 50%",
  );
});

test("financialLabBlockDataSchema accepts maxLtvPercent up to 100 and rejects values above 100", () => {
  const validFullLtv = financialLabBlockDataSchema.safeParse({
    heading: "Bài toán dòng tiền HTLS 100%",
    paymentOptions: {
      earlyDiscountPercent: 10,
      gracePeriodMonths: 24,
      maxLtvPercent: 100,
      promoInterestRate: 0,
      floatingInterestRate: 10.5,
      loanTermYears: 20,
      installmentMilestones: [],
    },
  });
  assert.equal(validFullLtv.success, true);
  if (validFullLtv.success) {
    assert.equal(validFullLtv.data.paymentOptions.maxLtvPercent, 100);
  }

  const invalidOver100 = financialLabBlockDataSchema.safeParse({
    heading: "Invalid LTV",
    paymentOptions: {
      maxLtvPercent: 101,
    },
  });
  assert.equal(invalidOver100.success, false);
});

test("parseFinancialLabSearchParams, buildFinancialLabSharePath, and buildFinancialLabZaloSummary round-trip and clamp safely", () => {
  const defaults: FinancialLabShareScenario = {
    propertyPrice: 10_000_000_000,
    monthlyRent: 35_000_000,
    ltvPercent: 70,
    gracePeriodMonths: 24,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    earlyDiscountPercent: 10,
    operatingCostPercent: 10,
    selectedOption: "htls_loan",
  };

  const scenario: FinancialLabShareScenario = {
    propertyPrice: 14_500_000_000,
    monthlyRent: 48_000_000,
    ltvPercent: 100,
    gracePeriodMonths: 36,
    floatingInterestRate: 11.2,
    loanTermYears: 25,
    earlyDiscountPercent: 12.5,
    operatingCostPercent: 8,
    selectedOption: "htls_loan",
    unitId: "T1-08",
  };

  const sharePath = buildFinancialLabSharePath(
    "/projects/celestine-westlake",
    scenario,
  );
  assert.ok(
    sharePath.startsWith("/projects/celestine-westlake?"),
    `Unexpected sharePath: ${sharePath}`,
  );
  const parsedUrl = new URL(sharePath, "https://hosochungcu.com");
  assert.equal(parsedUrl.searchParams.get("tab"), "financial-lab");
  assert.equal(
    parsedUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.ltvPercent),
    "100",
  );
  assert.equal(
    parsedUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.unitId),
    "T1-08",
  );

  const roundTripped = parseFinancialLabSearchParams(
    parsedUrl.searchParams,
    defaults,
  );
  assert.deepEqual(roundTripped, scenario);

  // Out-of-range clamping and invalid param fallbacks
  const clamped = parseFinancialLabSearchParams(
    {
      [FINANCIAL_LAB_QUERY_KEYS.propertyPrice]: "not-a-number",
      [FINANCIAL_LAB_QUERY_KEYS.monthlyRent]: "-5000",
      [FINANCIAL_LAB_QUERY_KEYS.ltvPercent]: "150",
      [FINANCIAL_LAB_QUERY_KEYS.loanTermYears]: "0",
      [FINANCIAL_LAB_QUERY_KEYS.gracePeriodMonths]: "999",
      [FINANCIAL_LAB_QUERY_KEYS.floatingInterestRate]: "55.89",
      [FINANCIAL_LAB_QUERY_KEYS.earlyDiscountPercent]: "80",
      [FINANCIAL_LAB_QUERY_KEYS.operatingCostPercent]: "95",
      [FINANCIAL_LAB_QUERY_KEYS.selectedOption]: "EARLY",
    },
    defaults,
  );
  assert.equal(clamped.propertyPrice, defaults.propertyPrice);
  assert.equal(clamped.monthlyRent, 0);
  assert.equal(clamped.ltvPercent, 100);
  assert.equal(clamped.loanTermYears, 1);
  assert.equal(clamped.gracePeriodMonths, 12); // capped by loanTermYears * 12
  assert.equal(clamped.floatingInterestRate, 30);
  assert.equal(clamped.earlyDiscountPercent, 50);
  assert.equal(clamped.operatingCostPercent, 80);
  assert.equal(clamped.selectedOption, "early_payment");

  // Lower-bound LTV clamping and alias support
  const lowLtv = parseFinancialLabSearchParams(
    {
      [FINANCIAL_LAB_QUERY_KEYS.ltvPercent]: "-25",
      [FINANCIAL_LAB_QUERY_KEYS.selectedOption]: "PROGRESS",
    },
    defaults,
  );
  assert.equal(lowLtv.ltvPercent, 0);
  assert.equal(lowLtv.selectedOption, "installment");

  // Zalo summary formatting for 100% LTV scenario
  const summary = buildFinancialLabZaloSummary({
    projectName: "Celestine Westlake",
    unitLabel: "T1-08 (92 m²)",
    propertyPrice: 14_500_000_000,
    ltvPercent: 100,
    gracePeriodMonths: 36,
    floatingInterestRate: 11.2,
    loanTermYears: 25,
    postGraceMonthlyPayment: 148_000_000,
    stress2MonthlyNet: -125_000_000,
    shareUrl: `https://hosochungcu.com${sharePath}`,
  });
  assert.ok(summary.includes("Celestine Westlake"));
  assert.ok(summary.includes("Vay HTLS 100%"));
  assert.ok(summary.includes("Xem kịch bản chi tiết: https://hosochungcu.com"));
  assert.ok(!summary.includes("NaN") && !summary.includes("Infinity"));
});

test("Projects area & lifestyle filters: options, schema, and area + search + tag composition", () => {
  // AREA_FILTER_OPTIONS contains default empty option + all 6 Tay Ho area chips
  assert.equal(AREA_FILTER_OPTIONS.length, TAY_HO_AREA_CHIPS.length + 1);
  assert.deepEqual(AREA_FILTER_OPTIONS[0], {
    value: "",
    label: "Tất cả khu vực",
  });
  assert.deepEqual(
    AREA_FILTER_OPTIONS.slice(1).map((opt) => opt.value),
    [...TAY_HO_AREA_CHIPS],
  );

  // LIFESTYLE_TAG_FILTER_OPTIONS contains default empty option + all 16 preset lifestyle tags
  assert.equal(PRESET_PROJECT_LIFESTYLE_TAGS.length, 16);
  assert.equal(
    LIFESTYLE_TAG_FILTER_OPTIONS.length,
    PRESET_PROJECT_LIFESTYLE_TAGS.length + 1,
  );
  assert.deepEqual(LIFESTYLE_TAG_FILTER_OPTIONS[0], {
    value: "",
    label: "Mọi nhu cầu",
  });
  assert.deepEqual(
    LIFESTYLE_TAG_FILTER_OPTIONS.slice(1).map((opt) => opt.value),
    [...PRESET_PROJECT_LIFESTYLE_TAGS],
  );

  // projectListQuerySchema validates and trims `area`
  const parsedArea = projectListQuerySchema.parse({
    area: "  Starlake Tây Hồ Tây  ",
    search: "K8",
    tag: "Mật độ thấp",
  });
  assert.equal(parsedArea.area, "Starlake Tây Hồ Tây");
  assert.equal(projectListQuerySchema.safeParse({ area: "   " }).success, false);
  assert.equal(
    projectListQuerySchema.safeParse({ area: "a".repeat(81) }).success,
    false,
  );
  assert.equal(projectListQuerySchema.parse({}).area, undefined);

  const starlakeK8 = buildCompleteProject({
    name: "Starlake The Prime K8CT1",
    slug: "starlake-the-prime-k8ct1",
    location: "Starlake Tây Hồ Tây, Tây Hồ, Hà Nội",
    tags: ["Mật độ thấp", "Cộng đồng Expat"],
  });

  const starlakeVilla = buildCompleteProject({
    name: "Biệt thự Starlake Giai đoạn 2",
    slug: "biet-thu-starlake-giai-doan-2",
    location: "Starlake Tây Hồ Tây, Tây Hồ, Hà Nội",
    tags: ["Compound khép kín", "Biệt thự di sản"],
  });

  const ngoaiGiaoDoanBySlug = buildCompleteProject({
    name: "Tháp căn hộ Horizon",
    slug: "horizon-ngoai-giao-doan",
    location: "Xuân Tảo, Bắc Từ Liêm, Hà Nội",
    tags: ["Ven hồ Tây", "Gần trường quốc tế"],
  });

  const ciputraProject = buildCompleteProject({
    name: "Noble Crystal Tay Ho",
    slug: "noble-crystal-tay-ho",
    location: "Ciputra, Phú Thượng, Tây Hồ, Hà Nội",
    tags: ["Siêu sang", "Cộng đồng Expat"],
  });

  // `area` matching alone (Vietnamese diacritics, case, and hyphen normalization)
  assert.equal(matchesProjectArea(starlakeK8, undefined), true);
  assert.equal(matchesProjectArea(starlakeK8, "   "), true);
  assert.equal(matchesProjectArea(starlakeK8, "Starlake Tây Hồ Tây"), true);
  assert.equal(matchesProjectArea(starlakeK8, "starlake tay ho tay"), true);
  assert.equal(matchesProjectArea(starlakeK8, "Ciputra"), false);
  assert.equal(matchesProjectArea(ngoaiGiaoDoanBySlug, "Ngoại Giao Đoàn"), true);
  assert.equal(matchesProjectArea(ciputraProject, "Phú Thượng"), true);
  assert.equal(matchesProjectArea(ciputraProject, "phu thuong"), true);

  // `matchesProjectQueryFilters` with `area` alone
  assert.equal(
    matchesProjectQueryFilters(starlakeK8, { area: "Starlake Tây Hồ Tây" }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(ciputraProject, { area: "Starlake Tây Hồ Tây" }),
    false,
  );

  // `area` + `search` composition (AND)
  assert.equal(
    matchesProjectQueryFilters(starlakeK8, {
      area: "Starlake Tây Hồ Tây",
      search: "K8CT1",
    }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(starlakeVilla, {
      area: "Starlake Tây Hồ Tây",
      search: "K8CT1",
    }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(starlakeK8, {
      area: "Ciputra",
      search: "K8CT1",
    }),
    false,
  );

  // `area` + `search` + `tag` composition (AND across all three)
  assert.equal(
    matchesProjectQueryFilters(starlakeK8, {
      area: "Starlake Tây Hồ Tây",
      search: "Prime",
      tag: "Cộng đồng Expat",
    }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(starlakeK8, {
      area: "Starlake Tây Hồ Tây",
      search: "Prime",
      tag: "Ven hồ Tây",
    }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(ciputraProject, {
      area: "Ciputra",
      search: "Noble",
      tag: "Cộng đồng Expat",
    }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(ciputraProject, {
      area: "Quảng An",
      search: "Noble",
      tag: "Cộng đồng Expat",
    }),
    false,
  );
});

test("Projects multi-tag AND filter: normalizeQueryTagList, schema tags, AND matching, and pin-to-front ordering", () => {
  // 1. normalizeQueryTagList deduplication & backward compatibility (`tag` + `tags`)
  assert.deepEqual(normalizeQueryTagList({}), []);
  assert.deepEqual(normalizeQueryTagList({ tag: "   ", tags: ["", "   "] }), []);
  assert.deepEqual(normalizeQueryTagList({ tag: "  Ven   hồ Tây " }), [
    "Ven hồ Tây",
  ]);
  assert.deepEqual(
    normalizeQueryTagList({
      tags: ["Ven hồ Tây", "ven   hồ tây", "Mật độ thấp", "MẬT ĐỘ THẤP"],
    }),
    ["Ven hồ Tây", "Mật độ thấp"],
  );
  assert.deepEqual(
    normalizeQueryTagList({
      tags: ["Cộng đồng Expat", "Ven hồ Tây"],
      tag: "cộng đồng expat",
    }),
    ["Cộng đồng Expat", "Ven hồ Tây"],
  );
  assert.deepEqual(
    normalizeQueryTagList({
      tags: ["Ven hồ Tây"],
      tag: "Compound khép kín",
    }),
    ["Ven hồ Tây", "Compound khép kín"],
  );

  // projectListQuerySchema validates `tags` array (max 12, trimmed) & keeps `tag` backward-compatible
  const parsedMultiTags = projectListQuerySchema.parse({
    tag: "  Ven hồ Tây ",
    tags: ["  Mật độ thấp ", "Cộng đồng Expat"],
  });
  assert.equal(parsedMultiTags.tag, "Ven hồ Tây");
  assert.deepEqual(parsedMultiTags.tags, ["Mật độ thấp", "Cộng đồng Expat"]);
  assert.equal(
    projectListQuerySchema.safeParse({
      tags: [...PRESET_PROJECT_LIFESTYLE_TAGS],
    }).success,
    true,
  );
  assert.equal(
    projectListQuerySchema.safeParse({
      tags: [...PRESET_PROJECT_LIFESTYLE_TAGS, "Extra Tag 13"],
    }).success,
    false,
  );
  assert.equal(
    projectListQuerySchema.safeParse({ tags: ["   "] }).success,
    false,
  );

  // 2. matchesProjectQueryFilters strict AND logic across multiple tags
  const lakefrontExpatProject = buildCompleteProject({
    name: "Starlake Lakefront",
    slug: "starlake-lakefront",
    location: "Starlake Tây Hồ Tây, Tây Hồ, Hà Nội",
    tags: ["Ven hồ Tây", "Mật độ thấp", "Cộng đồng Expat", "Gần tuyến Metro"],
  });
  const lakefrontOnlyProject = buildCompleteProject({
    name: "Westlake Residence",
    slug: "westlake-residence",
    location: "Quảng An, Tây Hồ, Hà Nội",
    tags: ["Ven hồ Tây"],
  });
  const noTagsProject = buildCompleteProject({
    name: "Plain Residence",
    slug: "plain-residence",
    location: "Ciputra, Tây Hồ, Hà Nội",
    tags: [],
  });

  // Empty tags array does not exclude any project
  assert.equal(matchesProjectQueryFilters(noTagsProject, { tags: [] }), true);

  // Single tag via `tags` array
  assert.equal(
    matchesProjectQueryFilters(lakefrontOnlyProject, { tags: ["Ven hồ Tây"] }),
    true,
  );

  // Multi-tag AND: matches ONLY when project contains ALL selected tags
  assert.equal(
    matchesProjectQueryFilters(lakefrontExpatProject, {
      tags: ["Ven hồ Tây", "Mật độ thấp", "cộng đồng expat"],
    }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(lakefrontOnlyProject, {
      tags: ["Ven hồ Tây", "Mật độ thấp"],
    }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(lakefrontExpatProject, {
      tags: ["Ven hồ Tây", "Compound khép kín"],
    }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(noTagsProject, {
      tags: ["Ven hồ Tây"],
    }),
    false,
  );

  // Backward-compatible combination of `tag` + `tags` applies strict AND across union
  assert.equal(
    matchesProjectQueryFilters(lakefrontExpatProject, {
      tag: "Gần tuyến Metro",
      tags: ["Ven hồ Tây", "Mật độ thấp"],
    }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(lakefrontExpatProject, {
      tag: "Siêu sang",
      tags: ["Ven hồ Tây"],
    }),
    false,
  );

  // Composition with area + search + multi-tag AND
  assert.equal(
    matchesProjectQueryFilters(lakefrontExpatProject, {
      area: "Starlake Tây Hồ Tây",
      search: "Lakefront",
      tags: ["Ven hồ Tây", "Gần tuyến Metro"],
    }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(lakefrontExpatProject, {
      area: "Ciputra",
      tags: ["Ven hồ Tây", "Gần tuyến Metro"],
    }),
    false,
  );

  // 3. orderAreaChipsWithActiveFirst pin-to-front ordering
  const areaChips = [
    { value: "Starlake Tây Hồ Tây", label: "Starlake" },
    { value: "Ciputra", label: "Ciputra" },
    { value: "Ngoại Giao Đoàn", label: "Ngoại Giao Đoàn" },
    { value: "Quảng An", label: "Quảng An" },
  ] as const;

  const unchangedAreas = orderAreaChipsWithActiveFirst(areaChips, undefined);
  assert.deepEqual(unchangedAreas, [...areaChips]);
  assert.notEqual(unchangedAreas, areaChips);

  // Pins matching chip (diacritic-insensitive) to index 0, keeping relative order of rest
  const pinnedQuangAn = orderAreaChipsWithActiveFirst(areaChips, "quang an");
  assert.deepEqual(
    pinnedQuangAn.map((c) => c.value),
    ["Quảng An", "Starlake Tây Hồ Tây", "Ciputra", "Ngoại Giao Đoàn"],
  );
  assert.equal(pinnedQuangAn[0]?.label, "Quảng An");

  // Custom area not in preset chips is prepended with matching label/value shape
  const pinnedCustomArea = orderAreaChipsWithActiveFirst(
    areaChips,
    "  Tây Hồ Tây  ",
  );
  assert.deepEqual(pinnedCustomArea[0], {
    value: "Tây Hồ Tây",
    label: "Tây Hồ Tây",
  });
  assert.equal(pinnedCustomArea.length, areaChips.length + 1);

  // Value-only chip shape (without label) preserves shape when prepending custom area
  const valueOnlyChips = [{ value: "Ciputra" }, { value: "Quảng An" }] as const;
  const pinnedValueOnly = orderAreaChipsWithActiveFirst(
    valueOnlyChips,
    "Phú Thượng",
  );
  assert.deepEqual(pinnedValueOnly, [
    { value: "Phú Thượng" },
    { value: "Ciputra" },
    { value: "Quảng An" },
  ]);

  // 4. orderLifestyleTagsWithActiveFirst pin-to-front ordering
  const quickDefaults = [
    "Ven hồ Tây",
    "Mật độ thấp",
    "Cộng đồng Expat",
    "Không gian sống xanh",
    "Compound khép kín",
    "Gần trường quốc tế",
  ] as const;

  assert.deepEqual(
    orderLifestyleTagsWithActiveFirst(quickDefaults, []),
    [...quickDefaults],
  );

  // Pins active tags chosen from 12-tag popover (outside top 3 & outside quick defaults) first,
  // canonicalizes preset casing, and deduplicates case-insensitively
  const orderedWithPopoverTags = orderLifestyleTagsWithActiveFirst(
    quickDefaults,
    [
      "Gần tuyến Metro",
      "mật độ thấp",
      "Siêu sang",
      "GẦN TUYẾN METRO",
      "Compound khép kín",
    ],
  );
  assert.deepEqual(orderedWithPopoverTags, [
    "Gần tuyến Metro",
    "Mật độ thấp",
    "Siêu sang",
    "Compound khép kín",
    "Ven hồ Tây",
    "Cộng đồng Expat",
    "Không gian sống xanh",
    "Gần trường quốc tế",
  ]);
});

test("Projects multi-area OR filter: normalizeQueryAreaList, schema areas, OR+AND matching, and multi-pin ordering", () => {
  // 1. normalizeQueryAreaList deduplication & backward compatibility (`area` + `areas`)
  assert.deepEqual(normalizeQueryAreaList({}), []);
  assert.deepEqual(normalizeQueryAreaList({ area: "   ", areas: ["", "   "] }), []);
  assert.deepEqual(normalizeQueryAreaList({ area: "  Starlake   Tây Hồ Tây " }), [
    "Starlake Tây Hồ Tây",
  ]);
  assert.deepEqual(
    normalizeQueryAreaList({
      areas: ["Ciputra", "ciputra", "Starlake Tây Hồ Tây", "starlake tay ho tay"],
    }),
    ["Ciputra", "Starlake Tây Hồ Tây"],
  );
  assert.deepEqual(
    normalizeQueryAreaList({
      areas: ["Ciputra", "Quảng An"],
      area: "quang-an",
    }),
    ["Ciputra", "Quảng An"],
  );
  assert.deepEqual(
    normalizeQueryAreaList({
      areas: ["Ciputra"],
      area: "Ngoại Giao Đoàn",
    }),
    ["Ciputra", "Ngoại Giao Đoàn"],
  );

  // projectListQuerySchema validates `areas` array (max 12, trimmed) & keeps `area` backward-compatible
  const parsedMultiAreas = projectListQuerySchema.parse({
    area: "  Quảng An ",
    areas: ["  Ciputra ", "Starlake Tây Hồ Tây"],
  });
  assert.equal(parsedMultiAreas.area, "Quảng An");
  assert.deepEqual(parsedMultiAreas.areas, ["Ciputra", "Starlake Tây Hồ Tây"]);
  assert.equal(
    projectListQuerySchema.safeParse({
      areas: Array.from(
        { length: HANOI_AREA_NAMES.length },
        (_, idx) => `Area ${idx + 1}`,
      ),
    }).success,
    true,
  );
  assert.equal(
    projectListQuerySchema.safeParse({
      areas: Array.from(
        { length: HANOI_AREA_NAMES.length + 1 },
        (_, idx) => `Area ${idx + 1}`,
      ),
    }).success,
    false,
  );
  assert.equal(
    projectListQuerySchema.safeParse({ areas: ["   "] }).success,
    false,
  );

  // 2. matchesProjectQueryFilters OR across `areas`, composed via AND with `tags`, `search`, and `budget`
  const ciputraGreen = buildCompleteProject({
    name: "Noble Crystal Ciputra",
    slug: "noble-crystal-ciputra",
    location: "Ciputra, Phú Thượng, Tây Hồ, Hà Nội",
    tags: ["Ven hồ Tây", "Mật độ thấp", "Cộng đồng Expat"],
    minPriceBillion: 18,
    maxPriceBillion: 28,
  });
  const starlakeGreen = buildCompleteProject({
    name: "Starlake K8CT1",
    slug: "starlake-k8ct1",
    location: "Starlake Tây Hồ Tây, Hà Nội",
    tags: ["Ven hồ Tây", "Mật độ thấp"],
    minPriceBillion: 16,
    maxPriceBillion: 24,
  });
  const starlakeMissingTag = buildCompleteProject({
    name: "Starlake Tower B",
    slug: "starlake-tower-b",
    location: "Starlake Tây Hồ Tây, Hà Nội",
    tags: ["Ven hồ Tây"],
    minPriceBillion: 16,
    maxPriceBillion: 24,
  });
  const quangAnGreen = buildCompleteProject({
    name: "Quang An Peninsula",
    slug: "quang-an-peninsula",
    location: "Quảng An, Tây Hồ, Hà Nội",
    tags: ["Ven hồ Tây", "Mật độ thấp"],
    minPriceBillion: 20,
    maxPriceBillion: 29,
  });

  // Empty `areas` array matches all
  assert.equal(matchesProjectQueryFilters(quangAnGreen, { areas: [] }), true);

  // Multi-area OR matches either Ciputra or Starlake Tây Hồ Tây, excludes Quảng An
  const twoAreas = ["Ciputra", "Starlake Tây Hồ Tây"];
  assert.equal(
    matchesProjectQueryFilters(ciputraGreen, { areas: twoAreas }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(starlakeGreen, { areas: twoAreas }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(quangAnGreen, { areas: twoAreas }),
    false,
  );

  // Multi-area OR + multi-tag AND composition
  const twoTags = ["Ven hồ Tây", "Mật độ thấp"];
  assert.equal(
    matchesProjectQueryFilters(ciputraGreen, { areas: twoAreas, tags: twoTags }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(starlakeGreen, { areas: twoAreas, tags: twoTags }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(starlakeMissingTag, {
      areas: twoAreas,
      tags: twoTags,
    }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(quangAnGreen, { areas: twoAreas, tags: twoTags }),
    false,
  );

  // Composes with `search` and `budget` via AND
  assert.equal(
    matchesProjectQueryFilters(starlakeGreen, {
      areas: twoAreas,
      tags: twoTags,
      search: "K8CT1",
      budget: "15_30",
    }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(ciputraGreen, {
      areas: twoAreas,
      tags: twoTags,
      search: "K8CT1",
      budget: "15_30",
    }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(starlakeGreen, {
      areas: twoAreas,
      tags: twoTags,
      budget: "under_5",
    }),
    false,
  );

  // Backward-compatible union of `area` + `areas` matches OR across both
  assert.equal(
    matchesProjectQueryFilters(quangAnGreen, {
      area: "Quảng An",
      areas: ["Ciputra"],
      tags: twoTags,
    }),
    true,
  );

  // 3. orderAreaChipsWithActiveFirst pins multiple active areas first in order
  const areaChips = [
    { value: "Starlake Tây Hồ Tây", label: "Starlake" },
    { value: "Ciputra", label: "Ciputra" },
    { value: "Ngoại Giao Đoàn", label: "Ngoại Giao Đoàn" },
    { value: "Quảng An", label: "Quảng An" },
    { value: "Phú Thượng", label: "Phú Thượng" },
    { value: "Tây Hồ", label: "Tây Hồ" },
  ] as const;

  const pinnedMultiple = orderAreaChipsWithActiveFirst(areaChips, [
    "Quảng An",
    "ciputra",
    "quang an",
  ]);
  assert.deepEqual(
    pinnedMultiple.map((chip) => chip.value),
    [
      "Quảng An",
      "Ciputra",
      "Starlake Tây Hồ Tây",
      "Ngoại Giao Đoàn",
      "Phú Thượng",
      "Tây Hồ",
    ],
  );

  const pinnedMixedCustom = orderAreaChipsWithActiveFirst(areaChips, [
    "  Tây Hồ Tây ",
    "Ngoại Giao Đoàn",
  ]);
  assert.deepEqual(
    pinnedMixedCustom.map((chip) => chip.value),
    [
      "Tây Hồ Tây",
      "Ngoại Giao Đoàn",
      "Starlake Tây Hồ Tây",
      "Ciputra",
      "Quảng An",
      "Phú Thượng",
      "Tây Hồ",
    ],
  );
  assert.deepEqual(pinnedMixedCustom[0], {
    value: "Tây Hồ Tây",
    label: "Tây Hồ Tây",
  });
});

test("Project handoverTime schema & formatProjectHandoverLabel handle explicit, handed-over, milestone-extracted, and fallback cases", () => {
  const parsed = updateProjectMetadataInputSchema.parse({
    handoverTime: "  T8/2028  ",
  });
  assert.equal(parsed.handoverTime, "T8/2028");

  assert.equal(
    formatProjectHandoverLabel({
      handoverTime: "T8/2028",
      salesStatus: "OPEN_FOR_SALE",
    }),
    "Bàn giao T8/2028",
  );
  assert.equal(
    formatProjectHandoverLabel({
      handoverTime: "Ở ngay",
      salesStatus: "HANDED_OVER",
    }),
    "Ở ngay",
  );
  assert.equal(
    formatProjectHandoverLabel({
      handoverTime: null,
      salesStatus: "HANDED_OVER",
    }),
    "Đã bàn giao",
  );
  assert.equal(
    formatProjectHandoverLabel({
      handoverTime: null,
      salesStatus: "OPEN_FOR_SALE",
      legalDossier: {
        milestones: [
          {
            key: "HANDOVER_AND_TITLE",
            label: "Nghiệm thu & cấp sổ",
            status: "PENDING",
            note: "Dự kiến bàn giao Q3/2028 theo tiến độ.",
          },
        ],
      },
    }),
    "Bàn giao Q3/2028",
  );
  assert.equal(
    formatProjectHandoverLabel({
      handoverTime: null,
      salesStatus: "COMING_SOON",
    }),
    "Sắp ra mắt",
  );
});

test("parseFinancialLabSearchParams and buildFinancialLabSharePath round-trip optional multi-policy keys without polluting defaults", () => {
  const defaults: FinancialLabShareScenario = {
    propertyPrice: 10_000_000_000,
    monthlyRent: 35_000_000,
    ltvPercent: 70,
    gracePeriodMonths: 24,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    earlyDiscountPercent: 10,
    operatingCostPercent: 10,
    selectedOption: "htls_loan",
  };

  // Without new query keys, returned object must not gain undefined/default keys.
  const minimal = parseFinancialLabSearchParams({}, defaults);
  assert.deepEqual(minimal, defaults);
  assert.equal("policyVersion" in minimal, false);
  assert.equal("schemeCode" in minimal, false);
  assert.equal("opportunityRatePercent" in minimal, false);
  assert.equal("loanEvaluationMode" in minimal, false);

  const policyScenario: FinancialLabShareScenario = {
    ...defaults,
    unitId: "T2-12",
    policyVersion: "CSBH_2026.05",
    schemeCode: "sieu_dac_quyen",
    opportunityRatePercent: 7.5,
    loanEvaluationMode: "FULL_TERM",
  };

  const sharePath = buildFinancialLabSharePath(
    "/projects/celestine-westlake",
    policyScenario,
  );
  const parsedUrl = new URL(sharePath, "https://hosochungcu.com");
  assert.equal(
    parsedUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.policyVersion),
    "CSBH_2026.05",
  );
  assert.equal(
    parsedUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.schemeCode),
    "sieu_dac_quyen",
  );
  assert.equal(
    parsedUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.opportunityRatePercent),
    "7.5",
  );
  assert.equal(
    parsedUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.loanEvaluationMode),
    "FULL_TERM",
  );

  const roundTripped = parseFinancialLabSearchParams(
    parsedUrl.searchParams,
    defaults,
  );
  assert.deepEqual(roundTripped, policyScenario);

  // Out-of-range opportunity rate and invalid enum/code values are clamped/sanitized safely.
  const sanitized = parseFinancialLabSearchParams(
    {
      [FINANCIAL_LAB_QUERY_KEYS.policyVersion]: "bad version!",
      [FINANCIAL_LAB_QUERY_KEYS.schemeCode]: "invalid code",
      [FINANCIAL_LAB_QUERY_KEYS.opportunityRatePercent]: "99",
      [FINANCIAL_LAB_QUERY_KEYS.loanEvaluationMode]: "early_payoff",
    },
    defaults,
  );
  assert.equal("policyVersion" in sanitized, false);
  assert.equal("schemeCode" in sanitized, false);
  assert.equal(sanitized.opportunityRatePercent, 30);
  assert.equal(sanitized.loanEvaluationMode, "EARLY_PAYOFF");
});

test("parseFinancialLabSearchParams and buildFinancialLabSharePath handle flTab mode cleanly", () => {
  const defaults: FinancialLabShareScenario = {
    propertyPrice: 10_000_000_000,
    monthlyRent: 35_000_000,
    ltvPercent: 70,
    gracePeriodMonths: 24,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    earlyDiscountPercent: 10,
    operatingCostPercent: 10,
    selectedOption: "htls_loan",
  };

  // Absent flTab must not add labMode key when default omits it.
  const withoutTab = parseFinancialLabSearchParams({}, defaults);
  assert.equal("labMode" in withoutTab, false);
  assert.deepEqual(withoutTab, defaults);

  // flTab=stress round-trips and appears in share path.
  const stressPath = buildFinancialLabSharePath(
    "/projects/starlake-the-prime-k8ct1",
    { ...defaults, labMode: "stress" },
  );
  const stressUrl = new URL(stressPath, "https://hosochungcu.com");
  assert.equal(
    stressUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.labMode),
    "stress",
  );
  const parsedStress = parseFinancialLabSearchParams(
    stressUrl.searchParams,
    defaults,
  );
  assert.equal(parsedStress.labMode, "stress");

  // flTab=living round-trips and appears in share path.
  const livingPath = buildFinancialLabSharePath(
    "/projects/starlake-the-prime-k8ct1",
    { ...defaults, labMode: "living" },
  );
  const livingUrl = new URL(livingPath, "https://hosochungcu.com");
  assert.equal(
    livingUrl.searchParams.get(FINANCIAL_LAB_QUERY_KEYS.labMode),
    "living",
  );
  const parsedLiving = parseFinancialLabSearchParams(
    livingUrl.searchParams,
    defaults,
  );
  assert.equal(parsedLiving.labMode, "living");

  // flTab=payment is accepted when parsing, and omitted on share path.
  const parsedPayment = parseFinancialLabSearchParams(
    { [FINANCIAL_LAB_QUERY_KEYS.labMode]: "payment" },
    defaults,
  );
  assert.equal(parsedPayment.labMode, "payment");
  const paymentPath = buildFinancialLabSharePath(
    "/projects/starlake-the-prime-k8ct1",
    { ...defaults, labMode: "payment" },
  );
  const paymentUrl = new URL(paymentPath, "https://hosochungcu.com");
  assert.equal(
    paymentUrl.searchParams.has(FINANCIAL_LAB_QUERY_KEYS.labMode),
    false,
  );

  // Invalid flTab falls back safely (omitted if default undefined, or default value if set).
  const invalidNoDefault = parseFinancialLabSearchParams(
    { [FINANCIAL_LAB_QUERY_KEYS.labMode]: "invalid_mode" },
    defaults,
  );
  assert.equal("labMode" in invalidNoDefault, false);

  const invalidWithDefault = parseFinancialLabSearchParams(
    { [FINANCIAL_LAB_QUERY_KEYS.labMode]: "invalid_mode" },
    { ...defaults, labMode: "stress" },
  );
  assert.equal(invalidWithDefault.labMode, "stress");

  // Zalo summary omits rent-offset phrasing when includeRentOffset is false
  const pureDebtZalo = buildFinancialLabZaloSummary({
    projectName: "Starlake The Prime",
    unitLabel: "K8A-02",
    propertyPrice: 17_800_000_000,
    ltvPercent: 65,
    gracePeriodMonths: 24,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    postGraceMonthlyPayment: 115_000_000,
    stress2MonthlyNet: -95_000_000,
    stress2MonthlyPayment: 132_000_000,
    includeRentOffset: false,
    shareUrl: stressUrl.toString(),
  });
  assert.ok(pureDebtZalo.includes("Stress +2% (12.5%): trả 132 tr/tháng"));
  assert.ok(!pureDebtZalo.includes("bù "));
  assert.ok(!pureDebtZalo.includes("dương +"));
});

test("SPEC 2 (compare-cashflow): URL normalizers, href pruning, and backward compatibility", async () => {
  const { buildCompareProjectsHref } = await import("@/features/projects/compare");
  const {
    normalizeComparePaymentMode,
    normalizeCompareSchemeOverrides,
    normalizeCompareUnitOverrides,
  } = await import("@/features/projects/compare-cashflow");

  assert.equal(normalizeComparePaymentMode("HTLS_LOAN"), "htls_loan");
  assert.equal(normalizeComparePaymentMode("early_payment"), "early_payment");
  assert.equal(normalizeComparePaymentMode("installment"), "installment");
  assert.equal(normalizeComparePaymentMode("bogus"), "none");
  assert.equal(normalizeComparePaymentMode(undefined), "none");

  assert.deepEqual(
    normalizeCompareUnitOverrides("starlake-k8:u1,heritage:u2,bad entry,x:u 3,extra:u4,fourth:u5"),
    {
      "starlake-k8": "u1",
      heritage: "u2",
      extra: "u4",
    },
  );
  assert.deepEqual(normalizeCompareUnitOverrides("malformed"), {});

  assert.deepEqual(
    normalizeCompareSchemeOverrides("Starlake:htls_24m,heritage:bad space,proj-b:tts-95,proj-c:td_12,proj-d:skip"),
    {
      starlake: "htls_24m",
      "proj-b": "tts-95",
      "proj-c": "td_12",
    },
  );

  // Backward compatibility
  assert.equal(
    buildCompareProjectsHref(["a", "b"]),
    "/projects/compare?slugs=a,b",
  );
  assert.equal(
    buildCompareProjectsHref(["a", "b"], "2pn"),
    "/projects/compare?slugs=a,b&unit=2pn",
  );
  // Omit pay/units/schemes when unitCategory === "all" or pay === "none"
  assert.equal(
    buildCompareProjectsHref(["a", "b"], "all", "htls_loan", { a: "u1" }, { a: "s1" }),
    "/projects/compare?slugs=a,b",
  );
  assert.equal(
    buildCompareProjectsHref(["a", "b"], "2pn", "none", { a: "u1" }, { a: "s1" }),
    "/projects/compare?slugs=a,b&unit=2pn",
  );
  // Prune stale slugs not in active list
  assert.equal(
    buildCompareProjectsHref(
      ["a", "b"],
      "2pn",
      "htls_loan",
      { a: "u1", removed: "u9", b: "u2" },
      { removed: "s9", b: "htls_24m" },
    ),
    "/projects/compare?slugs=a,b&unit=2pn&pay=htls_loan&units=a:u1,b:u2&schemes=b:htls_24m",
  );
});

test("SPEC 2 (compare-cashflow): ACTIVE_POLICY evaluation, tie-breakers, overrides, opex 10%, fallback & winners", async () => {
  const { projectSalesPolicyVersionSchema } = await import(
    "@/features/investment/policy-schema"
  );
  const { financialLabBlockDataSchema } = await import("@/features/projects/schemas");
  const {
    buildCompareSummaryCashflowLine,
    computeCashflowWinners,
    evaluateComparisonItemCashflow,
  } = await import("@/features/projects/compare-cashflow");

  const activePolicy = projectSalesPolicyVersionSchema.parse({
    versionCode: "CSBH-2026-Q4",
    title: "CSBH Q4/2026",
    status: "ACTIVE",
    schemes: [
      {
        code: "tts_70",
        name: "TTS 70%",
        shortLabel: "TTS 70%",
        category: "EARLY_PAYMENT",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [
          { order: 1, label: "CK 5%", kind: "PERCENT", value: 5, base: "WITH_VAT" },
        ],
        installments: [
          { order: 1, label: "Đợt 1 — Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 20, isContractSigningMilestone: true },
          { order: 2, label: "Đợt 2 — Đóng sớm", timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 }, buyerPercent: 50 },
          { order: 3, label: "Đợt 3 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 18 }, buyerPercent: 25, includeKpbt: true, isHandoverMilestone: true },
          { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 5 },
        ],
      },
      {
        code: "tts_95",
        name: "TTS 95%",
        shortLabel: "TTS 95%",
        category: "EARLY_PAYMENT",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [
          { order: 1, label: "CK 10%", kind: "PERCENT", value: 10, base: "WITH_VAT" },
        ],
        installments: [
          { order: 1, label: "Đợt 1 — Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 25, isContractSigningMilestone: true },
          { order: 2, label: "Đợt 2 — Đóng sớm", timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 }, buyerPercent: 70, includeKpbt: true, isHandoverMilestone: true },
          { order: 3, label: "Đợt 3 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 5 },
        ],
      },
      {
        code: "td_std",
        name: "Tiến độ chuẩn",
        category: "INSTALLMENT",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        installments: [
          { order: 1, label: "Đợt 1 — VBTT", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 10 },
          { order: 2, label: "Đợt 2 — Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 3 }, buyerPercent: 15, isContractSigningMilestone: true },
          { order: 3, label: "Đợt 3 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 18 }, buyerPercent: 70, includeKpbt: true, isHandoverMilestone: true },
          { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 5 },
        ],
      },
      {
        code: "td_light",
        name: "Tiến độ giãn vốn",
        category: "INSTALLMENT",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        installments: [
          { order: 1, label: "Đợt 1 — Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 15, isContractSigningMilestone: true },
          { order: 2, label: "Đợt 2 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 80, includeKpbt: true, isHandoverMilestone: true },
          { order: 3, label: "Đợt 3 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 30 }, buyerPercent: 5 },
        ],
      },
      {
        code: "htls_18m_70",
        name: "Vay 70% HTLS 18 tháng",
        category: "HTLS_LOAN",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        loanConfig: {
          maxLtvPercent: 70,
          htlsLtvPercent: 70,
          htlsMonths: 18,
          htlsRate: 0,
          floatingInterestRate: 10.5,
          loanTermYears: 20,
          prepaymentFeePercent: 0,
        },
        installments: [
          { order: 1, label: "Đợt 1 — Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 20, isContractSigningMilestone: true },
          { order: 2, label: "Đợt 2 — NH giải ngân", timing: { kind: "MILESTONE_EVENT", monthOffset: 1 }, buyerPercent: 0, bankPercent: 70 },
          { order: 3, label: "Đợt 3 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 18 }, buyerPercent: 5, includeKpbt: true, isHandoverMilestone: true },
          { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 5 },
        ],
      },
      {
        code: "htls_24m_65",
        name: "Vay 65% HTLS 24 tháng",
        category: "HTLS_LOAN",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        loanConfig: {
          maxLtvPercent: 65,
          htlsLtvPercent: 65,
          htlsMonths: 24,
          htlsRate: 0,
          floatingInterestRate: 10.5,
          loanTermYears: 20,
          prepaymentFeePercent: 0,
        },
        installments: [
          { order: 1, label: "Đợt 1 — Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 15, isContractSigningMilestone: true },
          { order: 2, label: "Đợt 2 — NH giải ngân", timing: { kind: "MILESTONE_EVENT", monthOffset: 1 }, buyerPercent: 0, bankPercent: 65 },
          { order: 3, label: "Đợt 3 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 18 }, buyerPercent: 15, includeKpbt: true, isHandoverMilestone: true },
          { order: 4, label: "Đợt 4 — Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 5 },
        ],
      },
      {
        code: "only_2pn_plus",
        name: "Gói riêng 2PN+",
        category: "HTLS_LOAN",
        applicableUnitTypes: ["2PN+"],
        loanConfig: {
          maxLtvPercent: 70,
          htlsLtvPercent: 70,
          htlsMonths: 36,
          htlsRate: 0,
          floatingInterestRate: 10,
          loanTermYears: 20,
          prepaymentFeePercent: 0,
        },
        installments: [
          { order: 1, label: "Đợt 1 — Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 20, isContractSigningMilestone: true },
          { order: 2, label: "Đợt 2 — NH giải ngân", timing: { kind: "MILESTONE_EVENT", monthOffset: 1 }, buyerPercent: 0, bankPercent: 70 },
          { order: 3, label: "Đợt 3 — Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 18 }, buyerPercent: 10, includeKpbt: true, isHandoverMilestone: true },
        ],
      },
    ],
  });

  const units = [
    {
      id: "u-2pn-rent",
      label: "A-01 · 2PN (75 m²)",
      unitCode: "A-01",
      unitType: "2 Phòng ngủ",
      areaNet: "75 m²",
      areaSqm: 75,
      estimatedPrice: 10_000_000_000,
      pricePerSqm: null,
      estimatedRentMonthly: 30_000_000,
      isFeatured: true,
    },
    {
      id: "u-2pn-norent",
      label: "A-02 · 2PN (80 m²)",
      unitCode: "A-02",
      unitType: "2 Phòng ngủ",
      areaNet: "80 m²",
      areaSqm: 80,
      estimatedPrice: 12_000_000_000,
      pricePerSqm: null,
      estimatedRentMonthly: null,
      isFeatured: false,
    },
  ];

  // 1) early_payment tie-breaker picks tts_95 (lowest totalPayableWithKpbt), override switches to tts_70
  const earlyDefault = evaluateComparisonItemCashflow({
    policySource: { activePolicy, financialLabData: null },
    selectableUnits: units,
    paymentMode: "early_payment",
  });
  assert.equal(earlyDefault.source, "ACTIVE_POLICY");
  assert.equal(earlyDefault.policyLabel, "CSBH: CSBH-2026-Q4");
  assert.equal(earlyDefault.schemeCode, "tts_95");
  assert.equal(earlyDefault.availableSchemes.length, 2);
  assert.equal(earlyDefault.earlyPaymentUpfrontPercent, 95);
  assert.equal(earlyDefault.earlyPaymentIncludesKpbt, true);
  assert.ok(earlyDefault.presentValueCost !== null && earlyDefault.presentValueCost > 0);
  assert.ok(buildCompareSummaryCashflowLine(earlyDefault, "early_payment")?.includes("TTS cần sẵn"));

  const earlyOverride = evaluateComparisonItemCashflow({
    policySource: { activePolicy, financialLabData: null },
    selectableUnits: units,
    paymentMode: "early_payment",
    schemeOverrideCode: "tts_70",
  });
  assert.equal(earlyOverride.schemeCode, "tts_70");
  assert.equal(earlyOverride.earlyPaymentUpfrontPercent, 70);
  assert.equal(earlyOverride.earlyPaymentIncludesKpbt, false);
  assert.equal(earlyOverride.primaryEquityRequired, 6_650_000_000);

  // 2) installment tie-breaker picks td_light (15% < 25% đến ký HĐMB)
  const instDefault = evaluateComparisonItemCashflow({
    policySource: { activePolicy, financialLabData: null },
    selectableUnits: units,
    paymentMode: "installment",
  });
  assert.equal(instDefault.schemeCode, "td_light");
  assert.equal(instDefault.primaryEquityRequired, 1_500_000_000);
  assert.equal(instDefault.contractSigningBuyerPercent, 15);
  assert.ok(
    instDefault.equityUntilHandover !== null &&
      instDefault.equityUntilHandover > instDefault.primaryEquityRequired!,
  );

  // 3) htls_loan ignores ineligible "only_2pn_plus" for "2 Phòng ngủ", picks htls_24m_65 (24m > 18m),
  // computes netMonthlyCashflowBase with 10% opex, and never falls back to defaultMonthlyRent when unit has no rent
  const htlsWithRent = evaluateComparisonItemCashflow({
    policySource: { activePolicy, financialLabData: null },
    selectableUnits: units,
    paymentMode: "htls_loan",
  });
  assert.equal(htlsWithRent.schemeCode, "htls_24m_65");
  assert.equal(htlsWithRent.availableSchemes.length, 2);
  assert.equal(htlsWithRent.primaryEquityRequired, 1_500_000_000);
  assert.equal(htlsWithRent.netMonthlyRent, 27_000_000);
  assert.ok(
    htlsWithRent.postGraceMonthlyPayment !== null &&
      htlsWithRent.stressPlus2MonthlyPayment !== null &&
      htlsWithRent.stressPlus2MonthlyPayment > htlsWithRent.postGraceMonthlyPayment,
  );
  assert.equal(
    htlsWithRent.netMonthlyCashflowBase,
    htlsWithRent.netMonthlyRent! - htlsWithRent.postGraceMonthlyPayment!,
  );

  const htlsNoRent = evaluateComparisonItemCashflow({
    policySource: {
      activePolicy,
      financialLabData: financialLabBlockDataSchema.parse({
        defaultMonthlyRent: 45_000_000,
      }),
    },
    selectableUnits: units,
    paymentMode: "htls_loan",
    unitOverrideId: "u-2pn-norent",
    schemeOverrideCode: "htls_18m_70",
  });
  assert.equal(htlsNoRent.unit?.id, "u-2pn-norent");
  assert.equal(htlsNoRent.schemeCode, "htls_18m_70");
  assert.equal(htlsNoRent.estimatedRentMonthly, null);
  assert.equal(htlsNoRent.netMonthlyRent, null);
  assert.equal(htlsNoRent.netMonthlyCashflowBase, null);

  // 4) FINANCIAL_LAB fallback & NONE / ineligible unit type
  const flFallback = evaluateComparisonItemCashflow({
    policySource: {
      activePolicy: null,
      financialLabData: financialLabBlockDataSchema.parse({
        defaultPropertyPrice: 8_000_000_000,
        defaultMonthlyRent: 35_000_000,
      }),
    },
    selectableUnits: [
      { ...units[1]!, id: "u-fl", estimatedPrice: 8_000_000_000, estimatedRentMonthly: null },
    ],
    paymentMode: "htls_loan",
  });
  assert.equal(flFallback.source, "FINANCIAL_LAB");
  assert.equal(flFallback.policyLabel, "Ước tính sơ bộ (Financial Lab)");
  assert.equal(flFallback.estimatedRentMonthly, null);
  assert.ok(flFallback.primaryEquityRequired !== null && flFallback.primaryEquityRequired > 0);

  const noneResult = evaluateComparisonItemCashflow({
    policySource: { activePolicy: null, financialLabData: null },
    selectableUnits: units,
    paymentMode: "htls_loan",
  });
  assert.equal(noneResult.source, "NONE");
  assert.equal(noneResult.unavailableReason, "Chưa đủ dữ liệu dòng tiền");

  const ineligibleOnly = evaluateComparisonItemCashflow({
    policySource: {
      activePolicy: projectSalesPolicyVersionSchema.parse({
        versionCode: "ONLY-2PN-PLUS",
        title: "Chỉ 2PN+",
        status: "ACTIVE",
        schemes: [activePolicy.schemes[6]!],
      }),
      financialLabData: null,
    },
    selectableUnits: [units[0]!],
    paymentMode: "htls_loan",
  });
  assert.ok(ineligibleOnly.unavailableReason?.includes("2PN+"));

  // 5) computeCashflowWinners strict rules
  const earlyWinners = computeCashflowWinners(
    [
      { slug: "a", cashflow: earlyDefault },
      { slug: "b", cashflow: earlyOverride },
    ],
    "early_payment",
  );
  assert.equal(earlyWinners.bestEffectivePriceSlug, "a");
  assert.equal(earlyWinners.bestEquitySlug, null);
  assert.equal(earlyWinners.bestMonthlyPaymentSlug, null);

  const htlsWinners = computeCashflowWinners(
    [
      { slug: "a", cashflow: htlsWithRent },
      { slug: "b", cashflow: htlsNoRent },
    ],
    "htls_loan",
  );
  assert.equal(htlsWinners.bestEquitySlug, "a");
  assert.equal(htlsWinners.bestMonthlyPaymentSlug, "a");

  // Ties and single valid candidate produce null winners
  const tiedWinners = computeCashflowWinners(
    [
      { slug: "a", cashflow: htlsWithRent },
      { slug: "b", cashflow: htlsWithRent },
    ],
    "htls_loan",
  );
  assert.equal(tiedWinners.bestEffectivePriceSlug, null);
  assert.equal(tiedWinners.bestEquitySlug, null);
  assert.equal(tiedWinners.bestMonthlyPaymentSlug, null);

  const singleWinners = computeCashflowWinners(
    [
      { slug: "a", cashflow: htlsWithRent },
      { slug: "b", cashflow: noneResult },
    ],
    "htls_loan",
  );
  assert.equal(singleWinners.bestEffectivePriceSlug, null);
  assert.equal(singleWinners.bestEquitySlug, null);
  assert.equal(singleWinners.bestMonthlyPaymentSlug, null);
});

test("Clean Code Wave 1: shared same-origin, formatters, stress scenario, and optional API date parser", async () => {
  const { hasValidSameOrigin } = await import("@/lib/security/same-origin");
  const {
    formatBytesVi,
    formatMillionPerSqm,
    normalizeVietnameseText,
  } = await import("@/lib/format");
  const { ApiError, parseOptionalApiDate } = await import("@/lib/api/errors");
  const { buildStressScenario } = await import(
    "@/features/investment/payment-comparison"
  );

  // hasValidSameOrigin
  const makeReq = (method: string, headers: Record<string, string>) => ({
    method,
    headers: new Headers(headers),
  });
  assert.equal(
    hasValidSameOrigin(
      makeReq("POST", { origin: "https://evil.example", host: "app.example" }),
    ),
    false,
  );
  assert.equal(
    hasValidSameOrigin(
      makeReq("GET", { origin: "https://evil.example", host: "app.example" }),
      { allowSafeMethods: true },
    ),
    true,
  );
  assert.equal(
    hasValidSameOrigin(
      makeReq("POST", {
        origin: "https://app.example",
        "x-forwarded-host": "  app.example  ",
      }),
    ),
    true,
  );
  assert.equal(
    hasValidSameOrigin(makeReq("POST", { host: "app.example" })),
    true,
  );
  assert.equal(
    hasValidSameOrigin(
      makeReq("POST", { origin: "not-a-valid-url", host: "app.example" }),
    ),
    false,
  );

  // normalizeVietnameseText, formatMillionPerSqm, formatBytesVi
  assert.equal(
    normalizeVietnameseText("  Đơn lập · Tây Hồ Tây  "),
    "don lap · tay ho tay",
  );
  assert.equal(formatMillionPerSqm(96_000_000), "96 tr/m²");
  assert.equal(formatMillionPerSqm(96_500_000), "96,5 tr/m²");
  assert.equal(formatBytesVi(512), "512 B");
  assert.equal(formatBytesVi(2048), "2.0 KB");
  assert.equal(formatBytesVi(2 * 1024 * 1024), "2.00 MB");

  // parseOptionalApiDate
  assert.equal(
    parseOptionalApiDate(null, { code: "TEST_DATE_INVALID" }),
    null,
  );
  assert.equal(
    parseOptionalApiDate("", { code: "TEST_DATE_INVALID" }),
    null,
  );
  const validDate = parseOptionalApiDate("2026-12-25T10:00:00.000Z", {
    code: "TEST_DATE_INVALID",
  });
  assert.equal(validDate?.toISOString(), "2026-12-25T10:00:00.000Z");
  assert.throws(
    () =>
      parseOptionalApiDate("not-a-date", {
        code: "QUOTE_EXPIRES_AT_INVALID",
        messagePrefix: "Định dạng ngày hết hạn không hợp lệ",
      }),
    (err: unknown) =>
      err instanceof ApiError &&
      err.status === 400 &&
      err.code === "QUOTE_EXPIRES_AT_INVALID" &&
      err.message.includes("Định dạng ngày hết hạn không hợp lệ"),
  );

  // buildStressScenario parameter-object SSOT
  const scenario = buildStressScenario({
    key: "plus2",
    label: "Thận trọng (+2%)",
    interestRate: 12.5,
    monthlyPayment: 50_000_000,
    netMonthlyRent: 20_000_000,
  });
  assert.equal(scenario.netMonthlyCashflow, -30_000_000);
  assert.equal(scenario.monthlyOutOfPocket, 30_000_000);
  assert.equal(scenario.pressureLevel, "high");
});

test("SPEC A (share-params & deep-link parity): flMaxEq/flMaxPay round-trip and compare->FinancialLab URL params", async () => {
  const {
    buildFinancialLabSharePath,
    FINANCIAL_LAB_QUERY_KEYS,
    parseFinancialLabSearchParams,
  } = await import("@/features/investment/share-params");

  const baseDefaults = {
    propertyPrice: 6_500_000_000,
    monthlyRent: 24_000_000,
    ltvPercent: 70,
    gracePeriodMonths: 24,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    earlyDiscountPercent: 10,
    operatingCostPercent: 10,
    selectedOption: "htls_loan" as const,
  };

  // Round-trip positive flMaxEq & flMaxPay
  const sharePath = buildFinancialLabSharePath(
    "/projects/starlake-the-prime-k8ct1",
    {
      ...baseDefaults,
      maxEquityBudget: 3_000_000_000,
      maxMonthlyPaymentBudget: 45_000_000,
    },
  );
  const shareParams = new URLSearchParams(sharePath.split("?")[1] ?? "");
  assert.equal(
    shareParams.get(FINANCIAL_LAB_QUERY_KEYS.maxEquityBudget),
    "3000000000",
  );
  assert.equal(
    shareParams.get(FINANCIAL_LAB_QUERY_KEYS.maxMonthlyPaymentBudget),
    "45000000",
  );

  const reparsed = parseFinancialLabSearchParams(shareParams, baseDefaults);
  assert.equal(reparsed.maxEquityBudget, 3_000_000_000);
  assert.equal(reparsed.maxMonthlyPaymentBudget, 45_000_000);

  // Omit when <= 0 / null and safely discard dirty values
  const omittedPath = buildFinancialLabSharePath(
    "/projects/starlake-the-prime-k8ct1",
    {
      ...baseDefaults,
      maxEquityBudget: 0,
      maxMonthlyPaymentBudget: null,
    },
  );
  const omittedParams = new URLSearchParams(omittedPath.split("?")[1] ?? "");
  assert.equal(
    omittedParams.has(FINANCIAL_LAB_QUERY_KEYS.maxEquityBudget),
    false,
  );
  assert.equal(
    omittedParams.has(FINANCIAL_LAB_QUERY_KEYS.maxMonthlyPaymentBudget),
    false,
  );

  const dirtyParsed = parseFinancialLabSearchParams(
    new URLSearchParams("flMaxEq=-500&flMaxPay=not-a-number"),
    {
      ...baseDefaults,
      maxEquityBudget: 2_000_000_000,
      maxMonthlyPaymentBudget: 30_000_000,
    },
  );
  assert.equal(dirtyParsed.maxEquityBudget, undefined);
  assert.equal(dirtyParsed.maxMonthlyPaymentBudget, undefined);

  // Deep-link parity: compare -> FinancialLab URL preserves flPrice, flLtv, flRent=0, flScheme
  const deepLinkParams = new URLSearchParams({
    tab: "financial-lab",
    unitId: "pricing-2pn-sample",
    flScheme: "htls_24m_65",
    flPrice: "8200000000",
    flLtv: "65",
    flRent: "0",
  });
  const deepLinkParsed = parseFinancialLabSearchParams(
    deepLinkParams,
    baseDefaults,
  );
  assert.equal(deepLinkParsed.unitId, "pricing-2pn-sample");
  assert.equal(deepLinkParsed.schemeCode, "htls_24m_65");
  assert.equal(deepLinkParsed.propertyPrice, 8_200_000_000);
  assert.equal(deepLinkParsed.ltvPercent, 65);
  assert.equal(deepLinkParsed.monthlyRent, 0);
});

test("SPEC B (compare-decision & budget param): budget fit across 3 modes, area matching, mismatch warning, yearly summary, takeaways", async () => {
  const {
    buildQuickDecisionTakeaways,
    detectAreaMismatchWarning,
    evaluateCompareBudgetFit,
    matchComparableUnitsByArea,
    summarizeCashflowByYear,
  } = await import("@/features/projects/compare-decision");
  const { normalizeCompareBudgetParam } = await import(
    "@/features/projects/compare-cashflow"
  );

  type CashflowResult = NonNullable<
    Parameters<typeof evaluateCompareBudgetFit>[0]
  >;
  type CompareItem = Parameters<typeof matchComparableUnitsByArea>[0][number];
  type CompareBenchmark = Parameters<
    typeof buildQuickDecisionTakeaways
  >[0]["benchmark"];
  type CompareCashflowWinners = Parameters<
    typeof buildQuickDecisionTakeaways
  >[0]["cashflowWinners"];
  type BudgetAssessment = ReturnType<typeof evaluateCompareBudgetFit>;

  const makeCashflow = (
    overrides: Partial<CashflowResult> = {},
  ): CashflowResult => ({
    source: "ACTIVE_POLICY",
    policyLabel: "CSBH v1",
    schemeCode: "htls_24m",
    schemeName: "Vay HTLS 24 tháng",
    availableSchemes: [],
    unit: {
      id: "u1",
      label: "2PN · 70 m²",
      areaSqm: 70,
      estimatedPrice: 7_000_000_000,
    },
    listedPriceWithVat: 7_000_000_000,
    effectivePriceWithVat: 6_650_000_000,
    totalPayableWithKpbt: 6_790_000_000,
    discountPercentLabel: "5%",
    primaryEquityRequired: 2_000_000_000,
    primaryEquityLabel: "Vốn đến ký HĐMB",
    equityUntilHandover: 2_100_000_000,
    contractSigningBuyerPercent: 30,
    contractSigningMilestoneSource: "EXPLICIT",
    earlyPaymentUpfrontPercent: null,
    earlyPaymentIncludesKpbt: false,
    equityNote: null,
    htlsMonths: 24,
    htlsRate: 0,
    htlsLtvPercent: 70,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    postGraceMonthlyPayment: 40_000_000,
    stressPlus2MonthlyPayment: 46_000_000,
    estimatedRentMonthly: 20_000_000,
    netMonthlyRent: 18_000_000,
    netMonthlyCashflowBase: -22_000_000,
    presentValueCost: 6_200_000_000,
    yearlyEquitySummary: [
      { label: "Năm 1", amount: 1_400_000_000 },
      { label: "Năm 2", amount: 700_000_000 },
    ],
    unavailableReason: null,
    ...overrides,
  });

  // 1. normalizeCompareBudgetParam
  assert.equal(normalizeCompareBudgetParam(undefined), null);
  assert.equal(normalizeCompareBudgetParam(""), null);
  assert.equal(normalizeCompareBudgetParam("   "), null);
  assert.equal(normalizeCompareBudgetParam("0"), null);
  assert.equal(normalizeCompareBudgetParam("-500000000"), null);
  assert.equal(normalizeCompareBudgetParam("not-a-number"), null);
  assert.equal(normalizeCompareBudgetParam("2000000000"), 2_000_000_000);
  assert.equal(
    normalizeCompareBudgetParam(["45000000", "90000000"]),
    45_000_000,
  );

  // 2. evaluateCompareBudgetFit — unassessed cases
  assert.deepEqual(
    evaluateCompareBudgetFit(
      null,
      { maxEquityUntilContract: 3_000_000_000, maxMonthlyPayment: 50_000_000 },
      "htls_loan",
    ),
    {
      status: "unassessed",
      equityGap: null,
      monthlyGap: null,
      summaryLabel: "",
    },
  );
  assert.equal(
    evaluateCompareBudgetFit(
      makeCashflow({ source: "NONE", primaryEquityRequired: null }),
      { maxEquityUntilContract: 3_000_000_000 },
      "installment",
    ).status,
    "unassessed",
  );
  for (const mode of ["early_payment", "installment", "htls_loan"] as const) {
    assert.deepEqual(
      evaluateCompareBudgetFit(
        makeCashflow(),
        { maxEquityUntilContract: 0, maxMonthlyPayment: null },
        mode,
      ),
      {
        status: "unassessed",
        equityGap: null,
        monthlyGap: null,
        summaryLabel: "",
      },
    );
  }

  // 3. evaluateCompareBudgetFit — early_payment mode (monthlyGap always null)
  const earlyFit = evaluateCompareBudgetFit(
    makeCashflow({ primaryEquityRequired: 5_000_000_000 }),
    { maxEquityUntilContract: 6_000_000_000, maxMonthlyPayment: 10_000_000 },
    "early_payment",
  );
  assert.equal(earlyFit.status, "fit");
  assert.equal(earlyFit.equityGap, 1_000_000_000);
  assert.equal(earlyFit.monthlyGap, null);
  assert.equal(earlyFit.summaryLabel, "Vừa sức");

  const earlyOver = evaluateCompareBudgetFit(
    makeCashflow({ primaryEquityRequired: 5_000_000_000 }),
    { maxEquityUntilContract: 3_500_000_000 },
    "early_payment",
  );
  assert.equal(earlyOver.status, "over_budget");
  assert.equal(earlyOver.equityGap, -1_500_000_000);
  assert.equal(earlyOver.monthlyGap, null);
  assert.ok(earlyOver.summaryLabel.startsWith("Thiếu vốn TTS (-"));

  // 4. evaluateCompareBudgetFit — installment mode (monthlyGap always null)
  const installFit = evaluateCompareBudgetFit(
    makeCashflow({ primaryEquityRequired: 2_000_000_000 }),
    { maxEquityUntilContract: 2_000_000_000, maxMonthlyPayment: 1_000_000 },
    "installment",
  );
  assert.equal(installFit.status, "fit");
  assert.equal(installFit.equityGap, 0);
  assert.equal(installFit.monthlyGap, null);
  assert.equal(installFit.summaryLabel, "Vừa sức");

  const installOver = evaluateCompareBudgetFit(
    makeCashflow({ primaryEquityRequired: 2_500_000_000 }),
    { maxEquityUntilContract: 2_000_000_000 },
    "installment",
  );
  assert.equal(installOver.status, "over_budget");
  assert.equal(installOver.equityGap, -500_000_000);
  assert.equal(installOver.monthlyGap, null);
  assert.ok(installOver.summaryLabel.startsWith("Thiếu vốn HĐMB (-"));

  // 5. evaluateCompareBudgetFit — htls_loan mode (equityGap & monthlyGap = budget - required)
  const htlsFit = evaluateCompareBudgetFit(
    makeCashflow({
      primaryEquityRequired: 2_000_000_000,
      postGraceMonthlyPayment: 40_000_000,
    }),
    { maxEquityUntilContract: 2_500_000_000, maxMonthlyPayment: 50_000_000 },
    "htls_loan",
  );
  assert.equal(htlsFit.status, "fit");
  assert.equal(htlsFit.equityGap, 500_000_000);
  assert.equal(htlsFit.monthlyGap, 10_000_000);
  assert.equal(htlsFit.summaryLabel, "Vừa sức");

  const htlsTight = evaluateCompareBudgetFit(
    makeCashflow({
      primaryEquityRequired: 2_000_000_000,
      postGraceMonthlyPayment: 40_000_000,
    }),
    { maxEquityUntilContract: 2_500_000_000, maxMonthlyPayment: 30_000_000 },
    "htls_loan",
  );
  assert.equal(htlsTight.status, "tight");
  assert.equal(htlsTight.equityGap, 500_000_000);
  assert.equal(htlsTight.monthlyGap, -10_000_000);
  assert.ok(htlsTight.summaryLabel.startsWith("Căng dòng tiền (+"));

  const htlsOverTakesPrecedence = evaluateCompareBudgetFit(
    makeCashflow({
      primaryEquityRequired: 2_000_000_000,
      postGraceMonthlyPayment: 40_000_000,
    }),
    { maxEquityUntilContract: 1_500_000_000, maxMonthlyPayment: 30_000_000 },
    "htls_loan",
  );
  assert.equal(htlsOverTakesPrecedence.status, "over_budget");
  assert.equal(htlsOverTakesPrecedence.equityGap, -500_000_000);
  assert.equal(htlsOverTakesPrecedence.monthlyGap, -10_000_000);
  assert.ok(htlsOverTakesPrecedence.summaryLabel.startsWith("Thiếu vốn HĐMB (-"));

  const htlsMonthlyOnlyTight = evaluateCompareBudgetFit(
    makeCashflow({
      primaryEquityRequired: 2_000_000_000,
      postGraceMonthlyPayment: 40_000_000,
    }),
    { maxMonthlyPayment: 30_000_000 },
    "htls_loan",
  );
  assert.equal(htlsMonthlyOnlyTight.status, "tight");
  assert.equal(htlsMonthlyOnlyTight.equityGap, null);
  assert.equal(htlsMonthlyOnlyTight.monthlyGap, -10_000_000);

  const htlsNoLoan = evaluateCompareBudgetFit(
    makeCashflow({
      primaryEquityRequired: 2_000_000_000,
      postGraceMonthlyPayment: null,
    }),
    { maxEquityUntilContract: 2_500_000_000, maxMonthlyPayment: 10_000_000 },
    "htls_loan",
  );
  assert.equal(htlsNoLoan.status, "fit");
  assert.equal(htlsNoLoan.equityGap, 500_000_000);
  assert.equal(htlsNoLoan.monthlyGap, null);

  // 6. matchComparableUnitsByArea
  const makeItem = (
    slug: string,
    name: string,
    selectableUnits: NonNullable<
      CompareItem["activeUnitBreakdown"]
    >["selectableUnits"],
    overrides: Partial<CompareItem> = {},
  ): CompareItem => ({
    id: slug,
    slug,
    name,
    productType: "APARTMENT",
    productTypeLabel: "Căn hộ",
    location: "Tây Hồ Tây",
    thumbnailUrl: null,
    photoTakenAt: null,
    salesStatus: "OPEN_FOR_SALE",
    salesStatusLabel: "Đang mở bán",
    handoverLabel: "Q4/2027",
    priceRange: "6 - 9 tỷ",
    priceAsOf: null,
    referencePricePerSqm: 100_000_000,
    pricePerSqmRange: { min: 95_000_000, max: 110_000_000 },
    expectedYield: "4.5%",
    yieldAssumptions: null,
    salesPolicySummary: null,
    legalStatus: "Đủ điều kiện",
    legalCheckedAt: null,
    legalVerifiedCount: 5,
    legalApplicableCount: 6,
    legalCompletionPercent: 83,
    zoneCount: 1,
    towerCount: 2,
    unitDensitySummary: null,
    elevatorSummary: null,
    floorsSummary: null,
    areaRangeSqm: { min: 60, max: 110 },
    areaRangeLabel: "60 - 110 m²",
    unitTypes: ["2PN"],
    hasFinancialLab: true,
    unitBreakdowns: {},
    activeUnitBreakdown: selectableUnits
      ? {
          category: "2pn",
          matchedCount: selectableUnits.length,
          totalPriceRange: null,
          totalPriceLabel: null,
          estimatedEquityRange: null,
          estimatedEquityLabel: null,
          equityRatioPercent: 30,
          equitySource: "REFERENCE_30",
          referencePricePerSqm: null,
          pricePerSqmRange: null,
          areaRangeSqm: null,
          areaRangeLabel: null,
          representativeUnitId: selectableUnits[0]?.id ?? null,
          selectableUnits,
          source: "PRICING_TABLE",
        }
      : null,
    pros: [],
    cons: [],
    notSuitableFor: [],
    investmentTarget: null,
    ...overrides,
  });

  const itemA = makeItem("proj-a", "Dự án A", [
    { id: "u-a1", label: "2PN nhỏ", areaSqm: 60, estimatedPrice: 6_000_000_000 },
    { id: "u-a2", label: "2PN lớn", areaSqm: 78, estimatedPrice: 7_800_000_000 },
    { id: "u-a3", label: "2PN thiếu giá", areaSqm: 75, estimatedPrice: null },
  ]);
  const itemB = makeItem("proj-b", "Dự án B", [
    { id: "u-b1", label: "2PN chuẩn", areaSqm: 75, estimatedPrice: 8_000_000_000 },
    { id: "u-b2", label: "2PN góc", areaSqm: 110, estimatedPrice: 12_000_000_000 },
  ]);
  const itemC = makeItem("proj-c", "Dự án C", [], { activeUnitBreakdown: null });

  const matched = matchComparableUnitsByArea([itemA, itemB, itemC]);
  assert.equal(matched["proj-a"], "u-a2");
  assert.equal(matched["proj-b"], "u-b1");
  assert.equal("proj-c" in matched, false);
  assert.deepEqual(matchComparableUnitsByArea([itemC]), {});

  // 7. detectAreaMismatchWarning (> 15% vs <= 15%)
  assert.equal(
    detectAreaMismatchWarning([itemA, itemB], {
      "proj-a": makeCashflow({ unit: { id: "u1", label: "A", areaSqm: 70 } }),
      "proj-b": makeCashflow({ unit: { id: "u2", label: "B", areaSqm: 80 } }),
    }),
    null,
  );
  assert.equal(
    detectAreaMismatchWarning([itemA, itemB], {
      "proj-a": makeCashflow({ unit: { id: "u1", label: "A", areaSqm: 100 } }),
      "proj-b": makeCashflow({ unit: { id: "u2", label: "B", areaSqm: 115 } }),
    }),
    null,
  );
  const mismatchWarning = detectAreaMismatchWarning([itemA, itemB], {
    "proj-a": makeCashflow({ unit: { id: "u1", label: "A", areaSqm: 62 } }),
    "proj-b": makeCashflow({ unit: { id: "u2", label: "B", areaSqm: 88 } }),
  });
  assert.ok(mismatchWarning !== null);
  assert.ok(mismatchWarning.includes("62"));
  assert.ok(mismatchWarning.includes("88"));
  assert.ok(
    detectAreaMismatchWarning(
      [itemA, itemB],
      {
        "proj-a": makeCashflow({ unit: { id: "u1", label: "A", areaSqm: 70 } }),
        "proj-b": makeCashflow({ unit: { id: "u2", label: "B", areaSqm: 80 } }),
      },
      10,
    ) !== null,
  );

  // 8. summarizeCashflowByYear
  assert.equal(summarizeCashflowByYear([]), null);
  const summary4 = summarizeCashflowByYear([
    { label: "Năm 1", amount: 1_200_000_000 },
    { label: "Năm 2", amount: 800_000_000 },
    { label: "Năm 3", amount: 500_000_000 },
    { label: "Bàn giao", amount: 1_500_000_000 },
  ]);
  assert.ok(summary4 !== null);
  assert.ok(summary4.split("·").length <= 3);

  // 9. buildQuickDecisionTakeaways
  const benchmark: CompareBenchmark = {
    itemsWithPriceCount: 2,
    averagePricePerSqm: 100_000_000,
    minPricePerSqm: 95_000_000,
    maxPricePerSqm: 105_000_000,
    bestPriceSlug: "proj-a",
    bestLegalSlug: "proj-b",
    bestDiscountSlug: null,
    bestHtlsSlug: null,
    highlights: [],
  };
  const cashflowWinners: CompareCashflowWinners = {
    bestEffectivePriceSlug: "proj-a",
    bestEquitySlug: "proj-a",
    bestMonthlyPaymentSlug: "proj-b",
  };
  const cashflowBySlug: Record<string, CashflowResult> = {
    "proj-a": makeCashflow({
      primaryEquityRequired: 1_900_000_000,
      postGraceMonthlyPayment: 42_000_000,
    }),
    "proj-b": makeCashflow({
      primaryEquityRequired: 2_300_000_000,
      postGraceMonthlyPayment: 34_000_000,
    }),
  };
  const budgetAssessments: Record<string, BudgetAssessment> = {
    "proj-a": evaluateCompareBudgetFit(
      cashflowBySlug["proj-a"],
      { maxEquityUntilContract: 2_500_000_000, maxMonthlyPayment: 45_000_000 },
      "htls_loan",
    ),
    "proj-b": evaluateCompareBudgetFit(
      cashflowBySlug["proj-b"],
      { maxEquityUntilContract: 2_500_000_000, maxMonthlyPayment: 45_000_000 },
      "htls_loan",
    ),
  };
  const takeaways = buildQuickDecisionTakeaways({
    items: [itemA, itemB],
    benchmark,
    cashflowBySlug,
    cashflowWinners,
    budgetAssessments,
    paymentMode: "htls_loan",
  });
  assert.ok(takeaways.length > 0 && takeaways.length <= 3);
  for (const row of takeaways) {
    assert.ok(row.key.length > 0);
    assert.ok(row.label.length > 0);
    assert.ok(row.projectName.length > 0);
    assert.ok(row.detail.length > 0);
  }
});

test("SPEC B (living-cost): 3 finish tiers, 0.5% registration fee, anti-double-count KPBT, monthly cost with/without loan", async () => {
  const { calculateLivingCostBreakdown, INTERIOR_FINISH_COST_PER_SQM } =
    await import("@/features/investment/living-cost");

  assert.equal(INTERIOR_FINISH_COST_PER_SQM.basic, 4_000_000);
  assert.equal(INTERIOR_FINISH_COST_PER_SQM.standard, 7_000_000);
  assert.equal(INTERIOR_FINISH_COST_PER_SQM.premium, 12_000_000);

  const baseInput = {
    propertyPrice: 6_000_000_000,
    areaSqm: 80,
    equityUntilHandover: 2_000_000_000,
    kpbtAmount: 120_000_000,
    postGraceMonthlyPayment: 35_000_000,
  };

  for (const tier of ["basic", "standard", "premium"] as const) {
    const result = calculateLivingCostBreakdown({
      ...baseInput,
      finishTier: tier,
    });
    const expectedInterior = 80 * INTERIOR_FINISH_COST_PER_SQM[tier];
    const expectedRegFee = 30_000_000; // 0.5% of 6,000,000,000

    assert.equal(result.moveInOneTime.kpbtAmount, 120_000_000);
    assert.equal(result.moveInOneTime.registrationAndTitleFee, expectedRegFee);
    assert.equal(result.moveInOneTime.interiorFinishCost, expectedInterior);
    assert.equal(
      result.moveInOneTime.totalMoveInExtra,
      120_000_000 + expectedRegFee + expectedInterior,
    );
    // Anti-double-count KPBT: default equityIncludesKpbt = true
    assert.equal(
      result.moveInOneTime.totalAllInCashUntilMoveIn,
      2_000_000_000 + expectedRegFee + expectedInterior,
    );
    // Default monthly fees: 80*18_000 + 1*1_500_000 + 2*120_000 = 3_180_000
    assert.equal(result.monthlyOngoing.managementFee, 1_440_000);
    assert.equal(result.monthlyOngoing.parkingFee, 1_740_000);
    assert.equal(result.monthlyOngoing.loanPayment, 35_000_000);
    assert.equal(result.monthlyOngoing.totalMonthlyLivingCost, 3_180_000);
    assert.equal(result.monthlyOngoing.totalMonthlyWithLoan, 38_180_000);
  }

  // Explicit equityIncludesKpbt: true vs false
  const withKpbtIncluded = calculateLivingCostBreakdown({
    ...baseInput,
    finishTier: "standard",
    equityIncludesKpbt: true,
  });
  const withKpbtExcluded = calculateLivingCostBreakdown({
    ...baseInput,
    finishTier: "standard",
    equityIncludesKpbt: false,
  });
  assert.equal(
    withKpbtExcluded.moveInOneTime.totalAllInCashUntilMoveIn -
      withKpbtIncluded.moveInOneTime.totalAllInCashUntilMoveIn,
    120_000_000,
  );

  // Monthly cost without loan
  const withoutLoan = calculateLivingCostBreakdown({
    ...baseInput,
    postGraceMonthlyPayment: 0,
    finishTier: "basic",
    carSlots: 0,
    motorbikeSlots: 1,
    managementFeePerSqm: 20_000,
  });
  assert.equal(withoutLoan.monthlyOngoing.loanPayment, 0);
  assert.equal(withoutLoan.monthlyOngoing.managementFee, 1_600_000);
  assert.equal(withoutLoan.monthlyOngoing.parkingFee, 120_000);
  assert.equal(withoutLoan.monthlyOngoing.totalMonthlyLivingCost, 1_720_000);
  assert.equal(withoutLoan.monthlyOngoing.totalMonthlyWithLoan, 1_720_000);
});

test("SPEC C (compare-advisor cross-payment & recovery): 3-mode recommendation, multi-scheme scan, installment accumulation, stress +2%, recovery waterfall & unassessed guard", async () => {
  const { projectSalesPolicyVersionSchema } = await import(
    "@/features/investment/policy-schema"
  );
  const { financialLabBlockDataSchema } = await import(
    "@/features/projects/schemas"
  );
  const {
    evaluateProjectCrossPaymentAdvice,
    toCompareBudgetAssessment,
  } = await import("@/features/projects/compare-advisor");
  const { resolveComparisonUnitListedPrice } = await import(
    "@/features/projects/compare-cashflow"
  );
  const typeHelper = await import("@/features/projects/compare");
  type ComparisonItem = Parameters<
    typeof evaluateProjectCrossPaymentAdvice
  >[0]["item"];

  const makeItem = (
    overrides: Partial<ComparisonItem> &
      Pick<ComparisonItem, "slug" | "name">,
  ): ComparisonItem => ({
    id: overrides.slug,
    productType: "APARTMENT",
    productTypeLabel: "Chung cư",
    location: "Tây Hồ, Hà Nội",
    thumbnailUrl: null,
    photoTakenAt: null,
    salesStatus: "OPEN_FOR_SALE",
    salesStatusLabel: "Đang mở bán",
    handoverLabel: null,
    priceRange: null,
    priceAsOf: null,
    referencePricePerSqm: null,
    pricePerSqmRange: null,
    expectedYield: null,
    yieldAssumptions: null,
    salesPolicySummary: null,
    legalStatus: null,
    legalCheckedAt: null,
    legalVerifiedCount: null,
    legalApplicableCount: null,
    legalCompletionPercent: null,
    zoneCount: 1,
    towerCount: 1,
    unitDensitySummary: null,
    elevatorSummary: null,
    floorsSummary: null,
    areaRangeSqm: { min: 65, max: 90 },
    areaRangeLabel: "65–90 m²",
    unitTypes: ["2PN"],
    hasFinancialLab: true,
    cashflowPolicySource: null,
    unitBreakdowns: {},
    activeUnitBreakdown: null,
    pros: [],
    cons: [],
    notSuitableFor: [],
    investmentTarget: null,
    ...overrides,
  });

  // Policy with TTS, installment (low HĐMB, high handover), and 2 HTLS schemes (70% default + 50% lighter monthly)
  const richPolicy = projectSalesPolicyVersionSchema.parse({
    versionCode: "CSBH-SPEC-C",
    title: "CSBH Test SPEC C",
    status: "ACTIVE",
    schemes: [
      {
        code: "tts_95",
        name: "TTS 95%",
        shortLabel: "TTS 95%",
        category: "EARLY_PAYMENT",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [
          {
            order: 1,
            label: "CK 8%",
            kind: "PERCENT",
            value: 8,
            base: "WITH_VAT",
          },
        ],
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 95,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Sổ hồng",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 5,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
        ],
      },
      {
        code: "td_24m",
        name: "Tiến độ 24 tháng",
        shortLabel: "Tiến độ",
        category: "INSTALLMENT",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 20,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Bàn giao",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 75,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
          {
            order: 3,
            label: "Đợt 3 — Sổ hồng",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 30 },
            buyerPercent: 5,
          },
        ],
      },
      {
        code: "htls_70",
        name: "Vay 70% HTLS 24 tháng",
        shortLabel: "Vay 70%",
        category: "HTLS_LOAN",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        loanConfig: {
          maxLtvPercent: 70,
          htlsLtvPercent: 70,
          htlsMonths: 24,
          htlsRate: 0,
          floatingInterestRate: 10.5,
          loanTermYears: 20,
          prepaymentFeePercent: 0,
        },
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 20,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — NH giải ngân",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 1 },
            buyerPercent: 0,
            bankPercent: 70,
          },
          {
            order: 3,
            label: "Đợt 3 — Bàn giao",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 5,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
          {
            order: 4,
            label: "Đợt 4 — Sổ hồng",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 30 },
            buyerPercent: 5,
          },
        ],
      },
      {
        code: "htls_50",
        name: "Vay 50% HTLS 24 tháng",
        shortLabel: "Vay 50%",
        category: "HTLS_LOAN",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        loanConfig: {
          maxLtvPercent: 50,
          htlsLtvPercent: 50,
          htlsMonths: 24,
          htlsRate: 0,
          floatingInterestRate: 10.5,
          loanTermYears: 20,
          prepaymentFeePercent: 0,
        },
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 30,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — NH giải ngân",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 1 },
            buyerPercent: 0,
            bankPercent: 50,
          },
          {
            order: 3,
            label: "Đợt 3 — Bàn giao",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 15,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
          {
            order: 4,
            label: "Đợt 4 — Sổ hồng",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 30 },
            buyerPercent: 5,
          },
        ],
      },
    ],
  });

  const units2pn = [
    {
      id: "u-2pn-88",
      label: "B-01 · 2PN (88 m²)",
      unitCode: "B-01",
      unitType: "2 Phòng ngủ",
      areaNet: "88 m²",
      areaSqm: 88,
      estimatedPrice: 6_000_000_000,
    },
    {
      id: "u-2pn-60",
      label: "A-02 · 2PN (60 m²)",
      unitCode: "A-02",
      unitType: "2 Phòng ngủ",
      areaNet: "60 m²",
      areaSqm: 60,
      estimatedPrice: 3_200_000_000,
    },
  ];
  const makeBreakdown2pn = (
    selectableUnits: typeof units2pn = units2pn,
    repId = "u-2pn-88",
  ) => ({
    category: "2pn" as const,
    label: "2PN",
    matchedCount: selectableUnits.length,
    source: "FLOOR_PLAN" as const,
    areaRangeSqm: { min: 60, max: 88 },
    areaRangeLabel: "60–88 m²",
    pricePerSqmRange: null,
    referencePricePerSqm: null,
    totalPriceRange: { min: 3_200_000_000, max: 6_000_000_000 },
    totalPriceLabel: "3,2–6 tỷ",
    estimatedEquityRange: null,
    estimatedEquityLabel: null,
    equityAmountRange: null,
    equityRatioPercent: 30,
    equitySource: "ACTIVE_POLICY" as const,
    representativeUnitId: repId,
    selectableUnits,
  });

  assert.equal(
    resolveComparisonUnitListedPrice({
      id: "p1",
      label: "P1",
      pricePerSqm: 80_000_000,
      areaSqm: 70,
    }),
    5_600_000_000,
  );
  assert.ok(typeHelper.COMPARE_UNIT_CATEGORY_LABELS["1pn"]);

  // 1) Cross-payment selection: 3B equity / 60M monthly on 6B unit -> picks htls_loan (safe_fit) over TTS & installment
  const itemRich = makeItem({
    slug: "rich-proj",
    name: "Rich Project",
    cashflowPolicySource: { activePolicy: richPolicy, financialLabData: null },
    activeUnitBreakdown: makeBreakdown2pn(),
    unitBreakdowns: {
      "2pn": makeBreakdown2pn(),
      "1pn": makeBreakdown2pn(
        [
          {
            id: "u-1pn-45",
            label: "C-01 · 1PN (45 m²)",
            unitCode: "C-01",
            unitType: "1 Phòng ngủ",
            areaNet: "45 m²",
            areaSqm: 45,
            estimatedPrice: 2_500_000_000,
          },
        ],
        "u-1pn-45",
      ),
    },
  });

  const adviceCross = evaluateProjectCrossPaymentAdvice({
    item: itemRich,
    activeUnitCategory: "2pn",
    currentPaymentMode: "early_payment",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: 3_000_000_000,
      maxMonthlyPayment: 60_000_000,
    },
  });
  assert.equal(adviceCross.tier, "safe_fit");
  assert.equal(adviceCross.recommendedMode, "htls_loan");
  assert.equal(adviceCross.isReferenceEstimate, false);
  assert.ok(adviceCross.reasons.length >= 2);
  const syncedAssessment = toCompareBudgetAssessment(
    adviceCross.currentModeCandidate,
    "early_payment",
  );
  assert.equal(syncedAssessment.status, "over_budget");

  // 2) Multi-scheme scan within HTLS_LOAN: budget 2.5B / 36M -> 70% (4.2B loan ~44M/th) stretches, 50% (3B loan ~31M/th) is safe_fit
  const adviceMultiScheme = evaluateProjectCrossPaymentAdvice({
    item: itemRich,
    activeUnitCategory: "2pn",
    currentPaymentMode: "htls_loan",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: 2_500_000_000,
      maxMonthlyPayment: 36_000_000,
    },
  });
  assert.equal(adviceMultiScheme.recommendedMode, "htls_loan");
  assert.equal(adviceMultiScheme.recommendedSchemeCode, "htls_50");
  assert.equal(adviceMultiScheme.tier, "tight_fit"); // stress +2% exceeds 36M on 3B loan? Let's assert tighter than 70%

  // 3) Installment accumulation with equity-only vs equity+monthly
  const installmentOnlyPolicy = projectSalesPolicyVersionSchema.parse({
    versionCode: "TD-ONLY",
    title: "TD Only",
    status: "ACTIVE",
    schemes: [
      {
        code: "td_std",
        name: "Tiến độ 24th",
        category: "INSTALLMENT",
        kpbtPercent: 0,
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 20,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Bàn giao",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 80,
            isHandoverMilestone: true,
          },
        ],
      },
    ],
  });
  const tdItem = makeItem({
    slug: "td-proj",
    name: "TD Project",
    cashflowPolicySource: {
      activePolicy: installmentOnlyPolicy,
      financialLabData: null,
    },
    activeUnitBreakdown: makeBreakdown2pn([units2pn[0]!], "u-2pn-88"),
  });
  // On 6B unit: 1.2B HĐMB, 6B handover. With 2.4B equity -> gap 3.6B / 24m = 150M/m
  const tdEqOnly = evaluateProjectCrossPaymentAdvice({
    item: tdItem,
    activeUnitCategory: "2pn",
    currentPaymentMode: "installment",
    currentUnitId: "u-2pn-88",
    budget: { maxEquityUntilContract: 2_400_000_000, maxMonthlyPayment: null },
  });
  assert.equal(tdEqOnly.tier, "tight_fit"); // never auto safe_fit when maxMonthly is null

  const tdSafeAccum = evaluateProjectCrossPaymentAdvice({
    item: tdItem,
    activeUnitCategory: "2pn",
    currentPaymentMode: "installment",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: 2_400_000_000,
      maxMonthlyPayment: 300_000_000, // 150M <= 60% of 300M
    },
  });
  assert.equal(tdSafeAccum.tier, "safe_fit");

  // 4) FINANCIAL_LAB fallback sets isReferenceEstimate === true
  const flItem = makeItem({
    slug: "fl-proj",
    name: "FL Fallback",
    cashflowPolicySource: {
      activePolicy: null,
      financialLabData: financialLabBlockDataSchema.parse({}),
    },
    activeUnitBreakdown: makeBreakdown2pn([units2pn[0]!], "u-2pn-88"),
  });
  const flAdvice = evaluateProjectCrossPaymentAdvice({
    item: flItem,
    activeUnitCategory: "2pn",
    currentPaymentMode: "htls_loan",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: 3_000_000_000,
      maxMonthlyPayment: 80_000_000,
    },
  });
  assert.equal(flAdvice.isReferenceEstimate, true);

  // 5a) Recovery Tier 1: smaller_unit (6B out of budget with 1B/35M, 3.2B 60m² reaches fit/tight)
  const recoveryTier1 = evaluateProjectCrossPaymentAdvice({
    item: itemRich,
    activeUnitCategory: "2pn",
    currentPaymentMode: "htls_loan",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: 1_000_000_000,
      maxMonthlyPayment: 35_000_000,
    },
  });
  assert.equal(recoveryTier1.tier, "out_of_budget");
  assert.equal(recoveryTier1.recoveryAction?.kind, "smaller_unit");
  if (recoveryTier1.recoveryAction?.kind === "smaller_unit") {
    assert.equal(recoveryTier1.recoveryAction.unitId, "u-2pn-60");
  }

  // 5b) Recovery Tier 2: lower_category ("2pn" -> "1pn") when no smaller unit in 2pn fits
  const singleUnit2pnWith1pn = makeItem({
    slug: "tier2-proj",
    name: "Tier 2 Project",
    cashflowPolicySource: { activePolicy: richPolicy, financialLabData: null },
    activeUnitBreakdown: makeBreakdown2pn([units2pn[0]!], "u-2pn-88"),
    unitBreakdowns: {
      "2pn": makeBreakdown2pn([units2pn[0]!], "u-2pn-88"),
      "1pn": makeBreakdown2pn(
        [
          {
            id: "u-1pn-45",
            label: "C-01 · 1PN (45 m²)",
            unitCode: "C-01",
            unitType: "1 Phòng ngủ",
            areaNet: "45 m²",
            areaSqm: 45,
            estimatedPrice: 2_500_000_000,
          },
        ],
        "u-1pn-45",
      ),
    },
  });
  const recoveryTier2 = evaluateProjectCrossPaymentAdvice({
    item: singleUnit2pnWith1pn,
    activeUnitCategory: "2pn",
    currentPaymentMode: "htls_loan",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: 800_000_000,
      maxMonthlyPayment: 15_000_000,
    },
  });
  assert.equal(recoveryTier2.recoveryAction?.kind, "lower_category");
  if (recoveryTier2.recoveryAction?.kind === "lower_category") {
    assert.equal(recoveryTier2.recoveryAction.unitCategory, "1pn");
  }

  // 5c) Recovery Tier 3 with only budgetPay -> early_payment/installment are unassessed, href redirects to /analysis?mode=reverse&...
  const onlyMonthlyNoLower = makeItem({
    slug: "only-monthly-proj",
    name: "Only Monthly Project",
    cashflowPolicySource: { activePolicy: richPolicy, financialLabData: null },
    activeUnitBreakdown: makeBreakdown2pn([units2pn[0]!], "u-2pn-88"),
    unitBreakdowns: {
      "2pn": makeBreakdown2pn([units2pn[0]!], "u-2pn-88"),
    },
  });
  const onlyMonthlyAdvice = evaluateProjectCrossPaymentAdvice({
    item: onlyMonthlyNoLower,
    activeUnitCategory: "2pn",
    currentPaymentMode: "early_payment",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: null,
      maxMonthlyPayment: 15_000_000,
    },
  });
  assert.equal(onlyMonthlyAdvice.currentModeCandidate?.tier, "unassessed");
  assert.equal(onlyMonthlyAdvice.recommendedMode, "htls_loan");
  assert.equal(onlyMonthlyAdvice.tier, "out_of_budget");
  assert.equal(onlyMonthlyAdvice.recoveryAction?.kind, "browse_budget");
  if (onlyMonthlyAdvice.recoveryAction?.kind === "browse_budget") {
    assert.ok(
      onlyMonthlyAdvice.recoveryAction.href.startsWith("/analysis?mode=reverse"),
    );
  }

  // 6) Missing data (source === "NONE") -> unassessed, recoveryAction === null
  const emptyItem = makeItem({
    slug: "empty-proj",
    name: "Empty Project",
    cashflowPolicySource: null,
    activeUnitBreakdown: makeBreakdown2pn([units2pn[0]!], "u-2pn-88"),
  });
  const emptyAdvice = evaluateProjectCrossPaymentAdvice({
    item: emptyItem,
    activeUnitCategory: "2pn",
    currentPaymentMode: "htls_loan",
    currentUnitId: "u-2pn-88",
    budget: {
      maxEquityUntilContract: 1_000_000_000,
      maxMonthlyPayment: 20_000_000,
    },
  });
  assert.equal(emptyAdvice.tier, "unassessed");
  assert.equal(emptyAdvice.recoveryAction, null);
});

test("SPEC C Round 2 regressions: no duplicate /th/th or /th/tháng suffixes and unassessed recoveryAction === null", async () => {
  const { projectSalesPolicyVersionSchema } = await import(
    "@/features/investment/policy-schema"
  );
  const {
    evaluateProjectCrossPaymentAdvice,
    toCompareBudgetAssessment,
  } = await import("@/features/projects/compare-advisor");
  type ComparisonItem = Parameters<
    typeof evaluateProjectCrossPaymentAdvice
  >[0]["item"];

  const makeUnit = (id: string, areaSqm: number, estimatedPrice: number) => ({
    id,
    label: `U-${id} · 2PN (${areaSqm} m²)`,
    unitCode: id,
    unitType: "2 Phòng ngủ",
    areaNet: `${areaSqm} m²`,
    areaSqm,
    estimatedPrice,
  });

  const makeBreakdown = (units: ReturnType<typeof makeUnit>[]) => ({
    category: "2pn" as const,
    label: "2PN",
    matchedCount: units.length,
    source: "FLOOR_PLAN" as const,
    areaRangeSqm: { min: 45, max: 88 },
    areaRangeLabel: "45–88 m²",
    pricePerSqmRange: null,
    referencePricePerSqm: null,
    totalPriceRange: { min: 2_500_000_000, max: 6_000_000_000 },
    totalPriceLabel: "2,5–6 tỷ",
    estimatedEquityRange: null,
    estimatedEquityLabel: null,
    equityAmountRange: null,
    equityRatioPercent: 30,
    equitySource: "ACTIVE_POLICY" as const,
    representativeUnitId: units[0]?.id ?? null,
    selectableUnits: units,
  });

  const makeBaseItem = (
    slug: string,
    activePolicy: ReturnType<typeof projectSalesPolicyVersionSchema.parse>,
    units: ReturnType<typeof makeUnit>[],
    with1pn = false,
  ): ComparisonItem => ({
    id: slug,
    slug,
    name: slug,
    productType: "APARTMENT",
    productTypeLabel: "Chung cư",
    location: "Tây Hồ, Hà Nội",
    thumbnailUrl: null,
    photoTakenAt: null,
    salesStatus: "OPEN_FOR_SALE",
    salesStatusLabel: "Đang mở bán",
    handoverLabel: null,
    priceRange: null,
    priceAsOf: null,
    referencePricePerSqm: null,
    pricePerSqmRange: null,
    expectedYield: null,
    yieldAssumptions: null,
    salesPolicySummary: null,
    legalStatus: null,
    legalCheckedAt: null,
    legalVerifiedCount: null,
    legalApplicableCount: null,
    legalCompletionPercent: null,
    zoneCount: 1,
    towerCount: 1,
    unitDensitySummary: null,
    elevatorSummary: null,
    floorsSummary: null,
    areaRangeSqm: { min: 45, max: 88 },
    areaRangeLabel: "45–88 m²",
    unitTypes: ["2PN"],
    hasFinancialLab: true,
    cashflowPolicySource: { activePolicy, financialLabData: null },
    unitBreakdowns: with1pn
      ? {
          "2pn": makeBreakdown(units),
          "1pn": makeBreakdown([makeUnit("1pn-45", 45, 2_500_000_000)]),
        }
      : { "2pn": makeBreakdown(units) },
    activeUnitBreakdown: makeBreakdown(units),
    pros: [],
    cons: [],
    notSuitableFor: [],
    investmentTarget: null,
  });

  const loanPolicy = projectSalesPolicyVersionSchema.parse({
    versionCode: "CSBH-R2-LOAN",
    title: "CSBH Loan",
    status: "ACTIVE",
    schemes: [
      {
        code: "htls_70",
        name: "Vay 70% HTLS 24th",
        category: "HTLS_LOAN",
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        loanConfig: {
          maxLtvPercent: 70,
          htlsLtvPercent: 70,
          htlsMonths: 24,
          htlsRate: 0,
          floatingInterestRate: 10.5,
          loanTermYears: 20,
          prepaymentFeePercent: 0,
        },
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 20,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — NH giải ngân",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 1 },
            buyerPercent: 0,
            bankPercent: 70,
          },
          {
            order: 3,
            label: "Đợt 3 — Bàn giao",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 10,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
        ],
      },
      {
        code: "td_24",
        name: "Tiến độ 24th",
        category: "INSTALLMENT",
        kpbtPercent: 0,
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 20,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Bàn giao",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 80,
            isHandoverMilestone: true,
          },
        ],
      },
    ],
  });

  const loanItem = makeBaseItem("loan-r2", loanPolicy, [
    makeUnit("u88", 88, 6_000_000_000),
  ]);

  const cases = [
    // safe_fit / tight_fit / stretch / out_of_budget + monthly-only browse_budget
    evaluateProjectCrossPaymentAdvice({
      item: loanItem,
      activeUnitCategory: "2pn",
      currentPaymentMode: "htls_loan",
      currentUnitId: "u88",
      budget: { maxEquityUntilContract: 3_000_000_000, maxMonthlyPayment: 60_000_000 },
    }),
    evaluateProjectCrossPaymentAdvice({
      item: loanItem,
      activeUnitCategory: "2pn",
      currentPaymentMode: "htls_loan",
      currentUnitId: "u88",
      budget: { maxEquityUntilContract: 3_000_000_000, maxMonthlyPayment: 46_000_000 },
    }),
    evaluateProjectCrossPaymentAdvice({
      item: loanItem,
      activeUnitCategory: "2pn",
      currentPaymentMode: "htls_loan",
      currentUnitId: "u88",
      budget: { maxEquityUntilContract: 3_000_000_000, maxMonthlyPayment: 40_000_000 },
    }),
    evaluateProjectCrossPaymentAdvice({
      item: loanItem,
      activeUnitCategory: "2pn",
      currentPaymentMode: "htls_loan",
      currentUnitId: "u88",
      budget: { maxEquityUntilContract: null, maxMonthlyPayment: 15_000_000 },
    }),
  ];

  const badSuffixPattern = /\/th\/th(?:áng)?/i;
  for (const advice of cases) {
    const assessment = toCompareBudgetAssessment(
      advice.currentModeCandidate,
      "htls_loan",
    );
    const stringsToCheck = [
      advice.headline,
      ...advice.reasons,
      assessment.summaryLabel,
      advice.recoveryAction?.kind === "browse_budget"
        ? advice.recoveryAction.safeBudgetLabel
        : "",
    ];
    for (const value of stringsToCheck) {
      assert.equal(
        badSuffixPattern.test(value),
        false,
        `Unexpected duplicate suffix in "${value}"`,
      );
    }
  }

  // No loan schemes + only budgetPay (maxEquityUntilContract: null) -> unassessed & recoveryAction === null
  const noLoanPolicy = projectSalesPolicyVersionSchema.parse({
    versionCode: "CSBH-R2-NOLOAN",
    title: "CSBH No Loan",
    status: "ACTIVE",
    schemes: [
      {
        code: "tts_95",
        name: "TTS 95%",
        category: "EARLY_PAYMENT",
        kpbtPercent: 0,
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 95,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Sổ hồng",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 5,
            isHandoverMilestone: true,
          },
        ],
      },
      {
        code: "td_std",
        name: "Tiến độ chuẩn",
        category: "INSTALLMENT",
        kpbtPercent: 0,
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 0 },
            buyerPercent: 30,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Bàn giao",
            timing: { kind: "MILESTONE_EVENT", monthOffset: 24 },
            buyerPercent: 70,
            isHandoverMilestone: true,
          },
        ],
      },
    ],
  });

  const noLoanItem = makeBaseItem(
    "noloan-r2",
    noLoanPolicy,
    [makeUnit("u88", 88, 6_000_000_000)],
    true,
  );
  const unassessedAdvice = evaluateProjectCrossPaymentAdvice({
    item: noLoanItem,
    activeUnitCategory: "2pn",
    currentPaymentMode: "installment",
    currentUnitId: "u88",
    budget: { maxEquityUntilContract: null, maxMonthlyPayment: 50_000_000 },
  });
  assert.equal(unassessedAdvice.tier, "unassessed");
  assert.equal(unassessedAdvice.recoveryAction, null);
});

test("SPEC D: compare-tags diff partitioning and extractProjectComparisonMetrics tags", () => {
  // 1. extractProjectComparisonMetrics normalizes, deduplicates case-insensitively, and caps at 6 tags
  const taggedProject: ProjectDetail = {
    ...buildCompleteProject({
      id: "dddddddd-1111-4111-8111-111111111111",
      slug: "spec-d-tagged",
      name: "Spec D Tagged",
      tags: [
        "  Hạng sang  ",
        "Ven hồ Tây",
        "hạng sang",
        "Mật độ thấp",
        "Cộng đồng Expat",
        "Gần tuyến Metro",
        "Siêu sang",
        "Extra 7th tag",
      ],
    }),
    page: null,
  };
  const extracted = extractProjectComparisonMetrics(taggedProject);
  assert.deepEqual(extracted.tags, [
    "Hạng sang",
    "Ven hồ Tây",
    "Mật độ thấp",
    "Cộng đồng Expat",
    "Gần tuyến Metro",
    "Siêu sang",
  ]);

  // 2. Two projects with mixed shared and distinctive tags
  const twoDiff = computeComparisonTagsDiff([
    {
      slug: "starlake",
      tags: ["Hạng sang", "Mật độ thấp", "Cộng đồng Expat", "Gần tuyến Metro"],
    },
    {
      slug: "heritage",
      tags: ["Siêu sang", "Ven hồ Tây", "Mật độ thấp", "Cộng đồng Expat"],
    },
  ]);
  assert.equal(twoDiff.hasAnyTags, true);
  assert.equal(twoDiff.hasDifference, true);
  assert.deepEqual(twoDiff.sharedKeys, ["mật độ thấp", "cộng đồng expat"]);
  assert.deepEqual(twoDiff.bySlug.starlake, {
    distinctive: ["Hạng sang", "Gần tuyến Metro"],
    shared: ["Mật độ thấp", "Cộng đồng Expat"],
    allOrdered: [
      "Hạng sang",
      "Gần tuyến Metro",
      "Mật độ thấp",
      "Cộng đồng Expat",
    ],
  });
  assert.deepEqual(twoDiff.bySlug.heritage, {
    distinctive: ["Siêu sang", "Ven hồ Tây"],
    shared: ["Mật độ thấp", "Cộng đồng Expat"],
    allOrdered: [
      "Siêu sang",
      "Ven hồ Tây",
      "Mật độ thấp",
      "Cộng đồng Expat",
    ],
  });

  // 3. Three projects where 2/3 share a tag and the 3rd lacks it -> still distinctive
  const threeDiff = computeComparisonTagsDiff([
    { slug: "p1", tags: ["Ven hồ Tây", "Mật độ thấp"] },
    { slug: "p2", tags: ["Ven hồ Tây", "Mật độ thấp"] },
    { slug: "p3", tags: ["Mật độ thấp"] },
  ]);
  assert.equal(threeDiff.hasAnyTags, true);
  assert.equal(threeDiff.hasDifference, true);
  assert.deepEqual(threeDiff.sharedKeys, ["mật độ thấp"]);
  assert.deepEqual(threeDiff.bySlug.p1?.distinctive, ["Ven hồ Tây"]);
  assert.deepEqual(threeDiff.bySlug.p2?.distinctive, ["Ven hồ Tây"]);
  assert.deepEqual(threeDiff.bySlug.p3?.distinctive, []);
  assert.deepEqual(threeDiff.bySlug.p3?.shared, ["Mật độ thấp"]);

  // 4. Two projects with identical tag sets (different order, casing, spacing)
  const sameDiff = computeComparisonTagsDiff([
    { slug: "a", tags: ["Mật độ thấp", "Hạng sang"] },
    { slug: "b", tags: ["hạng   sang", "Mật Độ Thấp"] },
  ]);
  assert.equal(sameDiff.hasAnyTags, true);
  assert.equal(sameDiff.hasDifference, false);
  assert.deepEqual(sameDiff.bySlug.a?.distinctive, []);
  assert.deepEqual(sameDiff.bySlug.b?.distinctive, []);
  assert.equal(sameDiff.bySlug.a?.shared.length, 2);
  assert.equal(sameDiff.bySlug.b?.shared.length, 2);

  // 5. One empty & both empty
  const partialEmpty = computeComparisonTagsDiff([
    { slug: "with-tags", tags: ["Hạng sang"] },
    { slug: "empty", tags: [] },
  ]);
  assert.equal(partialEmpty.hasAnyTags, true);
  assert.equal(partialEmpty.hasDifference, true);
  assert.deepEqual(partialEmpty.sharedKeys, []);

  const allEmpty = computeComparisonTagsDiff([
    { slug: "e1", tags: [] },
    { slug: "e2", tags: undefined },
  ]);
  assert.equal(allEmpty.hasAnyTags, false);
  assert.equal(allEmpty.hasDifference, false);
  assert.deepEqual(allEmpty.sharedKeys, []);
});

test("SPEC E: 16-axis preset tags, quick chips subset, schema limit, and custom tag compatibility", () => {
  // 1. 16 preset tags and 8 quick chips subset
  assert.equal(PRESET_PROJECT_LIFESTYLE_TAGS.length, 16);
  assert.equal(QUICK_PROJECT_LIFESTYLE_TAGS.length, 8);
  const presetSet = new Set(PRESET_PROJECT_LIFESTYLE_TAGS);
  for (const quickTag of QUICK_PROJECT_LIFESTYLE_TAGS) {
    assert.ok(
      presetSet.has(quickTag),
      `Quick chip "${quickTag}" must belong to PRESET_PROJECT_LIFESTYLE_TAGS`,
    );
  }

  // 2. projectListQuerySchema accepts all 16 preset tags and rejects 17
  assert.equal(
    projectListQuerySchema.safeParse({
      tags: [...PRESET_PROJECT_LIFESTYLE_TAGS],
    }).success,
    true,
  );
  assert.equal(
    projectListQuerySchema.safeParse({
      tags: [...PRESET_PROJECT_LIFESTYLE_TAGS, "Extra Tag 17"],
    }).success,
    false,
  );

  // 3. Custom tags preserved, deduplicated case-insensitively with presets, capped at 6
  const mixedTags = normalizeProjectTags([
    "  Mật độ thấp  ",
    "mật độ   thấp",
    "Sảnh thang máy riêng",
    "Đủ chỗ đỗ ô tô",
    "Dễ cho thuê",
    "Gần tuyến Metro",
    "Tích sản lõi nội đô",
    "Thẻ thứ 7 bị cắt",
  ]);
  assert.deepEqual(mixedTags, [
    "Mật độ thấp",
    "Sảnh thang máy riêng",
    "Đủ chỗ đỗ ô tô",
    "Dễ cho thuê",
    "Gần tuyến Metro",
    "Tích sản lõi nội đô",
  ]);

  // 4. matchesProjectTag matches both new preset and custom tag case-insensitively
  assert.equal(matchesProjectTag(mixedTags, "đủ chỗ đỗ ô tô"), true);
  assert.equal(matchesProjectTag(mixedTags, "sảnh thang máy riêng"), true);
  assert.equal(matchesProjectTag(mixedTags, "Thẻ không tồn tại"), false);
});

test("SPEC F: display-limits SSOT, money-presets 3 axes, and under_3/3_5 budget split with legacy compat", () => {
  // 1. display-limits invariants
  assert.ok(TAG_DISPLAY_LIMITS.projectCard < TAG_DISPLAY_LIMITS.compareRowMobile);
  assert.ok(
    TAG_DISPLAY_LIMITS.compareRowMobile <=
      TAG_DISPLAY_LIMITS.compareRowDesktop,
  );
  assert.equal(
    TAG_DISPLAY_LIMITS.compareRowDesktop,
    TAG_DISPLAY_LIMITS.maxPerProject,
  );
  assert.equal(TAG_DISPLAY_LIMITS.explorerQuickChips, 8);
  assert.equal(TAG_DISPLAY_LIMITS.queryMaxTags, 16);
  assert.equal(CATALOG_DISPLAY_LIMITS.selectorDropdownMax, 100);
  assert.equal(
    projectListQuerySchema.safeParse({
      limit: CATALOG_DISPLAY_LIMITS.selectorDropdownMax,
    }).success,
    true,
  );

  // 2. under_3 / 3_5 split with legacy under_5 & under_15 backward compatibility
  const compactUnder3 = {
    name: "Studio 2.5 tỷ",
    productType: "APARTMENT" as const,
    minPriceBillion: 2.2,
    maxPriceBillion: 2.8,
  };
  const starter3To5 = {
    name: "Căn 1PN+ 4.2 tỷ",
    productType: "APARTMENT" as const,
    minPriceBillion: 3.6,
    maxPriceBillion: 4.8,
  };

  assert.equal(
    matchesProjectQueryFilters(compactUnder3, { budget: "under_3" }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(compactUnder3, { budget: "3_5" }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(compactUnder3, { budget: "under_5" }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(compactUnder3, { budget: "under_15" }),
    true,
  );

  assert.equal(
    matchesProjectQueryFilters(starter3To5, { budget: "under_3" }),
    false,
  );
  assert.equal(
    matchesProjectQueryFilters(starter3To5, { budget: "3_5" }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(starter3To5, { budget: "under_5" }),
    true,
  );
  assert.equal(
    matchesProjectQueryFilters(starter3To5, { budget: "under_15" }),
    true,
  );

  assert.equal(resolveBudgetBucketForPrice(2_900_000_000), "under_3");
  assert.equal(resolveBudgetBucketForPrice(3_000_000_000), "3_5");
  assert.equal(resolveBudgetBucketForPrice(4_900_000_000), "3_5");
  assert.equal(resolveBudgetBucketForPrice(5_000_000_000), "5_10");
  assert.equal(getBudgetBucketLabel("under_3"), "Dưới 3 tỷ");
  assert.equal(getBudgetBucketLabel("3_5"), "3 – 5 tỷ");

  // 3. PRIMARY_BUDGET_BUCKETS matches BUDGET_FILTER_OPTIONS 1-1
  assert.equal(PRIMARY_BUDGET_BUCKETS.length, 7);
  assert.deepEqual(
    BUDGET_FILTER_OPTIONS.slice(1).map((opt) => ({
      value: opt.value,
      label: opt.label,
    })),
    PRIMARY_BUDGET_BUCKETS.map((bucket) => ({
      value: bucket.value,
      label: bucket.label,
    })),
  );
  assert.deepEqual(
    [
      2_500_000_000,
      4_200_000_000,
      7_000_000_000,
      12_000_000_000,
      20_000_000_000,
      40_000_000_000,
      60_000_000_000,
    ].map((price) => resolvePrimaryBudgetBucketForPrice(price).value),
    PRIMARY_BUDGET_BUCKETS.map((bucket) => bucket.value),
  );

  // 4. Strictly increasing presets within ANALYSIS_PARAM_BOUNDS
  assert.equal(PROPERTY_PRICE_PRESETS.length, 5);
  assert.equal(PROPERTY_PRICE_PRESETS[0].price, 3_000_000_000);
  assert.equal(EQUITY_PRESETS.length, 5);
  assert.equal(EQUITY_PRESETS[0].value, 1_000_000_000);
  assert.equal(MONTHLY_PAYMENT_PRESETS.length, 5);
  assert.equal(MONTHLY_PAYMENT_PRESETS[0].value, 15_000_000);

  for (let i = 0; i < PROPERTY_PRICE_PRESETS.length; i += 1) {
    const item = PROPERTY_PRICE_PRESETS[i]!;
    assert.ok(item.price >= ANALYSIS_PARAM_BOUNDS.price.min);
    assert.ok(item.price <= ANALYSIS_PARAM_BOUNDS.price.max);
    assert.ok(item.rent >= ANALYSIS_PARAM_BOUNDS.rent.min);
    assert.ok(item.rent <= ANALYSIS_PARAM_BOUNDS.rent.max);
    if (i > 0) {
      assert.ok(item.price > PROPERTY_PRICE_PRESETS[i - 1]!.price);
    }
  }
  for (let i = 0; i < EQUITY_PRESETS.length; i += 1) {
    const item = EQUITY_PRESETS[i]!;
    assert.ok(item.value >= ANALYSIS_PARAM_BOUNDS.equity.min);
    assert.ok(item.value <= ANALYSIS_PARAM_BOUNDS.equity.max);
    if (i > 0) {
      assert.ok(item.value > EQUITY_PRESETS[i - 1]!.value);
    }
  }
  for (let i = 0; i < MONTHLY_PAYMENT_PRESETS.length; i += 1) {
    const item = MONTHLY_PAYMENT_PRESETS[i]!;
    assert.ok(item.value >= ANALYSIS_PARAM_BOUNDS.cap.min);
    assert.ok(item.value <= ANALYSIS_PARAM_BOUNDS.cap.max);
    if (i > 0) {
      assert.ok(item.value > MONTHLY_PAYMENT_PRESETS[i - 1]!.value);
    }
  }
});

test("SPEC G: resolveProjectPriceDisplay promotes /m² for apartments and keeps total price for low-rise", () => {
  // 1. Standard apartment format with parenthetical per-m²
  const aptStandard = resolveProjectPriceDisplay({
    priceRange: "16,8 – 37,5 tỷ (187 – 245 tr/m²)",
    productType: "APARTMENT",
  });
  assert.deepEqual(aptStandard, {
    primary: "187 – 245 tr/m²",
    secondary: "16,8 – 37,5 tỷ",
    isPerSqmPrimary: true,
  });
  assert.equal(formatSecondaryPriceLabel(aptStandard), "Tổng giá: 16,8 – 37,5 tỷ");

  // 2. Normalizes triệu/m² -> tr/m² and leading từ -> Từ
  const aptNormalized = resolveProjectPriceDisplay({
    priceRange: "9,5 – 14,2 tỷ (Từ 85 triệu/m²)",
    productType: "APARTMENT",
  });
  assert.deepEqual(aptNormalized, {
    primary: "Từ 85 tr/m²",
    secondary: "9,5 – 14,2 tỷ",
    isPerSqmPrimary: true,
  });

  // 3. Reversed apartment format (per-m² first, total price in parens)
  const aptReversed = resolveProjectPriceDisplay({
    priceRange: "85 – 115 tr/m² (3,2 – 11,5 tỷ)",
    productType: "APARTMENT",
  });
  assert.deepEqual(aptReversed, {
    primary: "85 – 115 tr/m²",
    secondary: "3,2 – 11,5 tỷ",
    isPerSqmPrimary: true,
  });

  // 4. Standalone per-m² with lowercase leading từ
  const aptStandalone = resolveProjectPriceDisplay({
    priceRange: "từ 85 tr/m²",
    productType: "APARTMENT",
  });
  assert.deepEqual(aptStandalone, {
    primary: "Từ 85 tr/m²",
    secondary: null,
    isPerSqmPrimary: true,
  });
  assert.equal(formatSecondaryPriceLabel(aptStandalone), null);

  // 5. Apartment without per-m² keeps total price as primary
  const aptNoUnit = resolveProjectPriceDisplay({
    priceRange: "Từ 3,2 tỷ",
    productType: "APARTMENT",
  });
  assert.deepEqual(aptNoUnit, {
    primary: "Từ 3,2 tỷ",
    secondary: null,
    isPerSqmPrimary: false,
  });

  // 6. Low-rise keeps total price as primary even when parens contain /m²
  const lowRise = resolveProjectPriceDisplay({
    priceRange: "62,0 – 98,0 tỷ (Đất + Xây · ~250 tr/m²)",
    productType: "LOW_RISE",
  });
  assert.deepEqual(lowRise, {
    primary: "62,0 – 98,0 tỷ",
    secondary: "Đất + Xây · ~250 tr/m²",
    isPerSqmPrimary: false,
  });
  assert.equal(formatSecondaryPriceLabel(lowRise), "Đất + Xây · ~250 tr/m²");

  // 7. Null / empty fallback
  const empty = resolveProjectPriceDisplay({
    priceRange: "   ",
    productType: "APARTMENT",
    fallback: "Đang cập nhật giá",
  });
  assert.deepEqual(empty, {
    primary: "Đang cập nhật giá",
    secondary: null,
    isPerSqmPrimary: false,
  });
  assert.deepEqual(
    resolveProjectPriceDisplay({ priceRange: null }),
    {
      primary: "Đang cập nhật",
      secondary: null,
      isPerSqmPrimary: false,
    },
  );
});

test("SPEC H: Hanoi-wide 18 areas SSOT, areaKey exact match, legacy fallback, and map viewports", () => {
  // 1. 4 groups x 18 canonical Hanoi areas + 8 quick chips
  assert.equal(HANOI_AREA_GROUPS.length, 4);
  assert.equal(HANOI_AREAS.length, 18);
  assert.equal(HANOI_AREA_NAMES.length, 18);
  assert.equal(QUICK_HANOI_AREA_CHIPS.length, 8);
  for (const chip of QUICK_HANOI_AREA_CHIPS) {
    assert.ok(
      findHanoiAreaByKeyOrLabel(chip.value),
      `Quick area chip "${chip.value}" must resolve to a canonical Hanoi area`,
    );
  }

  // 2. Structured areaKey exact matching (no false positive between starlake and tay_ho)
  const starlakeKeyed = {
    name: "Starlake K8",
    slug: "starlake-k8",
    location: "Starlake Tây Hồ Tây, Hà Nội",
    areaKey: "starlake",
  };
  assert.equal(matchesProjectArea(starlakeKeyed, "Starlake Tây Hồ Tây"), true);
  assert.equal(matchesProjectArea(starlakeKeyed, "Starlake"), true);
  assert.equal(matchesProjectArea(starlakeKeyed, "starlake"), true);
  assert.equal(matchesProjectArea(starlakeKeyed, "Tây Hồ"), false);

  const dongAnhModernWard = {
    name: "Khu đô thị phía Bắc",
    slug: "khu-do-thi-phia-bac",
    location: "Xã mới không chứa tên cũ, Hà Nội",
    areaKey: "dong_anh",
  };
  assert.equal(matchesProjectArea(dongAnhModernWard, "Đông Anh"), true);
  assert.equal(matchesProjectArea(dongAnhModernWard, "Long Biên"), false);

  // 3. Legacy fallback without areaKey respects excludeKeywords and legacy sub-areas
  const legacyStarlake = {
    name: "Starlake Legacy",
    slug: "starlake-legacy",
    location: "Starlake Tây Hồ Tây, Bắc Từ Liêm, Hà Nội",
    areaKey: null,
  };
  assert.equal(matchesProjectArea(legacyStarlake, "Starlake Tây Hồ Tây"), true);
  assert.equal(matchesProjectArea(legacyStarlake, "Tây Hồ"), false);

  const legacyQuangAn = {
    name: "Quảng An Legacy",
    slug: "quang-an-legacy",
    location: "Quảng An, Tây Hồ, Hà Nội",
    areaKey: null,
  };
  assert.equal(matchesProjectArea(legacyQuangAn, "Tây Hồ"), true);
  assert.equal(matchesProjectArea(legacyQuangAn, "Quảng An"), true);

  // 4. resolveAreaFocusViewport covers all 18 canonical Hanoi areas
  for (const area of HANOI_AREAS) {
    const vp = resolveAreaFocusViewport(area.label);
    assert.ok(vp, `Missing viewport for ${area.label}`);
    assert.ok(Number.isFinite(vp.lat) && Number.isFinite(vp.lng) && vp.zoom > 0);
  }
  assert.equal(resolveAreaFocusViewport(""), null);
  assert.equal(resolveAreaFocusViewport("Khu vực không tồn tại"), null);

  // 5. projectAreaKeySchema accepts valid keys and rejects invalid
  assert.equal(projectAreaKeySchema.safeParse("tay_ho").success, true);
  assert.equal(projectAreaKeySchema.safeParse("cau_giay").success, true);
  assert.equal(projectAreaKeySchema.safeParse("dong_anh").success, true);
  assert.equal(projectAreaKeySchema.safeParse("invalid_area").success, false);

  // 6. Audit regression guards: canonical area query normalization, areaKey search, and boundary matching
  assert.deepEqual(
    normalizeQueryAreaList({ area: "Starlake", areas: ["starlake", "tay_ho"] }),
    ["Starlake Tây Hồ Tây", "Tây Hồ"],
  );
  const pinnedStarlakeShort = orderAreaChipsWithActiveFirst(
    QUICK_HANOI_AREA_CHIPS,
    "Starlake",
  );
  assert.equal(pinnedStarlakeShort.length, QUICK_HANOI_AREA_CHIPS.length);
  assert.equal(pinnedStarlakeShort[0]?.value, "Starlake Tây Hồ Tây");

  assert.equal(
    matchesProjectSearch(dongAnhModernWard, "Đông Anh"),
    true,
  );
  assert.equal(
    matchesProjectSearch(dongAnhModernWard, "dong anh"),
    true,
  );
  assert.equal(
    matchesProjectSearch(dongAnhModernWard, "Cầu Giấy"),
    false,
  );

  // Short ambiguous token `"buoi"` must not trigger false positive in project name/slug, only location;
  // boundary check also prevents `"Tân Khánh"` from matching `"an khanh"`
  const buoiNamedNonTayHo = {
    name: "Buổi mở bán Tân Khánh",
    slug: "buoi-mo-ban-tan-khanh",
    location: "Xã Tân Khánh, Hà Nội",
    areaKey: null,
  };
  assert.equal(matchesProjectArea(buoiNamedNonTayHo, "Tây Hồ"), false);
  assert.equal(matchesProjectArea(buoiNamedNonTayHo, "Hoài Đức"), false);

  const buoiLocationProject = {
    name: "Penthouse Hà Nội",
    slug: "penthouse-ha-noi",
    location: "128 Đường Bưởi, Hà Nội",
    areaKey: null,
  };
  assert.equal(matchesProjectArea(buoiLocationProject, "Tây Hồ"), true);
  assert.ok(
    inferAreaViewport("128 P.Bưởi, Hà Nội")?.lat ===
      resolveAreaFocusViewport("Tây Hồ")?.lat,
  );
});

test("Pre-release security & logic regression guards: URL/redirect sanitization, CSRF referer, quote bounds, and amortization", async () => {
  const { sanitizeAdminNextPath } = await import("@/lib/admin-auth-config");
  const { isSafeNavigationHref } = await import("@/lib/format");
  const { hasValidSameOrigin } = await import("@/lib/security/same-origin");
  const { createQuoteSnapshotInputSchema } = await import("@/features/quotes/schemas");
  const { calculateMonthlyAmortizingPayment } = await import(
    "@/features/investment/amortization"
  );

  // Redirect & URL sanitization
  assert.equal(sanitizeAdminNextPath("/admin/projects"), "/admin/projects");
  assert.equal(sanitizeAdminNextPath("/admin/../contact"), "/admin");
  assert.equal(sanitizeAdminNextPath("//evil.com/admin"), "/admin");
  assert.equal(sanitizeAdminNextPath("/admin/login"), "/admin");

  assert.equal(isSafeNavigationHref("https://hosochungcu.com/phap-ly"), true);
  assert.equal(isSafeNavigationHref("/expert-insights/abc"), true);
  assert.equal(isSafeNavigationHref("//evil.com/phishing"), false);
  assert.equal(isSafeNavigationHref("javascript:alert(1)"), false);
  assert.equal(isSafeNavigationHref("#section", { allowHash: true }), true);
  assert.equal(isSafeNavigationHref("#section", { allowHash: false }), false);

  // Same-origin CSRF guards
  const makeReq = (method: string, hdrs: Record<string, string>) => ({
    method,
    headers: new Headers(hdrs),
  });
  assert.equal(
    hasValidSameOrigin(
      makeReq("POST", { host: "app.example", "sec-fetch-site": "cross-site" }),
    ),
    false,
  );
  assert.equal(
    hasValidSameOrigin(
      makeReq("POST", { host: "app.example", referer: "https://evil.example/a" }),
    ),
    false,
  );
  assert.equal(
    hasValidSameOrigin(
      makeReq("POST", {
        host: "app.example",
        origin: "https://evil.example",
        "x-forwarded-host": "evil.example",
      }),
    ),
    false,
  );

  // Quote override bound
  assert.equal(
    createQuoteSnapshotInputSchema.safeParse({
      projectId: "p1",
      selectedSchemeCode: "STD",
      unitCode: "A101",
      listedPriceWithVat: 5_000_000_000,
      priceBeforeVatOverride: 5_500_000_000,
    }).success,
    false,
  );

  // Amortization NaN & overflow stability
  assert.equal(calculateMonthlyAmortizingPayment(Number.NaN, 10, 240), 0);
  const overflowPay = calculateMonthlyAmortizingPayment(1_200_000_000, 120, 12000);
  assert.ok(Math.abs(overflowPay - 120_000_000) < 1);
});

test("SEO/Schema & Bundle Optimization contracts: global graph, SVG filtering, noindex+canonical guard, and block guard", () => {
  const globalGraph = createGlobalSiteGraphSchema(buildResolvedSiteContact());
  const graphNodes = globalGraph["@graph"];
  assert.equal(graphNodes.length, 2);
  assert.equal(graphNodes[0]?.["@type"], "Organization");
  assert.ok(graphNodes[0]?.["@id"].endsWith("/#organization"));
  assert.equal(graphNodes[1]?.["@type"], "WebSite");
  assert.ok(graphNodes[1]?.["@id"].endsWith("/#website"));

  assert.equal(resolveSocialRasterImageUrl("/window.svg"), null);
  assert.equal(resolveSafeSchemaImageUrl("/images/project-fallback.svg"), null);
  assert.ok(resolveSocialRasterImageUrl("/og-share-card.png")?.endsWith("/og-share-card.png"));
  assert.ok(resolveSocialRasterImageUrl("/api/og?title=abc")?.includes("/api/og?title=abc"));
  assert.equal(buildOgImagePath({ title: "Stress-Test" }), STATIC_OG_IMAGE_PATH);

  const filteredMeta = createPageMetadata({
    title: "Lọc dự án",
    description: "Mô tả",
    path: "/projects",
    image: "/images/project-fallback.svg",
    noIndex: true,
    follow: true,
    omitCanonical: true,
  });
  assert.equal(filteredMeta.alternates, undefined);
  assert.deepEqual(filteredMeta.robots, { index: false, follow: true, nocache: true });
  const ogImages = filteredMeta.openGraph?.images;
  assert.ok(Array.isArray(ogImages));
  const firstOgImage = ogImages[0];
  assert.ok(typeof firstOgImage === "object" && firstOgImage !== null && "url" in firstOgImage);
  assert.ok(String(firstOgImage.url).endsWith(STATIC_OG_IMAGE_PATH));

  assert.equal(resolveArticleAuthorType("Ban Pháp lý Hồ Sơ Chung Cư"), "Organization");
  assert.equal(resolveArticleAuthorType("Nguyễn Thế Nam"), "Person");

  const emptyExcerptIssues = getPostIndexabilityIssues({
    title: "Bài phân tích",
    date: "2026-10-01",
    updated: "2026-10-02",
    category: "Thị trường",
    author: "Nguyễn Thế Nam",
    authorUrl: "/about",
    readTime: "5 phút đọc",
    excerpt: "   ",
    summary: "Tóm tắt kết luận tối thiểu 40 ký tự để kiểm tra cổng duyệt indexable.",
    methodology: "Đối chiếu dữ liệu giao dịch thực tế tại quận Tây Hồ.",
    sources: [{ title: "Cổng thông tin", url: "https://hanoi.gov.vn" }],
    indexable: true,
    cover: "/og-share-card.png",
  });
  assert.ok(emptyExcerptIssues.some((issue) => issue.includes("excerpt")));

  assert.equal(isKnownProjectBlock({ type: "PROJECT_OVERVIEW", data: {} }), true);
  assert.equal(isKnownProjectBlock({ type: "LOCATION", data: {} }), true);
  assert.equal(isKnownProjectBlock({ type: "UNKNOWN_TYPE", data: {} }), false);
  assert.equal(isKnownProjectBlock(null), false);
});

test("Shared Mapbox engine, POI semantic zoom layers, and project price pill priority contracts", () => {
  // Style & surface resolution
  assert.equal(resolveMapStyleKey("theme", false), "minimal-light");
  assert.equal(resolveMapStyleKey("theme", true), "luxury-dark");
  assert.equal(resolveMapStyleKey("satellite", false), "satellite");
  assert.equal(resolveMapStyleKey("satellite", true), "satellite");

  assert.equal(resolveMapSurface("theme", false), "light");
  assert.equal(resolveMapSurface("theme", true), "dark");
  assert.equal(resolveMapSurface("minimal-light", true), "light");
  assert.equal(resolveMapSurface("luxury-dark", false), "dark");
  assert.equal(resolveMapSurface("satellite", false), "satellite");
  assert.equal(resolveMapSurface("satellite", true), "satellite");

  const lightPaint = getSurfaceLabelPaint("light");
  const darkPaint = getSurfaceLabelPaint("dark");
  const satellitePaint = getSurfaceLabelPaint("satellite");
  assert.equal(lightPaint.textColor, "#161817");
  assert.equal(lightPaint.cutColor, "#FFFFFF");
  assert.equal(darkPaint.textColor, "#F3F2EE");
  assert.equal(darkPaint.cutColor, "#101211");
  assert.deepEqual(satellitePaint, darkPaint);

  // Camera zoom clamping & non-finite safety
  assert.equal(computeStepZoom(13, 1), 14);
  assert.equal(computeStepZoom(18, 2), 18.5);
  assert.equal(computeStepZoom(10.5, -2), 10);
  assert.equal(computeStepZoom(Number.NaN, 1), 10);
  assert.equal(computeStepZoom(12, Number.POSITIVE_INFINITY, 8, 19), 8);

  // Price pill priority: APARTMENT promotes compact /m², LOW_RISE stays total tỷ
  assert.equal(
    formatCompactPricePill({
      productType: "APARTMENT",
      minPriceBillion: 16.34,
      maxPriceBillion: 71.05,
      priceRange: "Từ ~155 triệu/m² (16,34 – 71,05 tỷ chưa VAT & KPBT)",
    }),
    "Từ ~155 tr/m²",
  );
  assert.equal(
    formatCompactPricePill({
      productType: "APARTMENT",
      minPriceBillion: 16.34,
      maxPriceBillion: 20,
      priceRange: "16,34–20 tỷ (85 – 115 triệu/m²)",
    }),
    "85–115 tr/m²",
  );
  assert.equal(
    formatCompactPricePill({
      productType: "APARTMENT",
      minPriceBillion: 6.5,
      maxPriceBillion: 9.2,
      priceRange: "6,5 – 9,2 tỷ",
    }),
    "6,5–9,2 tỷ",
  );
  assert.equal(
    formatCompactPricePill({
      productType: "LOW_RISE",
      minPriceBillion: 62,
      maxPriceBillion: 98,
      priceRange: "62–98 tỷ (~450 triệu/m²)",
    }),
    "62–98 tỷ",
  );

  // Public Location POI GeoJSON builder (sortKey, visible, distanceLabel, null-coord skip)
  const poiGeoJson = buildLocationPoiGeoJsonCollection(
    [
      {
        poiKey: "0-0",
        name: "Ga Metro",
        category: "Hạ tầng kết nối",
        status: "UNDER_CONSTRUCTION",
        highlight: false,
        distanceLabel: "5 phút",
        coordinates: { lat: 21.05, lng: 105.81 },
      },
      {
        poiKey: "0-1",
        name: "Hồ Tây",
        category: "Công viên & Cảnh quan",
        status: "OPERATIONAL",
        highlight: true,
        distanceLabel: "800 m",
        coordinates: { lat: 21.06, lng: 105.82 },
      },
      {
        poiKey: "0-2",
        name: "UNIS",
        category: "Giáo dục & Tiện ích",
        status: "OPERATIONAL",
        highlight: false,
        distanceLabel: "4 phút",
        coordinates: { lat: 21.07, lng: 105.81 },
      },
      {
        poiKey: "0-3",
        name: "Lotte Mall",
        category: "Mua sắm & Giải trí",
        status: "OPERATIONAL",
        highlight: false,
        distanceLabel: "6 phút",
        coordinates: { lat: 21.075, lng: 105.812 },
      },
      {
        poiKey: "0-4",
        name: "Ẩn do lọc",
        category: "Trung tâm & Hành chính",
        status: "PLANNED",
        highlight: true,
        distanceLabel: "10 phút",
        coordinates: { lat: 21.08, lng: 105.815 },
      },
      {
        poiKey: "0-5",
        name: "Thiếu tọa độ",
        category: "Y tế & Sức khỏe",
        status: "OPERATIONAL",
        highlight: false,
        distanceLabel: "7 phút",
        coordinates: null,
      },
    ],
    {
      visibleKeys: new Set(["0-0", "0-1", "0-2", "0-3"]),
      selectedPoiKey: "0-0",
      hoveredPoiKey: "0-2",
    },
  );
  assert.equal(poiGeoJson.features.length, 5);
  const byKey = new Map(
    poiGeoJson.features.map((f) => [f.properties.poiKey, f.properties]),
  );
  assert.equal(byKey.get("0-0")?.sortKey, 0);
  assert.equal(byKey.get("0-0")?.selected, true);
  assert.equal(byKey.get("0-0")?.distanceLabel, "5 phút");
  assert.equal(byKey.get("0-2")?.sortKey, 1);
  assert.equal(byKey.get("0-2")?.hovered, true);
  assert.equal(byKey.get("0-1")?.sortKey, 2);
  assert.equal(byKey.get("0-3")?.sortKey, 3);
  assert.equal(byKey.get("0-4")?.visible, false);
  assert.equal(byKey.get("0-4")?.selected, false);
  assert.equal(byKey.get("0-4")?.sortKey, 2);
  assert.equal(byKey.has("0-5"), false);

  // Project names Hybrid Semantic Zoom priority ordering
  assert.equal(PROJECT_NAME_MIN_ZOOM, 13.2);
  const mappable = buildMappableProjects([
    buildCompleteProject({ id: "sel", slug: "sel", featured: false, location: "Ciputra, Tây Hồ" }),
    buildCompleteProject({ id: "hov", slug: "hov", featured: false, location: "Starlake, Tây Hồ" }),
    buildCompleteProject({ id: "feat", slug: "feat", featured: true, location: "Ngoại Giao Đoàn" }),
    buildCompleteProject({ id: "reg", slug: "reg", featured: false, location: "Quảng An, Tây Hồ" }),
  ]);
  const namesGeoJson = buildProjectNamesGeoJsonCollection(mappable, {
    selectedId: "sel",
    hoveredId: "hov",
  });
  const priorityById = new Map(
    namesGeoJson.features.map((f) => [f.properties.id, f.properties.priority]),
  );
  assert.equal(priorityById.get("sel"), 0);
  assert.equal(priorityById.get("hov"), 1);
  assert.equal(priorityById.get("feat"), 2);
  assert.equal(priorityById.get("reg"), 3);
});

test("collectFeaturedFloorPlanUnits returns all featured units in order across zones and towers without a 3-unit cap", () => {
  const makePlan = (id: string, isFeatured: boolean) => ({
    id,
    title: `Căn ${id}`,
    images: [],
    areaNet: "80 m²",
    areaGross: "88 m²",
    bedroom: 2,
    bathroom: 2,
    direction: "Đông Nam",
    highlights: [],
    isFeatured,
  });

  const featured = collectFeaturedFloorPlanUnits([
    {
      heading: "Mặt bằng",
      description: "",
      tabs: [],
      zones: [
        {
          id: "z1",
          name: "Phân khu A",
          towers: [
            {
              id: "t1",
              name: "Tòa A1",
              plans: [
                makePlan("u1", true),
                makePlan("u-skip-1", false),
                makePlan("u2", true),
              ],
            },
            {
              id: "t2",
              name: "Tòa A2",
              plans: [makePlan("u3", true), makePlan("u-skip-2", false)],
            },
          ],
        },
        {
          id: "z2",
          name: "Phân khu B",
          towers: [
            {
              id: "t3",
              name: "Tòa B1",
              plans: [makePlan("u4", true), makePlan("u5", true)],
            },
          ],
        },
      ],
    },
  ]);

  assert.deepEqual(
    featured.map((unit) => unit.id),
    ["u1", "u2", "u3", "u4", "u5"],
  );
});

test("Facility category presets, custom fallback grouping, and default icon mapping stay aligned", () => {
  assert.deepEqual([...FACILITY_CATEGORY_PRESETS], [
    "Sức khỏe & Thể thao",
    "Thư giãn & Giải trí",
    "Cộng đồng & Gia đình",
    "Vận hành & Dịch vụ",
  ]);
  assert.equal(FACILITY_ICON_OPTIONS.length, 8);

  // Canonical presets map directly to their own group
  assert.equal(
    resolveFacilityGroup({ category: "Sức khỏe & Thể thao" }),
    "wellness",
  );
  assert.equal(
    resolveFacilityGroup({ category: "Thư giãn & Giải trí" }),
    "leisure",
  );
  assert.equal(
    resolveFacilityGroup({ category: "Cộng đồng & Gia đình" }),
    "community",
  );
  assert.equal(
    resolveFacilityGroup({ category: "Vận hành & Dịch vụ" }),
    "operations",
  );

  // Custom free-text category falls back cleanly via title/description, iconName, then community
  assert.equal(
    resolveFacilityGroup({
      category: "Hạng mục đặc quyền",
      title: "Bể bơi bốn mùa",
    }),
    "wellness",
  );
  assert.equal(
    resolveFacilityGroup({
      category: "Không gian riêng",
      title: "Khu A",
      iconName: "Trees",
    }),
    "leisure",
  );
  assert.equal(
    resolveFacilityGroup({
      category: "Khác biệt riêng",
      title: "Phòng họp tầng 5",
    }),
    "community",
  );

  // Default icon selection
  assert.equal(getDefaultFacilityIconForCategory("Sức khỏe & Thể thao"), "Dumbbell");
  assert.equal(getDefaultFacilityIconForCategory("Thư giãn & Giải trí"), "GlassWater");
  assert.equal(getDefaultFacilityIconForCategory("Vận hành & Dịch vụ"), "Home");
  assert.equal(getDefaultFacilityIconForCategory("Cộng đồng & Gia đình"), "Sparkles");
  assert.equal(getDefaultFacilityIconForCategory("Bến du thuyền riêng"), "Sparkles");

  // Singleton block helpers including legacy LOCATION_MAP <-> LOCATION alias
  assert.equal(SINGLETON_BLOCK_TYPES.has("LOCATION_MAP"), true);
  assert.equal(SINGLETON_BLOCK_TYPES.has("IMAGE_GALLERY"), false);
  assert.equal(
    isSingletonBlockPresent(new Set(["LOCATION_MAP"]), "LOCATION"),
    true,
  );
  assert.equal(
    isSingletonBlockPresent(new Set(["LOCATION"]), "LOCATION_MAP"),
    true,
  );
  assert.equal(
    isSingletonBlockPresent(new Set(["IMAGE_GALLERY"]), "IMAGE_GALLERY"),
    false,
  );
  assert.equal(
    findExistingSingletonBlockIndex(
      [{ type: "PROJECT_OVERVIEW" }, { type: "LOCATION_MAP" }],
      "LOCATION",
    ),
    1,
  );
  assert.equal(
    findExistingSingletonBlockIndex(
      [{ type: "IMAGE_GALLERY" }],
      "IMAGE_GALLERY",
    ),
    -1,
  );
});

test("field-log helpers and Zod schemas handle legacy/new timeline images, priority order, and sourceType", () => {
  assert.deepEqual(GALLERY_CATEGORY_PRESETS, [
    "Thực địa & Hiện trạng",
    "Ngoại khu & Cảnh quan",
    "Tiện ích nội khu",
    "Tiêu chuẩn bàn giao",
  ]);

  // 1. normalizeTimelineStepImages: legacy fallback, images[] priority, empty filtering, dedupe
  assert.deepEqual(
    normalizeTimelineStepImages({
      title: "Thi công móng",
      image: "  /api/media/legacy.webp  ",
    }),
    [{ src: "/api/media/legacy.webp", alt: "Thi công móng" }],
  );
  assert.deepEqual(
    normalizeTimelineStepImages({
      title: "Cất nóc tòa M",
      image: "/api/media/legacy-ignored.webp",
      images: [
        { src: "   " },
        {
          src: "/api/media/new-1.webp",
          alt: "Góc nhìn tây",
          caption: "Hoàn thiện sàn 35",
          capturedAt: "T12/2026",
        },
        { src: "/api/media/new-1.webp", alt: "Trùng URL" },
        { src: "/api/media/new-2.webp" },
      ],
    }),
    [
      {
        src: "/api/media/new-1.webp",
        alt: "Góc nhìn tây",
        caption: "Hoàn thiện sàn 35",
        capturedAt: "T12/2026",
      },
      { src: "/api/media/new-2.webp", alt: "Cất nóc tòa M" },
    ],
  );
  assert.deepEqual(
    normalizeTimelineStepImages({ title: "Không ảnh" }),
    [],
  );

  // 2. extractLatestFieldInspection: null when empty
  assert.equal(extractLatestFieldInspection([]), null);
  assert.equal(
    extractLatestFieldInspection([
      {
        id: "t-empty",
        type: "TIMELINE_PROGRESS",
        data: {
          heading: "Tiến độ",
          subHeading: "",
          currentStatus: "Sắp khởi công",
          steps: [
            {
              id: "u1",
              date: "Q4/2028",
              title: "Bàn giao dự kiến",
              status: "upcoming",
              image: "/api/media/future-render.webp",
            },
          ],
        },
      },
    ]),
    null,
  );

  // Priority: field_log -> ongoing -> completed (last in each tier), excluding plain upcoming
  const mixedBlocks: ProjectBlock[] = [
    {
      id: "t1",
      type: "TIMELINE_PROGRESS",
      data: {
        heading: "Tiến độ thi công",
        subHeading: "Khảo sát độc lập",
        currentStatus: "Đang thi công thân",
        steps: [
          {
            id: "s-completed",
            date: "T08/2026",
            title: "Hoàn thành móng",
            status: "completed",
            images: [{ src: "/api/media/shared.webp" }, { src: "/api/media/comp.webp" }],
          },
          {
            id: "s-ongoing",
            date: "T10/2026",
            title: "Thi công tầng 10",
            status: "ongoing",
            images: [{ src: "/api/media/ongoing.webp" }],
          },
          {
            id: "s-field-1",
            date: "T11/2026",
            title: "Khảo sát tháng 11",
            status: "completed",
            kind: "field_log",
            images: [{ src: "/api/media/field-nov.webp" }],
          },
          {
            id: "s-field-2",
            date: "T12/2026",
            title: "Khảo sát tháng 12",
            description: "Đã lên sàn tầng 18",
            status: "upcoming",
            kind: "field_log",
            images: [
              { src: "/api/media/shared.webp", caption: "Góc chính diện" },
              { src: "/api/media/field-dec.webp" },
            ],
          },
          {
            id: "s-upcoming-plain",
            date: "Q4/2029",
            title: "Bàn giao",
            status: "upcoming",
            image: "/api/media/ignored-upcoming.webp",
          },
        ],
      },
    },
  ];

  const latest = extractLatestFieldInspection(mixedBlocks);
  assert.ok(latest);
  assert.equal(latest.stepId, "s-field-2");
  assert.equal(latest.date, "T12/2026");
  assert.equal(latest.images.length, 2);
  // Unique across eligible steps: shared, comp, ongoing, field-nov, field-dec = 5
  assert.equal(latest.totalFieldPhotosCount, 5);

  const withoutFieldLog: ProjectBlock[] = [
    {
      id: "t2",
      type: "TIMELINE_PROGRESS",
      data: {
        heading: "Tiến độ",
        subHeading: "",
        currentStatus: "Đang làm",
        steps: [
          {
            id: "c1",
            date: "T01/2026",
            title: "Móng",
            status: "completed",
            image: "/api/media/c1.webp",
          },
          {
            id: "o1",
            date: "T06/2026",
            title: "Thân",
            status: "ongoing",
            image: "/api/media/o1.webp",
          },
        ],
      },
    },
  ];
  assert.equal(extractLatestFieldInspection(withoutFieldLog)?.stepId, "o1");

  const completedOnly: ProjectBlock[] = [
    {
      id: "t3",
      type: "TIMELINE_PROGRESS",
      data: {
        heading: "Tiến độ",
        subHeading: "",
        currentStatus: "Hoàn thành",
        steps: [
          {
            id: "c1",
            date: "T01/2026",
            title: "Đợt 1",
            status: "completed",
            image: "/api/media/c1.webp",
          },
          {
            id: "c2",
            date: "T05/2026",
            title: "Đợt 2",
            status: "completed",
            image: "/api/media/c2.webp",
          },
        ],
      },
    },
  ];
  assert.equal(extractLatestFieldInspection(completedOnly)?.stepId, "c2");

  // 3. collectLatestFieldPhotos: maxCount, dedupe, newest-to-older tier ordering
  const collected = collectLatestFieldPhotos(mixedBlocks, 3);
  assert.deepEqual(
    collected.map((photo) => photo.src),
    [
      "/api/media/shared.webp",
      "/api/media/field-dec.webp",
      "/api/media/field-nov.webp",
    ],
  );
  assert.equal(collectLatestFieldPhotos(mixedBlocks, 0).length, 0);

  // 4. resolveGallerySourceType: explicit > Vietnamese keyword fallback > null
  assert.equal(
    resolveGallerySourceType({
      sourceType: "render",
      category: "Thực địa & Hiện trạng",
    }),
    "render",
  );
  assert.equal(
    resolveGallerySourceType({ sourceType: "actual", category: "Nội thất" }),
    "actual",
  );
  assert.equal(
    resolveGallerySourceType({ category: "Thực địa & Hiện trạng" }),
    "actual",
  );
  assert.equal(
    resolveGallerySourceType({ category: "Ảnh công trường T12" }),
    "actual",
  );
  assert.equal(
    resolveGallerySourceType({ category: "Ngoại khu & Cảnh quan" }),
    null,
  );
  assert.equal(resolveGallerySourceType({}), null);

  // 5. Zod schemas: legacy image, draft empty src, max 8 images, gallery sourceType/capturedAt
  assert.equal(
    timelineBlockDataSchema.safeParse({
      heading: "Tiến độ",
      subHeading: "",
      currentStatus: "Đang thi công",
      steps: [
        {
          id: "legacy",
          date: "T01/2026",
          title: "Khởi công",
          status: "completed",
          image: "/api/media/legacy.webp",
        },
        {
          id: "draft-empty-row",
          date: "T12/2026",
          title: "Khảo sát mới",
          status: "ongoing",
          kind: "field_log",
          images: [{ src: "" }, { src: "/api/media/valid.webp", capturedAt: "T12/2026" }],
        },
      ],
    }).success,
    true,
  );
  assert.equal(
    timelineBlockDataSchema.safeParse({
      heading: "Tiến độ",
      subHeading: "",
      currentStatus: "Đang thi công",
      steps: [
        {
          id: "too-many",
          date: "T12/2026",
          title: "Quá giới hạn ảnh",
          status: "ongoing",
          images: Array.from({ length: 9 }, (_, i) => ({
            src: `/api/media/${i}.webp`,
          })),
        },
      ],
    }).success,
    false,
  );
  assert.equal(
    galleryBlockDataSchema.safeParse({
      layout: "grid",
      aspectRatio: "video",
      images: [
        {
          id: "g1",
          url: "/api/media/a.webp",
          alt: "Ảnh thực địa",
          sourceType: "actual",
          capturedAt: "28/12/2026",
        },
        {
          id: "g2",
          url: "/api/media/r.webp",
          alt: "Phối cảnh 3D",
          sourceType: "render",
        },
      ],
    }).success,
    true,
  );
  assert.equal(
    galleryBlockDataSchema.safeParse({
      layout: "grid",
      aspectRatio: "video",
      images: [
        {
          id: "bad",
          url: "/api/media/a.webp",
          alt: "Sai nguồn",
          sourceType: "unknown",
        },
      ],
    }).success,
    false,
  );
});

test("SPEC financial-p0-golive-fixes: registration cap 500M, owner-occupier stress mode, ROE total cash, and buildStressScenario SSOT", async () => {
  const { calculateLivingCostBreakdown, MAX_REGISTRATION_FEE_VND } =
    await import("@/features/investment/living-cost");
  const {
    buildStressScenario: buildStressFromPolicyLoan,
  } = await import("@/features/investment/policy-loan");
  const {
    buildStressScenario: buildStressFromPaymentComparison,
  } = await import("@/features/investment/payment-comparison");

  // 1) Registration fee cap (Điều 8 Nghị định 10/2022/NĐ-CP)
  assert.equal(MAX_REGISTRATION_FEE_VND, 500_000_000);
  const reg20B = calculateLivingCostBreakdown({
    propertyPrice: 20_000_000_000,
    areaSqm: 120,
    equityUntilHandover: 6_000_000_000,
    kpbtAmount: 360_000_000,
    postGraceMonthlyPayment: 0,
    finishTier: "standard",
  });
  assert.equal(reg20B.moveInOneTime.registrationAndTitleFee, 100_000_000);
  assert.equal(reg20B.moveInOneTime.isRegistrationFeeCapped, false);

  const reg120B = calculateLivingCostBreakdown({
    propertyPrice: 120_000_000_000,
    areaSqm: 300,
    equityUntilHandover: 36_000_000_000,
    kpbtAmount: 2_180_000_000,
    postGraceMonthlyPayment: 0,
    finishTier: "premium",
  });
  assert.equal(reg120B.moveInOneTime.registrationAndTitleFee, 500_000_000);
  assert.equal(reg120B.moveInOneTime.isRegistrationFeeCapped, true);

  // 2) calculateInterestStressScenarios separates OWNER_OCCUPIER vs RENTAL
  const ownerStress = calculateInterestStressScenarios({
    loanAmount: 5_000_000_000,
    loanTermYears: 20,
    netMonthlyRent: 0,
  });
  assert.equal(ownerStress.length, 3);
  assert.ok(ownerStress.every((s) => s.assessmentMode === "OWNER_OCCUPIER"));
  assert.equal(ownerStress[0]?.safetyLevel, "SAFE");
  assert.equal(ownerStress[0]?.badgeLabel, "MỨC ƯU ĐÃI");
  assert.equal(ownerStress[1]?.safetyLevel, "CAUTION");
  assert.equal(ownerStress[1]?.badgeLabel, "THẢ NỔI CƠ SỞ");
  assert.equal(ownerStress[2]?.safetyLevel, "RISK");
  assert.equal(ownerStress[2]?.badgeLabel, "SỐC LÃI SUẤT");

  const cashOnlyOwnerStress = calculateInterestStressScenarios({
    loanAmount: 0,
    loanTermYears: 20,
    netMonthlyRent: 0,
  });
  assert.equal(cashOnlyOwnerStress.length, 3);
  assert.ok(
    cashOnlyOwnerStress.every(
      (s) =>
        s.assessmentMode === "OWNER_OCCUPIER" &&
        s.monthlyPayment === 0 &&
        s.safetyLevel === "SAFE" &&
        s.badgeLabel === "KHÔNG VAY",
    ),
  );

  const rentalStress = calculateInterestStressScenarios({
    loanAmount: 5_000_000_000,
    loanTermYears: 20,
    netMonthlyRent: 25_000_000,
  });
  assert.ok(rentalStress.every((s) => s.assessmentMode === "RENTAL"));

  // 3) calculateInvestment exposes totalCashOutOfPocket and effectiveRoeOnTotalCash
  const negCashflowCalc = calculateInvestment({
    price: 8_000_000_000,
    loanPcnt: 70,
    interest: 11,
    loanTerm: 20,
    rent: 20_000_000,
    appreciation: 6,
    opexPcnt: 10,
    forecastYears: 5,
  });
  assert.ok(negCashflowCalc.netCashflow < 0);
  assert.equal(
    negCashflowCalc.totalCashOutOfPocket,
    negCashflowCalc.equity + Math.abs(negCashflowCalc.netCashflow) * 60,
  );
  assert.ok(negCashflowCalc.effectiveRoeOnTotalCash < negCashflowCalc.roe);

  const negReport = createInvestmentReportData(
    {
      price: 8_000_000_000,
      loanPcnt: 70,
      interest: 11,
      loanTerm: 20,
      rent: 20_000_000,
      appreciation: 6,
      opexPcnt: 10,
      forecastYears: 5,
    },
    negCashflowCalc,
  );
  assert.equal(
    negReport.effectiveRoeOnTotalCash,
    Number(negCashflowCalc.effectiveRoeOnTotalCash.toFixed(2)),
  );
  assert.ok(Boolean(negReport.formatTotalCashOutOfPocket));

  // 4) buildStressScenario SSOT re-export & 3 branches
  assert.equal(buildStressFromPolicyLoan, buildStressFromPaymentComparison);

  // Branch 1: rental
  const rentalScenario = buildStressFromPolicyLoan({
    key: "plus2",
    label: "+2%",
    interestRate: 12,
    monthlyPayment: 50_000_000,
    netMonthlyRent: 20_000_000,
  });
  assert.equal(rentalScenario.pressureLevel, "high");

  // Branch 2: owner-occupier with maxMonthlyPaymentBudget
  assert.equal(
    buildStressFromPolicyLoan({
      key: "base",
      label: "Base",
      interestRate: 10.5,
      monthlyPayment: 34_000_000,
      netMonthlyRent: 0,
      maxMonthlyPaymentBudget: 40_000_000,
    }).pressureLevel,
    "positive",
  );
  assert.equal(
    buildStressFromPolicyLoan({
      key: "plus2",
      label: "+2%",
      interestRate: 12.5,
      monthlyPayment: 38_000_000,
      netMonthlyRent: 0,
      maxMonthlyPaymentBudget: 40_000_000,
    }).pressureLevel,
    "moderate",
  );
  assert.equal(
    buildStressFromPolicyLoan({
      key: "plus4",
      label: "+4%",
      interestRate: 14.5,
      monthlyPayment: 42_000_000,
      netMonthlyRent: 0,
      maxMonthlyPaymentBudget: 40_000_000,
    }).pressureLevel,
    "high",
  );

  // Branch 3: owner-occupier without maxMonthlyPaymentBudget
  assert.equal(
    buildStressFromPolicyLoan({
      key: "base",
      label: "Base",
      interestRate: 10.5,
      monthlyPayment: 45_000_000,
      netMonthlyRent: 0,
    }).pressureLevel,
    "positive",
  );
  assert.equal(
    buildStressFromPolicyLoan({
      key: "plus2",
      label: "+2%",
      interestRate: 12.5,
      monthlyPayment: 52_000_000,
      netMonthlyRent: 0,
    }).pressureLevel,
    "moderate",
  );
  assert.equal(
    buildStressFromPolicyLoan({
      key: "plus4",
      label: "+4%",
      interestRate: 14.5,
      monthlyPayment: 60_000_000,
      netMonthlyRent: 0,
    }).pressureLevel,
    "high",
  );
  assert.equal(
    buildStressFromPolicyLoan({
      key: "plus4",
      label: "+4%",
      interestRate: 14.5,
      monthlyPayment: 0,
      netMonthlyRent: 0,
    }).pressureLevel,
    "positive",
  );
});

test("Compare cashflow & advisor parity: uses policy defaultOpportunityRatePercent and labels full-term PV delta", async () => {
  const { projectSalesPolicyVersionSchema } = await import(
    "@/features/investment/policy-schema"
  );
  const { evaluatePaymentScheme } = await import(
    "@/features/investment/policy-engine"
  );
  const { evaluateComparisonItemCashflow } = await import(
    "@/features/projects/compare-cashflow"
  );
  const { evaluateProjectCrossPaymentAdvice } = await import(
    "@/features/projects/compare-advisor"
  );
  type ComparisonItem = Parameters<
    typeof evaluateProjectCrossPaymentAdvice
  >[0]["item"];

  const makePolicy = (defaultOpportunityRatePercent: number) =>
    projectSalesPolicyVersionSchema.parse({
      versionCode: `CMP-R-${defaultOpportunityRatePercent}`,
      title: "Chính sách kiểm thử parity",
      status: "ACTIVE",
      defaultParams: {
        defaultOpportunityRatePercent,
      },
      schemes: [
        {
          code: "tts_95",
          name: "Thanh toán sớm 95%",
          category: "EARLY_PAYMENT",
          discounts: [
            { order: 1, label: "CK TTS", kind: "PERCENT", base: "WITH_VAT", value: 10 },
          ],
          kpbtPercent: 2,
          kpbtBase: "BEFORE_VAT_LIST",
          installments: [
            { order: 1, label: "Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 95, isContractSigningMilestone: true },
            { order: 2, label: "Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 5, includeKpbt: true },
          ],
        },
        {
          code: "htls_70",
          name: "Vay 70% HTLS 24 tháng",
          category: "HTLS_LOAN",
          kpbtPercent: 2,
          kpbtBase: "BEFORE_VAT_LIST",
          loanConfig: {
            maxLtvPercent: 70,
            htlsLtvPercent: 70,
            htlsMonths: 24,
            htlsRate: 0,
            floatingInterestRate: 10.5,
            loanTermYears: 20,
            prepaymentFeePercent: 0,
          },
          installments: [
            { order: 1, label: "Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 20, isContractSigningMilestone: true },
            { order: 2, label: "Giải ngân", timing: { kind: "MILESTONE_EVENT", monthOffset: 1 }, buyerPercent: 0, bankPercent: 70 },
            { order: 3, label: "Bàn giao", timing: { kind: "MILESTONE_EVENT", monthOffset: 24 }, buyerPercent: 5, includeKpbt: true, isHandoverMilestone: true },
            { order: 4, label: "Sổ hồng", timing: { kind: "MILESTONE_EVENT", monthOffset: 30 }, buyerPercent: 5 },
          ],
        },
      ],
    });

  const policy6 = makePolicy(6);
  const policy10 = makePolicy(10);
  const unit = {
    id: "u-2pn",
    label: "2PN 80 m²",
    unitType: "2PN",
    areaSqm: 80,
    estimatedPrice: 6_000_000_000,
    estimatedRentMonthly: 0,
  };

  // 1) compare-cashflow honors policy defaultParams.defaultOpportunityRatePercent
  const cf6 = evaluateComparisonItemCashflow({
    policySource: { activePolicy: policy6, financialLabData: null },
    selectableUnits: [unit],
    representativeUnitId: unit.id,
    paymentMode: "htls_loan",
  });
  const cf10 = evaluateComparisonItemCashflow({
    policySource: { activePolicy: policy10, financialLabData: null },
    selectableUnits: [unit],
    representativeUnitId: unit.id,
    paymentMode: "htls_loan",
  });
  const expectedPv10 = Math.round(
    evaluatePaymentScheme({
      scheme: policy10.schemes[1]!,
      listedPriceWithVat: 6_000_000_000,
      unitType: "2PN",
      monthlyRent: 0,
      opexPercent: 10,
      opportunityRatePercent: 10,
    }).pvCost,
  );
  assert.equal(cf10.presentValueCost, expectedPv10);
  assert.notEqual(cf10.presentValueCost, cf6.presentValueCost);

  // 2) compare-advisor appends "(vay hết kỳ)" on full-term HTLS PV delta reason
  const item: ComparisonItem = {
    id: "cmp-parity",
    slug: "cmp-parity",
    name: "Dự án kiểm thử",
    productType: "APARTMENT",
    productTypeLabel: "Chung cư",
    location: "Tây Hồ, Hà Nội",
    thumbnailUrl: null,
    photoTakenAt: null,
    salesStatus: "OPEN_FOR_SALE",
    salesStatusLabel: "Đang mở bán",
    handoverLabel: null,
    priceRange: null,
    priceAsOf: null,
    referencePricePerSqm: null,
    pricePerSqmRange: null,
    expectedYield: null,
    yieldAssumptions: null,
    salesPolicySummary: null,
    legalStatus: null,
    legalCheckedAt: null,
    legalVerifiedCount: null,
    legalApplicableCount: null,
    legalCompletionPercent: null,
    zoneCount: 1,
    towerCount: 1,
    unitDensitySummary: null,
    elevatorSummary: null,
    floorsSummary: null,
    areaRangeSqm: { min: 80, max: 80 },
    areaRangeLabel: "80 m²",
    unitTypes: ["2PN"],
    hasFinancialLab: true,
    cashflowPolicySource: { activePolicy: policy6, financialLabData: null },
    unitBreakdowns: {},
    activeUnitBreakdown: {
      category: "2pn",
      matchedCount: 1,
      totalPriceRange: { min: 6_000_000_000, max: 6_000_000_000 },
      totalPriceLabel: "6 tỷ",
      estimatedEquityRange: null,
      estimatedEquityLabel: null,
      equityRatioPercent: 30,
      equitySource: "ACTIVE_POLICY",
      referencePricePerSqm: 75_000_000,
      pricePerSqmRange: { min: 75_000_000, max: 75_000_000 },
      areaRangeSqm: { min: 80, max: 80 },
      areaRangeLabel: "80 m²",
      representativeUnitId: unit.id,
      selectableUnits: [unit],
      source: "FLOOR_PLAN",
    },
    pros: [],
    cons: [],
    notSuitableFor: [],
    investmentTarget: null,
  };

  const advice = evaluateProjectCrossPaymentAdvice({
    item,
    activeUnitCategory: "2pn",
    currentPaymentMode: "htls_loan",
    currentUnitId: unit.id,
    budget: {
      maxEquityUntilContract: 6_500_000_000,
      maxMonthlyPayment: 80_000_000,
    },
  });
  assert.equal(advice.tier, "safe_fit");
  assert.equal(advice.recommendedMode, "early_payment");
  assert.ok(
    advice.reasons.some(
      (r) =>
        r.includes("Vay HTLS: chi phí quy đổi cao hơn") &&
        r.includes("(vay hết kỳ)"),
    ),
    `Expected full-term label in reasons, got: ${JSON.stringify(advice.reasons)}`,
  );
});

test("rankRelatedArticlesForProject prioritizes direct project links, resolves underscore areaKey aliases, enforces indexability, and omits content", () => {
  const makePost = (overrides: Partial<PostSummary>): PostSummary => ({
    slug: "bai-viet-mau",
    title: "Phân tích chung",
    date: "2026-12-01",
    updated: "2026-12-20",
    category: "Thị trường",
    author: "Nguyễn Thế Nam",
    authorUrl: "/about",
    reviewer: "Ban thẩm định",
    reviewerUrl: "/methodology",
    readTime: "6 phút đọc",
    excerpt: "Mô tả ngắn",
    summary: "Tóm tắt đủ dài trên 40 ký tự để đạt chuẩn biên tập và kiểm thử xếp hạng.",
    methodology: "Đối chiếu dữ liệu tháng 12/2026.",
    sources: [{ title: "Nguồn gốc", url: "https://example.com/source" }],
    indexable: true,
    cover: "https://media.hosochungcu.com/cover.webp",
    ...overrides,
  });

  const ranked = rankRelatedArticlesForProject(
    [
      {
        summary: makePost({
          slug: "tin-ngoai-giao-doan",
          title: "Biến động hạ tầng Ngoại Giao Đoàn 2026",
          updated: "2026-12-25",
        }),
        content: "Bài viết chỉ đề cập khu vực.",
      },
      {
        summary: makePost({
          slug: "khong-du-dieu-kien",
          title: "Bài chưa duyệt index",
          indexable: false,
        }),
        content: "Có link /projects/starlake-k8ct1 nhưng indexable=false.",
      },
      {
        summary: makePost({
          slug: "nhac-ten-du-an",
          title: "Góc nhìn dự án Starlake K8CT1 cuối năm",
          updated: "2026-12-21",
        }),
        content: "Nhắc tên không có đường dẫn trực tiếp.",
      },
      {
        summary: makePost({
          slug: "so-sanh-truc-tiep",
          title: "Đặt lên bàn cân hai phân khu Tây Hồ Tây",
          updated: "2026-12-19",
        }),
        content: "Xem thêm [hồ sơ gốc](/projects/starlake-k8ct1) để kiểm chứng.",
      },
      {
        summary: makePost({
          slug: "slug-tuong-tu-khong-trung",
          title: "Phân tích chung",
          excerpt: "Không liên quan",
        }),
        content: "Xem [dự án khác](/projects/starlake-k8ct1-phase-2).",
      },
    ],
    {
      projectSlug: "starlake-k8ct1",
      projectName: "Starlake K8CT1",
      areaKey: "ngoai_giao_doan",
      limit: 3,
    },
  );

  assert.deepEqual(
    ranked.map((post) => post.slug),
    ["so-sanh-truc-tiep", "nhac-ten-du-an", "tin-ngoai-giao-doan"],
  );
  for (const post of ranked) {
    assert.equal("content" in post, false);
  }
});

test("rankRelatedProjects excludes self, filters incomplete/non-published rows, and prioritizes same areaKey then productType", () => {
  const makeCompleteProject = (
    overrides: Partial<ProjectSummary>,
  ): ProjectSummary => ({
    id: "proj-default",
    slug: "proj-default",
    name: "Dự án mẫu",
    description:
      "Dự án căn hộ hoàn chỉnh thông tin trên 80 ký tự phục vụ kiểm thử xếp hạng liên kết dự án cùng khu vực.",
    thumbnailUrl: "https://media.hosochungcu.com/cover.webp",
    previewImages: ["https://media.hosochungcu.com/cover.webp"],
    publicationStatus: "PUBLISHED",
    contentVersion: 1,
    productType: "APARTMENT",
    salesStatus: "OPEN_FOR_SALE",
    handoverTime: "Q4/2028",
    location: "Tây Hồ, Hà Nội",
    areaKey: "starlake",
    priceRange: "150 – 180 triệu/m²",
    minPriceBillion: 10,
    maxPriceBillion: 20,
    photoTakenAt: "2026-12",
    legalStatus: "Đủ điều kiện bán nhà ở hình thành trong tương lai",
    legalSourceUrl: "https://example.com/legal",
    legalCheckedAt: "2026-12-01T00:00:00.000Z",
    legalDossier: null,
    priceAsOf: "2026-12-01T00:00:00.000Z",
    expectedYield: "3,0%/năm",
    yieldAssumptions: "Giả định khảo sát giá thuê khu vực tháng 12/2026.",
    analystName: "Nguyễn Thế Nam",
    reviewerName: "Ban thẩm định",
    commercialDisclosure: "Đánh giá độc lập không nhận phí xếp hạng.",
    imageRightsConfirmed: true,
    features: [],
    tags: [],
    analysis: {
      pros: ["Vị trí thuận lợi"],
      cons: ["Giá vốn cao"],
      investmentTarget: "Ở thực dài hạn",
      notSuitableFor: [],
    },
    featured: false,
    sortOrder: 0,
    seoTitle: null,
    seoDescription: null,
    publishedAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  });

  const ranked = rankRelatedProjects(
    [
      makeCompleteProject({ id: "self", slug: "self", name: "Self", areaKey: "starlake" }),
      makeCompleteProject({ id: "draft", slug: "draft", publicationStatus: "DRAFT", areaKey: "starlake" }),
      makeCompleteProject({ id: "incomplete", slug: "incomplete", areaKey: "starlake", imageRightsConfirmed: false }),
      makeCompleteProject({ id: "other-lowrise", slug: "other-lowrise", name: "Lowrise", areaKey: "long_bien", productType: "LOW_RISE" }),
      makeCompleteProject({ id: "other-apt", slug: "other-apt", name: "Other Apt", areaKey: "ciputra", productType: "APARTMENT" }),
      makeCompleteProject({ id: "same-area", slug: "same-area", name: "Same Area", areaKey: "starlake", productType: "LOW_RISE" }),
    ],
    {
      excludeProjectId: "self",
      areaKey: "starlake",
      productType: "APARTMENT",
      limit: 2,
    },
  );

  assert.deepEqual(
    ranked.map((item) => item.id),
    ["same-area", "other-apt"],
  );
  assert.equal(ranked[0]?.productType, "LOW_RISE");
  assert.equal(ranked[1]?.productType, "APARTMENT");
});

test("project FAQ helpers normalize, deduplicate, preserve partial drafts, and validate metadata bounds", () => {
  // 1. normalizeProjectFaq trims, applies NFC, collapses spaces, drops incomplete rows, dedupes case-insensitively, caps at 8
  const rawItems = [
    {
      question: "  Pháp   lý  dự án thế nào?  ",
      answer: "  Đã có quy hoạch 1/500 và GPXD.  ",
    },
    {
      question: "pháp lý dự án thế nào?",
      answer: "Bản trùng hoa/thường phải bị loại.",
    },
    {
      question: "N\u0061\u0300o bàn giao dự kiến?",
      answer: "Quý 4/2028 theo tiến độ công bố.",
    },
    {
      question: "nào bàn giao dự kiến?",
      answer: "Bản trùng khác chuẩn NFD/NFC phải bị loại.",
    },
    { question: "Thiếu trả lời", answer: "   " },
    { question: "   ", answer: "Thiếu câu hỏi hợp lệ" },
    ...Array.from({ length: 10 }, (_, idx) => ({
      question: `Câu hỏi bổ sung số ${idx + 1}?`,
      answer: `Câu trả lời chi tiết số ${idx + 1} đủ độ dài.`,
    })),
  ];

  const normalized = normalizeProjectFaq(rawItems);
  assert.equal(normalized.length, MAX_PROJECT_FAQ_ITEMS);
  assert.deepEqual(normalized[0], {
    question: "Pháp lý dự án thế nào?",
    answer: "Đã có quy hoạch 1/500 và GPXD.",
  });
  assert.equal(normalized[1]?.question, "Nào bàn giao dự kiến?");
  assert.equal(normalized[1]?.question.normalize("NFC"), normalized[1]?.question);
  assert.equal(
    normalized.some((item) => item.answer.includes("trùng")),
    false,
  );

  // 2. cleanDraftFaqRowsForSubmit drops only completely empty rows and keeps partial/short rows for Zod feedback
  const cleaned = cleanDraftFaqRowsForSubmit([
    { question: "   ", answer: "   " },
    { question: "Ngắn", answer: "   " },
    { question: "  Câu hỏi hợp lệ về phí ẩn?  ", answer: "  Phí bảo trì 2% trước VAT.  " },
  ]);
  assert.deepEqual(cleaned, [
    { question: "Ngắn", answer: "" },
    { question: "Câu hỏi hợp lệ về phí ẩn?", answer: "Phí bảo trì 2% trước VAT." },
  ]);

  // 3. projectAnalysisSchema remains backward-compatible when faq is omitted
  const legacyAnalysis = projectAnalysisSchema.parse({
    pros: ["Vị trí tốt"],
    cons: ["Giá cao"],
    investmentTarget: "Ở thực dài hạn",
  });
  assert.equal(legacyAnalysis.faq, undefined);

  // 4. updateProjectMetadataInputSchema enforces strict FAQ bounds
  const validMeta = updateProjectMetadataInputSchema.safeParse({
    analysis: {
      pros: ["Ưu điểm 1"],
      cons: ["Rủi ro 1"],
      investmentTarget: "Ở thực",
      faq: [
        {
          question: "Pháp lý đã ký HĐMB được chưa?",
          answer: "Đã có văn bản đủ điều kiện bán của Sở Xây dựng Hà Nội.",
        },
      ],
    },
  });
  assert.equal(validMeta.success, true);

  const shortQuestion = updateProjectMetadataInputSchema.safeParse({
    analysis: {
      pros: [],
      cons: ["Rủi ro 1"],
      investmentTarget: "Ở thực",
      faq: [{ question: "Ai?", answer: "Câu trả lời đủ dài hơn mười ký tự." }],
    },
  });
  assert.equal(shortQuestion.success, false);

  const shortAnswer = updateProjectMetadataInputSchema.safeParse({
    analysis: {
      pros: [],
      cons: ["Rủi ro 1"],
      investmentTarget: "Ở thực",
      faq: [{ question: "Câu hỏi đủ dài?", answer: "Quá ngắn" }],
    },
  });
  assert.equal(shortAnswer.success, false);

  const tooMany = updateProjectMetadataInputSchema.safeParse({
    analysis: {
      pros: [],
      cons: ["Rủi ro 1"],
      investmentTarget: "Ở thực",
      faq: Array.from({ length: MAX_PROJECT_FAQ_ITEMS + 1 }, (_, idx) => ({
        question: `Câu hỏi thứ ${idx + 1} hợp lệ?`,
        answer: `Câu trả lời thứ ${idx + 1} đủ độ dài tối thiểu.`,
      })),
    },
  });
  assert.equal(tooMany.success, false);
});

test("area-pages domain helpers enforce canonical slugs, 308 redirects, thin-content gate, SEO budgets, and excludeKeywords", () => {
  // 1. Canonical slug bijection & redirects for all 18 areas
  for (const area of HANOI_AREAS) {
    const slug = getAreaSlugFromKey(area.key);
    assert.equal(slug, slug.toLowerCase());
    assert.equal(slug.includes("_"), false);
    assert.equal(getAreaPath(area.key), `/areas/${slug}`);

    const direct = findHanoiAreaByRouteSlug(slug);
    assert.ok(direct);
    assert.equal(direct.area.key, area.key);
    assert.equal(direct.canonicalSlug, slug);
    assert.equal(direct.needsRedirect, false);

    // Uppercase canonical slug redirects 308
    const upper = findHanoiAreaByRouteSlug(slug.toUpperCase());
    assert.ok(upper);
    assert.equal(upper.needsRedirect, true);
    assert.equal(upper.canonicalSlug, slug);

    // Underscore key redirects 308
    if (area.key.includes("_")) {
      const underscore = findHanoiAreaByRouteSlug(area.key);
      assert.ok(underscore);
      assert.equal(underscore.needsRedirect, true);
      assert.equal(underscore.canonicalSlug, slug);
    }

    // Hard SEO & copy budgets
    assert.ok(
      buildAreaPageHeading(area).length <= 28,
      `Heading too long for ${area.key}: ${buildAreaPageHeading(area)}`,
    );
    assert.ok(
      buildAreaSeoTitle(area).length <= 42,
      `SEO title too long for ${area.key}: ${buildAreaSeoTitle(area)}`,
    );

    const profile = AREA_EDITORIAL_PROFILES[area.key];
    assert.ok(profile.summary.length >= 40 && profile.summary.length <= 160);
    assert.ok(
      profile.dueDiligenceFocus.length >= 40 &&
        profile.dueDiligenceFocus.length <= 160,
    );
    for (const banned of [
      "đẳng cấp",
      "cơ hội vàng",
      "biểu tượng sống",
      "kết nối đa chiều",
      "tâm điểm tinh hoa",
      "kiệt tác",
      "ưu đãi khủng",
    ]) {
      const combined = `${profile.summary} ${profile.dueDiligenceFocus}`.toLowerCase();
      assert.equal(
        combined.includes(banned),
        false,
        `Area profile ${area.key} contains hype phrase: ${banned}`,
      );
    }
  }

  // Unknown slugs and secondary aliases must 404
  assert.equal(findHanoiAreaByRouteSlug("quang-an"), null);
  assert.equal(findHanoiAreaByRouteSlug("unknown-district"), null);
  assert.equal(findHanoiAreaByRouteSlug("   "), null);

  // Siblings exclude self
  const starlakeSiblings = getSiblingAreasInGroup("starlake");
  assert.ok(starlakeSiblings.length >= 2);
  assert.equal(
    starlakeSiblings.some((area) => area.key === "starlake"),
    false,
  );

  // 2. Thin-content gate threshold
  assert.equal(AREA_INDEXABLE_MIN_PROJECTS, 3);
  assert.equal(isAreaIndexable(2), false);
  assert.equal(isAreaIndexable(3), true);

  // 3. collectIndexableAreas & summarizeAreaMarketData (including legalDossier: null handling)
  const makeComplete = (overrides: Partial<ProjectSummary> = {}): ProjectSummary => ({
    id: "p-1",
    name: "Dự án A",
    slug: "du-an-a",
    description:
      "Mô tả hồ sơ thẩm định dự án đủ dài trên 80 ký tự để vượt qua cổng kiểm tra chất lượng xuất bản.",
    thumbnailUrl: "https://media.hosochungcu.com/a.webp",
    publicationStatus: "PUBLISHED",
    contentVersion: 1,
    productType: "APARTMENT",
    salesStatus: "OPEN_FOR_SALE",
    location: "Tây Hồ Tây, Hà Nội",
    areaKey: "starlake",
    priceRange: "180 tr/m²",
    minPriceBillion: 10,
    maxPriceBillion: 18,
    photoTakenAt: "2026-12-01",
    legalStatus: "Đã có GPXD",
    legalSourceUrl: "https://sxd.hanoi.gov.vn/van-ban/1",
    legalCheckedAt: "2026-12-01T00:00:00.000Z",
    legalDossier: null,
    priceAsOf: "2026-12-05T00:00:00.000Z",
    expectedYield: "3%/năm",
    yieldAssumptions: "Giả định khảo sát giá thuê khu vực tháng 12/2026.",
    analystName: "Nguyễn Thế Nam",
    reviewerName: "Ban thẩm định",
    commercialDisclosure: "Đánh giá độc lập không nhận phí xếp hạng.",
    imageRightsConfirmed: true,
    features: [],
    tags: ["Mật độ thấp"],
    analysis: {
      pros: ["Vị trí thuận lợi"],
      cons: ["Giá vốn cao"],
      investmentTarget: "Ở thực",
      notSuitableFor: [],
    },
    featured: false,
    sortOrder: 0,
    seoTitle: null,
    seoDescription: null,
    publishedAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-05T00:00:00.000Z",
    ...overrides,
  });

  const allNullDossier = summarizeAreaMarketData([
    makeComplete({ id: "s1", slug: "s1", legalDossier: null }),
    makeComplete({ id: "s2", slug: "s2", legalDossier: null }),
  ]);
  assert.equal(allNullDossier.avgVerifiedMilestones, null);
  assert.equal(allNullDossier.verifiedLegalMajorityCount, 0);
  assert.equal(allNullDossier.indexable, false);

  const mixedDataset: ProjectSummary[] = [
    makeComplete({
      id: "s1",
      slug: "s1",
      areaKey: "starlake",
      minPriceBillion: 8,
      maxPriceBillion: 14,
      updatedAt: "2026-12-01T00:00:00.000Z",
      legalDossier: {
        milestones: [
          { key: "INVESTMENT_POLICY", label: "CTĐT", status: "VERIFIED", documentNumber: "01/QĐ" },
          { key: "MASTER_PLAN_1_500", label: "1/500", status: "VERIFIED", documentNumber: "02/QĐ" },
          { key: "LAND_ALLOCATION_TAX", label: "Đất", status: "VERIFIED", documentNumber: "03/QĐ" },
          { key: "CONSTRUCTION_PERMIT", label: "GPXD", status: "VERIFIED", documentNumber: "04/GPXD" },
          { key: "FUTURE_HOME_ELIGIBILITY", label: "ĐĐKB", status: "VERIFIED", documentNumber: "05/SXD" },
        ],
      },
    }),
    makeComplete({
      id: "s2",
      slug: "s2",
      areaKey: "starlake",
      productType: "LOW_RISE",
      minPriceBillion: 25,
      maxPriceBillion: 40,
      updatedAt: "2026-12-10T00:00:00.000Z",
      legalDossier: null,
    }),
    makeComplete({
      id: "s3",
      slug: "s3",
      areaKey: "starlake",
      minPriceBillion: 12,
      maxPriceBillion: 20,
      updatedAt: "2026-12-03T00:00:00.000Z",
      legalDossier: {
        milestones: [
          { key: "INVESTMENT_POLICY", label: "CTĐT", status: "VERIFIED", documentNumber: "11/QĐ" },
          { key: "MASTER_PLAN_1_500", label: "1/500", status: "VERIFIED", documentNumber: "12/QĐ" },
          { key: "LAND_ALLOCATION_TAX", label: "Đất", status: "VERIFIED", documentNumber: "13/QĐ" },
        ],
      },
    }),
    makeComplete({ id: "s-draft", slug: "s-draft", areaKey: "starlake", publicationStatus: "DRAFT" }),
    makeComplete({ id: "c1", slug: "c1", areaKey: "ciputra" }),
    makeComplete({ id: "c2", slug: "c2", areaKey: "ciputra" }),
  ];

  const indexableAreas = collectIndexableAreas(mixedDataset);
  assert.deepEqual(
    indexableAreas.map((entry) => ({
      slug: entry.canonicalSlug,
      count: entry.projectCount,
      lastModified: entry.lastModified,
    })),
    [{ slug: "starlake", count: 3, lastModified: "2026-12-10T00:00:00.000Z" }],
  );

  const starlakeMarket = summarizeAreaMarketData(
    mixedDataset.filter((p) => p.areaKey === "starlake"),
  );
  assert.equal(starlakeMarket.totalProjects, 4);
  assert.equal(starlakeMarket.completeProjectCount, 3);
  assert.equal(starlakeMarket.indexable, true);
  assert.equal(starlakeMarket.apartmentCount, 2);
  assert.equal(starlakeMarket.lowRiseCount, 1);
  assert.equal(starlakeMarket.minPriceBillion, 8);
  assert.equal(starlakeMarket.maxPriceBillion, 40);
  assert.equal(starlakeMarket.verifiedLegalMajorityCount, 1);
  assert.equal(starlakeMarket.avgVerifiedMilestones, 4);
  assert.deepEqual(starlakeMarket.compareSlugs, ["s1", "s2", "s3"]);

  const starlakeArea = findHanoiAreaByRouteSlug("starlake")!.area;
  const seoDesc = buildAreaSeoDescription(starlakeArea, starlakeMarket);
  assert.ok(seoDesc.includes("3 hồ sơ") && seoDesc.includes("8–40 tỷ"));

  // 4. rankRelatedArticlesForArea respects excludeKeywords (tay_ho vs "Starlake Tây Hồ Tây")
  const makePost = (slug: string, title: string, excerpt: string, indexable = true): PostSummary => ({
    slug,
    title,
    date: "2026-12-01",
    updated: "2026-12-05",
    category: "Thị trường",
    author: "Nguyễn Thế Nam",
    authorUrl: "/about",
    reviewer: "Ban thẩm định",
    reviewerUrl: "/methodology",
    readTime: "6 phút đọc",
    excerpt,
    summary: "Tóm tắt bài viết phân tích đủ dài hơn bốn mươi ký tự để đạt cổng editorial.",
    methodology: "Đối chiếu dữ liệu hồ sơ công khai tại Hà Nội.",
    sources: [{ title: "Nguồn gốc", url: "https://sxd.hanoi.gov.vn/" }],
    indexable,
    cover: "https://media.hosochungcu.com/cover.webp",
  });

  const areaRanked = rankRelatedArticlesForArea(
    [
      {
        summary: makePost(
          "starlake-tay-ho-tay",
          "Phân tích Starlake Tây Hồ Tây",
          "Cập nhật tiến độ K8CT1 tại khu đô thị Starlake Tây Hồ Tây.",
        ),
        content: "Xem [K8CT1](/projects/starlake-the-prime-k8ct1) tại Tây Hồ Tây.",
      },
      {
        summary: makePost(
          "quang-an-tay-ho",
          "Báo cáo nguồn cung ven hồ Tây Hồ",
          "Khảo sát căn hộ khu vực Quảng An và Xuân Diệu.",
        ),
        content: "Phân tích riêng khu vực Tây Hồ ven hồ.",
      },
      {
        summary: makePost(
          "draft-tay-ho",
          "Bài nháp Tây Hồ",
          "Không đủ cổng indexable.",
          false,
        ),
        content: "Tây Hồ [Heritage](/projects/heritage-west-lake)",
      },
      {
        summary: makePost(
          "link-heritage",
          "So sánh căn hộ cao cấp",
          "Tổng hợp nhiều phân khu nội đô.",
        ),
        content: "Đối chiếu trực tiếp [Heritage](/projects/heritage-west-lake).",
      },
    ],
    {
      areaKey: "tay_ho",
      projectSlugs: ["heritage-west-lake"],
      limit: 4,
    },
  );

  assert.deepEqual(
    areaRanked.map((post) => post.slug),
    ["link-heritage", "quang-an-tay-ho"],
  );
  assert.equal("content" in (areaRanked[0] as unknown as Record<string, unknown>), false);
});
