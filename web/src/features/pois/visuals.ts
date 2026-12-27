import { normalizeVietnameseText } from "@/lib/format";

export const POI_OPERATIONAL_STATUSES = [
  "OPERATIONAL",
  "UNDER_CONSTRUCTION",
  "PLANNED",
] as const;

export type PoiOperationalStatus = (typeof POI_OPERATIONAL_STATUSES)[number];

export const POI_STATUS_META: Record<
  PoiOperationalStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    adminBadgeClass: string;
  }
> = {
  OPERATIONAL: {
    label: "Hiện hữu",
    shortLabel: "Hiện hữu",
    description: "Đã hoàn thành và đang vận hành",
    adminBadgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  UNDER_CONSTRUCTION: {
    label: "Đang thi công",
    shortLabel: "Đang thi công",
    description: "Công trình hoặc hạ tầng đang xây dựng / hoàn thiện",
    adminBadgeClass:
      "border-amber-200 bg-amber-50 text-amber-800",
  },
  PLANNED: {
    label: "Quy hoạch",
    shortLabel: "Quy hoạch",
    description: "Đã phê duyệt quy hoạch hoặc chuẩn bị triển khai",
    adminBadgeClass:
      "border-sky-200 bg-sky-50 text-sky-800",
  },
};

export interface PoiCategoryColorPair {
  light: string;
  dark: string;
}

export const POI_CATEGORY_COLORS = {
  "Hạ tầng kết nối": { light: "#2563EB", dark: "#60A5FA" },
  "Giáo dục & Tiện ích": { light: "#6D28D9", dark: "#A78BFA" },
  "Y tế & Sức khỏe": { light: "#DC2626", dark: "#F87171" },
  "Mua sắm & Giải trí": { light: "#B45309", dark: "#F59E0B" },
  "Công viên & Cảnh quan": { light: "#15803D", dark: "#4ADE80" },
  "Trung tâm & Hành chính": { light: "#475569", dark: "#CBD5E1" },
} as const satisfies Record<string, PoiCategoryColorPair>;

export type CanonicalPoiCategory = keyof typeof POI_CATEGORY_COLORS;

const FALLBACK_CATEGORY_COLOR: PoiCategoryColorPair =
  POI_CATEGORY_COLORS["Trung tâm & Hành chính"];

const CATEGORY_KEYWORD_RULES: ReadonlyArray<{
  category: CanonicalPoiCategory;
  keywords: readonly string[];
  match?: (normalized: string) => boolean;
}> = [
  {
    category: "Y tế & Sức khỏe",
    keywords: [
      "y te",
      "suc khoe",
      "benh vien",
      "vinmec",
      "hong ngoc",
      "bach mai",
      "viet duc",
      "thu cuc",
      "medlatec",
      "phong kham",
      "clinic",
      "hospital",
    ],
  },
  {
    category: "Giáo dục & Tiện ích",
    keywords: [
      "giao duc",
      "truong",
      "unis",
      "dewey",
      "vinschool",
      "wellspring",
      "olympia",
      "marie curie",
      "chu van an",
      "amsterdam",
      "dai hoc",
      "hoc vien",
      "tieu hoc",
      "thpt",
      "thcs",
      "mam non",
      "nha tre",
    ],
  },
  {
    category: "Mua sắm & Giải trí",
    keywords: [
      "mua sam",
      "giai tri",
      "thuong mai",
      "tttm",
      "lotte",
      "vincom",
      "aeon",
      "mega mall",
      "big c",
      "sieu thi",
      "cho ",
      "golf",
      "nha hat",
      "cinema",
      "rap chieu",
    ],
  },
  {
    category: "Công viên & Cảnh quan",
    keywords: [
      "cong vien",
      "ho guom",
      "ho hoan kiem",
      "ho thien nga",
      "ho dieu hoa",
      "ho nuoc",
      "vuon hoa",
      "bach thao",
      "canh quan",
      "sinh thai",
      "song hong",
    ],
    match: (normalized) =>
      normalized.includes("ho tay") && !normalized.includes("tay ho tay"),
  },
  {
    category: "Hạ tầng kết nối",
    keywords: [
      "ga metro",
      "metro",
      "san bay",
      "noi bai",
      "cau ",
      "vanh dai",
      "cao toc",
      "quoc lo",
      "nut giao",
      "dai lo",
      "nha ga",
      "ben xe",
      "ha tang",
      "giao thong",
    ],
  },
  {
    category: "Trung tâm & Hành chính",
    keywords: [
      "bo ngoai giao",
      "bo nganh",
      "hanh chinh",
      "ubnd",
      "dai su quan",
      "trung tam",
      "hoan kiem",
      "ba dinh",
      "cbd",
      "samsung",
      "kdt ",
      "khu do thi",
      "starlake",
      "ngoai giao doan",
      "ciputra",
      "tay ho tay",
      "van phong",
    ],
  },
];

/** Safely normalizes an untrusted status string to one of the 3 canonical POI statuses. */
export function normalizePoiOperationalStatus(
  value: unknown,
): PoiOperationalStatus {
  if (
    value === "OPERATIONAL" ||
    value === "UNDER_CONSTRUCTION" ||
    value === "PLANNED"
  ) {
    return value;
  }
  return "OPERATIONAL";
}

/** Infers POI operational status from legacy bracketed note prefixes (e.g. `[Đang thi công]`). */
export function inferPoiStatusFromNote(
  note: string | null | undefined,
): PoiOperationalStatus {
  const trimmed = note?.trim() ?? "";
  if (!trimmed) return "OPERATIONAL";
  if (/^\[(Đang thi công|Đang hoàn thiện|Đang triển khai)\]/i.test(trimmed)) {
    return "UNDER_CONSTRUCTION";
  }
  if (/^\[(Quy hoạch|Chuẩn bị triển khai)\]/i.test(trimmed)) {
    return "PLANNED";
  }
  return "OPERATIONAL";
}

/**
 * Resolves POI operational status for LocationBlock items.
 * Preserves explicit status values; for legacy untyped items, infers status from markers like `(dự kiến)`.
 */
export function resolvePoiItemStatus(
  rawStatus: unknown,
  poiName?: string | null,
): PoiOperationalStatus {
  if (
    rawStatus === "OPERATIONAL" ||
    rawStatus === "UNDER_CONSTRUCTION" ||
    rawStatus === "PLANNED"
  ) {
    return rawStatus;
  }

  const trimmed = poiName?.trim() ?? "";
  if (!trimmed) return "OPERATIONAL";

  if (
    /\[(Đang thi công|Đang hoàn thiện|Đang triển khai)\]|\b(đang thi công|đang hoàn thiện|đang triển khai)\b/i.test(
      trimmed,
    )
  ) {
    return "UNDER_CONSTRUCTION";
  }
  if (
    /\[(Quy hoạch|Chuẩn bị triển khai)\]|\b(dự kiến|quy hoạch|chuẩn bị triển khai|chờ triển khai)\b/i.test(
      trimmed,
    )
  ) {
    return "PLANNED";
  }

  return "OPERATIONAL";
}

function matchExactCanonicalCategory(
  value: string | null | undefined,
): CanonicalPoiCategory | null {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  if (trimmed in POI_CATEGORY_COLORS) {
    return trimmed as CanonicalPoiCategory;
  }

  const normalized = normalizeVietnameseText(trimmed);
  for (const key of Object.keys(POI_CATEGORY_COLORS) as CanonicalPoiCategory[]) {
    if (normalizeVietnameseText(key) === normalized) {
      return key;
    }
  }
  return null;
}

/** Infers the best matching canonical POI category from any label or POI name. */
export function matchCanonicalPoiCategory(
  text: string | null | undefined,
): CanonicalPoiCategory | null {
  const exact = matchExactCanonicalCategory(text);
  if (exact) return exact;
  if (!text?.trim()) return null;

  const normalized = normalizeVietnameseText(text);
  for (const rule of CATEGORY_KEYWORD_RULES) {
    if (
      rule.keywords.some((kw) => normalized.includes(kw)) ||
      rule.match?.(normalized)
    ) {
      return rule.category;
    }
  }

  if (normalized.includes("ket noi")) {
    return "Hạ tầng kết nối";
  }
  if (normalized.includes("tien ich")) {
    return "Giáo dục & Tiện ích";
  }
  return null;
}

/**
 * Resolves the canonical category for a project POI item:
 * 1) Explicit canonical category (e.g. copied from Admin POI catalog)
 * 2) Semantic match from POI name (handles mixed legacy groups like "Kết nối vùng")
 * 3) Fallback match on custom category / groupName -> "Trung tâm & Hành chính".
 */
export function resolvePoiItemCategory(
  rawCategory: string | null | undefined,
  poiName?: string | null,
  groupName?: string | null,
): CanonicalPoiCategory {
  return (
    matchExactCanonicalCategory(rawCategory) ??
    matchCanonicalPoiCategory(poiName) ??
    matchCanonicalPoiCategory(rawCategory) ??
    matchCanonicalPoiCategory(groupName) ??
    "Trung tâm & Hành chính"
  );
}

/** Returns deduplicated canonical categories present across items in a group, preserving order. */
export function resolvePoiGroupCategories(
  items: ReadonlyArray<{
    category?: string | null;
    name?: string | null;
  }>,
  groupName?: string | null,
): CanonicalPoiCategory[] {
  const seen = new Set<CanonicalPoiCategory>();
  for (const item of items) {
    seen.add(resolvePoiItemCategory(item.category, item.name, groupName));
  }
  if (seen.size === 0 && groupName) {
    seen.add(resolvePoiItemCategory(null, null, groupName));
  }
  return [...seen];
}

/** Resolves the editorial category color pair (`light` / `dark`) for any canonical or legacy group label. */
export function resolvePoiCategoryColorPair(
  categoryOrGroupName: string | null | undefined,
): PoiCategoryColorPair {
  const canonical = matchCanonicalPoiCategory(categoryOrGroupName);
  return canonical ? POI_CATEGORY_COLORS[canonical] : FALLBACK_CATEGORY_COLOR;
}

/** Returns the crisp hex color for a POI category suited to Light or Dark/Satellite surfaces. */
export function resolvePoiCategoryColor(
  categoryOrGroupName: string | null | undefined,
  useDarkOrSatellitePalette = false,
): string {
  const pair = resolvePoiCategoryColorPair(categoryOrGroupName);
  return useDarkOrSatellitePalette ? pair.dark : pair.light;
}
