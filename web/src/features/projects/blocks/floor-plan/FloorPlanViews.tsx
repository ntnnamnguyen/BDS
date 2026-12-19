"use client";

import Link from "next/link";
import { Compass, Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MetaList, ScrollRail } from "@/components/ui/layout-primitives";
import { ProjectWatchlistWidget } from "@/features/leads/components/ProjectWatchlistWidget";
import { formatVND } from "@/features/investment/calculator";
import { BlueprintStageFrame } from "@/features/projects/blocks/floor-plan/BlueprintStageFrame";
import type { BlueprintViewMode } from "@/features/projects/blocks/floor-plan/FloorPlanTowerHeader";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import type {
  FloorPlanImage,
  FloorPlanPlate,
  FloorPlanTower,
  FloorPlanUnit,
  FloorPlanZone,
} from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface MasterAndPlateViewsProps {
  mode: Exclude<BlueprintViewMode, "unit">;
  heading: string;
  currentZone: FloorPlanZone;
  currentTower: FloorPlanTower;
  towers: readonly FloorPlanTower[];
  activeMasterPlan: FloorPlanImage | undefined;
  floorPlates: readonly FloorPlanPlate[];
  currentPlate: FloorPlanPlate | undefined;
  activePlateIdx: number;
  onSelectPlate: (plateIndex: number) => void;
  onSelectTowerForUnits: (towerIndex: number) => void;
  onJumpToPlan: (planId: string) => void;
}

/** Renders either the zone/project master plan or the selected tower's floor plate view. */
export function FloorPlanOverviewViews({
  mode,
  heading,
  currentZone,
  currentTower,
  towers,
  activeMasterPlan,
  floorPlates,
  currentPlate,
  activePlateIdx,
  onSelectPlate,
  onSelectTowerForUnits,
  onJumpToPlan,
}: MasterAndPlateViewsProps) {
  if (mode === "masterPlan" && activeMasterPlan) {
    return (
      <BlueprintStageFrame
        src={activeMasterPlan.src}
        alt={activeMasterPlan.alt}
        caption={activeMasterPlan.caption}
        header={
          <div className="flex flex-col justify-between gap-3 border-b border-tlc-border px-6 py-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-pine">
                Tổng mặt bằng quy hoạch
              </p>
              <h3 className="font-serif text-2xl text-tlc-ink">
                {currentZone.masterPlanImage ? currentZone.name : heading}
              </h3>
            </div>
            <div className="inline-flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted">
              <Maximize2 className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
              Nhấn vào bản vẽ để phóng to chi tiết
            </div>
          </div>
        }
        footer={
          towers.length > 0 ? (
            <div className="flex flex-col gap-2.5 border-t border-tlc-border bg-tlc-surface px-4 py-4 sm:px-6">
              <span className="font-sans text-xs text-tlc-muted">
                Chọn tòa / tiểu khu để bóc tách mặt bằng chi tiết:
              </span>
              <ScrollRail
                wrapFrom="md"
                fadeBgClassName="from-tlc-surface"
                role="group"
                aria-label="Chọn tòa hoặc tiểu khu"
              >
                {towers.map((tower, towerIndex) => (
                  <button
                    key={tower.id || tower.name}
                    type="button"
                    onClick={() => onSelectTowerForUnits(towerIndex)}
                    className="shrink-0 cursor-pointer whitespace-nowrap border border-tlc-border-strong bg-tlc-elevated px-3.5 py-2 font-sans text-[11px] font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                  >
                    {tower.shortCode
                      ? `${tower.shortCode} · ${tower.name}`
                      : tower.name}
                  </button>
                ))}
              </ScrollRail>
            </div>
          ) : null
        }
      />
    );
  }

  if (mode === "floorPlate" && currentPlate) {
    return (
      <BlueprintStageFrame
        src={currentPlate.image.src}
        alt={currentPlate.image.alt}
        caption={currentPlate.image.caption}
        header={
          <div className="flex flex-col justify-between gap-3 border-b border-tlc-border px-4 py-4 sm:px-6 md:flex-row md:items-center md:gap-4">
            <div className="min-w-0">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-pine">
                Mặt bằng bố trí mặt sàn • {currentTower.name}
              </p>
              <h3 className="font-serif text-2xl text-tlc-ink">
                {currentPlate.label}
                {currentPlate.floorRange ? ` (${currentPlate.floorRange})` : ""}
              </h3>
            </div>

            {floorPlates.length > 1 && (
              <ScrollRail
                wrapFrom="md"
                fadeBgClassName="from-tlc-elevated"
                role="group"
                aria-label="Chọn mặt sàn"
                className="min-w-0 md:shrink-0"
              >
                {floorPlates.map((plate, plateIndex) => (
                  <button
                    key={plate.id || plate.label}
                    type="button"
                    onClick={() => onSelectPlate(plateIndex)}
                    aria-pressed={plateIndex === activePlateIdx}
                    className={cn(
                      "shrink-0 cursor-pointer whitespace-nowrap border px-3.5 py-2 font-sans text-[11px] font-medium transition-colors",
                      plateIndex === activePlateIdx
                        ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                        : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine",
                    )}
                  >
                    {plate.label}
                  </button>
                ))}
              </ScrollRail>
            )}
          </div>
        }
        footer={
          currentTower.plans.length > 0 ? (
            <div className="flex flex-col gap-2.5 border-t border-tlc-border bg-tlc-surface px-4 py-4 sm:px-6">
              <span className="font-sans text-xs text-tlc-muted">
                Xem chi tiết từng mã căn trên mặt sàn {currentTower.name}:
              </span>
              <ScrollRail
                wrapFrom="md"
                fadeBgClassName="from-tlc-surface"
                role="group"
                aria-label="Chọn mã căn trên mặt sàn"
              >
                {currentTower.plans.map((plan) => (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => onJumpToPlan(plan.id)}
                    className="shrink-0 cursor-pointer whitespace-nowrap border border-tlc-border-strong bg-tlc-elevated px-3 py-1.5 font-sans text-[11px] font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                  >
                    {plan.unitCode ? `${plan.unitCode} · ${plan.title}` : plan.title}
                  </button>
                ))}
              </ScrollRail>
            </div>
          ) : null
        }
      />
    );
  }

  return null;
}

interface FloorPlanUnitSidebarProps {
  hasMultipleZones: boolean;
  currentZone: FloorPlanZone;
  currentTower: FloorPlanTower;
  unitTypes: readonly string[];
  effectiveUnitType: string;
  filteredPlans: readonly FloorPlanUnit[];
  activePlanIdx: number;
  currentPlan: FloorPlanUnit;
  hasFloorPlates: boolean;
  onSelectUnitType: (nextType: string) => void;
  onSelectPlan: (planIndex: number) => void;
  onShowFloorPlates: () => void;
  onSelectUnitForFinancialLab?: (unit: FloorPlanSelectableUnit) => void;
  leadContext?: ProjectBlockLeadContext;
}

/** Left sidebar in unit mode: type filter, unit list, specs sheet, and unit CTAs. */
export function FloorPlanUnitSidebar({
  hasMultipleZones,
  currentZone,
  currentTower,
  unitTypes,
  effectiveUnitType,
  filteredPlans,
  activePlanIdx,
  currentPlan,
  hasFloorPlates,
  onSelectUnitType,
  onSelectPlan,
  onShowFloorPlates,
  onSelectUnitForFinancialLab,
  leadContext,
}: FloorPlanUnitSidebarProps) {
  const towerShort = currentTower.shortCode?.trim();

  return (
    <div className="order-2 space-y-6 lg:order-1 lg:col-span-4">
      {unitTypes.length > 1 && (
        <div className="space-y-2">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-muted">
            Loại hình tại {towerShort || currentTower.name}
          </p>
          <ScrollRail
            wrapFrom="md"
            fadeBgClassName="from-tlc-surface"
            role="group"
            aria-label="Lọc theo loại hình căn hộ"
            railClassName="gap-1.5"
          >
            <button
              type="button"
              onClick={() => onSelectUnitType("ALL")}
              aria-pressed={effectiveUnitType === "ALL"}
              className={cn(
                "shrink-0 cursor-pointer whitespace-nowrap border px-3 py-1.5 font-sans text-[11px] font-medium transition-colors",
                effectiveUnitType === "ALL"
                  ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                  : "border-tlc-border bg-tlc-elevated text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink",
              )}
            >
              Tất cả ({currentTower.plans.length})
            </button>
            {unitTypes.map((typeName) => {
              const count = currentTower.plans.filter(
                (plan) => plan.unitType?.trim() === typeName,
              ).length;
              const active = effectiveUnitType === typeName;
              return (
                <button
                  key={typeName}
                  type="button"
                  onClick={() => onSelectUnitType(typeName)}
                  aria-pressed={active}
                  className={cn(
                    "shrink-0 cursor-pointer whitespace-nowrap border px-3 py-1.5 font-sans text-[11px] font-medium transition-colors",
                    active
                      ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                      : "border-tlc-border bg-tlc-elevated text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink",
                  )}
                >
                  {typeName} ({count})
                </button>
              );
            })}
          </ScrollRail>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-tlc-muted">
            Danh mục mặt bằng ({filteredPlans.length})
          </p>
          {hasFloorPlates && (
            <button
              type="button"
              onClick={onShowFloorPlates}
              className="cursor-pointer font-sans text-[11px] font-medium text-tlc-pine underline-offset-4 hover:underline"
            >
              Xem vị trí trên mặt sàn
            </button>
          )}
        </div>

        <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
          {filteredPlans.map((plan, planIndex) => {
            const isSelected = planIndex === activePlanIdx;
            return (
              <button
                key={plan.id || plan.title}
                type="button"
                onClick={() => onSelectPlan(planIndex)}
                className={cn(
                  "w-full cursor-pointer border px-4 py-3 text-left transition-all",
                  isSelected
                    ? "border-l-4 border-tlc-border border-l-tlc-bronze bg-tlc-elevated shadow-xs"
                    : "border-transparent bg-tlc-elevated/65 hover:border-tlc-border hover:bg-tlc-elevated",
                )}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "font-sans text-sm font-medium",
                      isSelected ? "text-tlc-ink" : "text-tlc-muted",
                    )}
                  >
                    {plan.title}
                  </span>
                  {plan.unitCode?.trim() && (
                    <span
                      className={cn(
                        "shrink-0 font-sans text-[10px] font-semibold uppercase tracking-[0.16em]",
                        isSelected ? "text-tlc-pine" : "text-tlc-muted",
                      )}
                    >
                      {plan.unitCode.trim()}
                    </span>
                  )}
                </div>
                <span className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 font-sans text-[11px] text-tlc-muted sm:flex sm:flex-wrap sm:items-center sm:gap-x-3">
                  <span className="metric-value">{plan.areaNet}</span>
                  {plan.bedroom > 0 ? (
                    <span className="whitespace-nowrap">{plan.bedroom} PN</span>
                  ) : null}
                  {plan.direction ? (
                    <span className="truncate">{plan.direction}</span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border border-tlc-border bg-tlc-elevated p-6 md:p-7">
        <div className="border-b border-tlc-border pb-4">
          <MetaList
            showDotFrom="sm"
            dotClassName="text-tlc-pine/50"
            className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-tlc-pine"
            items={[
              hasMultipleZones ? currentZone.name : null,
              towerShort || currentTower.name,
              currentPlan.unitCode?.trim() || null,
            ]}
          />
          <h3 className="mt-1 font-serif text-2xl text-tlc-ink">
            {currentPlan.title}
          </h3>
          {currentPlan.floorRange?.trim() && (
            <p className="mt-1 font-sans text-xs text-tlc-muted">
              Phạm vi phân bổ: {currentPlan.floorRange.trim()}
            </p>
          )}
        </div>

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
              <Compass className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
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
            <div className="min-w-0">
              <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                Giá tham khảo
              </dt>
              <dd className="metric-value mt-1 font-mono font-medium text-tlc-ink">
                {formatVND(currentPlan.estimatedPrice)}
              </dd>
            </div>
          )}
          {typeof currentPlan.pricePerSqm === "number" && (
            <div className="min-w-0">
              <dt className="text-[10px] uppercase tracking-[0.16em] text-tlc-muted">
                Đơn giá / m²
              </dt>
              <dd className="metric-value mt-1 font-mono font-medium text-tlc-ink">
                {formatVND(currentPlan.pricePerSqm)}/m²
              </dd>
            </div>
          )}
        </dl>

        {currentPlan.highlights && currentPlan.highlights.length > 0 && (
          <div className="border-b border-tlc-border py-5">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-tlc-muted">
              Điểm nhấn không gian
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {currentPlan.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-start gap-2 font-sans text-xs leading-relaxed text-tlc-ink/90"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 h-1 w-2.5 shrink-0 rounded-full bg-tlc-brand-gold"
                  />
                  <span>{highlight}</span>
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
              Nhận bảng giá &amp; quỹ căn{" "}
              {currentPlan.unitCode || towerShort || currentTower.name}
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
                  ? `Sắp mở bán · Nhận thông báo ${towerShort || currentTower.name}`
                  : `Theo dõi bảng giá ${towerShort || currentTower.name}`
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface FloorPlanUnitStageProps {
  currentTower: FloorPlanTower;
  currentPlan: FloorPlanUnit;
  planImages: readonly FloorPlanImage[];
  activeImageIdx: number;
  onSelectImage: (imageIndex: number) => void;
}

/** Right column in unit mode: blueprint viewer with 2D/3D switcher and zoom trigger. */
export function FloorPlanUnitStage({
  currentTower,
  currentPlan,
  planImages,
  activeImageIdx,
  onSelectImage,
}: FloorPlanUnitStageProps) {
  const activePlanImage = planImages[activeImageIdx] ?? planImages[0]!;

  return (
    <div className="order-1 lg:order-2 lg:col-span-8">
      <BlueprintStageFrame
        stageId="floor-plan-stage"
        imageKey={`${currentTower.id}-${currentPlan.id}-${activeImageIdx}`}
        src={activePlanImage.src}
        alt={activePlanImage.alt || currentPlan.title}
        caption={activePlanImage.caption}
        imageClassName="aspect-[16/11] object-contain bg-tlc-elevated p-2 md:p-5"
        header={
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tlc-border px-5 py-3.5 md:px-7">
            <div className="flex flex-wrap items-center gap-2 font-sans text-xs">
              <span className="font-semibold uppercase tracking-[0.18em] text-tlc-pine">
                {currentTower.shortCode || currentTower.name}
              </span>
              <span className="text-tlc-border-strong">/</span>
              <span className="font-medium text-tlc-ink">
                {currentPlan.title}
              </span>
              {currentPlan.unitCode && (
                <span className="border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-tlc-muted">
                  {currentPlan.unitCode}
                </span>
              )}
            </div>

            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              {planImages.length > 1 && (
                <ScrollRail
                  wrapFrom="md"
                  fadeBgClassName="from-tlc-surface"
                  role="tablist"
                  aria-label="Chọn bản vẽ căn hộ"
                  className="border border-tlc-border bg-tlc-surface p-0.5"
                  railClassName="gap-1 pb-0"
                >
                  {planImages.map((imageItem, imageIndex) => (
                    <button
                      key={`${imageItem.src}-${imageItem.caption ?? imageIndex}`}
                      type="button"
                      role="tab"
                      aria-selected={imageIndex === activeImageIdx}
                      onClick={() => onSelectImage(imageIndex)}
                      className={cn(
                        "shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.15em] transition-colors",
                        imageIndex === activeImageIdx
                          ? "border-tlc-brand-gold bg-tlc-elevated text-tlc-ink shadow-2xs"
                          : "border-transparent text-tlc-muted hover:text-tlc-ink",
                      )}
                    >
                      {imageItem.caption?.trim() || `Bản vẽ ${imageIndex + 1}`}
                    </button>
                  ))}
                </ScrollRail>
              )}

              <button
                type="button"
                onClick={() => {
                  const stage = document.getElementById("floor-plan-stage");
                  stage
                    ?.querySelector<HTMLElement>('[data-zoom-trigger="true"]')
                    ?.click();
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
              >
                <Maximize2 className="h-3 w-3 text-tlc-pine" aria-hidden="true" />
                Phóng to
              </button>
            </div>
          </div>
        }
        footer={
          <div className="flex flex-col justify-between gap-2 border-t border-tlc-border bg-tlc-surface px-5 py-3 font-sans text-[11px] text-tlc-muted sm:flex-row sm:items-center md:px-7">
            <span>
              * Thông số diện tích và bản vẽ mang tính tham khảo theo hồ sơ
              thiết kế cơ sở; diện tích chính thức căn cứ theo Hợp đồng mua bán.
            </span>
            <span className="metric-value font-medium text-tlc-ink">
              {activeImageIdx + 1} / {planImages.length} bản vẽ
            </span>
          </div>
        }
      />
    </div>
  );
}
