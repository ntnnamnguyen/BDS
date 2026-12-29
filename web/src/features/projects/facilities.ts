import { normalizeVietnameseText } from "@/lib/format";

export type FacilityGroupId =
  | "wellness"
  | "leisure"
  | "community"
  | "operations";

export const FACILITY_CATEGORY_PRESETS = [
  "Sức khỏe & Thể thao",
  "Thư giãn & Giải trí",
  "Cộng đồng & Gia đình",
  "Vận hành & Dịch vụ",
] as const;

export type CanonicalFacilityCategory =
  (typeof FACILITY_CATEGORY_PRESETS)[number];

export const FACILITY_GROUP_LABELS: Record<
  FacilityGroupId,
  CanonicalFacilityCategory
> = {
  wellness: "Sức khỏe & Thể thao",
  leisure: "Thư giãn & Giải trí",
  community: "Cộng đồng & Gia đình",
  operations: "Vận hành & Dịch vụ",
};

export const FACILITY_GROUPS: ReadonlyArray<{
  id: FacilityGroupId;
  label: CanonicalFacilityCategory;
  keywords: readonly string[];
  icons: readonly string[];
}> = [
  {
    id: "wellness",
    label: "Sức khỏe & Thể thao",
    keywords: [
      "suc khoe",
      "the thao",
      "gym",
      "be boi",
      "ho boi",
      "golf",
      "yoga",
      "fitness",
      "spa",
      "thien",
      "chay bo",
      "tennis",
      "pickleball",
      "wellness",
      "sport",
    ],
    icons: ["Dumbbell", "Waves"],
  },
  {
    id: "leisure",
    label: "Thư giãn & Giải trí",
    keywords: [
      "giai tri",
      "thu gian",
      "lounge",
      "cinema",
      "cigar",
      "wine",
      "bar",
      "cafe",
      "thu vien",
      "vuon",
      "canh quan",
      "sky",
      "bbq",
      "am thuc",
      "clubhouse",
    ],
    icons: ["GlassWater", "Monitor", "Trees"],
  },
  {
    id: "community",
    label: "Cộng đồng & Gia đình",
    keywords: [
      "cong dong",
      "gia dinh",
      "giao duc",
      "truong",
      "tre em",
      "kid",
      "quang truong",
      "su kien",
      "sanh",
      "co-working",
      "sinh hoat",
      "san choi",
    ],
    icons: ["Sparkles"],
  },
  {
    id: "operations",
    label: "Vận hành & Dịch vụ",
    keywords: [
      "van hanh",
      "dich vu",
      "an ninh",
      "bao ve",
      "le tan",
      "concierge",
      "ham de xe",
      "bai xe",
      "thang may",
      "compound",
      "smart",
      "quan ly",
      "y te",
    ],
    icons: ["Home"],
  },
];

export const FACILITY_ICON_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "Waves", label: "Hồ bơi / Mặt nước" },
  { value: "Dumbbell", label: "Thể thao / Gym" },
  { value: "GlassWater", label: "Lounge / Ẩm thực" },
  { value: "Trees", label: "Công viên / Cảnh quan" },
  { value: "Monitor", label: "Giải trí / Cinema / Làm việc" },
  { value: "Sparkles", label: "Đặc quyền / Cộng đồng" },
  { value: "Home", label: "Vận hành / Tiện nghi" },
  { value: "Zap", label: "Năng lượng / Tiện ích thông minh" },
];

export function normalizeFacilitySearchText(input: string): string {
  return normalizeVietnameseText(input);
}

function matchGroupByText(text: string): FacilityGroupId | null {
  const normalized = normalizeFacilitySearchText(text);
  if (!normalized) return null;
  for (const group of FACILITY_GROUPS) {
    if (group.keywords.some((kw) => normalized.includes(kw))) {
      return group.id;
    }
  }
  return null;
}

export function resolveFacilityGroup(item: {
  category?: string | null;
  title?: string | null;
  description?: string | null;
  iconName?: string | null;
}): FacilityGroupId {
  if (item.category) {
    const byCategory = matchGroupByText(item.category);
    if (byCategory) return byCategory;
  }

  const byTitleAndDesc = matchGroupByText(
    `${item.title ?? ""} ${item.description ?? ""}`,
  );
  if (byTitleAndDesc) return byTitleAndDesc;

  if (item.iconName) {
    for (const group of FACILITY_GROUPS) {
      if (group.icons.includes(item.iconName)) {
        return group.id;
      }
    }
  }

  return "community";
}

export function getDefaultFacilityIconForCategory(
  category?: string | null,
): string {
  const groupId = category ? matchGroupByText(category) : null;
  switch (groupId) {
    case "wellness":
      return "Dumbbell";
    case "leisure":
      return "GlassWater";
    case "operations":
      return "Home";
    default:
      return "Sparkles";
  }
}
