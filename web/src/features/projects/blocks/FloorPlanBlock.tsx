"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Compass,
  Layers,
  Map as MapIcon,
  Maximize2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { SafeImage } from "@/components/ui/safe-image";
import { ProjectWatchlistWidget } from "@/features/leads/components/ProjectWatchlistWidget";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import { formatVND } from "@/features/investment/calculator";
import {
  collectTowerUnitTypes,
  normalizeFloorPlanZones,
  type FloorPlanSelectableUnit,
} from "@/features/projects/floor-plan";
import { getProjectImageSource } from "@/features/projects/image";
import type { FloorPlanBlockData } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

type BlueprintViewMode = "unit" | "floorPlate" | "masterPlan";

export function FloorPlanBlock({
  data,
  onSelectUnitForFinancialLab,
  leadContext,
}: {
  data: FloorPlanBlockData;
  onSelectUnitForFinancialLab?: (unit: FloorPlanSelectableUnit) => void;
  leadContext?: ProjectBlockLeadContext;
}) {
  const zones = useMemo(() => normalizeFloorPlanZones(data), [data]);

  const [activeZoneIdx, setActiveZoneIdx] = useState(0);
  const [activeTowerIdx, setActiveTowerIdx] = useState(0);
  const [activeUnitType, setActiveUnitType] = useState<string>("ALL");
  const [activePlanIdx, setActivePlanIdx] = useState(0);
  const [activePlateIdx, setActivePlateIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [requestedViewMode, setRequestedViewMode] =
    useState<BlueprintViewMode>("unit");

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

  // Tự động chọn chế độ hiển thị khả dụng cho tòa/khu hiện tại
  const effectiveViewMode: BlueprintViewMode = (() => {
    if (requestedViewMode === "masterPlan" && activeMasterPlan) {
      return "masterPlan";
    }
    if (requestedViewMode === "floorPlate" && floorPlates.length > 0) {
      return "floorPlate";
    }
    if (filteredPlans.length > 0) {
      return "unit";
    }
    if (floorPlates.length > 0) {
      return "floorPlate";
    }
    if (activeMasterPlan) {
      return "masterPlan";
    }
    return "unit";
  })();

  const currentPlan = filteredPlans[activePlanIdx] ?? filteredPlans[0];
  const currentPlate = floorPlates[activePlateIdx] ?? floorPlates[0];

  if (effectiveViewMode === "unit" && !currentPlan) return null;

  const hasMultipleZones = zones.length > 1;
  const hasMultipleTowers = towers.length > 1;
  const towerShort = currentTower.shortCode?.trim();
  const towerSummary = currentTower.summary?.trim();
  const towerSpecItems = [
    currentTower.floors?.trim()
      ? { label: "Quy mô tầng", value: currentTower.floors.trim() }
      : null,
    currentTower.unitsPerFloor?.trim()
      ? { label: "Mật độ bố trí", value: currentTower.unitsPerFloor.trim() }
      : null,
    currentTower.elevators?.trim()
      ? { label: "Giao thông đứng", value: currentTower.elevators.trim() }
      : null,
    currentTower.handoverStandard?.trim()
      ? { label: "Tiêu chuẩn", value: currentTower.handoverStandard.trim() }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  const showTowerHeaderPanel =
    hasMultipleTowers ||
    towerSpecItems.length > 0 ||
    Boolean(towerSummary) ||
    floorPlates.length > 0 ||
    Boolean(activeMasterPlan);

  const handleSelectZone = (idx: number) => {
    setActiveZoneIdx(idx);
    setActiveTowerIdx(0);
    setActiveUnitType("ALL");
    setActivePlanIdx(0);
    setActivePlateIdx(0);
    setActiveImageIdx(0);
  };

  const handleSelectTower = (idx: number) => {
    setActiveTowerIdx(idx);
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

  const handleSelectPlan = (idx: number) => {
    setActivePlanIdx(idx);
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
  const activePlanImage = planImages[activeImageIdx] ?? planImages[0]!;

  return (
    <section
      id="floor-plan"
      className="border-y border-tlc-border bg-tlc-surface py-20 md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6">
        {/* 1. Tiêu đề kiến trúc & CTA tài liệu */}
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-3">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.28em] text-tlc-pine">
              {data.tagline?.trim() || "Quy hoạch phân khu & Mặt bằng kiến trúc"}
            </p>
            <h2 className="font-serif text-4xl leading-tight text-tlc-ink md:text-5xl">
              {data.heading}
            </h2>
            {data.description && (
              <p className="font-sans text-sm leading-relaxed text-tlc-muted md:text-base">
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
                  "inline-flex h-11 items-center gap-2 border px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors",
                  effectiveViewMode === "masterPlan"
                    ? "border-tlc-pine bg-tlc-pine text-[#F6F4F0]"
                    : "border-tlc-border-strong bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
                )}
              >
                <MapIcon className="h-3.5 w-3.5" />
                {effectiveViewMode === "masterPlan"
                  ? "Đang xem tổng mặt bằng"
                  : "Mặt bằng tổng thể"}
              </button>
            )}

            <Button
              asChild
              variant="outline"
              className="h-11 rounded-[6px] border-tlc-border-strong bg-transparent px-5 font-sans text-[11px] font-semibold text-tlc-ink hover:border-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on"
            >
              <Link href="/contact">
                Tải bộ bản vẽ chi tiết
                <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>

        {/* 2. Cấp 1 — Bộ chọn Phân khu / Khu (chỉ hiện khi dự án chia từ 2 phân khu trở lên) */}
        {hasMultipleZones && (
          <div className="mb-8 border-b border-tlc-border">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-tlc-muted">
                Chọn Phân khu / Khu quy hoạch
              </span>
              <span className="font-sans text-[11px] text-tlc-muted">
                {zones.length} phân khu
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Phân khu dự án"
              className="flex gap-2 overflow-x-auto pb-px"
            >
              {zones.map((zone, zIdx) => {
                const isActive = zIdx === activeZoneIdx;
                const zonePlanCount = zone.towers.reduce(
                  (sum, t) => sum + t.plans.length,
                  0,
                );
                return (
                  <button
                    key={zone.id || zIdx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectZone(zIdx)}
                    className={cn(
                      "group relative shrink-0 border-b-2 px-5 py-3.5 text-left transition-colors",
                      isActive
                        ? "border-tlc-pine bg-tlc-elevated"
                        : "border-transparent bg-transparent hover:bg-white/60",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {zone.zoneType?.trim() && (
                        <span
                          className={cn(
                            "border px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-[0.18em]",
                            isActive
                              ? "border-tlc-pine/40 bg-tlc-pine/10 text-tlc-pine"
                              : "border-[#D5CEC4] text-tlc-muted",
                          )}
                        >
                          {zone.zoneType.trim()}
                        </span>
                      )}
                      <span className="font-sans text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                        {zone.towers.length} tòa/khu • {zonePlanCount} mẫu căn
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-1 font-serif text-xl transition-colors",
                        isActive
                          ? "text-tlc-ink"
                          : "text-tlc-muted group-hover:text-tlc-ink",
                      )}
                    >
                      {zone.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Cấp 2 — Bộ chọn Tòa / Tiểu khu & Thanh thông số kỹ thuật của Tòa */}
        {showTowerHeaderPanel && (
          <div className="mb-10 border border-tlc-border bg-tlc-elevated">
            {/* Hàng chọn Tòa (nếu có nhiều tòa) + Chế độ xem bản vẽ */}
            <div className="flex flex-col justify-between gap-4 border-b border-tlc-border p-4 lg:flex-row lg:items-center lg:px-6">
              {hasMultipleTowers ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 inline-flex items-center gap-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-muted">
                    <Building2 className="h-3.5 w-3.5 text-tlc-pine" />
                    Tòa / Tiểu khu:
                  </span>
                  {towers.map((tower, tIdx) => {
                    const isSelected = tIdx === activeTowerIdx;
                    return (
                      <button
                        key={tower.id || tIdx}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectTower(tIdx)}
                        className={cn(
                          "inline-flex items-center gap-2.5 border px-4 py-2.5 text-left transition-all",
                          isSelected
                            ? "border-tlc-pine bg-tlc-pine text-[#F6F4F0]"
                            : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine",
                        )}
                      >
                        {tower.shortCode?.trim() && (
                          <span
                            className={cn(
                              "font-sans text-[10px] font-bold uppercase tracking-[0.2em]",
                              isSelected
                                ? "text-[#E6D5C1]"
                                : "text-tlc-pine",
                            )}
                          >
                            {tower.shortCode.trim()}
                          </span>
                        )}
                        <span className="font-sans text-xs font-medium">
                          {tower.name}
                        </span>
                        <span
                          className={cn(
                            "font-sans text-[10px]",
                            isSelected ? "text-white/70" : "text-tlc-muted",
                          )}
                        >
                          ({tower.plans.length})
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 text-tlc-pine" />
                  <div>
                    <p className="font-serif text-xl text-tlc-ink">
                      {currentTower.name}
                    </p>
                    {currentZone.summary && (
                      <p className="font-sans text-xs text-tlc-muted">
                        {currentZone.summary}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Chuyển đổi giữa Mặt bằng căn hộ / Mặt bằng tầng điển hình / Tổng mặt bằng */}
              {(floorPlates.length > 0 || activeMasterPlan) && (
                <div className="flex flex-wrap items-center gap-1.5 border border-tlc-border bg-tlc-surface p-1">
                  {currentTower.plans.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRequestedViewMode("unit")}
                      className={cn(
                        "px-3.5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                        effectiveViewMode === "unit"
                          ? "bg-tlc-elevated text-tlc-ink shadow-2xs"
                          : "text-tlc-muted hover:text-tlc-ink",
                      )}
                    >
                      Mặt bằng căn ({currentTower.plans.length})
                    </button>
                  )}
                  {floorPlates.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRequestedViewMode("floorPlate")}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3.5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                        effectiveViewMode === "floorPlate"
                          ? "bg-tlc-elevated text-tlc-ink shadow-2xs"
                          : "text-tlc-muted hover:text-tlc-ink",
                      )}
                    >
                      <Layers className="h-3 w-3 text-tlc-pine" />
                      Mặt bằng tầng ({floorPlates.length})
                    </button>
                  )}
                  {activeMasterPlan && (
                    <button
                      type="button"
                      onClick={() => setRequestedViewMode("masterPlan")}
                      className={cn(
                        "px-3.5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors",
                        effectiveViewMode === "masterPlan"
                          ? "bg-tlc-elevated text-tlc-ink shadow-2xs"
                          : "text-tlc-muted hover:text-tlc-ink",
                      )}
                    >
                      Tổng mặt bằng
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Thanh thông số đặc trưng của Tòa đang chọn */}
            {(towerSummary || towerSpecItems.length > 0) && (
              <div className="grid grid-cols-1 divide-y divide-tlc-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                {towerSummary && (
                  <div
                    className={cn(
                      "p-4 lg:px-6",
                      towerSpecItems.length > 0
                        ? "lg:col-span-5"
                        : "lg:col-span-12",
                    )}
                  >
                    <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-tlc-pine">
                      Đặc trưng {towerShort || currentTower.name}
                    </p>
                    <p className="mt-1 font-sans text-xs leading-relaxed text-tlc-muted">
                      {towerSummary}
                    </p>
                  </div>
                )}

                {towerSpecItems.length > 0 && (
                  <div
                    className={cn(
                      "grid grid-cols-2 divide-x divide-y divide-tlc-border sm:grid-cols-4 sm:divide-y-0",
                      towerSummary ? "lg:col-span-7" : "lg:col-span-12",
                    )}
                  >
                    {towerSpecItems.map((spec) => (
                      <div key={spec.label} className="p-4 lg:px-5">
                        <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-tlc-muted">
                          {spec.label}
                        </p>
                        <p className="mt-1 font-serif text-lg font-medium text-tlc-ink">
                          {spec.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4A. CHẾ ĐỘ XEM MẶT BẰNG TỔNG THỂ DỰ ÁN / PHÂN KHU */}
        {effectiveViewMode === "masterPlan" && activeMasterPlan && (
          <div className="border border-tlc-border bg-tlc-elevated">
            <div className="flex flex-col justify-between gap-3 border-b border-tlc-border px-6 py-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-pine">
                  Tổng mặt bằng quy hoạch
                </p>
                <h3 className="font-serif text-2xl text-tlc-ink">
                  {currentZone.masterPlanImage
                    ? currentZone.name
                    : data.heading}
                </h3>
              </div>
              <div className="inline-flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted">
                <Maximize2 className="h-3.5 w-3.5 text-tlc-pine" />
                Nhấn vào bản vẽ để phóng to chi tiết
              </div>
            </div>

            <div
              className="p-4 md:p-10"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(26,26,26,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.035) 1px, transparent 1px)",
                backgroundSize: "32px 32px",
              }}
            >
              <SafeImage
                src={getProjectImageSource(activeMasterPlan.src)}
                alt={activeMasterPlan.alt}
                caption={activeMasterPlan.caption}
                className="my-0"
                imageClassName="aspect-[16/10] object-contain bg-tlc-elevated p-2 md:p-4"
              />
            </div>

            {/* Lối tắt chuyển nhanh vào từng Tòa từ Tổng mặt bằng */}
            {towers.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-tlc-border bg-tlc-surface px-6 py-4">
                <span className="font-sans text-xs text-tlc-muted">
                  Chọn tòa / tiểu khu để bóc tách mặt bằng chi tiết:
                </span>
                <div className="flex flex-wrap gap-2">
                  {towers.map((tower, idx) => (
                    <button
                      key={tower.id || idx}
                      type="button"
                      onClick={() => {
                        handleSelectTower(idx);
                        setRequestedViewMode("unit");
                      }}
                      className="border border-tlc-border-strong bg-tlc-elevated px-3.5 py-2 font-sans text-[11px] font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                    >
                      {tower.shortCode
                        ? `${tower.shortCode} · ${tower.name}`
                        : tower.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4B. CHẾ ĐỘ XEM MẶT BẰNG TẦNG ĐIỂN HÌNH CỦA TÒA */}
        {effectiveViewMode === "floorPlate" && currentPlate && (
          <div className="border border-tlc-border bg-tlc-elevated">
            <div className="flex flex-col justify-between gap-4 border-b border-tlc-border px-6 py-4 md:flex-row md:items-center">
              <div>
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-pine">
                  Mặt bằng bố trí mặt sàn • {currentTower.name}
                </p>
                <h3 className="font-serif text-2xl text-tlc-ink">
                  {currentPlate.label}
                  {currentPlate.floorRange
                    ? ` (${currentPlate.floorRange})`
                    : ""}
                </h3>
              </div>

              {floorPlates.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {floorPlates.map((plate, pIdx) => (
                    <button
                      key={plate.id || pIdx}
                      type="button"
                      onClick={() => setActivePlateIdx(pIdx)}
                      className={cn(
                        "border px-3.5 py-2 font-sans text-[11px] font-medium transition-colors",
                        pIdx === activePlateIdx
                          ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                          : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine",
                      )}
                    >
                      {plate.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div
              className="p-4 md:p-10"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(26,26,26,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.035) 1px, transparent 1px)",
                backgroundSize: "32px 32px",
              }}
            >
              <SafeImage
                src={getProjectImageSource(currentPlate.image.src)}
                alt={currentPlate.image.alt}
                caption={currentPlate.image.caption}
                className="my-0"
                imageClassName="aspect-[16/10] object-contain bg-tlc-elevated p-2 md:p-4"
              />
            </div>

            {currentTower.plans.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-tlc-border bg-tlc-surface px-6 py-4">
                <span className="font-sans text-xs text-tlc-muted">
                  Xem chi tiết từng mã căn trên mặt sàn {currentTower.name}:
                </span>
                <div className="flex flex-wrap gap-2">
                  {currentTower.plans.map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => {
                        setActiveUnitType("ALL");
                        const targetIdx = currentTower.plans.findIndex(
                          (item) => item.id === plan.id,
                        );
                        setActivePlanIdx(targetIdx >= 0 ? targetIdx : 0);
                        setActiveImageIdx(0);
                        setRequestedViewMode("unit");
                      }}
                      className="border border-tlc-border-strong bg-tlc-elevated px-3 py-1.5 font-sans text-[11px] font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                    >
                      {plan.unitCode
                        ? `${plan.unitCode} · ${plan.title}`
                        : plan.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4C. CHẾ ĐỘ XEM BÓC TÁCH TỪNG CĂN HỘ / SẢN PHẨM TRONG TÒA */}
        {effectiveViewMode === "unit" && currentPlan && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Cột trái (4/12): Bộ lọc loại căn + Danh sách mã căn + Bảng thông số */}
            <div className="order-2 space-y-6 lg:order-1 lg:col-span-4">
              {/* Lọc nhanh theo loại hình sản phẩm trong tòa (nếu tòa có >= 2 nhóm) */}
              {unitTypes.length > 1 && (
                <div className="space-y-2">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-muted">
                    Loại hình tại {currentTower.shortCode || currentTower.name}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectUnitType("ALL")}
                      className={cn(
                        "border px-3 py-1.5 font-sans text-[11px] font-medium transition-colors",
                        effectiveUnitType === "ALL"
                          ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                          : "border-tlc-border bg-tlc-elevated text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink",
                      )}
                    >
                      Tất cả ({currentTower.plans.length})
                    </button>
                    {unitTypes.map((typeName) => {
                      const count = currentTower.plans.filter(
                        (p) => p.unitType?.trim() === typeName,
                      ).length;
                      const active = effectiveUnitType === typeName;
                      return (
                        <button
                          key={typeName}
                          type="button"
                          onClick={() => handleSelectUnitType(typeName)}
                          className={cn(
                            "border px-3 py-1.5 font-sans text-[11px] font-medium transition-colors",
                            active
                              ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                              : "border-tlc-border bg-tlc-elevated text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink",
                          )}
                        >
                          {typeName} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Danh sách chọn mã căn / mẫu mặt bằng */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-muted">
                    Danh mục mặt bằng ({filteredPlans.length})
                  </p>
                  {floorPlates.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRequestedViewMode("floorPlate")}
                      className="font-sans text-[11px] font-medium text-tlc-pine underline-offset-4 hover:underline"
                    >
                      Xem vị trí trên mặt sàn
                    </button>
                  )}
                </div>

                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {filteredPlans.map((plan, pIdx) => {
                    const isSelected = pIdx === activePlanIdx;
                    return (
                      <button
                        key={plan.id || pIdx}
                        type="button"
                        onClick={() => handleSelectPlan(pIdx)}
                        className={cn(
                          "w-full border px-4 py-3 text-left transition-all",
                          isSelected
                            ? "border-l-4 border-tlc-border border-l-luxury-bronze bg-tlc-elevated shadow-xs"
                            : "border-transparent bg-white/65 hover:border-tlc-border hover:bg-tlc-elevated",
                        )}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={cn(
                              "font-sans text-sm font-medium",
                              isSelected
                                ? "text-tlc-ink"
                                : "text-tlc-muted",
                            )}
                          >
                            {plan.title}
                          </span>
                          {plan.unitCode?.trim() && (
                            <span
                              className={cn(
                                "shrink-0 font-sans text-[10px] font-semibold uppercase tracking-[0.16em]",
                                isSelected
                                  ? "text-tlc-pine"
                                  : "text-tlc-muted",
                              )}
                            >
                              {plan.unitCode.trim()}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-sans text-[11px] text-tlc-muted">
                          {plan.areaNet}
                          {plan.bedroom > 0 ? ` · ${plan.bedroom} PN` : ""}
                          {plan.direction ? ` · ${plan.direction}` : ""}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Phiếu thông số kỹ thuật căn hộ / sản phẩm */}
              <div className="border border-tlc-border bg-tlc-elevated p-6 md:p-7">
                <div className="border-b border-tlc-border pb-4">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-tlc-pine">
                    {hasMultipleZones ? `${currentZone.name} · ` : ""}
                    {towerShort || currentTower.name}
                    {currentPlan.unitCode?.trim()
                      ? ` · ${currentPlan.unitCode.trim()}`
                      : ""}
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-tlc-ink">
                    {currentPlan.title}
                  </h3>
                  {currentPlan.floorRange?.trim() && (
                    <p className="mt-1 font-sans text-xs text-tlc-muted">
                      Phạm vi phân bổ: {currentPlan.floorRange.trim()}
                    </p>
                  )}
                </div>

                {/* Diện tích Thông thủy / Tim tường */}
                <div className="grid grid-cols-2 gap-6 border-b border-tlc-border py-5">
                  <div>
                    <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted">
                      DT Thông thủy / Đất
                    </p>
                    <p className="mt-1.5 font-serif text-2xl font-medium text-tlc-ink">
                      {currentPlan.areaNet}
                    </p>
                  </div>
                  <div className="border-l border-tlc-border pl-6">
                    <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted">
                      DT Tim tường / Sàn
                    </p>
                    <p className="mt-1.5 font-serif text-2xl font-medium text-tlc-ink">
                      {currentPlan.areaGross}
                    </p>
                  </div>
                </div>

                {/* Thông số công năng & Hướng */}
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-tlc-border py-5 font-sans text-xs">
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                      Phòng ngủ
                    </dt>
                    <dd className="mt-1 font-medium text-tlc-ink">
                      {currentPlan.bedroom > 0
                        ? `${currentPlan.bedroom} Phòng ngủ`
                        : "Không gian mở / Thương mại"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                      Phòng tắm
                    </dt>
                    <dd className="mt-1 font-medium text-tlc-ink">
                      {currentPlan.bathroom} WC
                    </dd>
                  </div>
                  <div className={currentPlan.view?.trim() ? "" : "col-span-2"}>
                    <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                      Hướng chính
                    </dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 font-medium text-tlc-ink">
                      <Compass className="h-3.5 w-3.5 text-tlc-pine" />
                      {currentPlan.direction || "Đang cập nhật"}
                    </dd>
                  </div>
                  {currentPlan.view?.trim() && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                        Tầm nhìn
                      </dt>
                      <dd className="mt-1 font-medium text-tlc-ink">
                        {currentPlan.view.trim()}
                      </dd>
                    </div>
                  )}
                  {typeof currentPlan.estimatedPrice === "number" && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                        Giá tham khảo
                      </dt>
                      <dd className="mt-1 font-medium text-tlc-ink">
                        {formatVND(currentPlan.estimatedPrice)}
                      </dd>
                    </div>
                  )}
                  {typeof currentPlan.pricePerSqm === "number" && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                        Đơn giá / m²
                      </dt>
                      <dd className="mt-1 font-medium text-tlc-ink">
                        {formatVND(currentPlan.pricePerSqm)}/m²
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Điểm nhấn thiết kế */}
                {currentPlan.highlights && currentPlan.highlights.length > 0 && (
                  <div className="border-b border-tlc-border py-5">
                    <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted">
                      Điểm nhấn không gian
                    </p>
                    <ul className="mt-2.5 space-y-1.5">
                      {currentPlan.highlights.map((item, hIdx) => (
                        <li
                          key={hIdx}
                          className="flex items-start gap-2 font-sans text-xs leading-relaxed text-tlc-ink/90"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1 w-2.5 shrink-0 bg-tlc-pine"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2.5 pt-5">
                  <Button
                    asChild
                    className="h-11 w-full rounded-[6px] bg-tlc-pine font-sans text-xs font-semibold text-tlc-pine-on hover:bg-tlc-pine-hover"
                  >
                    <Link href="/contact">
                      Nhận bảng giá & quỹ căn{" "}
                      {currentPlan.unitCode ||
                        currentTower.shortCode ||
                        currentTower.name}
                    </Link>
                  </Button>
                  {onSelectUnitForFinancialLab && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        onSelectUnitForFinancialLab({
                          id: currentPlan.id,
                          zoneId: currentZone.id,
                          zoneName: currentZone.name,
                          towerId: currentTower.id,
                          towerName: currentTower.name,
                          towerShortCode: currentTower.shortCode,
                          unitCode: currentPlan.unitCode,
                          unitTitle: currentPlan.title,
                          unitType: currentPlan.unitType,
                          areaNet: currentPlan.areaNet,
                          estimatedPrice: currentPlan.estimatedPrice,
                          pricePerSqm: currentPlan.pricePerSqm,
                          estimatedRentMonthly: currentPlan.estimatedRentMonthly,
                        })
                      }
                      className="h-11 w-full rounded-none border-tlc-border-strong bg-tlc-elevated font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-tlc-ink hover:border-tlc-pine hover:bg-tlc-surface hover:text-tlc-pine"
                    >
                      Tính dòng tiền &amp; lịch trả nợ căn này
                    </Button>
                  )}
                  {!leadContext?.preview && leadContext?.projectId && (
                    <ProjectWatchlistWidget
                      projectId={leadContext.projectId}
                      projectName={leadContext.projectName ?? "Dự án"}
                      sourcePath={leadContext.sourcePath ?? "/projects"}
                      mockConfig={
                        leadContext.leadMockConfig ?? {
                          enabled: false,
                          defaultOutcome: "success",
                        }
                      }
                      towerName={currentTower.name}
                      variant="dialog"
                      triggerLabel={
                        leadContext.salesStatus === "COMING_SOON"
                          ? `Sắp mở bán · Nhận thông báo ${currentTower.shortCode || currentTower.name}`
                          : `Theo dõi bảng giá ${currentTower.shortCode || currentTower.name}`
                      }
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Cột phải (8/12): Khung bản vẽ kiến trúc + Chuyển ảnh 2D/3D + Zoom HD */}
            <div className="order-1 lg:order-2 lg:col-span-8">
              <div className="border border-tlc-border bg-tlc-elevated">
                {/* Thanh tiêu đề bản vẽ */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tlc-border px-5 py-3.5 md:px-7">
                  <div className="flex flex-wrap items-center gap-2 font-sans text-xs">
                    <span className="font-semibold uppercase tracking-[0.18em] text-tlc-pine">
                      {currentTower.shortCode || currentTower.name}
                    </span>
                    <span className="text-[#C8C0B4]">/</span>
                    <span className="font-medium text-tlc-ink">
                      {currentPlan.title}
                    </span>
                    {currentPlan.unitCode && (
                      <span className="border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-tlc-muted">
                        {currentPlan.unitCode}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {planImages.length > 1 && (
                      <div className="flex items-center gap-1 border border-tlc-border bg-tlc-surface p-0.5">
                        {planImages.map((img, iIdx) => (
                          <button
                            key={iIdx}
                            type="button"
                            onClick={() => setActiveImageIdx(iIdx)}
                            className={cn(
                              "px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.15em] transition-colors",
                              iIdx === activeImageIdx
                                ? "bg-tlc-elevated text-tlc-ink shadow-2xs"
                                : "text-tlc-muted hover:text-tlc-ink",
                            )}
                          >
                            {img.caption?.trim() || `Bản vẽ ${iIdx + 1}`}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const stage = document.getElementById("floor-plan-stage");
                        stage
                          ?.querySelector<HTMLElement>('[data-zoom-trigger="true"]')
                          ?.click();
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                    >
                      <Maximize2 className="h-3 w-3 text-tlc-pine" aria-hidden="true" />
                      Phóng to
                    </button>
                  </div>
                </div>

                {/* Vùng hiển thị bản vẽ với lưới kiến trúc CSS thuần */}
                <div
                  id="floor-plan-stage"
                  className="p-4 md:p-10"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, rgba(26,26,26,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.035) 1px, transparent 1px)",
                    backgroundSize: "32px 32px",
                  }}
                >
                  <SafeImage
                    key={`${currentTower.id}-${currentPlan.id}-${activeImageIdx}`}
                    src={getProjectImageSource(activePlanImage.src)}
                    alt={activePlanImage.alt || currentPlan.title}
                    caption={activePlanImage.caption}
                    className="my-0"
                    imageClassName="aspect-[16/11] object-contain bg-tlc-elevated p-2 md:p-5"
                  />
                </div>

                {/* Chú thích pháp lý / kỹ thuật ở chân bản vẽ */}
                <div className="flex flex-col justify-between gap-2 border-t border-tlc-border bg-tlc-surface px-5 py-3 font-sans text-[11px] text-tlc-muted sm:flex-row sm:items-center md:px-7">
                  <span>
                    * Thông số diện tích và bản vẽ mang tính tham khảo theo hồ sơ
                    thiết kế cơ sở; diện tích chính thức căn cứ theo Hợp đồng mua
                    bán.
                  </span>
                  <span className="shrink-0 font-medium text-tlc-ink">
                    {activeImageIdx + 1} / {planImages.length} bản vẽ
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
