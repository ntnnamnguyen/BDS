import { z } from "zod";

import {
  contractSigningMilestoneSourceSchema,
  discountBaseSchema,
  discountKindSchema,
  kpbtBaseSchema,
  paymentSchemeCategorySchema,
  paymentSchemeSchema,
} from "@/features/investment/policy-schema";

export const QUOTE_SHORT_CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const QUOTE_SHORT_CODE_LENGTH = 12;

/**
 * Generates an unambiguous 12-character short code using Web Crypto `crypto.getRandomValues`
 * with rejection sampling so every symbol in `QUOTE_SHORT_CODE_ALPHABET` has equal probability.
 */
export function generateQuoteShortCode(
  getRandomBytes: (size: number) => Uint8Array = (size) =>
    crypto.getRandomValues(new Uint8Array(size)),
): string {
  const alphabetLen = QUOTE_SHORT_CODE_ALPHABET.length;
  const maxUnbiasedByte = 256 - (256 % alphabetLen);
  let code = "";

  while (code.length < QUOTE_SHORT_CODE_LENGTH) {
    const needed = QUOTE_SHORT_CODE_LENGTH - code.length;
    const bytes = getRandomBytes(Math.max(16, needed * 2));
    for (let i = 0; i < bytes.length && code.length < QUOTE_SHORT_CODE_LENGTH; i++) {
      const value = bytes[i];
      if (value === undefined || value >= maxUnbiasedByte) continue;
      code += QUOTE_SHORT_CODE_ALPHABET.charAt(value % alphabetLen);
    }
  }

  return code;
}

export const quoteSnapshotStatusSchema = z.enum(["ACTIVE", "REVOKED"]);
export const quoteLoanEvaluationModeSchema = z.enum([
  "EARLY_PAYOFF",
  "FULL_TERM",
]);
export const quoteShortCodeSchema = z
  .string()
  .trim()
  .regex(
    /^[a-z0-9]{8,24}$/,
    "Mã phiếu tính giá không hợp lệ (chỉ gồm chữ thường và số, 8–24 ký tự).",
  );
export const quoteSnapshotIdInputSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã phiếu tính giá."),
});

const optionalTrimmedText = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const optionalIsoDateOrDatetime = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .nullable()
  .optional();

export const createQuoteSnapshotInputSchema = z.object({
  projectId: z.string().trim().min(1, "Thiếu mã dự án."),
  policyVersionId: z.string().trim().min(1).nullable().optional(),
  selectedSchemeCode: z.string().trim().min(1, "Thiếu mã phương án thanh toán.").max(64),
  unitCode: z.string().trim().min(1, "Thiếu mã căn.").max(80),
  unitType: optionalTrimmedText(64),
  areaNetSqm: z.number().finite().positive().max(10_000).nullable().optional(),
  customerName: optionalTrimmedText(160),
  listedPriceWithVat: z.number().finite().positive("Giá niêm yết phải lớn hơn 0."),
  priceBeforeVatOverride: z.number().finite().positive().nullable().optional(),
  selectedLtvPercent: z.number().finite().min(0).max(100).nullable().optional(),
  opportunityRatePercent: z.number().finite().min(0).max(50).default(6),
  floatingInterestRateOverride: z.number().finite().min(0).max(30).nullable().optional(),
  loanTermYearsOverride: z.number().int().min(1).max(40).nullable().optional(),
  loanEvaluationMode: quoteLoanEvaluationModeSchema.default("EARLY_PAYOFF"),
  referenceDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày tham chiếu phải theo định dạng YYYY-MM-DD.")
    .nullable()
    .optional(),
  advisorNote: optionalTrimmedText(1200),
  internalNote: optionalTrimmedText(1200),
  expiresAt: optionalIsoDateOrDatetime,
}).refine(
  (value) =>
    value.priceBeforeVatOverride === undefined ||
    value.priceBeforeVatOverride === null ||
    value.priceBeforeVatOverride <= value.listedPriceWithVat,
  {
    message: "Giá trước VAT không được lớn hơn giá niêm yết gồm VAT.",
    path: ["priceBeforeVatOverride"],
  },
);

export const listAdminQuoteSnapshotsQuerySchema = z.object({
  projectId: z.string().trim().min(1).optional(),
  status: quoteSnapshotStatusSchema.optional(),
  search: z.string().trim().max(120).optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(30),
});

export const policyCashflowPointSchema = z.object({
  monthOffset: z.number().finite(),
  amount: z.number().finite(),
  label: z.string().optional(),
});

export const appliedDiscountDetailSchema = z.object({
  order: z.number().int(),
  label: z.string(),
  kind: discountKindSchema,
  base: discountBaseSchema,
  value: z.number().finite(),
  amountBeforeVat: z.number().finite(),
  amountWithVat: z.number().finite(),
});

export const policyPricingBreakdownSchema = z.object({
  listedPriceWithVat: z.number().finite(),
  listedPriceBeforeVat: z.number().finite(),
  isKpbtEstimated: z.boolean(),
  vatRate: z.number().finite(),
  discounts: z.array(appliedDiscountDetailSchema),
  totalDiscountBeforeVat: z.number().finite(),
  totalDiscountWithVat: z.number().finite(),
  effectivePriceBeforeVat: z.number().finite(),
  effectivePriceWithVat: z.number().finite(),
  kpbtPercent: z.number().finite(),
  kpbtBase: kpbtBaseSchema,
  kpbtAmount: z.number().finite(),
  totalPayableWithKpbt: z.number().finite(),
});

export const computedInstallmentRowSchema = z.object({
  order: z.number().int(),
  label: z.string(),
  timingLabel: z.string(),
  monthOffset: z.number().finite(),
  calendarYear: z.number().int().nullable(),
  buyerPercent: z.number().finite(),
  bankPercent: z.number().finite(),
  buyerAmount: z.number().finite(),
  bankAmount: z.number().finite(),
  kpbtAmount: z.number().finite(),
  totalAmount: z.number().finite(),
  cumulativeBuyerAmount: z.number().finite(),
  cumulativeTotalPercent: z.number().finite(),
  isDeposit: z.boolean().optional(),
});

export const yearlyPaymentSummarySchema = z.object({
  yearKey: z.string(),
  calendarYear: z.number().int().nullable(),
  relativeYear: z.number().int(),
  label: z.string(),
  buyerAmount: z.number().finite(),
  bankAmount: z.number().finite(),
  kpbtAmount: z.number().finite(),
  totalAmount: z.number().finite(),
  totalPercent: z.number().finite(),
});

export const stressTestScenarioResultSchema = z.object({
  key: z.enum(["base", "plus2", "plus4"]),
  label: z.string(),
  interestRate: z.number().finite(),
  monthlyPayment: z.number().finite(),
  netMonthlyCashflow: z.number().finite(),
  monthlyOutOfPocket: z.number().finite(),
  pressureLevel: z.enum(["positive", "moderate", "high"]),
});

export const policyLoanBreakdownSchema = z.object({
  maxLtvPercent: z.number().finite(),
  htlsLtvPercent: z.number().finite(),
  selectedLtvPercent: z.number().finite(),
  htlsLoanAmount: z.number().finite(),
  nonHtlsLoanAmount: z.number().finite(),
  totalLoanAmount: z.number().finite(),
  equityRequired: z.number().finite(),
  htlsStartMonthOffset: z.number().finite(),
  htlsEndMonthOffset: z.number().finite(),
  htlsMonths: z.number().int(),
  principalGraceMonths: z.number().int().optional(),
  postHtlsGraceMonths: z.number().int().optional(),
  postHtlsGraceMonthlyPayment: z.number().finite().optional(),
  amortizingStartMonthOffset: z.number().finite().optional(),
  htlsRate: z.number().finite(),
  nonHtlsInterestRate: z.number().finite(),
  floatingInterestRate: z.number().finite(),
  loanTermYears: z.number().int(),
  prepaymentFeePercent: z.number().finite(),
  promoMonthlyPayment: z.number().finite(),
  postGraceBase: stressTestScenarioResultSchema,
  postGracePlus2: stressTestScenarioResultSchema,
  postGracePlus4: stressTestScenarioResultSchema,
  paymentJumpAmount: z.number().finite(),
});

export const evaluatedPaymentSchemeSchema = z.object({
  schemeCode: z.string(),
  schemeName: z.string(),
  category: paymentSchemeCategorySchema,
  isEligible: z.boolean(),
  ineligibleReason: z.string().nullable(),
  isFeasible: z.boolean(),
  infeasibleReasons: z.array(z.string()),
  pricing: policyPricingBreakdownSchema,
  schedule: z.array(computedInstallmentRowSchema),
  yearlySummary: z.array(yearlyPaymentSummarySchema),
  totalBuyerEquity: z.number().finite(),
  equityRequiredUntilHandover: z.number().finite(),
  equityRequiredUntilContract: z.number().finite().optional(),
  contractSigningBuyerPercent: z.number().finite().optional(),
  contractSigningMilestoneSource: contractSigningMilestoneSourceSchema.optional(),
  earlyPaymentUpfrontEquity: z.number().finite().nullable().optional(),
  earlyPaymentUpfrontPercent: z.number().finite().nullable().optional(),
  earlyPaymentIncludesKpbt: z.boolean().optional(),
  loan: policyLoanBreakdownSchema.nullable(),
  buyerCashflows: z.array(policyCashflowPointSchema),
  earlyPayoffCashflows: z.array(policyCashflowPointSchema).nullable(),
  fullTermCashflows: z.array(policyCashflowPointSchema).nullable(),
  pvCost: z.number().finite(),
  pvCostEarlyPayoff: z.number().finite().nullable(),
  pvCostFullTerm: z.number().finite().nullable(),
});

/** Public-facing frozen quote DTO — strictly excludes internalNote, createdById, and createdByName. */
export const publicQuoteSnapshotSchema = z.object({
  id: z.string(),
  shortCode: quoteShortCodeSchema,
  projectId: z.string(),
  projectName: z.string(),
  projectSlug: z.string(),
  policyVersionId: z.string().nullable(),
  policyVersionCode: z.string(),
  policyTitle: z.string(),
  status: quoteSnapshotStatusSchema,
  customerName: z.string().nullable(),
  unitCode: z.string(),
  unitType: z.string().nullable(),
  areaNetSqm: z.number().finite().nullable(),
  listedPriceWithVat: z.number().finite(),
  priceBeforeVatOverride: z.number().finite().nullable(),
  selectedSchemeCode: z.string(),
  selectedLtvPercent: z.number().finite().nullable(),
  opportunityRatePercent: z.number().finite(),
  floatingInterestRateOverride: z.number().finite().nullable(),
  loanTermYearsOverride: z.number().int().nullable(),
  loanEvaluationMode: quoteLoanEvaluationModeSchema,
  referenceDate: z.string().nullable(),
  advisorNote: z.string().nullable(),
  frozenScheme: paymentSchemeSchema,
  computedSnapshot: evaluatedPaymentSchemeSchema,
  expiresAt: z.string().nullable(),
  createdAt: z.string(),
});

/** Admin quote DTO including internal notes and creator metadata. */
export const adminQuoteSnapshotSchema = publicQuoteSnapshotSchema.extend({
  internalNote: z.string().nullable(),
  createdById: z.string().nullable(),
  createdByName: z.string().nullable(),
  revokedAt: z.string().nullable(),
  updatedAt: z.string(),
});

export type QuoteSnapshotStatus = z.output<typeof quoteSnapshotStatusSchema>;
export type QuoteLoanEvaluationMode = z.output<
  typeof quoteLoanEvaluationModeSchema
>;
export type CreateQuoteSnapshotInput = z.input<
  typeof createQuoteSnapshotInputSchema
>;
export type ListAdminQuoteSnapshotsQuery = z.input<
  typeof listAdminQuoteSnapshotsQuerySchema
>;
export type PublicQuoteSnapshot = z.output<typeof publicQuoteSnapshotSchema>;
export type AdminQuoteSnapshot = z.output<typeof adminQuoteSnapshotSchema>;

/**
 * Projects an AdminQuoteSnapshot onto a PublicQuoteSnapshot by explicitly picking
 * only public-safe fields (never leaking internalNote, createdById, or createdByName).
 */
export function toPublicQuoteSnapshot(
  adminQuote: AdminQuoteSnapshot,
): PublicQuoteSnapshot {
  return publicQuoteSnapshotSchema.parse({
    id: adminQuote.id,
    shortCode: adminQuote.shortCode,
    projectId: adminQuote.projectId,
    projectName: adminQuote.projectName,
    projectSlug: adminQuote.projectSlug,
    policyVersionId: adminQuote.policyVersionId,
    policyVersionCode: adminQuote.policyVersionCode,
    policyTitle: adminQuote.policyTitle,
    status: adminQuote.status,
    customerName: adminQuote.customerName,
    unitCode: adminQuote.unitCode,
    unitType: adminQuote.unitType,
    areaNetSqm: adminQuote.areaNetSqm,
    listedPriceWithVat: adminQuote.listedPriceWithVat,
    priceBeforeVatOverride: adminQuote.priceBeforeVatOverride,
    selectedSchemeCode: adminQuote.selectedSchemeCode,
    selectedLtvPercent: adminQuote.selectedLtvPercent,
    opportunityRatePercent: adminQuote.opportunityRatePercent,
    floatingInterestRateOverride: adminQuote.floatingInterestRateOverride,
    loanTermYearsOverride: adminQuote.loanTermYearsOverride,
    loanEvaluationMode: adminQuote.loanEvaluationMode,
    referenceDate: adminQuote.referenceDate,
    advisorNote: adminQuote.advisorNote,
    frozenScheme: adminQuote.frozenScheme,
    computedSnapshot: adminQuote.computedSnapshot,
    expiresAt: adminQuote.expiresAt,
    createdAt: adminQuote.createdAt,
  });
}
