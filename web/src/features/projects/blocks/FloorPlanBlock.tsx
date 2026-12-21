"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Map as MapIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  FloorPlanTowerHeader,
  type BlueprintViewMode,
} from "@/features/projects/blocks/floor-plan/FloorPlanTowerHeader";
import {
  FloorPlanOverviewViews,
  FloorPlanUnitControlBar,
  FloorPlanUnitSidebar,
  FloorPlanUnitStage,
} from "@/features/projects/blocks/floor-plan/FloorPlanViews";
import { FloorPlanZoneSelector } from "@/features/projects/blocks/floor-plan/FloorPlanZoneSelector";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import {
  collectTowerUnitTypes,
  normalizeFloorPlanZones,
  type FloorPlanSelectableUnit,
} from "@/features/projects/floor-plan";
import type {
  FloorPlanBlockData,
  FloorPlanTower,
  FloorPlanZone,
} from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

function findUnitLocation(
  zones: readonly FloorPlanZone[],
  unitId?: string,
): { zoneIdx: number; towerIdx: number; planIdx: number } | null {
  const targetId = unitId?.trim();
  if (!targetId) return null;

  for (let zoneIdx = 0; zoneIdx < zones.length; zoneIdx += 1) {
    const towers = zones[zoneIdx]?.towers ?? [];
    for (let towerIdx = 0; towerIdx < towers.length; towerIdx += 1) {
      const plans = towers[towerIdx]?.plans ?? [];
      const planIdx = plans.findIndex((plan) => plan.id === targetId);
      if (planIdx >= 0) {
        return { zoneIdx, towerIdx, planIdx };
      }
    }
  }

  return null;
}

function resolveEffectiveViewMode(
  requested: BlueprintViewMode,
  options: {
    hasMasterPlan: boolean;
    hasFloorPlates: boolean;
    hasPlans: boolean;
  },
): BlueprintViewMode {
  if (requested === "masterPlan" && options.hasMasterPlan) return "masterPlan";
  if (requested === "floorPlate" && options.hasFloorPlates) return "floorPlate";
  if (options.hasPlans) return "unit";
  if (options.hasFloorPlates) return "floorPlate";
  if (options.hasMasterPlan) return "masterPlan";
  return "unit";
}

function buildTowerSpecs(tower: FloorPlanTower) {
  return [
    tower.floors?.trim()
      ? { label: "Quy mô tầng", value: tower.floors.trim() }
      : null,
    tower.unitsPerFloor?.trim()
      ? { label: "Mật độ bố trí", value: tower.unitsPerFloor.trim() }
      : null,
    tower.elevators?.trim()
      ? { label: "Giao thông đứng", value: tower.elevators.trim() }
      : null,
    tower.handoverStandard?.trim()
      ? { label: "Tiêu chuẩn", value: tower.handoverStandard.trim() }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);
}

export function FloorPlanBlock({
  data,
  selectedUnitId,
  unitSelectionNonce = 0,
  onSelectUnitForFinancialLab,
  leadContext,
}: {
  data: FloorPlanBlockData;
  selectedUnitId?: string;
  unitSelectionNonce?: number;
  onSelectUnitForFinancialLab?: (unit: FloorPlanSelectableUnit) => void;
  leadContext?: ProjectBlockLeadContext;
}) {
  const zones = useMemo(() => normalizeFloorPlanZones(data), [data]);

  const selectionKey = `${selectedUnitId ?? ""}:${unitSelectionNonce}`;
  const [prevSelectionKey, setPrevSelectionKey] = useState(selectionKey);
  const [activeZoneIdx, setActiveZoneIdx] = useState(
    () => findUnitLocation(zones, selectedUnitId)?.zoneIdx ?? 0,
  );
  const [activeTowerIdx, setActiveTowerIdx] = useState(
    () => findUnitLocation(zones, selectedUnitId)?.towerIdx ?? 0,
  );
  const [activeUnitType, setActiveUnitType] = useState<string>("ALL");
  const [activePlanIdx, setActivePlanIdx] = useState(
    () => findUnitLocation(zones, selectedUnitId)?.planIdx ?? 0,
  );
  const [activePlateIdx, setActivePlateIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [requestedViewMode, setRequestedViewMode] =
    useState<BlueprintViewMode>("unit");

  if (selectionKey !== prevSelectionKey) {
    setPrevSelectionKey(selectionKey);
    const nextLocation = findUnitLocation(zones, selectedUnitId);
    if (nextLocation) {
      setActiveZoneIdx(nextLocation.zoneIdx);
      setActiveTowerIdx(nextLocation.towerIdx);
      setActiveUnitType("ALL");
      setActivePlanIdx(nextLocation.planIdx);
      setActiveImageIdx(0);
      setRequestedViewMode("unit");
    }
  }

  const currentZone = zones[activeZoneIdx] ?? zones[0];
  const towers = currentZone?.towers ?? [];
  const currentTower = towers[activeTowerIdx] ?? towers[0];

  const unitTypes = useMemo(
    () => (currentTower ? collectTowerUnitTypes(currentTower) : []),
    [currentTower],
  );

  const effectiveUnitType =
    activeUnitType === "ALL" || unitTypes.includes(activeUnitType)
      ? activeUnitType
      : "ALL";

  const filteredPlans = useMemo(() => {
    const allPlans = currentTower?.plans ?? [];
    if (effectiveUnitType === "ALL") return allPlans;
    return allPlans.filter(
      (plan) => plan.unitType?.trim() === effectiveUnitType,
    );
  }, [currentTower, effectiveUnitType]);

  if (!currentZone || !currentTower) return null;

  const floorPlates = currentTower.floorPlates ?? [];
  const activeMasterPlan =
    currentZone.masterPlanImage ?? data.masterPlanImage ?? undefined;

  const effectiveViewMode = resolveEffectiveViewMode(requestedViewMode, {
    hasMasterPlan: Boolean(activeMasterPlan),
    hasFloorPlates: floorPlates.length > 0,
    hasPlans: filteredPlans.length > 0,
  });

  const currentPlan = filteredPlans[activePlanIdx] ?? filteredPlans[0];
  const currentPlate = floorPlates[activePlateIdx] ?? floorPlates[0];

  if (effectiveViewMode === "unit" && !currentPlan) return null;

  const hasMultipleZones = zones.length > 1;
  const towerSpecItems = buildTowerSpecs(currentTower);
  const showTowerHeaderPanel =
    towers.length > 1 ||
    towerSpecItems.length > 0 ||
    Boolean(currentTower.summary?.trim()) ||
    floorPlates.length > 0 ||
    Boolean(activeMasterPlan);

  const handleSelectZone = (zoneIndex: number) => {
    setActiveZoneIdx(zoneIndex);
    setActiveTowerIdx(0);
    setActiveUnitType("ALL");
    setActivePlanIdx(0);
    setActivePlateIdx(0);
    setActiveImageIdx(0);
  };

  const handleSelectTower = (towerIndex: number) => {
    setActiveTowerIdx(towerIndex);
    setActiveUnitType("ALL");
    setActivePlanIdx(0);
    setActivePlateIdx(0);
    setActiveImageIdx(0);
    if (requestedViewMode === "masterPlan") {
      setRequestedViewMode("unit");
    }
  };

  const handleSelectUnitType = (nextType: string) => {
    setActiveUnitType(nextType);
    setActivePlanIdx(0);
    setActiveImageIdx(0);
    setRequestedViewMode("unit");
  };

  const handleSelectPlan = (planIndex: number) => {
    setActivePlanIdx(planIndex);
    setActiveImageIdx(0);
    setRequestedViewMode("unit");
  };

  const handleJumpToPlan = (planId: string) => {
    setActiveUnitType("ALL");
    const targetIdx = currentTower.plans.findIndex((item) => item.id === planId);
    setActivePlanIdx(targetIdx >= 0 ? targetIdx : 0);
    setActiveImageIdx(0);
    setRequestedViewMode("unit");
  };

  const planImages =
    currentPlan && currentPlan.images.length > 0
      ? currentPlan.images
      : [
          {
            src: "/images/project-fallback.svg",
            alt: currentPlan?.title || "Mặt bằng",
          },
        ];

  return (
    <section
      id="floor-plan"
      className="border-y border-tlc-border bg-tlc-surface py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <p className="font-sans text-xs font-medium text-tlc-pine">
              {data.tagline?.trim() || "Quy hoạch phân khu & Mặt bằng kiến trúc"}
            </p>
            <h2 className="font-heading text-3xl font-normal leading-tight text-tlc-ink md:text-5xl">
              {data.heading}
            </h2>
            {data.description && (
              <p className="font-sans text-sm leading-relaxed text-tlc-body md:text-base">
                {data.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeMasterPlan && (
              <button
                type="button"
                onClick={() =>
                  setRequestedViewMode(
                    effectiveViewMode === "masterPlan" ? "unit" : "masterPlan",
                  )
                }
                className={cn(
                  "inline-flex h-11 cursor-pointer items-center gap-2 rounded-[4px] border px-5 font-sans text-xs font-medium transition-colors",
                  effectiveViewMode === "masterPlan"
                    ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                    : "border-tlc-border-strong bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
                )}
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {effectiveViewMode === "masterPlan"
                  ? "Đang xem tổng mặt bằng"
                  : "Mặt bằng tổng thể"}
              </button>
            )}

            <Button
              asChild
              variant="outline"
              className="h-11 rounded-[4px] border-tlc-border-strong bg-transparent px-5 font-sans text-xs font-medium text-tlc-ink hover:border-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on"
            >
              <Link href="/contact">
                Tải bộ bản vẽ chi tiết
                <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {hasMultipleZones && (
          <FloorPlanZoneSelector
            zones={zones}
            activeZoneIdx={activeZoneIdx}
            onSelectZone={handleSelectZone}
          />
        )}

        {showTowerHeaderPanel && (
          <FloorPlanTowerHeader
            currentZone={currentZone}
            currentTower={currentTower}
            towers={towers}
            activeTowerIdx={activeTowerIdx}
            floorPlates={floorPlates}
            activeMasterPlan={activeMasterPlan}
            effectiveViewMode={effectiveViewMode}
            towerSpecItems={towerSpecItems}
            onSelectTower={handleSelectTower}
            onSelectViewMode={setRequestedViewMode}
          />
        )}

        {effectiveViewMode !== "unit" && (
          <FloorPlanOverviewViews
            mode={effectiveViewMode}
            heading={data.heading}
            currentZone={currentZone}
            currentTower={currentTower}
            towers={towers}
            activeMasterPlan={activeMasterPlan}
            floorPlates={floorPlates}
            currentPlate={currentPlate}
            activePlateIdx={activePlateIdx}
            onSelectPlate={setActivePlateIdx}
            onSelectTowerForUnits={(towerIndex) => {
              handleSelectTower(towerIndex);
              setRequestedViewMode("unit");
            }}
            onJumpToPlan={handleJumpToPlan}
          />
        )}

        {effectiveViewMode === "unit" && currentPlan && (
          <>
            <FloorPlanUnitControlBar
              currentZone={currentZone}
              currentTower={currentTower}
              unitTypes={unitTypes}
              effectiveUnitType={effectiveUnitType}
              filteredPlans={filteredPlans}
              activePlanIdx={activePlanIdx}
              hasFloorPlates={floorPlates.length > 0}
              onSelectUnitType={handleSelectUnitType}
              onSelectPlan={handleSelectPlan}
              onShowFloorPlates={() => setRequestedViewMode("floorPlate")}
            />

            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-6">
              <FloorPlanUnitSidebar
                hasMultipleZones={hasMultipleZones}
                currentZone={currentZone}
                currentTower={currentTower}
                currentPlan={currentPlan}
                onSelectUnitForFinancialLab={onSelectUnitForFinancialLab}
                leadContext={leadContext}
              />

              <FloorPlanUnitStage
                currentTower={currentTower}
                currentPlan={currentPlan}
                planImages={planImages}
                activeImageIdx={
                  activeImageIdx >= 0 && activeImageIdx < planImages.length
                    ? activeImageIdx
                    : 0
                }
                onSelectImage={setActiveImageIdx}
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
