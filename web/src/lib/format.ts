import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Normalizes Vietnamese text by stripping diacritics, mapping đ/Đ to d, lowercasing, and trimming. */
export function normalizeVietnameseText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim();
}

export function slugifyVietnamese(value: string): string {
  return normalizeVietnameseText(value).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function normalizeNullableText(
  value: string | null | undefined,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return value.trim() || null;
}

/** Splits multi-line input into trimmed, non-empty lines. */
export function splitNonEmptyLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

const compactBillionFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
});

const compactMillionFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

/** Formats a VND amount compactly into "tỷ", "tr", or full VND currency. */
export function formatCompactVnd(value: number): string {
  if (!Number.isFinite(value)) return vndFormatter.format(0);
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${compactBillionFormatter.format(abs / 1_000_000_000)} tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${compactMillionFormatter.format(abs / 1_000_000)} tr`;
  }
  return vndFormatter.format(Math.round(value));
}

/** Formats a VND/m² unit price into compact Vietnamese millions (e.g. "96,5 tr/m²"). */
export function formatMillionPerSqm(value: number): string {
  const millions = value / 1_000_000;
  return `${millions.toFixed(1).replace(/\.0$/, "").replace(".", ",")} tr/m²`;
}

/** Formats a byte count into B, KB (1 decimal), or MB (2 decimals). */
export function formatBytesVi(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function parseValidDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const viMediumDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
});

const viDateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Ho_Chi_Minh",
});

export function formatViDate(
  value: string | Date | null | undefined,
  fallback = "Chưa cập nhật",
): string {
  const parsed = parseValidDate(value);
  return parsed ? viMediumDateFormatter.format(parsed) : fallback;
}

/** Formats a timestamp as a Vietnamese relative duration (e.g. "2 ngày trước"). */
export function formatRelativeTimeVi(
  value: Date | string | null | undefined,
  fallback = "Không xác định",
): string {
  const parsed = parseValidDate(value);
  return parsed ? formatDistanceToNow(parsed, { addSuffix: true, locale: vi }) : fallback;
}

/** Formats a timestamp in Asia/Ho_Chi_Minh timezone as date + 24h time. */
export function formatDateTimeVi(
  value: Date | string | null | undefined,
  fallback = "Chưa cập nhật",
): string {
  const parsed = parseValidDate(value);
  return parsed ? viDateTimeFormatter.format(parsed) : fallback;
}

export function buildQueryHref(
  basePath: string,
  params: Record<string, string | number | boolean | null | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, rawValue] of Object.entries(params)) {
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      continue;
    }
    if (key === "page" && Number(rawValue) <= 1) {
      continue;
    }
    query.set(key, String(rawValue));
  }
  const qs = query.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * Validates that a user/CMS URL is safe to render as a link target:
 * allows `http(s)://`, root-relative `/path` (rejecting protocol-relative `//`), and optional `#anchor`.
 */
export function isSafeNavigationHref(
  href: string | undefined | null,
  options?: { allowHash?: boolean },
): href is string {
  if (!href) return false;
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  if (options?.allowHash && trimmed.startsWith("#")) {
    return true;
  }
  return /^https?:\/\//i.test(trimmed);
}
