"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bath,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Maximize2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SpecGrid } from "@/components/ui/layout-compositions";
import { MetaList, ScrollRail } from "@/components/ui/layout-primitives";
import { ProjectWatchlistWidget } from "@/features/leads/components/ProjectWatchlistWidget";
import { formatVND } from "@/features/investment/calculator";
import { BlueprintStageFrame } from "@/features/projects/blocks/floor-plan/BlueprintStageFrame";
import type { BlueprintViewMode } from "@/features/projects/blocks/floor-plan/FloorPlanTowerHeader";
import type { ProjectBlockLeadContext } from "@/features/projects/blocks/types";
import type { FloorPlanSelectableUnit } from "@/features/projects/floor-plan";
import { getProjectImageSource } from "@/features/projects/image";
import type {
  FloorPlanImage,
  FloorPlanPlate,
  FloorPlanTower,
  FloorPlanUnit,
  FloorPlanZone,
} from "@/features/projects/schemas";
import { formatCompactVnd } from "@/lib/format";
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
              <p className="font-sans text-xs font-medium text-tlc-pine">
                Tổng mặt bằng quy hoạch
              </p>
              <h3 className="font-heading text-2xl font-medium text-tlc-ink">
                {currentZone.masterPlanImage ? currentZone.name : heading}
              </h3>
            </div>
            <div className="inline-flex items-center gap-2 font-sans text-xs text-tlc-muted">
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
                    className="shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border border-tlc-border-strong bg-tlc-elevated px-3.5 py-2 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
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
              <p className="font-sans text-xs font-medium text-tlc-pine">
                Mặt bằng bố trí mặt sàn · {currentTower.name}
              </p>
              <h3 className="font-heading text-2xl font-medium text-tlc-ink">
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
                      "shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-3.5 py-2 font-sans text-xs font-medium transition-colors",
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
                    className="shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border border-tlc-border-strong bg-tlc-elevated px-3 py-1.5 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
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
    <div className="order-2 min-w-0 space-y-6 lg:order-1 lg:col-span-4">
      {unitTypes.length > 1 && (
        <div className="space-y-2">
          <p className="font-sans text-xs font-medium text-tlc-muted">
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
                "shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-3 py-1.5 font-sans text-xs font-medium transition-colors",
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
                    "shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-3 py-1.5 font-sans text-xs font-medium transition-colors",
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
          <p className="font-sans text-xs font-medium text-tlc-muted">
            Danh mục mặt bằng ({filteredPlans.length})
          </p>
          {hasFloorPlates && (
            <button
              type="button"
              onClick={onShowFloorPlates}
              className="cursor-pointer font-sans text-[12px] font-medium text-tlc-pine underline-offset-4 hover:underline"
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
                  "w-full cursor-pointer rounded-[4px] border px-4 py-3 text-left transition-colors",
                  isSelected
                    ? "border-l-2 border-tlc-border border-l-tlc-bronze bg-tlc-elevated"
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
                        "shrink-0 font-sans text-xs font-medium",
                        isSelected ? "text-tlc-pine" : "text-tlc-muted",
                      )}
                    >
                      {plan.unitCode.trim()}
                    </span>
                  )}
                </div>
                <span className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 font-sans text-[12px] text-tlc-muted sm:flex sm:flex-wrap sm:items-center sm:gap-x-3">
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

      <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 sm:p-6 md:p-7 dark:bg-tlc-surface">
        <div className="border-b border-tlc-border pb-4">
          <MetaList
            showDotFrom="sm"
            dotClassName="text-tlc-pine/50"
            className="font-sans text-xs font-medium text-tlc-pine"
            items={[
              hasMultipleZones ? currentZone.name : null,
              towerShort || currentTower.name,
              currentPlan.unitCode?.trim() || null,
            ]}
          />
          <h3 className="mt-1 font-heading text-2xl font-medium text-balance text-tlc-ink">
            {currentPlan.title}
          </h3>
          {currentPlan.floorRange?.trim() && (
            <p className="mt-1 font-sans text-xs text-tlc-muted">
              Phạm vi phân bổ: {currentPlan.floorRange.trim()}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-6 border-b border-tlc-border py-5">
          <div className="min-w-0">
            <p className="font-sans text-xs text-tlc-muted">
              DT thông thủy / đất
            </p>
            <p className="metric-value mt-1.5 font-sans text-2xl font-semibold text-tlc-ink">
              {currentPlan.areaNet}
            </p>
          </div>
          <div className="min-w-0 border-l border-tlc-border pl-6">
            <p className="font-sans text-xs text-tlc-muted">
              DT tim tường / sàn
            </p>
            <p className="metric-value mt-1.5 font-sans text-2xl font-semibold text-tlc-ink">
              {currentPlan.areaGross}
            </p>
          </div>
        </div>

        {(typeof currentPlan.estimatedPrice === "number" ||
          typeof currentPlan.pricePerSqm === "number") && (
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-[4px] border border-tlc-border/70 bg-tlc-surface p-3.5 dark:bg-tlc-canvas">
            {typeof currentPlan.estimatedPrice === "number" && (
              <div className="min-w-0">
                <p className="font-sans text-xs text-tlc-muted">
                  Giá tham khảo
                </p>
                <p
                  title={formatVND(currentPlan.estimatedPrice)}
                  className="metric-value mt-1 font-sans text-base font-semibold text-tlc-pine sm:text-lg"
                >
                  {formatCompactVnd(currentPlan.estimatedPrice)}
                </p>
              </div>
            )}
            {typeof currentPlan.pricePerSqm === "number" && (
              <div className="min-w-0">
                <p className="font-sans text-xs text-tlc-muted">
                  Đơn giá / m²
                </p>
                <p
                  title={`${formatVND(currentPlan.pricePerSqm)}/m²`}
                  className="metric-value mt-1 font-sans text-base font-semibold text-tlc-ink sm:text-lg"
                >
                  {formatCompactVnd(currentPlan.pricePerSqm)}/m²
                </p>
              </div>
            )}
          </div>
        )}

        <SpecGrid
          as="dl"
          className="grid-cols-2 gap-x-4 gap-y-3.5 border-b border-tlc-border py-4 font-sans text-xs"
        >
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-tlc-muted">
              <BedDouble
                className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                aria-hidden="true"
              />
              <span>Phòng ngủ</span>
            </dt>
            <dd className="mt-1 break-words font-medium text-tlc-ink">
              {currentPlan.bedroom > 0
                ? `${currentPlan.bedroom} phòng ngủ`
                : "Không gian mở / Thương mại"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-tlc-muted">
              <Bath
                className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                aria-hidden="true"
              />
              <span>Phòng tắm</span>
            </dt>
            <dd className="mt-1 break-words font-medium text-tlc-ink">
              {currentPlan.bathroom} WC
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-tlc-muted">
              <Compass
                className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                aria-hidden="true"
              />
              <span>Hướng chính</span>
            </dt>
            <dd className="mt-1 break-words font-medium text-tlc-ink">
              {currentPlan.direction || "Đang cập nhật"}
            </dd>
          </div>
          {currentPlan.view?.trim() && (
            <div
              className={cn(
                "min-w-0",
                currentPlan.view.trim().length > 24 && "col-span-2",
              )}
            >
              <dt className="flex items-center gap-1.5 text-xs text-tlc-muted">
                <Eye
                  className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                  aria-hidden="true"
                />
                <span>Tầm nhìn</span>
              </dt>
              <dd className="mt-1 break-words font-medium text-tlc-ink">
                {currentPlan.view.trim()}
              </dd>
            </div>
          )}
        </SpecGrid>

        {currentPlan.highlights && currentPlan.highlights.length > 0 && (
          <div className="border-b border-tlc-border py-5">
            <p className="font-sans text-xs font-medium text-tlc-muted">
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
                    className="mt-2 h-px w-2.5 shrink-0 bg-tlc-brand-gold"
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
            className="h-11 w-full rounded-[4px] bg-tlc-pine font-sans text-xs font-medium text-tlc-pine-on hover:bg-tlc-pine-hover"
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
              className="h-11 w-full rounded-[4px] border-tlc-border-strong bg-tlc-elevated font-sans text-xs font-medium text-tlc-ink hover:border-tlc-pine hover:bg-tlc-surface hover:text-tlc-pine"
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

/** Right column in unit mode: multi-image gallery stage with thumbnails and lightbox. */
export function FloorPlanUnitStage({
  currentTower,
  currentPlan,
  planImages,
  activeImageIdx,
  onSelectImage,
}: FloorPlanUnitStageProps) {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const hasMultipleImages = planImages.length > 1;
  const safeImageIdx =
    activeImageIdx >= 0 && activeImageIdx < planImages.length
      ? activeImageIdx
      : 0;
  const activePlanImage = planImages[safeImageIdx] ?? planImages[0]!;
  const activeImageSrc = getProjectImageSource(activePlanImage.src);
  const activeImageAlt = activePlanImage.alt || currentPlan.title;
  const activeImageCaption = activePlanImage.caption?.trim() || "";

  const goPrev = useCallback(() => {
    if (planImages.length <= 1) return;
    onSelectImage((safeImageIdx - 1 + planImages.length) % planImages.length);
  }, [onSelectImage, planImages.length, safeImageIdx]);

  const goNext = useCallback(() => {
    if (planImages.length <= 1) return;
    onSelectImage((safeImageIdx + 1) % planImages.length);
  }, [onSelectImage, planImages.length, safeImageIdx]);

  useEffect(() => {
    if (!isLightboxOpen || !hasMultipleImages) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrev, hasMultipleImages, isLightboxOpen]);

  return (
    <div className="order-1 min-w-0 lg:order-2 lg:col-span-8">
      <div className="rounded-none border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">
        <div className="flex items-start justify-between gap-3 border-b border-tlc-border px-4 py-3.5 sm:items-center sm:px-6">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 font-sans text-xs">
            <span className="shrink-0 font-semibold text-tlc-pine">
              {currentTower.shortCode || currentTower.name}
            </span>
            <span aria-hidden="true" className="text-tlc-border-strong">
              /
            </span>
            <span className="min-w-0 break-words font-medium text-tlc-ink">
              {currentPlan.title}
            </span>
            {currentPlan.unitCode && (
              <span className="shrink-0 rounded-[4px] border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[12px] font-medium text-tlc-muted">
                {currentPlan.unitCode}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
          >
            <Maximize2 className="h-3 w-3 text-tlc-pine" aria-hidden="true" />
            Phóng to
          </button>
        </div>

        <div id="floor-plan-stage" className="relative bg-tlc-canvas p-3 sm:p-5">
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            aria-label={`Phóng to hình ảnh: ${activeImageCaption || activeImageAlt}`}
            className="group relative block aspect-[16/11] w-full cursor-zoom-in overflow-hidden rounded-none border border-tlc-border bg-tlc-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-surface"
          >
            <Image
              src={activeImageSrc}
              alt={activeImageAlt}
              fill
              sizes="(min-width: 1024px) 62vw, calc(100vw - 48px)"
              className="rounded-none object-contain transition-transform duration-300 group-hover:scale-[1.015]"
            />
          </button>

          {hasMultipleImages && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="absolute top-1/2 left-5 z-10 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated/90 text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:left-7 dark:bg-tlc-surface/90"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh sau"
                className="absolute top-1/2 right-5 z-10 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated/90 text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:right-7 dark:bg-tlc-surface/90"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {hasMultipleImages && (
          <div className="border-t border-tlc-border bg-tlc-elevated px-4 py-3 sm:px-6 dark:bg-tlc-surface">
            <ScrollRail
              wrapFrom="never"
              fadeBgClassName="from-tlc-elevated dark:from-tlc-surface"
              role="group"
              aria-label="Chọn hình ảnh căn hộ"
              railClassName="items-stretch gap-2.5 pb-1"
            >
              {planImages.map((imageItem, imageIndex) => {
                const isActive = imageIndex === safeImageIdx;
                const thumbLabel =
                  imageItem.caption?.trim() || `Ảnh ${imageIndex + 1}`;
                return (
                  <button
                    key={`${imageItem.src}-${imageItem.caption ?? imageIndex}`}
                    type="button"
                    onClick={() => onSelectImage(imageIndex)}
                    aria-pressed={isActive}
                    className={cn(
                      "group w-24 shrink-0 cursor-pointer rounded-none border bg-tlc-surface p-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:w-28",
                      isActive
                        ? "border-tlc-pine text-tlc-ink"
                        : "border-tlc-border text-tlc-muted opacity-80 hover:border-tlc-border-strong hover:text-tlc-ink hover:opacity-100",
                    )}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-none bg-tlc-canvas">
                      <Image
                        src={getProjectImageSource(imageItem.src)}
                        alt={imageItem.alt || thumbLabel}
                        fill
                        sizes="112px"
                        className="rounded-none object-cover"
                      />
                    </div>
                    <span className="mt-1.5 block truncate font-sans text-[12px] font-medium">
                      {thumbLabel}
                    </span>
                  </button>
                );
              })}
            </ScrollRail>
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-tlc-border bg-tlc-surface px-4 py-3 font-sans text-[12px] text-tlc-muted sm:flex-row sm:items-center sm:px-6">
          <span>
            * Thông số diện tích và hình ảnh mang tính tham khảo theo hồ sơ
            thiết kế cơ sở; diện tích chính thức căn cứ theo Hợp đồng mua bán.
          </span>
          <MetaList
            showDotFrom="sm"
            dotClassName="text-tlc-border-strong"
            className="font-medium text-tlc-ink sm:shrink-0 sm:justify-end"
            itemClassName="whitespace-normal sm:whitespace-nowrap"
            items={[
              activeImageCaption || null,
              <span key="counter" className="metric-value">
                {safeImageIdx + 1} / {planImages.length} hình ảnh
              </span>,
            ]}
          />
        </div>
      </div>

      <Dialog open={isLightboxOpen} onOpenChange={setIsLightboxOpen}>
        <DialogContent className="max-h-[92dvh] max-w-[calc(100%-2rem)] gap-4 overflow-y-auto rounded-[4px] border-tlc-border bg-tlc-elevated p-4 text-tlc-ink sm:max-w-4xl sm:p-6 dark:bg-tlc-surface">
          <DialogHeader className="gap-1.5 pr-10 text-left">
            <MetaList
              showDotFrom="sm"
              dotClassName="text-tlc-border-strong"
              className="font-sans text-xs font-medium text-tlc-muted"
              items={[
                currentTower.shortCode || currentTower.name,
                currentPlan.unitCode?.trim() || null,
                <span key="lightbox-counter" className="metric-value text-tlc-pine">
                  {safeImageIdx + 1} / {planImages.length}
                </span>,
              ]}
            />
            <DialogTitle className="font-heading text-lg font-medium leading-snug text-tlc-ink sm:text-xl">
              {currentPlan.title}
            </DialogTitle>
            <DialogDescription
              className={
                activeImageCaption
                  ? "font-sans text-sm leading-relaxed text-tlc-body"
                  : "sr-only"
              }
            >
              {activeImageCaption || `Hình ảnh mặt bằng: ${currentPlan.title}`}
            </DialogDescription>
          </DialogHeader>

          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-none border border-tlc-border bg-tlc-canvas sm:aspect-[16/10] sm:max-h-[65dvh]">
            <Image
              src={activeImageSrc}
              alt={activeImageAlt}
              fill
              sizes="(min-width: 1024px) 848px, calc(100vw - 64px)"
              className="rounded-none object-contain"
            />
          </div>

          {hasMultipleImages && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 font-sans text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Trước</span>
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh sau"
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 font-sans text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
              >
                <span>Sau</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
