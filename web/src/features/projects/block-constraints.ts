import type { ProjectBlockType } from "@/features/projects/schemas";

export const MCP_SINGLETON_BLOCK_TYPES = [
  "PROJECT_OVERVIEW",
  "LOCATION",
  "PRICING_TABLE",
  "FACILITIES_GRID",
  "FLOOR_PLAN",
  "TIMELINE_PROGRESS",
  "FINANCIAL_LAB",
  "SALES_POLICY",
] as const;

export const SINGLETON_PROJECT_BLOCK_TYPES: ReadonlySet<ProjectBlockType> =
  new Set<ProjectBlockType>([...MCP_SINGLETON_BLOCK_TYPES, "LOCATION_MAP"]);

export function normalizeSingletonBlockGroupKey(type: string): string {
  return type === "LOCATION_MAP" ? "LOCATION" : type;
}

export interface DuplicateSingletonBlockHit {
  blockType: string;
  normalizedType: string;
  firstIndex: number;
  duplicateIndex: number;
}

export function findDuplicateSingletonBlock(
  blocks: readonly { type: string }[],
): DuplicateSingletonBlockHit | null {
  const singletonSet = SINGLETON_PROJECT_BLOCK_TYPES as ReadonlySet<string>;
  const seen = new Map<string, number>();

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (!block || !singletonSet.has(block.type)) continue;
    const normalizedType = normalizeSingletonBlockGroupKey(block.type);
    const firstIndex = seen.get(normalizedType);
    if (firstIndex !== undefined) {
      return {
        blockType: block.type,
        normalizedType,
        firstIndex,
        duplicateIndex: i,
      };
    }
    seen.set(normalizedType, i);
  }

  return null;
}
