import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import robots from "@/app/robots";
import { absoluteUrl, safeAbsoluteHttpUrl } from "@/config/site";
import type { PostMetadata, PostSummary } from "@/features/insights/schemas";
import { collectIndexableAreas } from "@/features/projects/area-pages";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import type {
  ProjectBlock,
  ProjectDetail,
  ProjectSummary,
} from "@/features/projects/schemas";
import {
  buildGeoMarkdownHeaders,
  GEO_REFERENCE_DISCLAIMER,
  MAX_LLMS_FULL_ARTICLE_CHARS,
  normalizeArticleContentForGeo,
  renderArticleMarkdown,
  renderLlmsFullMarkdown,
  renderLlmsIndexMarkdown,
  renderProjectMarkdown,
} from "@/lib/seo/geo-markdown";
import {
  createAnalysisToolSchema,
  createProjectFaqSchema,
  createProjectListingSchema,
  resolveSafeProjectSchemaImages,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { resolveSocialRasterImageUrl } from "@/lib/seo/metadata";

function createSampleProjectSummary(): ProjectSummary {
  return {
    id: "proj-starlake-01",
    name: "Starlake Tây Hồ Tây",
    slug: "starlake-tay-ho-tay",
    description:
      "Tổ hợp căn hộ tại khu đô thị Starlake Tây Hồ Tây với pháp lý đầy đủ, mật độ xây dựng thấp và hạ tầng đồng bộ khu vực Tây Hồ Tây.",
    thumbnailUrl: "https://media.hosochungcu.com/starlake-cover.jpg",
    publicationStatus: "PUBLISHED",
    contentVersion: 3,
    productType: "APARTMENT",
    salesStatus: "OPEN_FOR_SALE",
    handoverTime: "Q4/2027",
    location: "Phường Xuân La, Tây Hồ, Hà Nội",
    areaKey: "starlake",
    priceRange: "8,5 – 15,2 tỷ",
    minPriceBillion: 8.5,
    maxPriceBillion: 15.2,
    photoTakenAt: "2026-11",
    legalStatus: "Đã có GPXD & đủ điều kiện bán nhà ở tương lai",
    legalSourceUrl: "https://sxd.hanoi.gov.vn/van-ban/starlake-2026",
    legalCheckedAt: "2026-12-10T00:00:00.000Z",
    legalDossier: {
      milestones: [
        {
          key: "INVESTMENT_POLICY",
          label: "Chấp thuận chủ trương đầu tư",
          status: "VERIFIED",
          documentNumber: "QĐ 123/UBND",
          issuedAt: "2024-03-15",
          sourceUrl: "https://hanoi.gov.vn/qd-123",
        },
        {
          key: "MASTER_PLAN_1_500",
          label: "Phê duyệt quy hoạch chi tiết 1/500",
          status: "VERIFIED",
          documentNumber: "QĐ 456/QHKT",
        },
        {
          key: "LAND_ALLOCATION_TAX",
          label: "Giao đất / Chuyển mục đích & Hoàn thành nghĩa vụ tài chính",
          status: "VERIFIED",
          documentNumber: "TB 789/CT",
        },
        {
          key: "CONSTRUCTION_PERMIT",
          label: "Giấy phép xây dựng",
          status: "VERIFIED",
          documentNumber: "GPXD 101/SXD",
          sourceUrl: "/api/media/gpxd-101.pdf",
        },
        {
          key: "FUTURE_HOME_ELIGIBILITY",
          label:
            "Văn bản đủ điều kiện bán nhà ở hình thành trong tương lai / Bảo lãnh ngân hàng",
          status: "PENDING",
          sourceUrl: "//evil.example/phish.pdf",
          note: "Đang đối chiếu | thư bảo lãnh\nđợt mới",
        },
        {
          key: "HANDOVER_AND_TITLE",
          label: "Nghiệm thu đưa vào sử dụng & Tiến độ cấp Sổ hồng",
          status: "UNAVAILABLE",
        },
      ],
      summaryNote: "Kiểm tra đối chiếu hồ sơ gốc tại Sở Xây dựng Hà Nội.",
    },
    priceAsOf: "2026-12-15T00:00:00.000Z",
    expectedYield: "4,2 – 4,8%/năm",
    yieldAssumptions:
      "Ước tính dựa trên giá thuê căn 2PN–3PN hoàn thiện nội thất và tỷ lệ lấp đầy 88%.",
    analystName: "Nguyễn Thế Nam",
    reviewerName: "Ban thẩm định Hồ Sơ Chung Cư",
    commercialDisclosure:
      "Bài phân tích độc lập, không nhận phí xếp hạng từ chủ đầu tư.",
    imageRightsConfirmed: true,
    features: ["Mật độ thấp", "Hồ điều hòa"],
    tags: ["Ở thực gia đình", "Tây Hồ Tây"],
    analysis: {
      pros: ["Hạ tầng Tây Hồ Tây hoàn thiện đồng bộ"],
      cons: ["Suất vốn đầu tư ban đầu cao so với mặt bằng chung"],
      investmentTarget: "Gia đình ở thực và tích sản trung dài hạn",
      notSuitableFor: ["Nhà đầu tư dùng đòn bẩy ngắn hạn trên 70%"],
    },
    featured: true,
    sortOrder: 1,
    seoTitle: null,
    seoDescription: null,
    publishedAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-20T00:00:00.000Z",
  };
}

function createSampleProjectDetail(options?: {
  useLegacyFloorPlanTabs?: boolean;
}): ProjectDetail {
  const base = createSampleProjectSummary();
  const floorPlanBlock: ProjectBlock = options?.useLegacyFloorPlanTabs
    ? {
        id: "fp-legacy",
        type: "FLOOR_PLAN" as const,
        data: {
          heading: "Mặt bằng điển hình (legacy)",
          description: "Cấu trúc tabs cũ",
          tabs: [
            {
              tabName: "Tòa L1",
              plans: [
                {
                  id: "unit-legacy-1",
                  title: "Căn góc 3PN Đông Nam",
                  unitCode: "L1-1502",
                  areaNet: "110 m²",
                  areaGross: "120 m²",
                  bedroom: 3,
                  bathroom: 2,
                  direction: "Đông Nam",
                  highlights: ["2 mặt thoáng"],
                  images: [],
                  estimatedPrice: 12_500_000_000,
                  pricePerSqm: 113_600_000,
                  estimatedRentMonthly: 35_000_000,
                },
              ],
            },
          ],
        },
      }
    : {
        id: "fp-modern",
        type: "FLOOR_PLAN" as const,
        data: {
          heading: "Mặt bằng phân khu",
          description: "Cấu trúc zones -> towers -> plans",
          tabs: [],
          zones: [
            {
              id: "zone-k8",
              name: "Phân khu K8",
              towers: [
                {
                  id: "tower-k8c",
                  name: "Tòa K8C",
                  plans: [
                    {
                      id: "unit-k8c-1105",
                      title: "Căn 2PN+1 view hồ",
                      unitCode: "K8C-1105",
                      unitType: "2PN+",
                      areaNet: "86 m²",
                      areaGross: "94 m²",
                      bedroom: 2,
                      bathroom: 2,
                      direction: "Đông Nam",
                      view: "Công viên trung tâm",
                      highlights: ["Logia rộng"],
                      images: [],
                      estimatedPrice: 9_800_000_000,
                      pricePerSqm: 114_000_000,
                      estimatedRentMonthly: 28_000_000,
                    },
                  ],
                },
              ],
            },
          ],
        },
      };

  return {
    ...base,
    page: {
      version: 2,
      blocks: [
        {
          id: "ov-1",
          type: "PROJECT_OVERVIEW",
          data: {
            heading: "Tổng quan quy hoạch",
            leadParagraph: "Quy hoạch thấp tầng xen kẽ cao tầng đồng bộ.",
            content: "",
            keyFacts: [
              { label: "Mật độ xây dựng", value: "21%", note: "Phần khối tháp" },
            ],
            highlights: ["Bàn giao tiêu chuẩn nội thất liền tường cao cấp"],
          },
        },
        {
          id: "pr-1",
          type: "PRICING_TABLE",
          data: {
            heading: "Bảng giá theo loại căn",
            subHeading: "Giá rumor tham khảo tháng 12/2026",
            vatNote: "Giá đã gồm VAT, chưa gồm 2% KPBT.",
            optimizationGuide: ["Ưu tiên căn trục Đông Nam tránh nắng Tây."],
            priceList: [
              {
                unitType: "2PN+",
                minPrice: 8_500_000_000,
                maxPrice: 10_200_000_000,
                areaRange: "82 – 90 m²",
                pricePerSqmRange: "104 – 115 tr/m²",
                optimizationNote: "Thanh khoản cho thuê tốt",
                status: "available",
              },
              {
                unitType: "3PN",
                minPrice: 12_000_000_000,
                maxPrice: 15_200_000_000,
                areaRange: "108 – 126 m²",
                pricePerSqmRange: "110 – 122 tr/m²",
                status: "booking",
              },
              {
                unitType: "Penthouse",
                minPrice: 28_000_000_000,
                status: "sold-out",
              },
              {
                unitType: "Duplex (Đang cập nhật giá)",
                minPrice: 0,
                status: "booking",
              },
            ],
          },
        },
        floorPlanBlock,
        {
          id: "loc-legacy",
          type: "LOCATION_MAP",
          data: {
            tagline: "Vị trí",
            heading: "Kết nối Tây Hồ Tây",
            description: "Kết nối trực tiếp Võ Chí Công.",
            mapConfig: {
              lat: 21.055,
              lng: 105.795,
              zoom: 14,
              style: "minimal-light",
              address: "Khu đô thị Starlake, Tây Hồ, Hà Nội",
            },
            poiGroups: [
              {
                groupName: "Giáo dục",
                items: [
                  {
                    name: "Dewey Schools Tây Hồ Tây",
                    value: "5",
                    unit: "min",
                    coordinates: { lat: 21.056, lng: 105.794 },
                  },
                ],
              },
            ],
            highlights: [],
          },
        },
        {
          id: "sp-block-1",
          type: "SALES_POLICY",
          data: {
            heading: "Ưu đãi mở bán",
            subHeading: "Áp dụng theo thông báo CĐT",
            policies: [
              {
                title: "Miễn phí quản lý",
                description: "Miễn 24 tháng phí dịch vụ sau bàn giao.",
                iconName: "shield",
              },
            ],
            policyFileUrl: "/api/media/uu-dai-mo-ban.pdf",
          },
        },
        {
          id: "fl-1",
          type: "FINANCIAL_LAB",
          data: {
            heading: "Bài toán dòng tiền",
            description: "Mô phỏng sau ân hạn 0%.",
            defaultPropertyPrice: 9_800_000_000,
            defaultMonthlyRent: 28_000_000,
            paymentOptions: {
              earlyDiscountPercent: 8,
              gracePeriodMonths: 24,
              maxLtvPercent: 70,
              promoInterestRate: 0,
              floatingInterestRate: 11,
              loanTermYears: 20,
            },
            riskNotes: ["Cần dự phòng thanh khoản 12 tháng sau ân hạn."],
          },
        },
      ],
    },
  };
}

function createSampleActivePolicy(
  status: ProjectSalesPolicyVersion["status"] = "ACTIVE",
): ProjectSalesPolicyVersion {
  return {
    id: "pol-1",
    projectId: "proj-starlake-01",
    versionCode: "v2026.12",
    title: "CSBH đợt mở bán tháng 12/2026",
    status,
    effectiveFrom: "2026-12-01T00:00:00.000Z",
    effectiveTo: "2026-12-31T00:00:00.000Z",
    sourceDocumentUrl: "https://media.hosochungcu.com/csbh-v2026-12.pdf",
    sourceDocumentName: "CSBH Starlake 12/2026.pdf",
    note: "INTERNAL_SECRET_NOTE",
    createdBy: "admin@internal",
    updatedBy: "editor@internal",
    schemes: [
      {
        code: "htls_24m",
        name: "Vay HTLS 0% trong 24 tháng",
        category: "HTLS_LOAN",
        applicableUnitTypes: ["2PN+", "3PN"],
        depositAmount: 300_000_000,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [
          {
            order: 1,
            label: "Ưu đãi khách hàng tiên phong",
            kind: "PERCENT",
            value: 2,
            base: "BEFORE_VAT",
          },
        ],
        loanConfig: {
          maxLtvPercent: 70,
          htlsLtvPercent: 70,
          htlsMonths: 24,
          htlsRate: 0,
          principalGraceMonths: 24,
          floatingInterestRate: 11,
          loanTermYears: 20,
          prepaymentFeePercent: 1,
        },
        installments: [
          {
            order: 1,
            label: "Ký HĐMB",
            timing: { kind: "MILESTONE_EVENT", milestoneEvent: "Ký HĐMB", monthOffset: 0 },
            buyerPercent: 15,
            bankPercent: 0,
            includeKpbt: false,
          },
          {
            order: 2,
            label: "Ngân hàng giải ngân",
            timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 },
            buyerPercent: 0,
            bankPercent: 70,
            includeKpbt: false,
          },
          {
            order: 3,
            label: "Bàn giao căn hộ",
            timing: { kind: "QUARTER", quarter: 4, year: 2027 },
            buyerPercent: 10,
            bankPercent: 0,
            includeKpbt: true,
          },
          {
            order: 4,
            label: "Nhận sổ hồng",
            timing: { kind: "MILESTONE_EVENT", milestoneEvent: "Cấp sổ hồng" },
            buyerPercent: 5,
            bankPercent: 0,
            includeKpbt: false,
          },
        ],
        notes: ["Áp dụng cho 50 căn đầu tiên."],
      },
    ],
    defaultParams: {
      defaultOpportunityRatePercent: 6,
      defaultPropertyPrice: 9_800_000_000,
    },
  };
}

function createSampleArticleMetadata(): PostMetadata {
  return {
    title: "Cách đọc 6 mốc pháp lý chung cư trước khi đặt cọc",
    date: "2026-12-05",
    updated: "2026-12-20",
    category: "Pháp lý",
    author: "Nguyễn Thế Nam",
    authorUrl: "/about",
    reviewer: "Ban thẩm định Hồ Sơ Chung Cư",
    reviewerUrl: "/methodology",
    readTime: "7 phút đọc",
    excerpt: "Hướng dẫn kiểm tra văn bản pháp lý gốc của dự án chung cư.",
    summary:
      "Chỉ nên đặt cọc khi xác minh được tối thiểu chủ trương đầu tư, quy hoạch 1/500, nghĩa vụ tiền đất và văn bản đủ điều kiện bán của Sở Xây dựng.",
    methodology:
      "Đối chiếu theo Luật Nhà ở, Luật Kinh doanh BĐS và hồ sơ công bố công khai tại Hà Nội.",
    sources: [
      {
        title: "Cổng thông tin Sở Xây dựng Hà Nội",
        url: "https://sxd.hanoi.gov.vn/",
        publisher: "Sở Xây dựng Hà Nội",
        publishedAt: "2026-11-10",
      },
    ],
    indexable: true,
    cover: "https://media.hosochungcu.com/phap-ly-cover.jpg",
  };
}

test("1. renderLlmsIndexMarkdown follows llmstxt.org structure with .md and HTML links", () => {
  const project = createSampleProjectSummary();
  const article: PostSummary = {
    ...createSampleArticleMetadata(),
    slug: "cach-doc-6-moc-phap-ly",
  };

  const md = renderLlmsIndexMarkdown({ projects: [project], articles: [article] });

  assert.ok(md.startsWith("# Hồ Sơ Chung Cư\n"));
  assert.ok(md.includes("/analysis"));
  assert.ok(md.includes("/analysis?mode=reverse"));
  assert.ok(md.includes("/projects/compare"));
  assert.ok(md.includes("/methodology"));
  assert.ok(md.includes("/about"));
  assert.ok(md.includes("/disclaimer"));
  assert.ok(md.includes("/projects/starlake-tay-ho-tay.md"));
  assert.ok(md.includes("/projects/starlake-tay-ho-tay)"));
  assert.ok(md.includes("/expert-insights/cach-doc-6-moc-phap-ly.md"));
  assert.ok(md.includes("/expert-insights/cach-doc-6-moc-phap-ly)"));
  assert.ok(md.includes("/llms-full.txt"));
  assert.ok(md.includes("4/6 mốc pháp lý"));
});

test("2. renderProjectMarkdown includes full verified metadata, floor plan (zones & legacy tabs), and blocks policy leaks", () => {
  const modernDetail = createSampleProjectDetail();
  const activePolicy = createSampleActivePolicy("ACTIVE");
  const md = renderProjectMarkdown({
    project: modernDetail,
    activeSalesPolicy: activePolicy,
  });

  // Anti-stale-price metadata & disclaimer
  assert.ok(md.includes("2026-12-15"));
  assert.ok(md.includes("2026-12-10"));
  assert.ok(md.includes("https://sxd.hanoi.gov.vn/van-ban/starlake-2026"));
  assert.ok(md.includes("Nguyễn Thế Nam"));
  assert.ok(md.includes("Ban thẩm định Hồ Sơ Chung Cư"));
  assert.ok(md.includes("Bài phân tích độc lập"));
  assert.ok(md.includes(GEO_REFERENCE_DISCLAIMER));

  // Legal dossier + R2 URL normalization + protocol-relative block + table escaping + tags/features + legacy LOCATION_MAP + SALES_POLICY + notSuitableFor
  assert.ok(md.includes("QĐ 123/UBND"));
  assert.ok(md.includes("GPXD 101/SXD"));
  assert.ok(md.includes(absoluteUrl("/api/media/gpxd-101.pdf")));
  assert.ok(md.includes(absoluteUrl("/api/media/uu-dai-mo-ban.pdf")));
  assert.ok(!md.includes("evil.example"));
  assert.ok(md.includes("Đang đối chiếu \\| thư bảo lãnh đợt mới"));
  assert.ok(md.includes("Thẻ phân loại:** Ở thực gia đình, Tây Hồ Tây"));
  assert.ok(md.includes("Điểm nổi bật:** Mật độ thấp, Hồ điều hòa"));
  assert.ok(md.includes("Dewey Schools Tây Hồ Tây (5 min)"));
  assert.ok(md.includes("Miễn phí quản lý"));
  assert.ok(md.includes("Nhà đầu tư dùng đòn bẩy ngắn hạn trên 70%"));
  assert.ok(md.includes("Gia đình ở thực và tích sản trung dài hạn"));
  assert.ok(md.includes("2PN+"));
  assert.ok(md.includes("8,5 tỷ – 10,2 tỷ"));
  assert.ok(md.includes("K8C-1105"));
  assert.ok(md.includes("114 tr/m²"));
  assert.ok(md.includes("28 tr/th"));
  assert.ok(md.includes("v2026.12"));
  assert.ok(md.includes("htls_24m"));
  assert.ok(md.includes("Vay HTLS 0% trong 24 tháng"));
  assert.ok(md.includes("Đợt 1: Ký HĐMB"));

  // Anti-leak: policy private fields must NEVER appear
  assert.ok(!md.includes("INTERNAL_SECRET_NOTE"));
  assert.ok(!md.includes("admin@internal"));
  assert.ok(!md.includes("editor@internal"));

  // Legacy tabs floor plan support
  const legacyDetail = createSampleProjectDetail({ useLegacyFloorPlanTabs: true });
  const legacyMd = renderProjectMarkdown({
    project: legacyDetail,
    activeSalesPolicy: null,
  });
  assert.ok(legacyMd.includes("Tòa L1"));
  assert.ok(legacyMd.includes("L1-1502"));
  assert.ok(legacyMd.includes("113,6 tr/m²"));

  // Ignore DRAFT / ARCHIVED policies completely
  for (const nonActiveStatus of ["DRAFT", "ARCHIVED"] as const) {
    const blockedMd = renderProjectMarkdown({
      project: modernDetail,
      activeSalesPolicy: createSampleActivePolicy(nonActiveStatus),
    });
    assert.ok(!blockedMd.includes("v2026.12"));
    assert.ok(!blockedMd.includes("htls_24m"));
    assert.ok(!blockedMd.includes("INTERNAL_SECRET_NOTE"));
    assert.ok(blockedMd.includes("tham số mô phỏng dòng tiền mặc định"));
  }
});

test("3. renderProjectMarkdown includes deep-link funnel to financial lab, /analysis, and compare", () => {
  const detail = createSampleProjectDetail();
  const md = renderProjectMarkdown({
    project: detail,
    activeSalesPolicy: createSampleActivePolicy("ACTIVE"),
  });

  assert.ok(md.includes("/projects/starlake-tay-ho-tay?tab=financial-lab&pv=v2026.12"));
  assert.ok(md.includes("/analysis?price=9800000000&ref=Starlake%20T%C3%A2y%20H%E1%BB%93%20T%C3%A2y"));
  assert.ok(md.includes("/projects/compare?slugs=starlake-tay-ho-tay"));
});

test("4. renderArticleMarkdown normalizes custom JSX tags and renderLlmsFullMarkdown enforces per-article char cap", () => {
  const metadata = createSampleArticleMetadata();
  const content = [
    "## 1. Kiểm tra chủ trương đầu tư",
    "",
    "Nội dung chi tiết bài viết.",
    "",
    `<ChartEngine type="area" title="Tăng trưởng giá Tây Hồ" xKey="year" yKey="price" unit="Tr/m²" data='[{"year":"2024","price":110},{"year":"2026","price":155}]' />`,
    "",
    `<DataTable title="So sánh nhanh" columns='[{"key":"name","header":"Dự án"},{"key":"price","header":"Giá","align":"right"}]' data='[{"name":"Starlake","price":155}]' />`,
    "",
    `<ExpertInsight name="Nguyễn Thế Nam">\n  Luôn kiểm tra văn bản đủ điều kiện bán trước khi ký.\n</ExpertInsight>`,
    "",
    `<ProjectHighlight items='[{"label":"Tổng vốn","value":"85.000 tỷ"}]' />`,
    "",
    `<TwoColumn><div><h3>Điểm nhấn</h3><ul><li>Hạ tầng đồng bộ</li></ul></div><SafeImage src="/api/media/ha-tang.webp" alt="Hạ tầng" caption="Ảnh thực tế" /></TwoColumn>`,
    "",
    `<ContactCta title="Đăng ký tư vấn" description="Nhận báo cáo" />`,
    `<div className="print:break-after-page" />`,
  ].join("\n");

  const normalizedOnly = normalizeArticleContentForGeo(content);
  assert.ok(!normalizedOnly.includes("<ChartEngine"));
  assert.ok(!normalizedOnly.includes("<DataTable"));
  assert.ok(!normalizedOnly.includes("<ExpertInsight"));
  assert.ok(!normalizedOnly.includes("<ProjectHighlight"));
  assert.ok(!normalizedOnly.includes("<ContactCta"));
  assert.ok(!normalizedOnly.includes("print:break-after-page"));

  const md = renderArticleMarkdown({
    slug: "cach-doc-6-moc-phap-ly",
    metadata,
    content,
  });

  assert.ok(md.includes(metadata.summary));
  assert.ok(md.includes(metadata.methodology));
  assert.ok(md.includes("sxd.hanoi.gov.vn/"));
  assert.ok(md.includes("Nguyễn Thế Nam"));
  assert.ok(md.includes("Ban thẩm định Hồ Sơ Chung Cư"));
  assert.ok(md.includes("**Biểu đồ: Tăng trưởng giá Tây Hồ**"));
  assert.ok(md.includes("| 2026 | 155 Tr/m² |"));
  assert.ok(md.includes("**So sánh nhanh**"));
  assert.ok(md.includes("| Starlake | 155 |"));
  assert.ok(md.includes("> **Nhận định (Nguyễn Thế Nam):**"));
  assert.ok(md.includes("- **Tổng vốn:** 85.000 tỷ"));
  assert.ok(md.includes(`![Hạ tầng](${absoluteUrl("/api/media/ha-tang.webp")})`));

  const longParagraph = `${"Phân tích pháp lý và dòng tiền chung cư Hà Nội chuyên sâu. ".repeat(35)}\n\n`;
  const veryLongArticleContent = longParagraph.repeat(12);
  assert.ok(veryLongArticleContent.length > MAX_LLMS_FULL_ARTICLE_CHARS);

  const fullMd = renderLlmsFullMarkdown({
    projects: [
      {
        project: createSampleProjectDetail(),
        activeSalesPolicy: createSampleActivePolicy("ACTIVE"),
      },
    ],
    articles: [
      {
        slug: "cach-doc-6-moc-phap-ly",
        metadata,
        content: veryLongArticleContent,
      },
    ],
  });
  assert.ok(fullMd.includes("Quy trình thẩm định 5 bước"));
  assert.ok(fullMd.includes("Thang 6 mốc pháp lý chuẩn"));
  assert.ok(fullMd.includes("Starlake Tây Hồ Tây"));
  assert.ok(fullMd.includes("Cách đọc 6 mốc pháp lý chung cư trước khi đặt cọc"));
  assert.ok(
    fullMd.includes(
      `đọc toàn văn Markdown tại ${absoluteUrl("/expert-insights/cach-doc-6-moc-phap-ly.md")}`,
    ),
  );
  assert.ok(!fullMd.includes("INTERNAL_SECRET_NOTE"));
});

test("5. buildGeoMarkdownHeaders enforces noindex, canonical Link header, cache, and nosniff", () => {
  const headers = buildGeoMarkdownHeaders(
    "/projects/starlake-tay-ho-tay",
    "text/markdown",
  );
  assert.equal(headers["Content-Type"], "text/markdown; charset=utf-8");
  assert.equal(headers["X-Robots-Tag"], "noindex, follow");
  assert.equal(headers["X-Content-Type-Options"], "nosniff");
  assert.match(headers["Cache-Control"] ?? "", /^public, max-age=300,/);
  assert.match(
    headers.Link ?? "",
    /^<https?:\/\/[^>]+\/projects\/starlake-tay-ho-tay>; rel="canonical"$/,
  );

  const plainHeaders = buildGeoMarkdownHeaders("/", "text/plain", {
    maxAgeSeconds: 600,
  });
  assert.equal(plainHeaders["Content-Type"], "text/plain; charset=utf-8");
  assert.match(plainHeaders["Cache-Control"] ?? "", /^public, max-age=600,/);
});

test("6. JSON-LD builders produce WebApplication and enhanced RealEstateListing and escape '<'", () => {
  const forwardTool = createAnalysisToolSchema("forward");
  assert.equal(forwardTool["@type"], "WebApplication");
  assert.equal(forwardTool.applicationCategory, "FinanceApplication");
  assert.equal(forwardTool.isAccessibleForFree, true);
  assert.equal(forwardTool.offers.price, "0");
  assert.equal(forwardTool.offers.priceCurrency, "VND");

  const reverseTool = createAnalysisToolSchema("reverse");
  assert.equal(reverseTool["@type"], "WebApplication");
  assert.match(reverseTool.url, /\/analysis\?mode=reverse$/);

  const listing = createProjectListingSchema({
    project: {
      ...createSampleProjectDetail(),
      name: "Project <script>alert(1)</script>",
    },
    activeSalesPolicy: createSampleActivePolicy("ACTIVE"),
  });
  assert.equal(listing["@type"], "RealEstateListing");
  assert.ok(listing.offers);
  assert.equal(listing.offers["@type"], "AggregateOffer");
  assert.equal(listing.offers.lowPrice, 8_500_000_000);
  assert.equal(listing.offers.highPrice, 28_000_000_000);
  // Row with minPrice=0 ("Duplex") must be excluded from sub-offers
  assert.equal(listing.offers.offerCount, 3);
  assert.equal(listing.offers.offers[0]?.availability, "https://schema.org/InStock");
  assert.equal(listing.offers.offers[0]?.price, undefined);
  assert.ok(listing.offers.offers[0]?.priceSpecification);
  assert.equal(listing.offers.offers[1]?.availability, "https://schema.org/PreOrder");
  assert.equal(listing.offers.offers[2]?.availability, "https://schema.org/SoldOut");
  assert.equal(listing.offers.offers[2]?.price, 28_000_000_000);
  assert.equal(listing.offers.offers[0]?.validFrom, "2026-12-15T00:00:00.000Z");

  assert.ok(Array.isArray(listing.additionalProperty));
  const propNames = listing.additionalProperty.map((item) => item.name);
  assert.ok(propNames.includes("Tiến độ pháp lý"));
  assert.ok(propNames.includes("Thời điểm cập nhật giá"));
  assert.ok(propNames.includes("Ngày kiểm tra pháp lý"));
  assert.ok(propNames.includes("Nguồn pháp lý gốc"));
  assert.ok(propNames.includes("Chính sách bán hàng áp dụng"));
  assert.ok(listing.author);
  assert.equal("reviewedBy" in listing, false);
  assert.equal(listing.mainEntityOfPage["@type"], "WebPage");
  assert.ok(listing.mainEntityOfPage.reviewedBy);

  const unsafeListing = createProjectListingSchema({
    project: {
      ...createSampleProjectDetail(),
      legalSourceUrl: "//evil.example/fake",
    },
    activeSalesPolicy: null,
  });
  assert.ok(
    !(unsafeListing.additionalProperty ?? []).some((prop) =>
      prop.value.includes("evil.example"),
    ),
  );

  const serialized = serializeJsonLd(listing);
  assert.ok(!serialized.includes("<script>"));
  assert.ok(serialized.includes("\\u003cscript>"));
  assert.ok(!serialized.includes('"FAQPage"'));
  assert.ok(!serialized.includes('"HowTo"'));
});

test("7. robots() implements Option 1 (4 RFC-9309 groups) and keeps /q/ crawlable for meta noindex", () => {
  const config = robots();
  assert.ok(Array.isArray(config.rules));
  assert.equal(config.rules.length, 4);
  const expectedDisallow = ["/admin", "/admin/", "/api/admin", "/api/admin/"];
  const expectedAiSearchBots = [
    "OAI-SearchBot",
    "PerplexityBot",
    "Claude-SearchBot",
    "ChatGPT-User",
    "Claude-User",
  ];
  const expectedAiTrainingBots = ["GPTBot", "ClaudeBot", "Google-Extended"];
  const expectedBlockedScrapers = ["Bytespider", "CCBot"];

  const aiSearchRule = config.rules.find(
    (rule) =>
      Array.isArray(rule.userAgent) && rule.userAgent.includes("OAI-SearchBot"),
  );
  assert.ok(aiSearchRule, "Must include explicit AI search bots rule");
  assert.equal(aiSearchRule.allow, "/");
  for (const bot of expectedAiSearchBots) {
    assert.ok(
      Array.isArray(aiSearchRule.userAgent) &&
        aiSearchRule.userAgent.includes(bot),
      `Missing AI search bot ${bot}`,
    );
  }

  const aiTrainingRule = config.rules.find(
    (rule) =>
      Array.isArray(rule.userAgent) && rule.userAgent.includes("GPTBot"),
  );
  assert.ok(aiTrainingRule, "Must include strategic AI training bots rule");
  assert.equal(aiTrainingRule.allow, "/");
  for (const bot of expectedAiTrainingBots) {
    assert.ok(
      Array.isArray(aiTrainingRule.userAgent) &&
        aiTrainingRule.userAgent.includes(bot),
      `Missing AI training bot ${bot}`,
    );
  }

  const blockedRule = config.rules.find(
    (rule) =>
      Array.isArray(rule.userAgent) && rule.userAgent.includes("Bytespider"),
  );
  assert.ok(blockedRule, "Must include blocked scraper bots rule");
  assert.equal(blockedRule.disallow, "/");
  for (const bot of expectedBlockedScrapers) {
    assert.ok(
      Array.isArray(blockedRule.userAgent) &&
        blockedRule.userAgent.includes(bot),
      `Missing blocked scraper bot ${bot}`,
    );
  }

  const wildcardRule = config.rules.find((rule) => rule.userAgent === "*");
  assert.ok(wildcardRule, "Must include wildcard fallback rule");
  assert.equal(wildcardRule.allow, "/");

  for (const allowedRule of [aiSearchRule, aiTrainingRule, wildcardRule]) {
    for (const disallowed of expectedDisallow) {
      assert.ok(
        Array.isArray(allowedRule.disallow) &&
          allowedRule.disallow.includes(disallowed),
        `Allowed rule missing disallow ${disallowed}`,
      );
    }
    assert.ok(
      Array.isArray(allowedRule.disallow) &&
        !allowedRule.disallow.includes("/q/"),
      "Rule must keep quote pages crawlable so bots observe meta noindex",
    );
  }
});

test("8. Static rewrite, route-handler 503/404 no-store, and mock JSON-LD guards hold", () => {
  const root = process.cwd();
  const nextConfig = fs.readFileSync(path.join(root, "next.config.ts"), "utf8");
  assert.ok(nextConfig.includes("beforeFiles"), "next.config.ts must declare beforeFiles");
  assert.ok(
    nextConfig.includes('source: "/projects/:slug.md"') &&
      nextConfig.includes('destination: "/api/llms/projects/:slug"'),
    "next.config.ts must rewrite /projects/:slug.md in beforeFiles",
  );
  assert.ok(
    nextConfig.includes('source: "/expert-insights/:slug.md"') &&
      nextConfig.includes('destination: "/api/llms/articles/:slug"'),
    "next.config.ts must rewrite /expert-insights/:slug.md in beforeFiles",
  );

  const routeFiles = [
    "src/app/llms.txt/route.ts",
    "src/app/llms-full.txt/route.ts",
    "src/app/api/llms/projects/[slug]/route.ts",
    "src/app/api/llms/articles/[slug]/route.ts",
  ];
  for (const rel of routeFiles) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    assert.ok(
      src.includes('export const dynamic = "force-dynamic"'),
      `${rel} must declare force-dynamic`,
    );
    assert.ok(src.includes("status: 503"), `${rel} must return 503 on D1 outage`);
    assert.ok(
      src.includes('"Cache-Control": "no-store"'),
      `${rel} must mark 404/503 responses no-store`,
    );
  }

  const geoServiceSrc = fs.readFileSync(
    path.join(root, "src/server/geo/geo.service.ts"),
    "utf8",
  );
  assert.ok(
    !geoServiceSrc.includes(".catch(() => [])"),
    "geo.service.ts must not swallow D1 errors into empty 200 cached responses",
  );

  const projectPageSrc = fs.readFileSync(
    path.join(root, "src/app/(public)/projects/[slug]/page.tsx"),
    "utf8",
  );
  assert.ok(
    projectPageSrc.includes(
      "!isApiMockFallbackEnabled() && isProjectComplete(project)",
    ),
    "Project detail page must guard RealEstateListing JSON-LD against mock fallback",
  );
});

test("9. Static anti-leak guard confirms GEO files never access sensitive tables or node:fs", () => {
  const root = process.cwd();
  const guardedFiles = [
    "src/server/geo/geo.service.ts",
    "src/lib/seo/geo-markdown.ts",
    "src/app/llms.txt/route.ts",
    "src/app/llms-full.txt/route.ts",
    "src/app/api/llms/projects/[slug]/route.ts",
    "src/app/api/llms/articles/[slug]/route.ts",
  ];
  const forbiddenTokens = [
    "projectQuoteSnapshot",
    "leadActivity",
    ".lead.",
    "auditLog",
    "adminUser",
    "adminSession",
    "node:fs",
  ];

  for (const relativePath of guardedFiles) {
    const content = fs.readFileSync(path.join(root, relativePath), "utf8");
    for (const token of forbiddenTokens) {
      assert.ok(
        !content.includes(token),
        `${relativePath} must not reference forbidden token "${token}"`,
      );
    }
  }
});

test("10. RealEstateListing JSON-LD emits exact GeoCoordinates (blocking approximate fallback) and safe raster image array", () => {
  const base = createSampleProjectDetail();

  // Single thumbnail only -> image remains string for backward compatibility
  const singleImageListing = createProjectListingSchema({
    project: {
      ...base,
      coordinates: { lat: 21.054692, lng: 105.803082, approximate: false },
    },
  });
  assert.equal(
    singleImageListing.image,
    "https://media.hosochungcu.com/starlake-cover.jpg",
  );
  assert.deepEqual(singleImageListing.about?.geo, {
    "@type": "GeoCoordinates",
    latitude: 21.054692,
    longitude: 105.803082,
  });

  // Approximate coordinates without LOCATION block -> MUST omit about.geo
  const approxListing = createProjectListingSchema({
    project: {
      ...base,
      coordinates: { lat: 21.03, lng: 105.82, approximate: true },
      page: { version: 2, blocks: [] },
    },
  });
  assert.equal("geo" in (approxListing.about ?? {}), false);

  // Approximate project.coordinates + valid LOCATION block -> fall back to block coords
  const blockFallbackListing = createProjectListingSchema({
    project: {
      ...base,
      location: null,
      coordinates: { lat: 21.03, lng: 105.82, approximate: true },
      page: {
        version: 2,
        blocks: [
          {
            id: "loc-1",
            type: "LOCATION",
            data: {
              tagline: "Vị trí",
              heading: "Vị trí thực tế",
              description: "Mô tả",
              mapConfig: {
                lat: 21.079256,
                lng: 105.801336,
                zoom: 15,
                style: "minimal-light",
                address: "Ciputra",
              },
              poiGroups: [],
              highlights: [],
            },
          },
        ],
      },
    },
  });
  assert.equal(blockFallbackListing.about?.["@type"], "ApartmentComplex");
  assert.equal(blockFallbackListing.about?.name, base.name);
  assert.equal("address" in (blockFallbackListing.about ?? {}), false);
  assert.deepEqual(blockFallbackListing.about?.geo, {
    "@type": "GeoCoordinates",
    latitude: 21.079256,
    longitude: 105.801336,
  });

  // Multiple image sources: thumbnail -> field_log actual -> gallery actual -> gallery render; drop .svg & unsafe
  const enrichedProject: ProjectDetail = {
    ...base,
    thumbnailUrl: "https://media.hosochungcu.com/cover.webp",
    page: {
      version: 2,
      blocks: [
        {
          id: "tl-1",
          type: "TIMELINE_PROGRESS",
          data: {
            heading: "Tiến độ",
            subHeading: "Thực địa",
            currentStatus: "Đang thi công",
            steps: [
              {
                id: "s-1",
                date: "09/12/2026",
                title: "Khảo sát",
                status: "ongoing",
                kind: "field_log",
                images: [
                  {
                    src: "https://media.hosochungcu.com/field-01.webp",
                    alt: "Flycam 1",
                  },
                  {
                    src: "https://media.hosochungcu.com/bad.svg",
                    alt: "Blocked SVG",
                  },
                  {
                    src: "//evil.example/hijack.webp",
                    alt: "Unsafe scheme-relative",
                  },
                ],
              },
            ],
          },
        },
        {
          id: "gal-1",
          type: "IMAGE_GALLERY",
          data: {
            layout: "grid",
            aspectRatio: "video",
            images: [
              {
                id: "g-render",
                url: "https://media.hosochungcu.com/render-01.webp",
                alt: "Render 1",
                sourceType: "render",
              },
              {
                id: "g-actual",
                url: "https://media.hosochungcu.com/gallery-actual.webp",
                alt: "Actual 1",
                sourceType: "actual",
              },
              {
                id: "g-dup",
                url: "https://media.hosochungcu.com/cover.webp",
                alt: "Duplicate cover",
              },
              {
                id: "g-svg",
                url: "/images/project-fallback.svg",
                alt: "Fallback SVG",
              },
            ],
          },
        },
      ],
    },
  };

  const resolvedImages = resolveSafeProjectSchemaImages(enrichedProject);
  assert.deepEqual(resolvedImages, [
    "https://media.hosochungcu.com/cover.webp",
    "https://media.hosochungcu.com/field-01.webp",
    "https://media.hosochungcu.com/gallery-actual.webp",
    "https://media.hosochungcu.com/render-01.webp",
  ]);
  const multiImageListing = createProjectListingSchema({
    project: enrichedProject,
  });
  assert.deepEqual(multiImageListing.image, resolvedImages);
});

test("11. safeAbsoluteHttpUrl blocks protocol-relative, backslash, control-char, empty, and non-http URLs", () => {
  const blockedInputs = [
    "//evil.example/hijack.webp",
    "  //evil.example/path",
    "//hosochungcu.com/same-host",
    "\\\\evil.example/path",
    "/\\evil.example/path",
    "\\/evil.example/path",
    "/\t/evil.example/path",
    "http:evil.example",
    "javascript:alert(1)",
    "data:text/html,hi",
    "",
    "   ",
  ];

  for (const input of blockedInputs) {
    assert.equal(
      safeAbsoluteHttpUrl(input),
      null,
      `Expected safeAbsoluteHttpUrl(${JSON.stringify(input)}) to return null`,
    );
  }

  assert.equal(safeAbsoluteHttpUrl("/"), absoluteUrl("/"));
  assert.equal(
    safeAbsoluteHttpUrl("/projects/starlake-the-prime-k8ct1"),
    absoluteUrl("/projects/starlake-the-prime-k8ct1"),
  );
  assert.equal(
    safeAbsoluteHttpUrl("/api/media/ho-so-chung-cu/2026/12/a.webp"),
    absoluteUrl("/api/media/ho-so-chung-cu/2026/12/a.webp"),
  );
  assert.equal(
    safeAbsoluteHttpUrl("https://starlake-hanoi.com/project_legal/"),
    "https://starlake-hanoi.com/project_legal/",
  );
  assert.equal(
    safeAbsoluteHttpUrl("http://example.com/doc?a=1"),
    "http://example.com/doc?a=1",
  );

  assert.throws(() => absoluteUrl("//evil.example/hijack"));

  assert.equal(resolveSocialRasterImageUrl("//evil.example/og.webp"), null);
  assert.equal(
    resolveSocialRasterImageUrl("/api/media/og.webp"),
    absoluteUrl("/api/media/og.webp"),
  );
  assert.equal(resolveSocialRasterImageUrl("/images/fallback.svg"), null);
});

test("12. createProjectFaqSchema and renderProjectMarkdown handle FAQPage semantics and markdown heading sanitization", () => {
  const base: ProjectDetail = {
    ...createSampleProjectSummary(),
    page: { version: 2, blocks: [] },
  };

  assert.equal(createProjectFaqSchema(base), null);
  assert.equal(
    renderProjectMarkdown({ project: base, activeSalesPolicy: null }).includes(
      "## Câu hỏi thường gặp",
    ),
    false,
  );

  const withFaq: ProjectDetail = {
    ...base,
    analysis: {
      pros: ["Quy hoạch đồng bộ"],
      cons: ["Giá vốn cao"],
      investmentTarget: "Ở thực dài hạn",
      notSuitableFor: [],
      faq: [
        {
          question: "Phí bảo trì tính trên giá nào?",
          answer: "Tính 2% trên giá bán trước VAT.\n# Lưu ý kiểm tra HĐMB\n## Đối chiếu phụ lục phí",
        },
        {
          question: "phí bảo trì tính trên giá nào?",
          answer: "Bản trùng phải bị loại khỏi JSON-LD và Markdown.",
        },
      ],
    },
  };

  const faqSchema = createProjectFaqSchema(withFaq);
  assert.ok(faqSchema);
  assert.equal(faqSchema["@type"], "FAQPage");
  assert.equal(
    faqSchema.url,
    absoluteUrl(`/projects/${withFaq.slug}#project-faq`),
  );
  assert.equal(faqSchema.mainEntity.length, 1);
  assert.equal(faqSchema.mainEntity[0]?.["@type"], "Question");
  assert.equal(faqSchema.mainEntity[0]?.name, "Phí bảo trì tính trên giá nào?");
  assert.equal(
    faqSchema.mainEntity[0]?.acceptedAnswer["@type"],
    "Answer",
  );

  const listingSerialized = serializeJsonLd(
    createProjectListingSchema({ project: withFaq }),
  );
  assert.equal(listingSerialized.includes('"FAQPage"'), false);

  const md = renderProjectMarkdown({
    project: withFaq,
    activeSalesPolicy: null,
  });
  assert.ok(md.includes(`## Câu hỏi thường gặp · ${withFaq.name}`));
  assert.ok(md.includes("### Phí bảo trì tính trên giá nào?"));
  assert.ok(md.includes("\\# Lưu ý kiểm tra HĐMB"));
  assert.ok(md.includes("\\## Đối chiếu phụ lục phí"));
  assert.equal(md.includes("\n# Lưu ý kiểm tra HĐMB"), false);
  assert.equal(md.includes("Bản trùng phải bị loại"), false);
});

test("13. collectIndexableAreas enforces >= 3 complete projects and sitemap.ts fetches sitemap projects once", () => {
  const base = createSampleProjectSummary();
  const areas = collectIndexableAreas([
    { ...base, id: "a1", slug: "a1", areaKey: "starlake", updatedAt: "2026-12-01T00:00:00.000Z" },
    { ...base, id: "a2", slug: "a2", areaKey: "starlake", updatedAt: "2026-12-12T00:00:00.000Z" },
    { ...base, id: "a3", slug: "a3", areaKey: "starlake", updatedAt: "2026-12-08T00:00:00.000Z" },
    { ...base, id: "b1", slug: "b1", areaKey: "ciputra" },
    { ...base, id: "b2", slug: "b2", areaKey: "ciputra" },
  ]);

  assert.deepEqual(
    areas.map((entry) => entry.path),
    ["/areas/starlake"],
  );
  assert.equal(areas[0]?.lastModified, "2026-12-12T00:00:00.000Z");

  const sitemapSrc = fs.readFileSync(
    path.join(process.cwd(), "src/app/sitemap.ts"),
    "utf8",
  );
  const fetchMatches = sitemapSrc.match(/getPublishedSitemapProjects\(\)/g) ?? [];
  assert.equal(
    fetchMatches.length,
    1,
    `sitemap.ts must call getPublishedSitemapProjects() exactly once (found ${fetchMatches.length})`,
  );
  assert.ok(
    sitemapSrc.includes("collectIndexableAreas"),
    "sitemap.ts must gate area URLs via collectIndexableAreas",
  );
});
