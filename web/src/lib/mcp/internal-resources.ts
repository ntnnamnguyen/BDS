import { ARTICLE_CATEGORIES } from "@/features/insights/schemas";
import {
  MEDIA_AI_STATUSES,
  MEDIA_ASSET_KIND_LABELS,
  MEDIA_ASSET_KINDS,
  MEDIA_ENTITY_TYPES,
} from "@/features/media/schemas";
import { POI_CATEGORIES } from "@/features/pois/schemas";
import { POI_OPERATIONAL_STATUSES } from "@/features/pois/visuals";
import { HANOI_AREA_GROUPS, HANOI_AREA_KEYS } from "@/features/projects/areas";
import { MCP_SINGLETON_BLOCK_TYPES } from "@/features/projects/block-constraints";
import {
  FACILITY_CATEGORY_PRESETS,
  FACILITY_ICON_OPTIONS,
} from "@/features/projects/facilities";
import {
  MAX_PROJECT_FAQ_ITEMS,
  PROJECT_FAQ_ANSWER_MAX_CHARS,
  PROJECT_FAQ_ANSWER_MIN_CHARS,
  PROJECT_FAQ_QUESTION_MAX_CHARS,
  PROJECT_FAQ_QUESTION_MIN_CHARS,
} from "@/features/projects/faq";
import { GALLERY_CATEGORY_PRESETS } from "@/features/projects/field-log";
import { LEGAL_MILESTONE_DEFINITIONS } from "@/features/projects/legal-dossier";
import { PROJECT_LIFESTYLE_TAG_GROUPS } from "@/features/projects/tags";
import { MCP_CREATABLE_BLOCK_TYPES } from "@/lib/mcp/internal-tool-schemas";
import type {
  McpPromptDefinition,
  McpResourceDefinition,
  McpResourceTemplateDefinition,
} from "@/lib/mcp/protocol";
import { MAX_LLMS_FULL_ARTICLE_CHARS } from "@/lib/seo/geo-markdown";

const PROJECT_BLOCKS_SPEC = {
  creatableTypes: MCP_CREATABLE_BLOCK_TYPES,
  singletonTypes: MCP_SINGLETON_BLOCK_TYPES,
  repeatableTypes: ["IMAGE_GALLERY"] as const,
  singletonNotice:
    "8 block trong singletonTypes chỉ xuất hiện tối đa 1 lần/dự án (LOCATION và legacy LOCATION_MAP cùng một nhóm); chỉ IMAGE_GALLERY được lặp lại. Gửi trùng singleton block sẽ bị từ chối với mã MCP_DUPLICATE_SINGLETON_BLOCK.",
  facilityCategoryPresets: FACILITY_CATEGORY_PRESETS,
  facilityIconOptions: FACILITY_ICON_OPTIONS,
  galleryCategoryPresets: GALLERY_CATEGORY_PRESETS,
  poiCategoryPresets: POI_CATEGORIES,
  legacyDisallowedNotice:
    "Các block legacy cũ không được tạo mới hoặc sửa qua Internal MCP. Chỉ sử dụng đúng 9 loại block trong creatableTypes.",
  blockSchemas: {
    PROJECT_OVERVIEW: {
      heading: "string",
      tagline: "string?",
      leadParagraph: "string",
      content: "string",
      image: "string? (R2 /api/media/... or https:// raster image, no SVG)",
      imageFit: "'cover' | 'contain'?",
      imageAlt: "string?",
      keyFacts: "[{ label, value, note? }]",
      highlights: "string[]",
    },
    LOCATION: {
      tagline: "string",
      heading: "string",
      description: "string",
      mapConfig:
        "{ lat, lng, zoom (0-24), style: 'minimal-light'|'luxury-dark'|'satellite' (ưu tiên 'minimal-light' hoặc 'luxury-dark' để đồng bộ bản đồ đường phố Light/Dark; tránh mặc định 'satellite'), address }",
      poiGroups:
        "[{ groupName (ưu tiên poiCategoryPresets / POI_CATEGORIES; chỉ nhập tự do khi thật sự khác biệt), items: [{ poiId?, name, value, unit: 'min'|'km'|'m', coordinates: { lat, lng }, highlight?, category? (ưu tiên poiCategoryPresets / POI_CATEGORIES), status? }] }]",
      highlights: "[{ title, content }]",
    },
    IMAGE_GALLERY: {
      heading: "string?",
      subHeading: "string?",
      layout: "'grid' | 'carousel' | 'masonry' | 'fullscreen-slider'",
      aspectRatio: "'square' | 'video' | 'portrait'",
      images:
        "[{ id, url (no SVG), alt, caption?, category? (ưu tiên galleryCategoryPresets), sourceType?: 'actual'|'render', capturedAt? }]",
    },
    PRICING_TABLE: {
      heading: "string",
      subHeading: "string",
      vatNote: "string?",
      optimizationGuide: "string[]?",
      priceList: "[{ unitType, minPrice (VND), maxPrice?, areaRange?, pricePerSqmRange?, optimizationNote?, status: 'available'|'booking'|'sold-out' }]",
    },
    FACILITIES_GRID: {
      heading: "string",
      subHeading: "string",
      layout: "'grid' | 'scroll' | 'feature'",
      items:
        "[{ id, title, description, image? (no SVG), iconName? (ưu tiên facilityIconOptions[].value), category? (ưu tiên facilityCategoryPresets) }]",
    },
    FLOOR_PLAN: {
      tagline: "string?",
      heading: "string",
      description: "string",
      masterPlanImage: "{ src, alt, caption? }?",
      zones:
        "[{ id, name, zoneType?, summary?, masterPlanImage?, towers: [{ id, name, shortCode?, floors?, unitsPerFloor?, elevators?, handoverStandard?, floorPlates?, plans: [{ id, title, unitCode?, unitType?, floorRange?, view?, images, areaNet, areaGross, bedroom, bathroom, direction, highlights, estimatedPrice?, pricePerSqm?, estimatedRentMonthly?, isFeatured? (hỗ trợ đánh dấu nhiều căn, hiển thị dạng dải cuộn ngang), featuredLabel?, featuredReason? }] }] }]",
      tabs: "[] (legacy compat, leave [] for new blocks)",
    },
    TIMELINE_PROGRESS: {
      heading: "string",
      subHeading: "string",
      currentStatus: "string",
      usageNotice:
        "Chỉ dùng cho tiến độ xây dựng & khảo sát thực địa — không nhét lịch % thanh toán (quản lý % đóng tiền tại SALES_POLICY / ProjectSalesPolicy).",
      steps:
        "[{ id, date, title, description?, status: 'completed'|'ongoing'|'upcoming', kind?: 'field_log'|'milestone', images?: [{ src (no SVG), alt?, caption?, capturedAt? }] (tối đa 8 ảnh/mốc), image? (legacy) }]",
    },
    FINANCIAL_LAB: {
      tagline: "string?",
      heading: "string",
      description: "string",
      defaultPropertyPrice: "number (VND)",
      defaultMonthlyRent: "number (VND)",
      paymentOptions: "{ earlyDiscountPercent, gracePeriodMonths, maxLtvPercent, promoInterestRate, floatingInterestRate, loanTermYears, installmentMilestones? }",
      riskNotes: "string[]?",
    },
    SALES_POLICY: {
      heading: "string",
      subHeading: "string",
      image: "string? (no SVG)",
      imageFit: "'cover' | 'contain'?",
      policies: "[{ title, description, iconName }]",
      policyFileUrl: "string? (PDF URL)",
    },
  },
};

const PROJECT_COMPLETENESS_SPEC = {
  requiredFieldsForPublish: [
    "name (>= 2 chars)",
    "slug (^[a-z0-9]+(?:-[a-z0-9]+)*$)",
    "description (>= 80 chars)",
    "location",
    "priceRange",
    "priceAsOf (ISO datetime)",
    "legalStatus",
    "legalSourceUrl (http/https)",
    "legalCheckedAt (ISO datetime)",
    "legalDossier (mọi mốc status='VERIFIED' bắt buộc có documentNumber hoặc sourceUrl hợp lệ)",
    "yieldAssumptions (>= 20 chars)",
    "thumbnailUrl (http/https hoặc /api/media/..., không SVG)",
    "imageRightsConfirmed === true",
    "analysis.cons (>= 1 dòng rủi ro không rỗng)",
    "analystName",
    "reviewerName",
    "commercialDisclosure (>= 20 chars)",
    "publishedAt & updatedAt (hệ thống quản lý khi ADMIN xuất bản)",
  ],
  legalMilestones: LEGAL_MILESTONE_DEFINITIONS,
  hanoiAreaGroups: HANOI_AREA_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    areas: group.areas.map((area) => ({
      key: area.key,
      label: area.label,
      shortLabel: area.shortLabel,
    })),
  })),
  lifestyleTagGroups: PROJECT_LIFESTYLE_TAG_GROUPS,
  analysisFaqSpec: {
    field: "analysis.faq",
    requiredForPublish: false,
    maxItems: MAX_PROJECT_FAQ_ITEMS,
    questionChars: {
      min: PROJECT_FAQ_QUESTION_MIN_CHARS,
      max: PROJECT_FAQ_QUESTION_MAX_CHARS,
    },
    answerChars: {
      min: PROJECT_FAQ_ANSWER_MIN_CHARS,
      max: PROJECT_FAQ_ANSWER_MAX_CHARS,
    },
    editorialGuidance:
      "Tùy chọn (khuyến nghị). Ưu tiên câu hỏi thực chiến vùng Xanh: pháp lý 6 mốc, phí vận hành ẩn, dòng tiền sau ân hạn, tiến độ thực tế và rủi ro thanh khoản.",
    overwriteWarning:
      "update_project_draft ghi đè toàn bộ object metadata.analysis; AI Agent bắt buộc giữ nguyên analysis.faq hiện có khi chỉ cập nhật pros/cons/notSuitableFor.",
  },
};

const SALES_POLICY_SPEC = {
  statuses: ["DRAFT", "ACTIVE", "ARCHIVED"],
  mcpAccessRule:
    "Internal MCP chỉ tạo/nhân bản/cập nhật phiên bản DRAFT (không kích hoạt hay lưu trữ). Dự án gốc đang ARCHIVED sẽ bị từ chối.",
  criticalMathRule:
    "Tổng buyerPercent + bankPercent của các đợt trong installments[] phải bằng đúng 100% (KHÔNG cộng 2% KPBT vào tổng 100%; KPBT đánh dấu bằng includeKpbt: true).",
  schemeCategories: ["EARLY_PAYMENT", "INSTALLMENT", "HTLS_LOAN", "CUSTOM"],
  discountKinds: ["PERCENT", "FIXED_VND"],
  discountBases: ["BEFORE_VAT", "WITH_VAT", "AFTER_PREV_DISCOUNT"],
  kpbtBases: ["BEFORE_VAT_LIST", "BEFORE_VAT_AFTER_DISCOUNT"],
  timingKinds: ["FIXED_DATE", "QUARTER", "DAYS_AFTER_PREV", "MILESTONE_EVENT"],
  exampleScheme: {
    code: "htls_24m",
    name: "Vay HTLS 0% trong 24 tháng",
    category: "HTLS_LOAN",
    applicableUnitTypes: ["2PN", "2PN+", "3PN"],
    depositAmount: 200_000_000,
    deductDepositFromFirstInstallment: true,
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: [
      {
        order: 1,
        label: "Ưu đãi ký sớm",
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
        isContractSigningMilestone: true,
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
        isHandoverMilestone: true,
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
    notes: [],
  },
};

const ARTICLE_GUIDELINES_SPEC = {
  allowedCategories: ARTICLE_CATEGORIES,
  highRiskReviewerRule:
    "Mọi bài thuộc nhóm Pháp lý, Tài chính, Thuế, Lãi suất bắt buộc có reviewer trước khi ADMIN duyệt xuất bản.",
  requiredForEditorialGate: [
    "title (khuyến nghị 42-68 ký tự)",
    "excerpt (<= 600 ký tự, khuyến nghị 130-160)",
    "summary (>= 40 ký tự, TL;DR 30 giây)",
    "methodology (>= 20 ký tự)",
    "author + authorUrl",
    "reviewer (bắt buộc cho nội dung rủi ro cao)",
    "sources[] (>= 1 nguồn có url http/https)",
  ],
  markdownHardRules: [
    "Cấm dùng '# H1' trong nội dung (bắt đầu từ '## H2').",
    "Dùng bảng Markdown GFM chuẩn (:--- trái, :---: giữa, ---: phải) thay thế thẻ DataTable.",
    "Cấm nhúng ảnh SVG hoặc data:image/svg+xml.",
    "Cấm khối ```mermaid và cấm sơ đồ ASCII box-drawing (┌─, └─, ├──, └──, │ ).",
    "<ChartEngine> bắt buộc data='[...]' là JSON hợp lệ, yKey là số thuần, loại pie tối đa 5 lát.",
  ],
  geoBudgetChars: {
    recommendedLeadBudget: 10_000,
    llmsFullHardCap: MAX_LLMS_FULL_ARTICLE_CHARS,
  },
  internalLinks: [
    "/projects/<slug>",
    "/projects/<slug>?tab=financial-lab",
    "/analysis",
    "/analysis?mode=reverse",
    "/projects/compare",
    "/methodology",
  ],
};

const POI_CATEGORIES_SPEC = {
  categories: POI_CATEGORIES,
  operationalStatuses: POI_OPERATIONAL_STATUSES,
  note: "Kho POI là danh mục tham chiếu dùng chung; upsert_poi_landmark ghi kèm kiểm tra tọa độ và audit log.",
};

const MEDIA_DAM_TAXONOMY_SPEC = {
  assetKinds: MEDIA_ASSET_KINDS.map((key) => ({
    key,
    label: MEDIA_ASSET_KIND_LABELS[key],
  })),
  entityTypes: MEDIA_ENTITY_TYPES,
  hanoiAreaKeys: HANOI_AREA_KEYS,
  aiStatuses: MEDIA_AI_STATUSES,
  aiWritableStatuses: ["PENDING", "ANALYZED", "SKIPPED"],
  publicBucketDisclosure:
    "Mọi tệp dưới prefix ho-so-chung-cu/* được phục vụ công khai (public, max-age=31536000, immutable). Chỉ gắn LEGAL_DOC/SALES_DOC cho tài liệu dự kiến công bố cho người mua — tuyệt đối không tải tài liệu nội bộ mật.",
  triageWorkflow: [
    "1. Gọi list_media_assets (aiStatus='PENDING', limit=10) theo phạm vi hoặc unscoped=true.",
    "2. Gọi inspect_media_asset(mediaId) để đọc metadata và ảnh preview WebP (tối đa 768 KB).",
    "3. Gọi update_media_metadata để gán assetKind, title, altText, caption, aiSummary, aiTags, aiStatus='ANALYZED' (không được set VERIFIED) và addScopes/removeScopes nếu cần.",
  ],
  rateLimitRules: {
    limiter: "INTERNAL_MCP_LIMITER (60 req / 60s)",
    batchSize: "Chỉ xử lý 5–10 ảnh mỗi lô; không gọi song song quá 10 inspect_media_asset.",
    onRateLimited:
      "Nếu gặp HTTP 429 hoặc MCP_RATE_LIMITED (-32029), dừng ngay lô hiện tại, báo cáo các ảnh đã xử lý xong và chờ đủ Retry-After (60s) trước khi tiếp tục.",
  },
  uploadEndpoint: {
    method: "POST",
    path: "/api/mcp/internal/media/upload",
    auth: "Authorization: Bearer <MCP_INTERNAL_TOKEN | hscc_at_*>; khuyến nghị gửi kèm header X-MCP-Client-Name để định danh audit_logs.",
    contentType: "multipart/form-data",
    maxContentLengthBytes: 17_301_504,
    fields: {
      file: "Bắt buộc. Tối đa 15 MB. Chỉ chấp nhận JPEG, PNG, WEBP, AVIF, GIF, PDF (tuyệt đối cấm SVG).",
      preview:
        "Tùy chọn. Ảnh preview WebP/JPEG/PNG/AVIF tối đa 512 KB (cấm SVG) dùng cho inspect_media_asset.",
      assetKind:
        "Tùy chọn. 1 trong 8 loại: RENDER, ACTUAL_PHOTO, FLOOR_PLAN, FACILITY, CHART_MAP, LEGAL_DOC, SALES_DOC, EDITORIAL.",
      scopes:
        "Tùy chọn. Chuỗi JSON mảng [{ entityType: 'PROJECT'|'ARTICLE'|'AREA', entityId: string }].",
      folder: "Tùy chọn. Tên thư mục logic tương thích ngược.",
      title: "Tùy chọn. Tiêu đề tài sản.",
      altText: "Tùy chọn. Văn bản thay thế chuẩn SEO tiếng Việt.",
      caption: "Tùy chọn. Chú thích hiển thị.",
      capturedAt: "Tùy chọn. Thời điểm chụp/phát hành.",
      sourceCredit: "Tùy chọn. Nguồn ảnh/tài liệu.",
    },
    aiStatusRule:
      "Upload qua MCP chạy với allowAutoVerify: false: ảnh mới có đủ title + altText chỉ được gán tối đa aiStatus='ANALYZED' (không bao giờ tự 'VERIFIED'). PDF gán 'SKIPPED', ảnh thiếu title/altText gán 'PENDING'.",
    deduplication:
      "Tự động băm SHA-256 ở server: nếu trùng file ACTIVE có cùng MIME type sẽ trả HTTP 200 với deduplicated=true và tự gộp scopes mới (không tạo bản sao R2).",
    localCliHelper:
      "web/scripts/mcp-upload-media.mjs (tự nén WebP 2400px/3600px + tạo preview 768px ở local, hỗ trợ --file đơn lẻ và --manifest hàng loạt, tự retry HTTP 429 theo Retry-After).",
    rateLimit:
      "Dùng chung INTERNAL_MCP_LIMITER (60 req / 60s) với /api/mcp/internal.",
  },
};

export const INTERNAL_MCP_STATIC_RESOURCES: readonly McpResourceDefinition<unknown>[] =
  [
    {
      uri: "hosochungcu://specs/project-blocks",
      name: "Project Blocks Specification",
      description:
        "9 block hợp lệ của hồ sơ dự án và schema JSON mẫu cho từng block.",
      mimeType: "application/json",
      read: () => JSON.stringify(PROJECT_BLOCKS_SPEC, null, 2),
    },
    {
      uri: "hosochungcu://specs/project-completeness",
      name: "Project Completeness & Taxonomy",
      description:
        "Tiêu chí hoàn thiện hồ sơ dự án, 6 mốc pháp lý gốc, 18 areaKey Hà Nội và 16 tag lối sống.",
      mimeType: "application/json",
      read: () => JSON.stringify(PROJECT_COMPLETENESS_SPEC, null, 2),
    },
    {
      uri: "hosochungcu://specs/sales-policy-schema",
      name: "Sales Policy Schema & Math Rules",
      description:
        "Cấu trúc ProjectSalesPolicy, quy tắc tổng 100% đợt thanh toán (không cộng 2% KPBT) và mẫu chuẩn.",
      mimeType: "application/json",
      read: () => JSON.stringify(SALES_POLICY_SPEC, null, 2),
    },
    {
      uri: "hosochungcu://specs/article-editorial-guidelines",
      name: "Article Editorial Guidelines",
      description:
        "Hợp đồng metadata, cổng kiểm duyệt và quy chuẩn Markdown/ChartEngine theo CONTENT_GUIDELINES.md.",
      mimeType: "application/json",
      read: () => JSON.stringify(ARTICLE_GUIDELINES_SPEC, null, 2),
    },
    {
      uri: "hosochungcu://specs/poi-categories",
      name: "POI Categories & Statuses",
      description: "Danh sách nhóm tiện ích và trạng thái vận hành POI Hà Nội.",
      mimeType: "application/json",
      read: () => JSON.stringify(POI_CATEGORIES_SPEC, null, 2),
    },
    {
      uri: "hosochungcu://specs/media-dam-taxonomy",
      name: "Media DAM Taxonomy & Triage Guide",
      description:
        "8 loại tài sản media, 3 phạm vi MediaLink (PROJECT/ARTICLE/AREA), quy trình AI vision triage và quy tắc rate limit.",
      mimeType: "application/json",
      read: () => JSON.stringify(MEDIA_DAM_TAXONOMY_SPEC, null, 2),
    },
  ];

export function createInternalResourceTemplateDefinitions<TContext>(handlers: {
  readProject: (id: string, context: TContext) => Promise<string | null>;
  readArticle: (id: string, context: TContext) => Promise<string | null>;
}): readonly McpResourceTemplateDefinition<TContext>[] {
  return [
    {
      uriTemplate: "hosochungcu://projects/{id}",
      name: "Project Dossier Resource",
      description: "Đọc hồ sơ dự án, danh sách thiếu sót và CSBH theo projectId.",
      mimeType: "application/json",
      matchAndRead: async (uri, context) => {
        const match = /^hosochungcu:\/\/projects\/([^/]+)$/.exec(uri);
        if (!match?.[1]) return { matched: false };
        const text = await handlers.readProject(
          decodeURIComponent(match[1]),
          context,
        );
        if (text === null) return { matched: false };
        return {
          matched: true,
          mimeType: "application/json",
          text,
        };
      },
    },
    {
      uriTemplate: "hosochungcu://articles/{id}",
      name: "Article Draft Resource",
      description: "Đọc toàn văn bài viết, cổng kiểm duyệt và kết quả lint theo articleId.",
      mimeType: "application/json",
      matchAndRead: async (uri, context) => {
        const match = /^hosochungcu:\/\/articles\/([^/]+)$/.exec(uri);
        if (!match?.[1]) return { matched: false };
        const text = await handlers.readArticle(
          decodeURIComponent(match[1]),
          context,
        );
        if (text === null) return { matched: false };
        return {
          matched: true,
          mimeType: "application/json",
          text,
        };
      },
    },
  ];
}

export const INTERNAL_MCP_PROMPTS: readonly McpPromptDefinition[] = [
  {
    name: "draft_project_dossier_from_brief",
    description:
      "Quy trình chuyển tài liệu thô của chủ đầu tư thành hồ sơ dự án DRAFT đạt chuẩn kiểm duyệt.",
    arguments: [
      {
        name: "projectName",
        description: "Tên dự án chung cư cần tạo hoặc cập nhật nháp.",
        required: true,
      },
      {
        name: "rawBrief",
        description: "Thông tin thô (vị trí, pháp lý, giá, mặt bằng, tiện ích).",
        required: true,
      },
    ],
    buildMessages: (args) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Hãy lập bản nháp hồ sơ dự án "${args.projectName}" (DRAFT-only, không tự xuất bản).`,
              "Các bước bắt buộc:",
              "1. Đọc resource hosochungcu://specs/project-completeness và hosochungcu://specs/project-blocks.",
              "2. Gọi list_media_assets (lọc theo entityType='PROJECT', entityId nếu có và assetKind như RENDER/FLOOR_PLAN/FACILITY/LEGAL_DOC) cùng list_pois để tái sử dụng URL ảnh R2 và POI có sẵn (không đoán URL, không dùng SVG).",
              "3. Gọi create_project_draft (hoặc get_project_dossier nếu đã tồn tại), sau đó update_project_draft với expectedProjectVersion & expectedPageVersion. Không gửi trùng singleton block (singletonTypes); ưu tiên dùng bộ giá trị chuẩn facilityCategoryPresets, facilityIconOptions và poiCategoryPresets.",
              "4. Gọi check_project_completeness và báo cáo rõ các trường/bằng chứng pháp lý còn thiếu để con người kiểm duyệt.",
              "",
              "Tài liệu thô:",
              args.rawBrief ?? "",
            ].join("\n"),
          },
        },
      ],
    }),
  },
  {
    name: "parse_sales_policy_to_draft",
    description:
      "Quy trình bóc tách chính sách bán hàng thành ProjectSalesPolicy DRAFT và kiểm tra toán học.",
    arguments: [
      {
        name: "projectId",
        description: "Mã dự án trong D1.",
        required: true,
      },
      {
        name: "versionCode",
        description: "Mã phiên bản CSBH (ví dụ v2026.12).",
        required: true,
      },
      {
        name: "rawPolicyText",
        description: "Nội dung văn bản/bảng chiết khấu & tiến độ thanh toán từ CĐT.",
        required: true,
      },
      {
        name: "samplePriceVnd",
        description: "Giá căn mẫu gồm VAT (VND) để chạy kiểm chứng toán học.",
        required: false,
      },
    ],
    buildMessages: (args) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Hãy bóc tách CSBH phiên bản "${args.versionCode}" cho projectId="${args.projectId}" thành bản DRAFT.`,
              "Các bước bắt buộc:",
              "1. Đọc resource hosochungcu://specs/sales-policy-schema.",
              "2. Đảm bảo tổng buyerPercent + bankPercent của mọi phương án bằng đúng 100% (KHÔNG cộng 2% KPBT vào tổng 100%).",
              `3. Gọi validate_sales_policy_math với listedPriceWithVat=${args.samplePriceVnd || "6500000000"} để kiểm chứng chiết khấu, KPBT, vốn tự có, trả góp và PV cost.`,
              "4. Khi không còn cảnh báo lệch %, gọi create_sales_policy_draft và gửi lại adminEditUrl để người quản trị kiểm duyệt kích hoạt.",
              "",
              "Văn bản chính sách thô:",
              args.rawPolicyText ?? "",
            ].join("\n"),
          },
        },
      ],
    }),
  },
  {
    name: "draft_expert_insight_article",
    description:
      "Quy trình soạn nháp bài phân tích chuyên sâu đúng chuẩn CONTENT_GUIDELINES.md.",
    arguments: [
      {
        name: "topic",
        description: "Chủ đề bài viết.",
        required: true,
      },
      {
        name: "category",
        description: "1 trong 6 chuyên mục chuẩn (Thị trường, Đầu tư, Quy hoạch, Pháp lý, Phong thủy, Phong cách sống).",
        required: true,
      },
      {
        name: "sourceNotes",
        description: "Nguồn tham khảo và ghi chú dữ liệu thực tế.",
        required: false,
      },
    ],
    buildMessages: (args) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Hãy soạn nháp bài phân tích về chủ đề "${args.topic}" (chuyên mục: ${args.category}).`,
              "Các bước bắt buộc:",
              "1. Đọc resource hosochungcu://specs/article-editorial-guidelines.",
              "2. Viết Markdown GFM bắt đầu từ '## H2' (không dùng '# H1', không dùng thẻ DataTable, không SVG, không Mermaid/ASCII).",
              "3. Gọi list_media_assets theo phạm vi ARTICLE/AREA/PROJECT và assetKind (EDITORIAL, CHART_MAP, ACTUAL_PHOTO) để chọn ảnh minh họa phù hợp; đặt luận điểm và bảng số liệu cốt lõi trong 10.000 ký tự đầu tiên, kèm mốc thời điểm khảo sát và 1–3 liên kết nội bộ.",
              "4. Gọi check_article_editorial_gate trước, sau đó gọi upsert_article_draft (DRAFT-only) và trả kèm adminEditUrl + danh sách thiếu sót cần reviewer.",
              ...(args.sourceNotes ? ["", "Nguồn tham khảo / ghi chú:", args.sourceNotes] : []),
            ].join("\n"),
          },
        },
      ],
    }),
  },
  {
    name: "triage_and_tag_media_batch",
    description:
      "Quy trình phân loại và gắn nhãn metadata theo lô 5–10 ảnh qua inspect_media_asset (tuân thủ giới hạn 60 req/60s).",
    arguments: [
      {
        name: "entityType",
        description: "Phạm vi cần lọc (PROJECT, ARTICLE, AREA) nếu có.",
        required: false,
      },
      {
        name: "entityId",
        description: "Mã dự án, bài viết hoặc HanoiAreaKey tương ứng.",
        required: false,
      },
      {
        name: "contextNote",
        description: "Ghi chú bối cảnh giúp nhận diện ảnh chính xác hơn.",
        required: false,
      },
    ],
    buildMessages: (args) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              "Hãy thực hiện phân loại và gắn nhãn metadata cho một lô ảnh đang chờ xử lý (aiStatus='PENDING').",
              "Các bước & giới hạn rate-limit bắt buộc (INTERNAL_MCP_LIMITER: 60 req / 60s):",
              "1. Đọc resource hosochungcu://specs/media-dam-taxonomy.",
              `2. Gọi list_media_assets với aiStatus='PENDING', limit=10${args.entityType ? `, entityType='${args.entityType}'` : ""}${args.entityId ? `, entityId='${args.entityId}'` : ", unscoped=true (nếu muốn xử lý ảnh Inbox)"}.`,
              "3. Mỗi lượt CHỈ lấy và xử lý 5–10 ảnh. Không gọi song song quá 10 inspect_media_asset cùng lúc; hoàn tất inspect_media_asset → update_media_metadata hết lô hiện tại rồi mới sang lô tiếp theo.",
              "4. Với mỗi ảnh: phân loại đúng assetKind, viết title, altText, caption chuẩn tiếng Việt SEO, aiSummary, aiTags, và đặt aiStatus='ANALYZED' (KHÔNG được set VERIFIED; tệp PDF/không cần phân tích đặt aiStatus='SKIPPED').",
              "5. Nếu gặp HTTP 429 hoặc MCP_RATE_LIMITED (-32029): DỪNG NGAY lô hiện tại, liệt kê các mediaId đã gắn nhãn thành công và chờ đủ Retry-After (60 giây) trước khi gọi lại.",
              ...(args.contextNote ? ["", "Ghi chú bối cảnh:", args.contextNote] : []),
            ].join("\n"),
          },
        },
      ],
    }),
  },
];
