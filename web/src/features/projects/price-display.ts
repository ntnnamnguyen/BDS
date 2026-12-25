import type { ProjectProductType } from "@/features/projects/schemas";

export interface ProjectPriceDisplay {
  primary: string;
  secondary: string | null;
  isPerSqmPrimary: boolean;
}

const PER_SQM_PATTERN = /m²|m2|\b(?:tr|triệu)\s*\/\s*m/i;

function isPerSqmSegment(value: string): boolean {
  return PER_SQM_PATTERN.test(value);
}

function normalizePerSqmSegment(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/triệu\s*\/\s*m(?:²|2)/gi, "tr/m²")
    .replace(/tr\s*\/\s*m2/gi, "tr/m²")
    .replace(/^từ\s+/i, "Từ ");
}

function splitPriceParenthetical(raw: string): {
  base: string;
  paren: string | null;
} {
  const match = raw.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (!match) return { base: raw, paren: null };
  const base = match[1]?.trim() ?? "";
  const paren = match[2]?.trim() ?? "";
  if (!base) return { base: raw, paren: null };
  return { base, paren: paren || null };
}

/**
 * Splits a project's free-form `priceRange` into a primary and optional secondary line.
 * Apartments promote unit price (`/m²`) to primary so it is never truncated away;
 * low-rise projects keep total property price as primary.
 */
export function resolveProjectPriceDisplay(input: {
  priceRange: string | null | undefined;
  productType?: ProjectProductType | null;
  fallback?: string;
}): ProjectPriceDisplay {
  const fallback = input.fallback ?? "Đang cập nhật";
  const trimmed = input.priceRange?.trim();
  if (!trimmed) {
    return { primary: fallback, secondary: null, isPerSqmPrimary: false };
  }

  const { base, paren } = splitPriceParenthetical(trimmed);
  if (input.productType === "LOW_RISE") {
    return { primary: base, secondary: paren, isPerSqmPrimary: false };
  }

  if (paren && isPerSqmSegment(paren)) {
    return {
      primary: normalizePerSqmSegment(paren),
      secondary: base,
      isPerSqmPrimary: true,
    };
  }

  if (isPerSqmSegment(base)) {
    return {
      primary: normalizePerSqmSegment(base),
      secondary: paren,
      isPerSqmPrimary: true,
    };
  }

  return { primary: base, secondary: paren, isPerSqmPrimary: false };
}

/** Formats the secondary price line with a `"Tổng giá: "` prefix when `/m²` is primary. */
export function formatSecondaryPriceLabel(
  display: ProjectPriceDisplay,
): string | null {
  if (!display.secondary) return null;
  if (display.isPerSqmPrimary && !/^(?:tổng|từ)\b/i.test(display.secondary)) {
    return `Tổng giá: ${display.secondary}`;
  }
  return display.secondary;
}
