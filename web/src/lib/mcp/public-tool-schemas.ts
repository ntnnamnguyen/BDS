import { z } from "zod";

import { ARTICLE_CATEGORIES } from "@/features/insights/schemas";
import { HANOI_AREA_KEYS } from "@/features/projects/areas";
import { COMPARE_UNIT_CATEGORY_ORDER } from "@/features/projects/compare-unit-buckets";
import { PROJECT_PRODUCT_TYPES } from "@/features/projects/labels";
import { projectBudgetBucketSchema } from "@/features/projects/schemas";
import type { McpToolAnnotations } from "@/lib/mcp/protocol";

export const PUBLIC_READONLY_ANNOTATIONS: McpToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

export const PUBLIC_COMPARE_UNIT_CATEGORIES = [
  "all",
  ...COMPARE_UNIT_CATEGORY_ORDER,
] as const;

export const PUBLIC_COMPARE_PAYMENT_MODES = [
  "none",
  "htls_loan",
  "installment",
  "early_payment",
] as const;

export const PUBLIC_SLUG_SCHEMA = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const searchProjectsInputSchema = z.object({
  search: z.string().trim().max(100).optional(),
  area: z.enum(HANOI_AREA_KEYS).optional(),
  productType: z.enum(PROJECT_PRODUCT_TYPES).optional(),
  budget: projectBudgetBucketSchema.optional(),
  minLegalMilestones: z.number().int().min(1).max(6).optional(),
  tag: z.string().trim().max(60).optional(),
  limit: z.number().int().min(1).max(12).default(8),
});

export const getProjectDossierInputSchema = z.object({
  slug: PUBLIC_SLUG_SCHEMA,
  format: z.enum(["structured", "markdown"]).default("structured"),
});

export const compareProjectsInputSchema = z.object({
  slugs: z.array(PUBLIC_SLUG_SCHEMA).min(2).max(3),
  unitCategory: z.enum(PUBLIC_COMPARE_UNIT_CATEGORIES).default("all"),
  paymentMode: z.enum(PUBLIC_COMPARE_PAYMENT_MODES).default("none"),
});

export const searchInsightsInputSchema = z.object({
  slug: PUBLIC_SLUG_SCHEMA.optional(),
  category: z.enum(ARTICLE_CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  limit: z.number().int().min(1).max(12).default(8),
});

export const simulateProjectPaymentOptionsInputSchema = z.object({
  projectSlug: PUBLIC_SLUG_SCHEMA,
  listedPriceWithVat: z.number().positive().max(500_000_000_000).optional(),
  unitType: z.string().trim().max(60).optional(),
  opportunityRatePercent: z.number().min(0).max(50).optional(),
  selectedLtvPercent: z.number().min(0).max(100).optional(),
  monthlyRent: z.number().min(0).max(5_000_000_000).optional(),
  opexPercent: z.number().min(0).max(60).default(10),
  maxEquityBudget: z.number().min(0).max(500_000_000_000).optional(),
  maxMonthlyPaymentBudget: z.number().min(0).max(5_000_000_000).optional(),
  loanEvaluationMode: z.enum(["EARLY_PAYOFF", "FULL_TERM"]).default("EARLY_PAYOFF"),
});

export const calculateMortgageStressTestInputSchema = z.object({
  priceVnd: z.number().min(500_000_000).max(500_000_000_000),
  loanPercent: z.number().min(0).max(90).default(50),
  interestRatePercent: z.number().min(0).max(30).default(9.5),
  loanTermYears: z.number().int().min(1).max(35).default(20),
  monthlyRentVnd: z.number().min(0).max(5_000_000_000).default(0),
  opexPercent: z.number().min(0).max(60).default(10),
  appreciationPercent: z.number().min(-10).max(30).default(6),
  forecastYears: z.number().int().min(1).max(30).default(5),
  projectName: z.string().trim().max(120).optional(),
});

export const calculateSafeBudgetInputSchema = z.object({
  equityVnd: z.number().min(100_000_000).max(500_000_000_000),
  maxMonthlyPaymentVnd: z.number().min(0).max(5_000_000_000),
  stressInterestRatePercent: z.number().min(1).max(30).default(11),
  loanTermYears: z.number().int().min(1).max(35).default(20),
  estimatedRentVnd: z.number().min(0).max(5_000_000_000).default(0),
  includeSafetyBuffer: z.boolean().default(true),
  maxBankLtvPercent: z.union([z.literal(70), z.literal(80)]).default(70),
});

export const calculateLivingCostsInputSchema = z.object({
  propertyPriceVnd: z.number().min(500_000_000).max(500_000_000_000),
  areaSqm: z.number().min(15).max(1500),
  equityUntilHandoverVnd: z.number().min(0).max(500_000_000_000),
  postGraceMonthlyPaymentVnd: z.number().min(0).max(5_000_000_000).default(0),
  kpbtAmountVnd: z.number().min(0).max(50_000_000_000).optional(),
  equityIncludesKpbt: z.boolean().default(true),
  finishTier: z.enum(["basic", "standard", "premium"]).default("standard"),
  customFinishCostPerSqmVnd: z.number().min(0).max(100_000_000).optional(),
  managementFeePerSqmVnd: z.number().min(0).max(500_000).optional(),
  carSlots: z.number().int().min(0).max(10).optional(),
  motorbikeSlots: z.number().int().min(0).max(10).optional(),
  registrationFeeRatePercent: z.number().min(0).max(10).optional(),
});

export type SearchProjectsInput = z.output<typeof searchProjectsInputSchema>;
export type GetProjectDossierInput = z.output<
  typeof getProjectDossierInputSchema
>;
export type CompareProjectsInput = z.output<typeof compareProjectsInputSchema>;
export type SearchInsightsInput = z.output<typeof searchInsightsInputSchema>;
export type SimulateProjectPaymentOptionsInput = z.output<
  typeof simulateProjectPaymentOptionsInputSchema
>;
export type CalculateMortgageStressTestInput = z.output<
  typeof calculateMortgageStressTestInputSchema
>;
export type CalculateSafeBudgetInput = z.output<
  typeof calculateSafeBudgetInputSchema
>;
export type CalculateLivingCostsInput = z.output<
  typeof calculateLivingCostsInputSchema
>;

export interface PublicMcpToolSpec {
  name:
    | "search_projects"
    | "get_project_dossier"
    | "compare_projects"
    | "search_insights"
    | "simulate_project_payment_options"
    | "calculate_mortgage_stress_test"
    | "calculate_safe_budget"
    | "calculate_living_costs";
  description: string;
  inputSchema: z.ZodType;
  annotations: McpToolAnnotations;
}

export const PUBLIC_MCP_TOOL_SPECS: readonly PublicMcpToolSpec[] = [
  {
    name: "search_projects",
    description:
      "Tìm dự án chung cư Hà Nội đã kiểm chứng theo khu vực, ngân sách, loại hình và số mốc pháp lý.",
    inputSchema: searchProjectsInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
  {
    name: "get_project_dossier",
    description:
      "Đọc hồ sơ chi tiết dự án (6 mốc pháp lý, bảng giá, căn mẫu, CSBH hiệu lực, rủi ro) dạng JSON hoặc Markdown.",
    inputSchema: getProjectDossierInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
  {
    name: "compare_projects",
    description:
      "So sánh 2–3 dự án về giá/m², pháp lý, tiến độ và dòng tiền theo loại căn cùng phương án thanh toán.",
    inputSchema: compareProjectsInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
  {
    name: "search_insights",
    description:
      "Tìm bài phân tích thị trường, pháp lý, lãi suất đã kiểm duyệt hoặc đọc chi tiết bài theo slug.",
    inputSchema: searchInsightsInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
  {
    name: "simulate_project_payment_options",
    description:
      "Mô phỏng so sánh các phương án thanh toán của dự án theo CSBH hiệu lực hoặc Financial Lab gốc.",
    inputSchema: simulateProjectPaymentOptionsInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
  {
    name: "calculate_mortgage_stress_test",
    description:
      "Tính dòng tiền mua nhà và Stress-Test lãi suất sau ân hạn ở 3 mốc 8,5% · 11,0% · 12,5%/năm.",
    inputSchema: calculateMortgageStressTestInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
  {
    name: "calculate_safe_budget",
    description:
      "Tính ngược tầm giá chung cư an toàn từ vốn tự có, mức trả góp hàng tháng và đệm dự phòng.",
    inputSchema: calculateSafeBudgetInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
  {
    name: "calculate_living_costs",
    description:
      "Ước tính chi phí nhận nhà một lần (KPBT, lệ phí, nội thất) và chi phí ở hàng tháng.",
    inputSchema: calculateLivingCostsInputSchema,
    annotations: PUBLIC_READONLY_ANNOTATIONS,
  },
];
