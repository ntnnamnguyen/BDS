export const PROJECT_PRODUCT_TYPES = ["APARTMENT", "LOW_RISE"] as const;
export type ProjectProductType = (typeof PROJECT_PRODUCT_TYPES)[number];

export const SALES_STATUSES = [
  "OPEN_FOR_SALE",
  "COMING_SOON",
  "HANDED_OVER",
] as const;
export type SalesStatus = (typeof SALES_STATUSES)[number];

const PRODUCT_TYPE_LABELS = {
  APARTMENT: "Căn hộ",
  LOW_RISE: "Thấp tầng",
} satisfies Record<ProjectProductType, string>;

export function getProductTypeLabel(
  productType: ProjectProductType | null | undefined,
): string {
  return productType
    ? PRODUCT_TYPE_LABELS[productType]
    : PRODUCT_TYPE_LABELS.APARTMENT;
}

const SALES_STATUS_LABELS = {
  OPEN_FOR_SALE: "Đang mở bán",
  COMING_SOON: "Sắp ra mắt",
  HANDED_OVER: "Đã bàn giao",
} satisfies Record<SalesStatus, string>;

export function getSalesStatusLabel(status: SalesStatus | null): string {
  return status ? SALES_STATUS_LABELS[status] : "Đang cập nhật";
}

const HANDOVER_PREFIX_PATTERN = /^(?:bàn giao|đã bàn giao|ở ngay|dự kiến)/i;
const HANDOVER_TIME_EXTRACT_PATTERN = /\b(?:T(?:1[0-2]|[1-9])\/20\d{2}|Q[1-4]\/20\d{2})\b/i;

export function formatProjectHandoverLabel({
  handoverTime,
  salesStatus,
  legalDossier,
}: {
  handoverTime?: string | null;
  salesStatus?: SalesStatus | null;
  legalDossier?: {
    milestones: readonly {
      key: string;
      note?: string | null;
      [extra: string]: unknown;
    }[];
  } | null;
}): string | null {
  const explicit = handoverTime?.trim();
  if (explicit) {
    return HANDOVER_PREFIX_PATTERN.test(explicit)
      ? explicit
      : `Bàn giao ${explicit}`;
  }

  if (salesStatus === "HANDED_OVER") {
    return SALES_STATUS_LABELS.HANDED_OVER;
  }

  const handoverMilestone = legalDossier?.milestones.find(
    (item) => item.key === "HANDOVER_AND_TITLE",
  );
  const extracted = handoverMilestone?.note?.match(
    HANDOVER_TIME_EXTRACT_PATTERN,
  )?.[0];
  if (extracted) {
    return `Bàn giao ${extracted.toUpperCase()}`;
  }

  return salesStatus ? SALES_STATUS_LABELS[salesStatus] : null;
}
