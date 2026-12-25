export interface ProjectLifestyleTagGroup {
  id: string;
  label: string;
  tags: readonly string[];
}

export const MAX_PROJECT_TAGS = 6;
export const MAX_PROJECT_TAG_LENGTH = 48;

export const PROJECT_LIFESTYLE_TAG_GROUPS: readonly ProjectLifestyleTagGroup[] =
  [
    {
      id: "model",
      label: "Mô hình & Riêng tư",
      tags: [
        "Đại đô thị đồng bộ",
        "Compound khép kín",
        "Boutique giới hạn",
        "Thang máy riêng",
      ],
    },
    {
      id: "space",
      label: "Không gian & Hạ tầng ở",
      tags: [
        "Mật độ thấp",
        "View hồ / công viên",
        "Không gian sống xanh",
        "Đủ chỗ đỗ ô tô",
      ],
    },
    {
      id: "connectivity",
      label: "Cộng đồng & Kết nối",
      tags: [
        "Cộng đồng Expat",
        "Gần trường quốc tế",
        "Gần tuyến Metro",
        "Tiện ích sinh hoạt đủ",
      ],
    },
    {
      id: "ownership",
      label: "Công năng sở hữu",
      tags: [
        "Tối ưu ở thực",
        "Gia đình đa thế hệ",
        "Dễ cho thuê",
        "Tích sản lõi nội đô",
      ],
    },
  ] as const;

export const PRESET_PROJECT_LIFESTYLE_TAGS: readonly string[] =
  PROJECT_LIFESTYLE_TAG_GROUPS.flatMap((group) => group.tags);

export const QUICK_PROJECT_LIFESTYLE_TAGS: readonly string[] = [
  "Đại đô thị đồng bộ",
  "Mật độ thấp",
  "Đủ chỗ đỗ ô tô",
  "Gần tuyến Metro",
  "Không gian sống xanh",
  "Compound khép kín",
  "Cộng đồng Expat",
  "Dễ cho thuê",
] as const;

export function normalizeProjectTagKey(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
}

export function normalizeProjectTags(
  input: readonly string[] | null | undefined,
  maxTags: number = MAX_PROJECT_TAGS,
): string[] {
  if (!Array.isArray(input) || input.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of input) {
    if (typeof raw !== "string") continue;
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned || cleaned.length > MAX_PROJECT_TAG_LENGTH) continue;
    const key = normalizeProjectTagKey(cleaned);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxTags) break;
  }

  return result;
}

export function matchesProjectTag(
  projectTags: readonly string[] | null | undefined,
  queryTag: string | undefined,
): boolean {
  const needle = queryTag ? normalizeProjectTagKey(queryTag) : "";
  if (!needle) return true;
  if (!Array.isArray(projectTags) || projectTags.length === 0) return false;
  return projectTags.some((tag) => normalizeProjectTagKey(tag) === needle);
}
