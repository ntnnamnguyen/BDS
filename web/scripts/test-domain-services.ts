import assert from "node:assert/strict";
import test from "node:test";

import {
  createBreadcrumbSchema,
  createCollectionPageSchema,
} from "@/lib/seo/json-ld";
import {
  buildQueryHref,
  formatViDate,
  isPlainRecord,
  normalizeNullableText,
  slugifyVietnamese,
} from "@/lib/format";
import { getPostIndexabilityIssues, isPostIndexable } from "@/features/insights/editorial";
import {
  buildAnalysisSharePath,
  calculateInterestStressScenarios,
  calculateInvestment,
  calculateProjectPaymentComparison,
  calculateReverseSafeBudget,
  createInvestmentReportData,
  parseAnalysisSearchParams,
} from "@/features/investment/calculator";
import { buildMappableProjects } from "@/features/projects/components/map/map-markers";
import {
  BUDGET_FILTER_OPTIONS,
  getBudgetBucketLabel,
  matchesProjectQueryFilters,
  resolveBudgetBucketForPrice,
} from "@/features/projects/filters";
import { matchesProjectTag, normalizeProjectTags } from "@/features/projects/tags";
import {
  extractCoordinatesFromBlocks,
  formatCompactPricePill,
  isCoordinateInBounds,
  resolveProjectCoordinates,
} from "@/features/projects/location";
import {
  adminLeadSchema,
  createLeadInputSchema,
  subscribeWatchlistInputSchema,
} from "@/features/leads/schemas";
import {
  computeComparisonBenchmark,
  extractProjectComparisonMetrics,
  normalizeCompareSlugs,
  parseAreaSqmValue,
} from "@/features/projects/compare";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import {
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
  financialLabBlockDataSchema,
  floorPlanBlockDataSchema,
  legalDossierInputSchema,
  projectAnalysisSchema,
  projectBlockSchema,
  projectOverviewBlockDataSchema,
  type ProjectDetail,
  type ProjectSummary,
} from "@/features/projects/schemas";
import { hasAdminPermission } from "@/lib/rbac";
import { redactAuditPayload } from "@/server/audit/audit-redaction";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import {
  resolveLeadReopen,
  resolveLeadStatusTransition,
} from "@/server/leads/lead-lifecycle.policy";
import { findMediaReferencesInContent } from "@/server/media/media-usage";
import { validateMediaUpload } from "@/server/media/media-validation";
import { resolvePublicationTransition } from "@/server/projects/publication-policy";

function buildCompleteProject(overrides: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    name: "The Heritage West Lake",
    slug: "the-heritage-west-lake",
    description:
      "Tổ hợp căn hộ hạng sang bên Hồ Tây với phân tích pháp lý, dòng tiền và rủi ro chi tiết cho nhà đầu tư.",
    thumbnailUrl: "/api/media/hanoi-estate/projects/cover.png",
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
    legalSourceUrl: "https://hanoiestate.vn/phap-ly/heritage",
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

test("project-publication-policy transitions DRAFT -> PUBLISHED -> ARCHIVED -> DRAFT", () => {
  const pub = resolvePublicationTransition("DRAFT", null, "PUBLISH");
  assert.equal(pub.publicationStatus, "PUBLISHED");
  assert.ok(pub.publishedAt instanceof Date);

  const arch = resolvePublicationTransition("PUBLISHED", pub.publishedAt, "ARCHIVE");
  assert.equal(arch.publicationStatus, "ARCHIVED");
  assert.equal(arch.publishedAt, null);

  const restored = resolvePublicationTransition("ARCHIVED", null, "RESTORE_DRAFT");
  assert.equal(restored.publicationStatus, "DRAFT");

  assert.throws(
    () => resolvePublicationTransition("DRAFT", null, "ARCHIVE"),
    /Không thể chuyển trạng thái/,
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
      url: "/api/media/hanoi-estate/general/hero.webp",
      publicId: "hanoi-estate/general/hero.webp",
    },
    [],
    [
      {
        id: "a1",
        title: "Phân tích Tây Hồ",
        slug: "phan-tich-tay-ho",
        status: "PUBLISHED",
        coverUrl: "/api/media/hanoi-estate/general/hero.webp",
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

test("password hashing verifies correct password and rejects wrong one", () => {
  const hash = hashPassword("StrongPass#2026");
  assert.ok(hash.startsWith("scrypt$"));
  assert.equal(verifyPassword("StrongPass#2026", hash), true);
  assert.equal(verifyPassword("WrongPass", hash), false);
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
      src: "/api/media/hanoi-estate/floor-plans/master.png",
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
                  src: "/api/media/hanoi-estate/floor-plans/l1-plate.png",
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
                    src: "/api/media/hanoi-estate/floor-plans/l1-02.png",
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
      url: "/api/media/hanoi-estate/floor-plans/l1-plate.png",
      publicId: "hanoi-estate/floor-plans/l1-plate.png",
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
        sourceUrl: "/api/media/hanoi-estate/legal/gpxd-so-68.pdf",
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
      url: "/api/media/hanoi-estate/legal/gpxd-so-68.pdf",
      publicId: "hanoi-estate/legal/gpxd-so-68.pdf",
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
      url: "/api/media/hanoi-estate/projects/shared.webp",
      publicId: "hanoi-estate/projects/shared.webp",
    },
    [
      {
        id: "11111111-1111-4111-8111-111111111112",
        name: "Dự án A",
        slug: "du-an-a",
        publicationStatus: "PUBLISHED",
        thumbnailUrl: "/api/media/hanoi-estate/projects/shared.webp",
        page: null,
      },
    ],
    [
      {
        id: "11111111-1111-4111-8111-111111111113",
        title: "Bài viết B",
        slug: "bai-viet-b",
        status: "PUBLISHED",
        coverUrl: "/api/media/hanoi-estate/general/other.webp",
        content: "Nhúng ảnh ![alt](/api/media/hanoi-estate/projects/shared.webp)",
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
      publicId: "hanoi-estate/projects/cover.png",
      url: "/api/media/hanoi-estate/projects/cover.png",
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
    cover: "/api/media/hanoi-estate/general/cover.webp",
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
      email: "editor@hanoiestate.vn",
      name: "Biên tập viên",
      role: "EDITOR",
      password: "short",
    }).success,
    false,
  );
  assert.equal(
    createAdminUserInputSchema.safeParse({
      email: "editor@hanoiestate.vn",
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

  const reversePath = buildAnalysisSharePath({
    mode: "reverse",
    equity: 8_000_000_000,
    cap: 60_000_000,
    rate: 12.5,
    term: 25,
    rent: 25_000_000,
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
    ["", "under_5", "5_10", "10_15", "15_30", "30_50", "over_50"],
  );
  assert.equal(getBudgetBucketLabel("under_5"), "Dưới 5 tỷ");
  assert.equal(getBudgetBucketLabel("5_10"), "5 – 10 tỷ");
  assert.equal(getBudgetBucketLabel("10_15"), "10 – 15 tỷ");
  assert.equal(getBudgetBucketLabel("under_15"), "Dưới 15 tỷ");

  // Price VND -> ProjectBudgetBucket mapping
  assert.equal(resolveBudgetBucketForPrice(4_200_000_000), "under_5");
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
