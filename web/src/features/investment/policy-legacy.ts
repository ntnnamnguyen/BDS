import { clampFinite } from "@/features/investment/amortization";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import { projectSalesPolicyVersionSchema } from "@/features/investment/policy-schema";
import type { FinancialLabBlockData } from "@/features/projects/schemas";

const DEFAULT_LEGACY_INSTALLMENT_MILESTONES = [
  { label: "Đặt cọc & Ký HĐMB", monthOffset: 0, percent: 25 },
  { label: "Đợt 2 — Thi công phần thân", monthOffset: 6, percent: 20 },
  { label: "Đợt 3 — Cất nóc dự án", monthOffset: 12, percent: 25 },
  { label: "Đợt 4 — Bàn giao căn hộ", monthOffset: 24, percent: 25 },
  { label: "Đợt 5 — Nhận Sổ hồng", monthOffset: 30, percent: 5 },
] as const;

export interface LegacySalesPolicyOverrides {
  earlyDiscountPercent?: number;
  gracePeriodMonths?: number;
  maxLtvPercent?: number;
  floatingInterestRate?: number;
  loanTermYears?: number;
}

function clampOverride(
  override: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw =
    typeof override === "number" && Number.isFinite(override)
      ? override
      : fallback;
  return clampFinite(raw, min, max);
}

/**
 * Backward-compatibility adapter converting legacy FinancialLabBlockData into a 3-scheme policy version.
 */
export function buildLegacySalesPolicyFromFinancialLab(
  data: Readonly<FinancialLabBlockData>,
  overrides?: Readonly<LegacySalesPolicyOverrides>,
): ProjectSalesPolicyVersion {
  const opts = data.paymentOptions;
  const earlyDiscountPercent = clampOverride(
    overrides?.earlyDiscountPercent,
    opts.earlyDiscountPercent,
    0,
    50,
  );
  const gracePeriodMonths = Math.round(
    clampOverride(overrides?.gracePeriodMonths, opts.gracePeriodMonths, 0, 120),
  );
  const htlsLtv = clampOverride(
    overrides?.maxLtvPercent,
    opts.maxLtvPercent,
    0,
    100,
  );
  const floatingInterestRate = clampOverride(
    overrides?.floatingInterestRate,
    opts.floatingInterestRate,
    0,
    30,
  );
  const loanTermYears = Math.round(
    clampOverride(overrides?.loanTermYears, opts.loanTermYears, 1, 40),
  );
  const milestones =
    opts.installmentMilestones && opts.installmentMilestones.length > 0
      ? opts.installmentMilestones
      : DEFAULT_LEGACY_INSTALLMENT_MILESTONES;
  const maxMonthOffset = milestones.reduce(
    (max, item) => Math.max(max, item.monthOffset),
    24,
  );
  const equityAfterLoan = Math.max(0, 100 - htlsLtv);
  const firstEquity = Math.round(Math.min(15, equityAfterLoan) * 100) / 100;
  const secondEquity =
    Math.round(Math.max(0, equityAfterLoan - firstEquity) * 100) / 100;

  return projectSalesPolicyVersionSchema.parse({
    versionCode: "LEGACY_DEFAULT",
    title: "Chính sách thanh toán mặc định (tương thích Financial Lab cũ)",
    status: "ACTIVE",
    defaultParams: {
      defaultOpportunityRatePercent: 6,
      defaultPropertyPrice: data.defaultPropertyPrice,
      defaultMonthlyRent: data.defaultMonthlyRent,
    },
    schemes: [
      {
        code: "early_payment",
        name: "Thanh toán sớm 95%",
        shortLabel: "TTS 95%",
        category: "EARLY_PAYMENT",
        applicableUnitTypes: [],
        depositAmount: 0,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts:
          earlyDiscountPercent > 0
            ? [
                {
                  order: 1,
                  label: "Chiết khấu thanh toán sớm",
                  kind: "PERCENT",
                  value: earlyDiscountPercent,
                  base: "WITH_VAT",
                },
              ]
            : [],
        loanConfig: null,
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Ký HĐMB & Thanh toán sớm",
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: 0,
              milestoneEvent: "Ký HĐMB",
            },
            buyerPercent: 95,
            bankPercent: 0,
            includeKpbt: false,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Nhận Sổ hồng",
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: maxMonthOffset,
              milestoneEvent: "Nhận Sổ hồng",
            },
            buyerPercent: 5,
            bankPercent: 0,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
        ],
        notes: [],
      },
      {
        code: "installment",
        name: "Thanh toán theo tiến độ",
        shortLabel: "Tiến độ",
        category: "INSTALLMENT",
        applicableUnitTypes: [],
        depositAmount: 0,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [],
        loanConfig: null,
        installments: milestones.map((item, idx) => {
          const customTimingLabel =
            "timingLabel" in item && typeof item.timingLabel === "string"
              ? item.timingLabel.trim()
              : "";
          return {
            order: idx + 1,
            label: item.label,
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: item.monthOffset,
              label:
                customTimingLabel ||
                (item.monthOffset === 0
                  ? "Ký HĐMB"
                  : `Tháng ${item.monthOffset}`),
            },
            buyerPercent: item.percent,
            bankPercent: 0,
            includeKpbt: idx === milestones.length - 1,
            isContractSigningMilestone: idx === 0,
            isHandoverMilestone: idx === milestones.length - 1,
          };
        }),
        notes: [],
      },
      {
        code: "htls_loan",
        name: `Vay ngân hàng HTLS ${opts.promoInterestRate}%`,
        shortLabel: `Vay ${Math.round(htlsLtv)}%`,
        category: "HTLS_LOAN",
        applicableUnitTypes: [],
        depositAmount: 0,
        deductDepositFromFirstInstallment: true,
        vatRate: 0.1,
        kpbtPercent: 2,
        kpbtBase: "BEFORE_VAT_LIST",
        discounts: [],
        loanConfig: {
          maxLtvPercent: htlsLtv,
          htlsLtvPercent: htlsLtv,
          htlsMonths: gracePeriodMonths,
          htlsRate: opts.promoInterestRate,
          floatingInterestRate,
          loanTermYears,
          prepaymentFeePercent: 0,
        },
        installments: [
          {
            order: 1,
            label: "Đợt 1 — Vốn tự có ký HĐMB",
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: 0,
              milestoneEvent: "Ký HĐMB",
            },
            buyerPercent: firstEquity,
            bankPercent: 0,
            includeKpbt: false,
            isContractSigningMilestone: true,
          },
          {
            order: 2,
            label: "Đợt 2 — Giải ngân ngân hàng",
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: 1,
              milestoneEvent: "Giải ngân NH",
            },
            buyerPercent: 0,
            bankPercent: htlsLtv,
            includeKpbt: false,
          },
          {
            order: 3,
            label: "Đợt 3 — Nhận bàn giao & Sổ hồng",
            timing: {
              kind: "MILESTONE_EVENT",
              monthOffset: maxMonthOffset,
              milestoneEvent: "Bàn giao",
            },
            buyerPercent: secondEquity,
            bankPercent: 0,
            includeKpbt: true,
            isHandoverMilestone: true,
          },
        ],
        notes: [],
      },
    ],
  });
}
