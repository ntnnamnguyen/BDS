import { clampFinite } from "@/features/investment/amortization";
import type {
  DiscountBase,
  DiscountKind,
  KpbtBase,
  PolicyDiscount,
  PaymentScheme,
} from "@/features/investment/policy-schema";

export interface AppliedDiscountDetail {
  order: number;
  label: string;
  kind: DiscountKind;
  base: DiscountBase;
  value: number;
  amountBeforeVat: number;
  amountWithVat: number;
}

export interface PolicyPricingBreakdown {
  listedPriceWithVat: number;
  listedPriceBeforeVat: number;
  isKpbtEstimated: boolean;
  vatRate: number;
  discounts: AppliedDiscountDetail[];
  totalDiscountBeforeVat: number;
  totalDiscountWithVat: number;
  effectivePriceBeforeVat: number;
  effectivePriceWithVat: number;
  kpbtPercent: number;
  kpbtBase: KpbtBase;
  kpbtAmount: number;
  totalPayableWithKpbt: number;
}

function computeRawDiscountAmounts(
  discount: Readonly<PolicyDiscount>,
  listedPriceBeforeVat: number,
  listedPriceWithVat: number,
  currentWithVat: number,
  vatFactor: number,
): { rawBeforeVat: number; rawWithVat: number } {
  const safeValue = Math.max(0, discount.value);

  if (discount.base === "BEFORE_VAT") {
    const rawBeforeVat =
      discount.kind === "PERCENT"
        ? listedPriceBeforeVat * (safeValue / 100)
        : safeValue;
    return { rawBeforeVat, rawWithVat: rawBeforeVat * vatFactor };
  }

  const baseWithVat =
    discount.base === "WITH_VAT" ? listedPriceWithVat : currentWithVat;
  const rawWithVat =
    discount.kind === "PERCENT" ? baseWithVat * (safeValue / 100) : safeValue;
  return { rawBeforeVat: rawWithVat / vatFactor, rawWithVat };
}

/**
 * Calculates ordered pricing breakdown (before/with VAT, chained discounts, KPBT estimation flag).
 */
export function calculateSchemePricing(
  scheme: Readonly<PaymentScheme>,
  listedPriceWithVatInput: number,
  priceBeforeVatOverride?: number | null,
): PolicyPricingBreakdown {
  const listedPriceWithVat = Math.max(
    0,
    Number.isFinite(listedPriceWithVatInput) ? listedPriceWithVatInput : 0,
  );
  const vatRate = clampFinite(scheme.vatRate, 0, 0.5);
  const vatFactor = 1 + vatRate;

  const hasValidOverride =
    typeof priceBeforeVatOverride === "number" &&
    Number.isFinite(priceBeforeVatOverride) &&
    priceBeforeVatOverride > 0;
  const isKpbtEstimated = !hasValidOverride;
  const listedPriceBeforeVat = hasValidOverride
    ? priceBeforeVatOverride
    : listedPriceWithVat / vatFactor;

  const orderedDiscounts = scheme.discounts
    .map((discount, index) => ({ discount, index }))
    .sort((a, b) => a.discount.order - b.discount.order || a.index - b.index);

  let currentBeforeVat = listedPriceBeforeVat;
  let currentWithVat = listedPriceWithVat;
  let totalDiscountBeforeVat = 0;
  let totalDiscountWithVat = 0;

  const appliedDiscounts: AppliedDiscountDetail[] = orderedDiscounts.map(
    ({ discount }) => {
      const { rawBeforeVat, rawWithVat } = computeRawDiscountAmounts(
        discount,
        listedPriceBeforeVat,
        listedPriceWithVat,
        currentWithVat,
        vatFactor,
      );

      const appliedWithVat = Math.min(currentWithVat, Math.max(0, rawWithVat));
      const appliedBeforeVat = Math.min(
        currentBeforeVat,
        Math.max(0, rawBeforeVat),
      );

      currentWithVat = Math.max(0, currentWithVat - appliedWithVat);
      currentBeforeVat = Math.max(0, currentBeforeVat - appliedBeforeVat);
      totalDiscountWithVat += appliedWithVat;
      totalDiscountBeforeVat += appliedBeforeVat;

      return {
        order: discount.order,
        label: discount.label,
        kind: discount.kind,
        base: discount.base,
        value: discount.value,
        amountBeforeVat: Math.round(appliedBeforeVat),
        amountWithVat: Math.round(appliedWithVat),
      };
    },
  );

  const kpbtPercent = clampFinite(scheme.kpbtPercent, 0, 10);
  const kpbtBasis =
    scheme.kpbtBase === "BEFORE_VAT_AFTER_DISCOUNT"
      ? currentBeforeVat
      : listedPriceBeforeVat;
  const kpbtAmount = Math.round(kpbtBasis * (kpbtPercent / 100));
  const effectivePriceWithVat = Math.round(currentWithVat);

  return {
    listedPriceWithVat: Math.round(listedPriceWithVat),
    listedPriceBeforeVat: Math.round(listedPriceBeforeVat),
    isKpbtEstimated,
    vatRate,
    discounts: appliedDiscounts,
    totalDiscountBeforeVat: Math.round(totalDiscountBeforeVat),
    totalDiscountWithVat: Math.round(totalDiscountWithVat),
    effectivePriceBeforeVat: Math.round(currentBeforeVat),
    effectivePriceWithVat,
    kpbtPercent,
    kpbtBase: scheme.kpbtBase,
    kpbtAmount,
    totalPayableWithKpbt: effectivePriceWithVat + kpbtAmount,
  };
}
