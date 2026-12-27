import type { ProjectBlock } from "@/features/projects/schemas";

const KNOWN_PROJECT_BLOCK_TYPES = new Set<string>([
  "HERO",
  "PROJECT_OVERVIEW",
  "LOCATION",
  "LOCATION_MAP",
  "PRICING_TABLE",
  "FINANCIAL_LAB",
  "RICH_TEXT",
  "IMAGE_GALLERY",
  "FACILITIES_GRID",
  "FLOOR_PLAN",
  "TIMELINE_PROGRESS",
  "RELATED_PROJECTS",
  "SALES_POLICY",
]);

/**
 * Lightweight client guard for server-validated project blocks so tabs
 * do not pull full `zod` block schemas into public browser bundles.
 */
export function isKnownProjectBlock(input: unknown): input is ProjectBlock {
  if (typeof input !== "object" || input === null) return false;
  const candidate = input as Record<string, unknown>;
  return (
    typeof candidate.type === "string" &&
    KNOWN_PROJECT_BLOCK_TYPES.has(candidate.type) &&
    "data" in candidate
  );
}
