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
      id: "segment",
      label: "Phân khúc & Định vị",
      tags: [
        "Hạng sang",
        "Siêu sang",
        "Biệt thự di sản",
        "Compound khép kín",
      ],
    },
    {
      id: "environment",
      label: "Không gian & Môi trường sống",
      tags: [
        "Không gian sống xanh",
        "Ven hồ Tây",
        "Mật độ thấp",
        "View hồ / công viên",
      ],
    },
    {
      id: "community",
      label: "Cộng đồng & Kết nối",
      tags: [
        "Cộng đồng Expat",
        "Gần trường quốc tế",
        "Gần tuyến Metro",
        "Phù hợp gia đình đa thế hệ",
      ],
    },
  ] as const;

export const PRESET_PROJECT_LIFESTYLE_TAGS: readonly string[] =
  PROJECT_LIFESTYLE_TAG_GROUPS.flatMap((group) => group.tags);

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
