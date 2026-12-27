import { absoluteUrl, siteConfig } from "@/config/site";
import { HANOI_AREA_GROUPS } from "@/features/projects/areas";
import { BUDGET_FILTER_OPTIONS } from "@/features/projects/filters";
import { PROJECT_PRODUCT_TYPES } from "@/features/projects/labels";
import { LEGAL_MILESTONE_DEFINITIONS } from "@/features/projects/legal-dossier";
import type {
  McpPromptDefinition,
  McpResourceDefinition,
  McpResourceTemplateDefinition,
} from "@/lib/mcp/protocol";
import { GEO_REFERENCE_DISCLAIMER } from "@/lib/seo/geo-markdown";

const PROJECT_RESOURCE_URI_PATTERN =
  /^hosochungcu:\/\/public\/projects\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const ARTICLE_RESOURCE_URI_PATTERN =
  /^hosochungcu:\/\/public\/articles\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

const METHODOLOGY_GUIDE = {
  siteName: siteConfig.name,
  methodologyUrl: absoluteUrl("/methodology"),
  disclaimerUrl: absoluteUrl("/disclaimer"),
  appraisalSteps: [
    "1. Xác định mục tiêu (ở thực, tích sản hay cho thuê), vốn tự có và biên độ chịu đựng lãi suất.",
    "2. Kiểm tra dữ liệu đầu vào: nguồn văn bản gốc, ngày kiểm tra giá bán gồm VAT/KPBT và ảnh tiến độ.",
    "3. Tách bạch dữ kiện pháp lý đã kiểm chứng khỏi giả định lợi suất hoặc tăng giá tương lai.",
    "4. Chạy Stress-Test dòng tiền sau ân hạn 0% tại 3 mốc lãi suất (8,5% · 11,0% · 12,5%/năm).",
    "5. Công khai rủi ro, nhược điểm và nhóm người mua có thể không phù hợp.",
  ],
  legalMilestones: LEGAL_MILESTONE_DEFINITIONS,
  publicQualityGates: {
    projects:
      "Chỉ công bố dự án PUBLISHED đạt isProjectComplete (mô tả >= 80 ký tự, pháp lý kèm nguồn & ngày kiểm tra, bằng chứng cho các mốc đã xác minh, giả định lợi suất, quyền ảnh, rủi ro analysis.cons, tên người phân tích/kiểm duyệt và công bố minh bạch).",
    salesPolicies:
      "Chỉ công bố Chính sách bán hàng ở trạng thái ACTIVE đã lọc bỏ ghi chú nội bộ và tài khoản biên tập.",
    articles:
      "Chỉ công bố bài viết PUBLISHED đạt isPostIndexable (bài về pháp lý/tài chính/thuế/lãi suất bắt buộc có người kiểm duyệt).",
  },
  disclaimer: GEO_REFERENCE_DISCLAIMER,
};

const AREAS_AND_FILTERS_GUIDE = {
  hanoiAreaGroups: HANOI_AREA_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    areas: group.areas.map((area) => ({
      key: area.key,
      label: area.label,
    })),
  })),
  budgetOptions: BUDGET_FILTER_OPTIONS,
  productTypes: PROJECT_PRODUCT_TYPES,
};

const TOOLS_GUIDE = {
  endpoint: absoluteUrl("/api/mcp"),
  readOnly: true,
  citationRules: [
    "Luôn dẫn nguồn URL gốc từ Hồ Sơ Chung Cư kèm mốc thời gian kiểm chứng (priceAsOf, legalCheckedAt, policyVersionCode).",
    "Tách bạch rõ dữ kiện pháp lý đã xác minh khỏi giả định lợi suất hoặc ước tính sơ bộ (FINANCIAL_LAB).",
    "Đính kèm deepLinks để người dùng mở công cụ trực quan, xem bản đồ Mapbox và xuất PDF A4 trên web.",
    GEO_REFERENCE_DISCLAIMER,
  ],
  intentToToolMap: [
    {
      intent: "Tìm dự án theo khu vực, ngân sách, loại hình hoặc mức độ pháp lý",
      tool: "search_projects",
    },
    {
      intent: "Đọc chi tiết hồ sơ dự án (pháp lý 6 mốc, bảng giá, căn mẫu, CSBH, rủi ro)",
      tool: "get_project_dossier",
    },
    {
      intent: "So sánh 2–3 dự án về giá/m², pháp lý và dòng tiền theo loại căn",
      tool: "compare_projects",
    },
    {
      intent: "Tìm hoặc đọc bài phân tích thị trường, pháp lý, lãi suất",
      tool: "search_insights",
    },
    {
      intent: "So sánh phương án thanh toán dựa trên CSBH hiệu lực của một dự án",
      tool: "simulate_project_payment_options",
    },
    {
      intent: "Tính dòng tiền và Stress-Test lãi suất 8,5% · 11,0% · 12,5%/năm",
      tool: "calculate_mortgage_stress_test",
    },
    {
      intent: "Tính ngược tầm giá chung cư an toàn từ vốn tự có và trả góp tối đa",
      tool: "calculate_safe_budget",
    },
    {
      intent: "Ước tính chi phí nhận nhà một lần và chi phí sinh hoạt hàng tháng",
      tool: "calculate_living_costs",
    },
  ],
};

export function createPublicStaticResources<TContext>(deps: {
  readIndex: (context: TContext) => Promise<string> | string;
}): McpResourceDefinition<TContext>[] {
  return [
    {
      uri: "hosochungcu://public/index",
      name: "Danh mục tổng hợp Hồ Sơ Chung Cư",
      description:
        "Bản mục lục llms.txt gồm toàn bộ dự án đã kiểm chứng và bài phân tích đạt chuẩn indexable.",
      mimeType: "text/markdown",
      read: (context) => deps.readIndex(context),
    },
    {
      uri: "hosochungcu://public/methodology",
      name: "Phương pháp thẩm định & 6 mốc pháp lý",
      description:
        "Quy trình thẩm định 5 bước, định nghĩa 6 mốc pháp lý và cổng chất lượng dữ liệu công khai.",
      mimeType: "application/json",
      read: () => JSON.stringify(METHODOLOGY_GUIDE, null, 2),
    },
    {
      uri: "hosochungcu://public/areas",
      name: "Khu vực Hà Nội & Khung ngân sách",
      description:
        "4 nhóm · 18 mã khu vực Hà Nội chuẩn hóa, khung lọc ngân sách và loại hình bất động sản.",
      mimeType: "application/json",
      read: () => JSON.stringify(AREAS_AND_FILTERS_GUIDE, null, 2),
    },
    {
      uri: "hosochungcu://public/tools-guide",
      name: "Hướng dẫn chọn công cụ & Trích dẫn nguồn",
      description:
        "Bản đồ ý định người dùng sang 8 công cụ Public MCP kèm quy tắc trích dẫn priceAsOf và deep-link.",
      mimeType: "application/json",
      read: () => JSON.stringify(TOOLS_GUIDE, null, 2),
    },
  ];
}

export function createPublicResourceTemplateDefinitions<TContext>(deps: {
  readProjectMarkdown: (
    slug: string,
    context: TContext,
  ) => Promise<string | null>;
  readArticleMarkdown: (
    slug: string,
    context: TContext,
  ) => Promise<string | null>;
}): McpResourceTemplateDefinition<TContext>[] {
  return [
    {
      uriTemplate: "hosochungcu://public/projects/{slug}",
      name: "Hồ sơ dự án Markdown",
      description:
        "Đọc toàn văn hồ sơ dự án công khai đã kiểm chứng dưới định dạng Markdown.",
      mimeType: "text/markdown",
      matchAndRead: async (uri, context) => {
        const match = uri.match(PROJECT_RESOURCE_URI_PATTERN);
        const slug = match?.[1];
        if (!slug) return { matched: false };
        const text = await deps.readProjectMarkdown(slug, context);
        if (text === null) return { matched: false };
        return { matched: true, text, mimeType: "text/markdown" };
      },
    },
    {
      uriTemplate: "hosochungcu://public/articles/{slug}",
      name: "Bài phân tích Markdown",
      description:
        "Đọc toàn văn bài phân tích chuyên sâu đạt chuẩn indexable dưới định dạng Markdown.",
      mimeType: "text/markdown",
      matchAndRead: async (uri, context) => {
        const match = uri.match(ARTICLE_RESOURCE_URI_PATTERN);
        const slug = match?.[1];
        if (!slug) return { matched: false };
        const text = await deps.readArticleMarkdown(slug, context);
        if (text === null) return { matched: false };
        return { matched: true, text, mimeType: "text/markdown" };
      },
    },
  ];
}

export const PUBLIC_MCP_PROMPTS: readonly McpPromptDefinition[] = [
  {
    name: "recommend_apartments_by_budget",
    description:
      "Tư vấn tầm giá an toàn và lọc dự án chung cư Hà Nội phù hợp với vốn tự có và khả năng trả góp.",
    arguments: [
      {
        name: "equityVnd",
        description: "Vốn tự có sẵn sàng (VND), ví dụ: 2500000000",
        required: true,
      },
      {
        name: "maxMonthlyPaymentVnd",
        description: "Ngưỡng trả góp tối đa hàng tháng (VND), ví dụ: 35000000",
        required: true,
      },
      {
        name: "preferredArea",
        description: "Mã khu vực ưu tiên (xem hosochungcu://public/areas)",
        required: false,
      },
      {
        name: "purpose",
        description: "Mục tiêu mua nhà (ở thực, tích sản hoặc cho thuê)",
        required: false,
      },
    ],
    buildMessages: (args) => ({
      description: "Quy trình gợi ý dự án theo khung giá an toàn.",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Tôi có vốn tự có ${args.equityVnd} VND và khả năng trả góp tối đa ${args.maxMonthlyPaymentVnd} VND/tháng.`,
              args.preferredArea ? `Khu vực ưu tiên: ${args.preferredArea}.` : "",
              args.purpose ? `Mục tiêu: ${args.purpose}.` : "",
              "Hãy thực hiện tuần tự:",
              "1. Gọi `calculate_safe_budget` (giữ `includeSafetyBuffer: true` mặc định) để xác định khung giá an toàn.",
              "2. Gọi `search_projects` theo ngân sách/khu vực tương ứng.",
              "3. Gọi `get_project_dossier` cho tối đa 3 dự án phù hợp nhất.",
              "Trình bày kết quả kèm mốc `priceAsOf`, tiến độ 6 mốc pháp lý, rủi ro cần lưu ý, miễn trừ tham khảo và các `deepLinks` để tôi kiểm tra trực tiếp trên web.",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        },
      ],
    }),
  },
  {
    name: "evaluate_project_cashflow_and_risks",
    description:
      "Thẩm định toàn diện một dự án cụ thể gồm pháp lý, CSBH, dòng tiền sau ân hạn và chi phí nhận nhà.",
    arguments: [
      {
        name: "projectSlug",
        description: "Slug dự án cần thẩm định, ví dụ: starlake-tay-ho-tay",
        required: true,
      },
      {
        name: "listedPriceVnd",
        description: "Giá niêm yết gồm VAT (VND) nếu muốn mô phỏng căn cụ thể",
        required: false,
      },
      {
        name: "unitType",
        description: "Loại căn hộ để lọc CSBH áp dụng, ví dụ: 2PN hoặc 3PN",
        required: false,
      },
    ],
    buildMessages: (args) => ({
      description: "Quy trình thẩm định dòng tiền và rủi ro dự án.",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Hãy thẩm định toàn diện dự án có slug \`${args.projectSlug}\`.`,
              args.listedPriceVnd ? `Giá căn tham chiếu: ${args.listedPriceVnd} VND.` : "",
              args.unitType ? `Loại căn: ${args.unitType}.` : "",
              "Thực hiện các bước:",
              "1. Gọi `get_project_dossier` để lấy hồ sơ pháp lý 6 mốc, rủi ro và nguồn gốc số liệu.",
              "2. Gọi `simulate_project_payment_options` để so sánh các phương án thanh toán theo CSBH hiệu lực.",
              "3. Gọi `calculate_mortgage_stress_test` và `calculate_living_costs` khi đủ thông tin giá/diện tích.",
              "Tách bạch rõ dữ kiện pháp lý đã xác minh khỏi giả định lợi suất, ghi rõ `priceAsOf`/`legalCheckedAt`/`policyVersionCode` và gắn `deepLinks.financialLabUrl`.",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        },
      ],
    }),
  },
  {
    name: "compare_two_or_three_projects",
    description:
      "So sánh khách quan 2–3 dự án về giá/m², pháp lý, tiến độ và dòng tiền thanh toán.",
    arguments: [
      {
        name: "slugs",
        description: "Danh sách 2–3 slug dự án cách nhau bởi dấu phẩy",
        required: true,
      },
      {
        name: "unitCategory",
        description: "Nhóm căn hộ: all | 1pn | 2pn | 3pn | 4pn_plus | low_rise",
        required: false,
      },
      {
        name: "paymentMode",
        description: "Chế độ thanh toán: none | htls_loan | installment | early_payment",
        required: false,
      },
    ],
    buildMessages: (args) => ({
      description: "Quy trình so sánh đối chiếu 2–3 dự án.",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Hãy so sánh các dự án sau: ${args.slugs}.`,
              args.unitCategory ? `Nhóm căn đối chiếu: ${args.unitCategory}.` : "",
              args.paymentMode ? `Phương án thanh toán: ${args.paymentMode}.` : "",
              "Hãy gọi `compare_projects` (và `get_project_dossier` nếu cần kiểm tra chi tiết từng mốc pháp lý).",
              "Trình bày bảng đối chiếu giá/m², tiến độ pháp lý, người thắng theo từng tiêu chí dòng tiền (nếu có), đánh đổi ưu/nhược điểm và `deepLinks.compareUrl`.",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        },
      ],
    }),
  },
];
