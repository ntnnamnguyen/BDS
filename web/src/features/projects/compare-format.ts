/**
 * Pure parsers and compact Vietnamese formatters for project comparison metrics.
 */

/**
 * Parses a Vietnamese area string such as "76,5 m²" or "135.0 m² đất" into a numeric m² value.
 */
export function parseAreaSqmValue(
  raw: string | null | undefined,
): number | null {
  if (!raw) return null;
  const match = raw.trim().match(/(\d+(?:[.,]\d+)?)/);
  if (!match?.[1]) return null;
  const normalized = match[1].replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

export function parseAreaRangeText(
  raw: string | null | undefined,
): { min: number; max: number } | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/m2\b/gi, "m²");
  const matches = cleaned.match(/\d+(?:[.,]\d+)?/g);
  if (!matches || matches.length === 0) return null;
  const numbers = matches
    .map((token) => Number.parseFloat(token.replace(",", ".")))
    .filter((value) => Number.isFinite(value) && value > 0);
  if (numbers.length === 0) return null;
  return {
    min: Math.min(...numbers),
    max: Math.max(...numbers),
  };
}

export function parsePricePerSqmRangeText(
  raw: string | null | undefined,
): { min: number; max: number } | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/m2\b/gi, "m²");
  const matches = cleaned.match(/\d+(?:[.,]\d+)?/g);
  if (!matches || matches.length === 0) return null;
  const numbers = matches
    .map((token) => {
      const normalized = Number.parseFloat(token.replace(",", "."));
      if (!Number.isFinite(normalized) || normalized <= 0) return null;
      return normalized < 10_000
        ? Math.round(normalized * 1_000_000)
        : Math.round(normalized);
    })
    .filter((value): value is number => value !== null);
  if (numbers.length === 0) return null;
  return {
    min: Math.min(...numbers),
    max: Math.max(...numbers),
  };
}

function formatSingleVndCompact(value: number): string {
  if (value >= 1_000_000_000) {
    const billions = Math.round((value / 1_000_000_000) * 10) / 10;
    const text = Number.isInteger(billions)
      ? String(billions)
      : billions.toFixed(1).replace(".", ",");
    return `${text} tỷ`;
  }
  const millions = Math.round(value / 1_000_000);
  return `${millions} triệu`;
}

export function formatBillionPriceRange(range: {
  min: number;
  max: number;
}): string {
  const minText = formatSingleVndCompact(range.min);
  const maxText = formatSingleVndCompact(range.max);
  if (minText === maxText) return minText;

  if (range.min >= 1_000_000_000 && range.max >= 1_000_000_000) {
    const minNum = minText.replace(/\s*tỷ$/, "");
    return `${minNum} – ${maxText}`;
  }
  return `${minText} – ${maxText}`;
}

export function formatAreaNumber(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(".", ",");
}

export function formatAreaRangeLabel(
  range: { min: number; max: number } | null,
): string | null {
  if (!range) return null;
  return range.min === range.max
    ? `${formatAreaNumber(range.min)} m²`
    : `${formatAreaNumber(range.min)} – ${formatAreaNumber(range.max)} m²`;
}

export function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1).replace(".", ",");
}

export function truncateCompactText(raw: string, maxLength = 68): string {
  const clean = raw.trim().replace(/\s+/g, " ");
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

export function uniqueNonEmpty(values: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const clean = value?.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}
