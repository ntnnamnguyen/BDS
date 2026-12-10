import type {
  FloorPlanBlockData,
  FloorPlanTower,
  FloorPlanUnit,
  FloorPlanZone,
} from "@/features/projects/schemas";

const TOWER_LIKE_TAB_PATTERN =
  /^(tòa|toa|tháp|thap|khu|phân khu|phan khu|tiểu khu|tieu khu|dãy|day|block|tower)\b/i;

/**
 * Normalizes `FloorPlanBlockData` into a consistent `Zone -> Tower -> Plan` tree.
 * Preserves 100% backward compatibility with legacy `{ tabs: [{ tabName, plans }] }` blocks stored in D1.
 */
export function normalizeFloorPlanZones(
  data: FloorPlanBlockData,
): FloorPlanZone[] {
  if (Array.isArray(data.zones) && data.zones.length > 0) {
    return data.zones;
  }

  const legacyTabs = Array.isArray(data.tabs) ? data.tabs : [];
  if (legacyTabs.length === 0) {
    return [];
  }

  const looksLikeTowers = legacyTabs.every((tab) =>
    TOWER_LIKE_TAB_PATTERN.test(tab.tabName.trim()),
  );

  if (looksLikeTowers) {
    const towers: FloorPlanTower[] = legacyTabs.map((tab, index) => ({
      id: `legacy-tower-${index + 1}`,
      name: tab.tabName.trim() || `Tòa ${index + 1}`,
      shortCode: `TÒA ${index + 1}`,
      plans: tab.plans,
    }));

    return [
      {
        id: "legacy-zone-main",
        name: "Phân khu chính",
        towers,
      },
    ];
  }

  const mergedPlans: FloorPlanUnit[] = legacyTabs.flatMap((tab) =>
    tab.plans.map((plan) => {
      const nextUnitType = plan.unitType?.trim() || tab.tabName.trim();
      return nextUnitType ? { ...plan, unitType: nextUnitType } : plan;
    }),
  );

  return [
    {
      id: "legacy-zone-main",
      name: "Phân khu chính",
      towers: [
        {
          id: "legacy-tower-main",
          name: "Mặt bằng điển hình",
          plans: mergedPlans,
        },
      ],
    },
  ];
}

export function summarizeFloorPlanStructure(data: FloorPlanBlockData): {
  zoneCount: number;
  towerCount: number;
  plateCount: number;
  planCount: number;
} {
  const zones = normalizeFloorPlanZones(data);
  let towerCount = 0;
  let plateCount = 0;
  let planCount = 0;

  for (const zone of zones) {
    towerCount += zone.towers.length;
    for (const tower of zone.towers) {
      plateCount += tower.floorPlates?.length ?? 0;
      planCount += tower.plans.length;
    }
  }

  return {
    zoneCount: zones.length,
    towerCount,
    plateCount,
    planCount,
  };
}

export function collectTowerUnitTypes(tower: FloorPlanTower): string[] {
  const seen = new Set<string>();
  for (const plan of tower.plans) {
    const clean = plan.unitType?.trim();
    if (clean) seen.add(clean);
  }
  return Array.from(seen);
}
