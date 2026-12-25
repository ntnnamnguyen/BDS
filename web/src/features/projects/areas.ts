export interface AreaViewport {
  readonly lat: number;
  readonly lng: number;
  readonly zoom: number;
}

export const HANOI_AREA_KEYS = [
  "tay_ho",
  "starlake",
  "ciputra",
  "ngoai_giao_doan",
  "ba_dinh",
  "hoan_kiem",
  "dong_da",
  "hai_ba_trung",
  "cau_giay",
  "nam_tu_liem",
  "bac_tu_liem",
  "thanh_xuan",
  "ha_dong",
  "hoai_duc",
  "long_bien",
  "gia_lam",
  "dong_anh",
  "hoang_mai",
] as const;

export type HanoiAreaKey = (typeof HANOI_AREA_KEYS)[number];

export interface HanoiAreaDefinition {
  readonly key: HanoiAreaKey;
  readonly label: string;
  readonly shortLabel?: string;
  readonly groupId: string;
  readonly aliases: readonly string[];
  readonly locationAliases?: readonly string[];
  readonly excludeKeywords?: readonly string[];
  readonly viewport: AreaViewport;
}

export interface HanoiAreaGroup {
  readonly id: string;
  readonly label: string;
  readonly areas: readonly HanoiAreaDefinition[];
}

export const HANOI_DEFAULT_VIEWPORT: AreaViewport = {
  lat: 21.035,
  lng: 105.815,
  zoom: 11.4,
};

/**
 * Single source of truth for Hanoi-wide project areas (4 groups x 18 areas).
 * Sub-areas like Quảng An / Phú Thượng are folded into `tay_ho.aliases`;
 * legacy URL queries continue to match via fallback in `filters.ts`.
 */
export const HANOI_AREA_GROUPS: readonly HanoiAreaGroup[] = [
  {
    id: "tay-ho",
    label: "Tây Hồ & Tây Hồ Tây",
    areas: [
      {
        key: "tay_ho",
        label: "Tây Hồ",
        groupId: "tay-ho",
        aliases: [
          "tay ho",
          "quang an",
          "xuan dieu",
          "phu thuong",
          "nhat tan",
          "tu lien",
          "thuy khue",
          "phuong buoi",
          "duong buoi",
          "cho buoi",
        ],
        locationAliases: ["buoi"],
        excludeKeywords: ["tay ho tay"],
        viewport: { lat: 21.066, lng: 105.815, zoom: 13.4 },
      },
      {
        key: "starlake",
        label: "Starlake Tây Hồ Tây",
        shortLabel: "Starlake",
        groupId: "tay-ho",
        aliases: ["starlake", "tay ho tay"],
        viewport: { lat: 21.057, lng: 105.788, zoom: 14.2 },
      },
      {
        key: "ciputra",
        label: "Ciputra",
        groupId: "tay-ho",
        aliases: ["ciputra", "nam thang long"],
        viewport: { lat: 21.077, lng: 105.804, zoom: 14.0 },
      },
      {
        key: "ngoai_giao_doan",
        label: "Ngoại Giao Đoàn",
        groupId: "tay-ho",
        aliases: ["ngoai giao doan"],
        viewport: { lat: 21.066, lng: 105.796, zoom: 14.4 },
      },
    ],
  },
  {
    id: "inner-core",
    label: "Nội đô lõi",
    areas: [
      {
        key: "ba_dinh",
        label: "Ba Đình",
        groupId: "inner-core",
        aliases: [
          "ba dinh",
          "kim ma",
          "lieu giai",
          "giang vo",
          "doi can",
          "ngoc khanh",
        ],
        viewport: { lat: 21.035, lng: 105.819, zoom: 13.8 },
      },
      {
        key: "hoan_kiem",
        label: "Hoàn Kiếm",
        groupId: "inner-core",
        aliases: [
          "hoan kiem",
          "hang bai",
          "tran hung dao",
          "ly thuong kiet",
        ],
        viewport: { lat: 21.0288, lng: 105.8525, zoom: 14.2 },
      },
      {
        key: "dong_da",
        label: "Đống Đa",
        groupId: "inner-core",
        aliases: [
          "dong da",
          "lang ha",
          "thai ha",
          "nguyen chi thanh",
          "xa dan",
        ],
        viewport: { lat: 21.017, lng: 105.826, zoom: 13.8 },
      },
      {
        key: "hai_ba_trung",
        label: "Hai Bà Trưng",
        groupId: "inner-core",
        aliases: [
          "hai ba trung",
          "minh khai",
          "times city",
          "bach mai",
          "pho hue",
          "ba trieu",
        ],
        viewport: { lat: 21.006, lng: 105.857, zoom: 13.6 },
      },
    ],
  },
  {
    id: "west-south",
    label: "Phía Tây & Nam",
    areas: [
      {
        key: "cau_giay",
        label: "Cầu Giấy",
        groupId: "west-south",
        aliases: [
          "cau giay",
          "trung hoa",
          "nhan chinh",
          "dich vong",
          "yen hoa",
          "mai dich",
          "trung kinh",
        ],
        viewport: { lat: 21.031, lng: 105.79, zoom: 13.6 },
      },
      {
        key: "nam_tu_liem",
        label: "Nam Từ Liêm",
        groupId: "west-south",
        aliases: [
          "nam tu liem",
          "my dinh",
          "smart city",
          "tay mo",
          "dai mo",
          "me tri",
          "phung khoang",
        ],
        viewport: { lat: 21.014, lng: 105.764, zoom: 13.2 },
      },
      {
        key: "bac_tu_liem",
        label: "Bắc Từ Liêm",
        groupId: "west-south",
        aliases: ["bac tu liem", "co nhue", "phu dien", "dong ngac"],
        viewport: { lat: 21.065, lng: 105.762, zoom: 13.0 },
      },
      {
        key: "thanh_xuan",
        label: "Thanh Xuân",
        groupId: "west-south",
        aliases: [
          "thanh xuan",
          "nguyen tuan",
          "le van luong",
          "khuat duy tien",
          "royal city",
          "ha dinh",
        ],
        viewport: { lat: 20.997, lng: 105.805, zoom: 13.8 },
      },
      {
        key: "ha_dong",
        label: "Hà Đông",
        groupId: "west-south",
        aliases: [
          "ha dong",
          "van phu",
          "van quan",
          "duong noi",
          "mo lao",
          "an hung",
          "la khe",
        ],
        viewport: { lat: 20.971, lng: 105.775, zoom: 13.0 },
      },
      {
        key: "hoai_duc",
        label: "Hoài Đức",
        groupId: "west-south",
        aliases: [
          "hoai duc",
          "an khanh",
          "splendora",
          "geleximco",
          "hinode",
          "van canh",
          "kim chung",
        ],
        viewport: { lat: 21.018, lng: 105.715, zoom: 12.8 },
      },
    ],
  },
  {
    id: "east-north",
    label: "Phía Đông & Bắc sông Hồng",
    areas: [
      {
        key: "long_bien",
        label: "Long Biên",
        groupId: "east-north",
        aliases: [
          "long bien",
          "viet hung",
          "sai dong",
          "bo de",
          "vinhomes riverside",
          "ngoc thuy",
          "thach ban",
        ],
        viewport: { lat: 21.04, lng: 105.895, zoom: 13.0 },
      },
      {
        key: "gia_lam",
        label: "Gia Lâm",
        groupId: "east-north",
        aliases: [
          "gia lam",
          "ocean park",
          "trau quy",
          "da ton",
          "kieu ky",
          "duong xa",
        ],
        viewport: { lat: 21.006, lng: 105.943, zoom: 12.8 },
      },
      {
        key: "dong_anh",
        label: "Đông Anh",
        groupId: "east-north",
        aliases: [
          "dong anh",
          "co loa",
          "global gate",
          "vinhomes co loa",
          "vinh ngoc",
          "hai boi",
        ],
        viewport: { lat: 21.116, lng: 105.845, zoom: 12.6 },
      },
      {
        key: "hoang_mai",
        label: "Hoàng Mai",
        groupId: "east-north",
        aliases: [
          "hoang mai",
          "linh dam",
          "gamuda",
          "yen so",
          "dinh cong",
          "tam trinh",
          "tan mai",
        ],
        viewport: { lat: 20.976, lng: 105.855, zoom: 13.2 },
      },
    ],
  },
] as const;

export const HANOI_AREAS: readonly HanoiAreaDefinition[] =
  HANOI_AREA_GROUPS.flatMap((group) => group.areas);

export const HANOI_AREA_NAMES: readonly string[] = HANOI_AREAS.map(
  (area) => area.label,
);

export const HANOI_AREA_VIEWPORTS: Readonly<Record<string, AreaViewport>> =
  Object.fromEntries(HANOI_AREAS.map((area) => [area.label, area.viewport]));

export function normalizeAreaTextKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const AREA_BY_LOOKUP_KEY = new Map<string, HanoiAreaDefinition>();
for (const area of HANOI_AREAS) {
  AREA_BY_LOOKUP_KEY.set(normalizeAreaTextKey(area.key), area);
  AREA_BY_LOOKUP_KEY.set(normalizeAreaTextKey(area.label), area);
  if (area.shortLabel) {
    AREA_BY_LOOKUP_KEY.set(normalizeAreaTextKey(area.shortLabel), area);
  }
}

/**
 * Resolves a canonical Hanoi area strictly by `key`, `label`, or `shortLabel`
 * (never by `aliases`, keeping legacy sub-area queries like `"Quảng An"` distinct).
 */
export function findHanoiAreaByKeyOrLabel(
  raw: string | null | undefined,
): HanoiAreaDefinition | null {
  if (!raw) return null;
  const key = normalizeAreaTextKey(raw);
  if (!key) return null;
  return AREA_BY_LOOKUP_KEY.get(key) ?? null;
}

export function getHanoiAreaLabel(
  areaKey: string | null | undefined,
): string | null {
  return findHanoiAreaByKeyOrLabel(areaKey)?.label ?? null;
}

export function normalizeProjectAreaKeyInput(raw: unknown): HanoiAreaKey | null {
  if (typeof raw !== "string") return null;
  return findHanoiAreaByKeyOrLabel(raw)?.key ?? null;
}

function toAreaTokenText(value: string): string {
  return normalizeAreaTextKey(value)
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripExcludedKeywords(
  tokenText: string,
  excludeKeywords: readonly string[] | undefined,
): string {
  if (!tokenText || !excludeKeywords || excludeKeywords.length === 0) {
    return tokenText;
  }
  let padded = ` ${tokenText} `;
  for (const excluded of excludeKeywords) {
    const excludedTokens = toAreaTokenText(excluded);
    if (!excludedTokens) continue;
    const target = ` ${excludedTokens} `;
    while (padded.includes(target)) {
      padded = padded.split(target).join(" ");
    }
  }
  return padded.replace(/\s+/g, " ").trim();
}

function hasAreaTokenMatch(cleanedTokenText: string, keyword: string): boolean {
  const kwTokens = toAreaTokenText(keyword);
  if (!cleanedTokenText || !kwTokens) return false;
  return ` ${cleanedTokenText} `.includes(` ${kwTokens} `);
}

/**
 * Matches an unkeyed project's location/text fields against a canonical Hanoi area
 * using word-boundary tokens and `excludeKeywords` (`locationAliases` apply strictly to `location`).
 */
export function matchesHanoiAreaText(
  area: HanoiAreaDefinition,
  fields: {
    location?: string | null;
    textFields?: readonly (string | null | undefined)[];
    includeLabel?: boolean;
  },
): boolean {
  const baseKeywords = fields.includeLabel
    ? [area.label, ...area.aliases]
    : area.aliases;

  if (typeof fields.location === "string" && fields.location.trim()) {
    const cleanedLocation = stripExcludedKeywords(
      toAreaTokenText(fields.location),
      area.excludeKeywords,
    );
    const locationKeywords = area.locationAliases
      ? [...baseKeywords, ...area.locationAliases]
      : baseKeywords;
    if (
      locationKeywords.some((kw) => hasAreaTokenMatch(cleanedLocation, kw))
    ) {
      return true;
    }
  }

  for (const raw of fields.textFields ?? []) {
    if (typeof raw !== "string" || !raw.trim()) continue;
    const cleaned = stripExcludedKeywords(
      toAreaTokenText(raw),
      area.excludeKeywords,
    );
    if (baseKeywords.some((kw) => hasAreaTokenMatch(cleaned, kw))) {
      return true;
    }
  }

  return false;
}

const QUICK_HANOI_AREA_KEYS: readonly HanoiAreaKey[] = [
  "tay_ho",
  "starlake",
  "ciputra",
  "cau_giay",
  "nam_tu_liem",
  "thanh_xuan",
  "long_bien",
  "dong_anh",
];

export const QUICK_HANOI_AREA_CHIPS: readonly {
  readonly value: string;
  readonly label: string;
}[] = QUICK_HANOI_AREA_KEYS.map((key) => {
  const area = findHanoiAreaByKeyOrLabel(key);
  if (!area) {
    return { value: key, label: key };
  }
  return {
    value: area.label,
    label: area.shortLabel ?? area.label,
  };
});

export const HOME_HANOI_AREA_TABS: readonly {
  readonly label: string;
  readonly area: string;
}[] = [
  { label: "Toàn Hà Nội", area: "" },
  { label: "Tây Hồ", area: "Tây Hồ" },
  { label: "Cầu Giấy", area: "Cầu Giấy" },
  { label: "Nam Từ Liêm", area: "Nam Từ Liêm" },
  { label: "Đông Anh", area: "Đông Anh" },
] as const;
