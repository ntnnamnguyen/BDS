import { z } from "zod";

import { isSafeNavigationHref } from "@/lib/format";

export const salesPolicyStatusSchema = z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]);
export const discountKindSchema = z.enum(["PERCENT", "FIXED_VND"]);
export const discountBaseSchema = z.enum([
  "BEFORE_VAT",
  "WITH_VAT",
  "AFTER_PREV_DISCOUNT",
]);
export const kpbtBaseSchema = z.enum([
  "BEFORE_VAT_LIST",
  "BEFORE_VAT_AFTER_DISCOUNT",
]);
export const paymentSchemeCategorySchema = z.enum([
  "EARLY_PAYMENT",
  "INSTALLMENT",
  "HTLS_LOAN",
  "CUSTOM",
]);
export const scheduleTimingKindSchema = z.enum([
  "FIXED_DATE",
  "QUARTER",
  "DAYS_AFTER_PREV",
  "MILESTONE_EVENT",
]);
export const contractSigningMilestoneSourceSchema = z.enum([
  "EXPLICIT",
  "INFERRED_LABEL",
  "FIRST_INSTALLMENT",
]);

export const policyDiscountSchema = z
  .object({
    id: z.string().trim().min(1).max(64).optional(),
    order: z.number().int().min(0).default(0),
    label: z.string().trim().min(1).max(160),
    kind: discountKindSchema,
    value: z.number().finite().min(0),
    base: discountBaseSchema.default("BEFORE_VAT"),
    note: z.string().trim().max(240).optional(),
  })
  .superRefine((discount, ctx) => {
    if (discount.kind === "PERCENT" && discount.value > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Chiết khấu theo phần trăm không được vượt quá 100%.",
      });
    }
  });

export const paymentInstallmentTimingSchema = z.object({
  kind: scheduleTimingKindSchema,
  label: z.string().trim().max(120).optional(),
  fixedDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày cố định phải theo định dạng YYYY-MM-DD.")
    .optional(),
  quarter: z.number().int().min(1).max(4).optional(),
  year: z.number().int().min(2020).max(2100).optional(),
  daysAfterPrev: z.number().finite().min(0).max(3650).optional(),
  monthOffset: z.number().finite().min(0).max(240).optional(),
  milestoneEvent: z.string().trim().max(160).optional(),
});

export const paymentInstallmentSchema = z.object({
  order: z.number().int().min(1),
  label: z.string().trim().min(1).max(160),
  timing: paymentInstallmentTimingSchema,
  buyerPercent: z.number().finite().min(0).max(100).default(0),
  bankPercent: z.number().finite().min(0).max(100).default(0),
  includeKpbt: z.boolean().default(false),
  isContractSigningMilestone: z.boolean().optional(),
  isHandoverMilestone: z.boolean().optional(),
  note: z.string().trim().max(240).optional(),
});

export const paymentSchemeLoanConfigSchema = z
  .object({
    maxLtvPercent: z.number().finite().min(0).max(100),
    htlsLtvPercent: z.number().finite().min(0).max(100),
    htlsMonths: z.number().int().min(0).max(120),
    htlsRate: z.number().finite().min(0).max(30).default(0),
    principalGraceMonths: z.number().int().min(0).max(120).optional(),
    nonHtlsInterestRate: z.number().finite().min(0).max(30).optional(),
    floatingInterestRate: z.number().finite().min(0).max(30).default(10.5),
    loanTermYears: z.number().int().min(1).max(40).default(20),
    prepaymentFeePercent: z.number().finite().min(0).max(20).default(0),
    htlsStartMonthOffset: z.number().finite().min(0).max(240).optional(),
    htlsEndMonthOffset: z.number().finite().min(0).max(240).optional(),
    bankPartnerNote: z.string().trim().max(240).optional(),
  })
  .superRefine((loan, ctx) => {
    if (loan.htlsLtvPercent > loan.maxLtvPercent) {
      ctx.addIssue({
        code: "custom",
        path: ["htlsLtvPercent"],
        message: "Trần vay HTLS không được lớn hơn tỷ lệ vay tối đa.",
      });
    }
  });

export const paymentSchemeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Mã phương án chỉ được chứa chữ cái, chữ số, dấu gạch ngang hoặc gạch dưới.",
    ),
  name: z.string().trim().min(1).max(160),
  shortLabel: z.string().trim().max(64).optional(),
  category: paymentSchemeCategorySchema,
  applicableUnitTypes: z.array(z.string().trim().min(1).max(40)).default([]),
  depositAmount: z.number().finite().min(0).default(0),
  deductDepositFromFirstInstallment: z.boolean().default(true),
  vatRate: z.number().finite().min(0).max(0.5).default(0.1),
  kpbtPercent: z.number().finite().min(0).max(10).default(2),
  kpbtBase: kpbtBaseSchema.default("BEFORE_VAT_LIST"),
  discounts: z.array(policyDiscountSchema).default([]),
  loanConfig: paymentSchemeLoanConfigSchema.nullable().optional(),
  installments: z.array(paymentInstallmentSchema).min(1).max(60),
  notes: z.array(z.string().trim().max(320)).default([]),
});

export const salesPolicyDefaultParamsSchema = z.object({
  defaultOpportunityRatePercent: z.number().finite().min(0).max(50).default(6),
  defaultReferenceDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày tham chiếu phải theo định dạng YYYY-MM-DD.")
    .optional(),
  defaultPropertyPrice: z.number().finite().nonnegative().optional(),
  defaultMonthlyRent: z.number().finite().nonnegative().optional(),
});

const policySchemesArraySchema = z
  .array(paymentSchemeSchema)
  .min(1)
  .max(20)
  .superRefine((schemes, ctx) => {
    const seen = new Set<string>();
    schemes.forEach((scheme, idx) => {
      const normalized = scheme.code.toLowerCase();
      if (seen.has(normalized)) {
        ctx.addIssue({
          code: "custom",
          path: [idx, "code"],
          message: `Mã phương án '${scheme.code}' bị trùng lặp trong cùng phiên bản CSBH.`,
        });
      }
      seen.add(normalized);
    });
  });

const versionCodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(
    /^[a-zA-Z0-9._-]+$/,
    "Mã phiên bản chỉ được chứa chữ cái, chữ số, dấu chấm, gạch ngang hoặc gạch dưới.",
  );

const optionalIsoDatetimeOrDateSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .nullable()
  .optional();

export const projectSalesPolicyVersionSchema = z.object({
  id: z.string().trim().min(1).optional(),
  projectId: z.string().trim().min(1).optional(),
  versionCode: versionCodeSchema,
  title: z.string().trim().min(1).max(200),
  status: salesPolicyStatusSchema.default("DRAFT"),
  effectiveFrom: optionalIsoDatetimeOrDateSchema,
  effectiveTo: optionalIsoDatetimeOrDateSchema,
  sourceDocumentUrl: z.string().trim().max(500).nullable().optional(),
  sourceDocumentName: z.string().trim().max(240).nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  schemes: policySchemesArraySchema,
  defaultParams: salesPolicyDefaultParamsSchema.nullable().optional(),
  createdBy: z.string().trim().max(160).nullable().optional(),
  updatedBy: z.string().trim().max(160).nullable().optional(),
  publishedAt: optionalIsoDatetimeOrDateSchema,
  archivedAt: optionalIsoDatetimeOrDateSchema,
  createdAt: optionalIsoDatetimeOrDateSchema,
  updatedAt: optionalIsoDatetimeOrDateSchema,
});

export const createProjectSalesPolicyDraftInputSchema = z.object({
  projectId: z.string().trim().min(1, "Thiếu mã dự án."),
  versionCode: versionCodeSchema,
  title: z.string().trim().min(1, "Thiếu tiêu đề chính sách.").max(200),
  effectiveFrom: optionalIsoDatetimeOrDateSchema,
  effectiveTo: optionalIsoDatetimeOrDateSchema,
  sourceDocumentUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .refine(
      (value) => !value || isSafeNavigationHref(value),
      "URL tài liệu chính sách phải bắt đầu bằng https://, http:// hoặc /.",
    ),
  sourceDocumentName: z.string().trim().max(240).nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  schemes: policySchemesArraySchema,
  defaultParams: salesPolicyDefaultParamsSchema.nullable().optional(),
});

export const updateProjectSalesPolicyDraftInputSchema = z.object({
  versionCode: versionCodeSchema.optional(),
  title: z.string().trim().min(1).max(200).optional(),
  effectiveFrom: optionalIsoDatetimeOrDateSchema,
  effectiveTo: optionalIsoDatetimeOrDateSchema,
  sourceDocumentUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .refine(
      (value) => !value || isSafeNavigationHref(value),
      "URL tài liệu chính sách phải bắt đầu bằng https://, http:// hoặc /.",
    ),
  sourceDocumentName: z.string().trim().max(240).nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  schemes: policySchemesArraySchema.optional(),
  defaultParams: salesPolicyDefaultParamsSchema.nullable().optional(),
});

export const cloneProjectSalesPolicyInputSchema = z.object({
  versionCode: versionCodeSchema,
  title: z.string().trim().min(1).max(200).optional(),
  note: z.string().trim().max(1000).nullable().optional(),
});

export const salesPolicyIdInputSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã phiên bản chính sách bán hàng."),
});

export type SalesPolicyStatus = z.output<typeof salesPolicyStatusSchema>;
export type DiscountKind = z.output<typeof discountKindSchema>;
export type DiscountBase = z.output<typeof discountBaseSchema>;
export type KpbtBase = z.output<typeof kpbtBaseSchema>;
export type PaymentSchemeCategory = z.output<typeof paymentSchemeCategorySchema>;
export type ScheduleTimingKind = z.output<typeof scheduleTimingKindSchema>;
export type ContractSigningMilestoneSource = z.output<
  typeof contractSigningMilestoneSourceSchema
>;
export type PolicyDiscount = z.output<typeof policyDiscountSchema>;
export type PaymentInstallmentTiming = z.output<
  typeof paymentInstallmentTimingSchema
>;
export type PaymentInstallment = z.output<typeof paymentInstallmentSchema>;
export type PaymentSchemeLoanConfig = z.output<
  typeof paymentSchemeLoanConfigSchema
>;
export type PaymentScheme = z.output<typeof paymentSchemeSchema>;
export type SalesPolicyDefaultParams = z.output<
  typeof salesPolicyDefaultParamsSchema
>;
export type ProjectSalesPolicyVersion = z.output<
  typeof projectSalesPolicyVersionSchema
>;

export type CreateProjectSalesPolicyDraftInput = z.input<
  typeof createProjectSalesPolicyDraftInputSchema
>;
export type UpdateProjectSalesPolicyDraftInput = z.input<
  typeof updateProjectSalesPolicyDraftInputSchema
>;
export type CloneProjectSalesPolicyInput = z.input<
  typeof cloneProjectSalesPolicyInputSchema
>;
export type SalesPolicyIdInput = z.input<typeof salesPolicyIdInputSchema>;
