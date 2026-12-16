"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Scale, X } from "lucide-react";

import { useOptionalCompareTray } from "@/features/projects/components/CompareTrayContext";
import { LegalProgressBar } from "@/features/projects/components/LegalProgressBar";
import type { MappableProject } from "@/features/projects/components/map/map-markers";
import { getProjectImageSource } from "@/features/projects/image";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import {
  getProductTypeLabel,
  getSalesStatusLabel,
  type ProjectProductType,
} from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

function ProductTypeBadge({
  productType,
  compact = false,
}: {
  productType: ProjectProductType;
  compact?: boolean;
}) {
  const isLowRise = productType === "LOW_RISE";
  return (
    <span
      className={cn(
        "rounded-full border font-bold uppercase",
        compact
          ? "px-1.5 py-0.5 text-[9px] tracking-[0.04em]"
          : "px-2 py-0.5 text-[10px] tracking-[0.05em]",
        isLowRise
          ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
          : "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine",
      )}
    >
      {getProductTypeLabel(productType)}
    </span>
  );
}

interface HoverTooltipCardProps {
  item: MappableProject;
  screenPos: { x: number; y: number; containerWidth: number };
}

export function MapHoverTooltipCard({
  item,
  screenPos,
}: HoverTooltipCardProps) {
  const clampedLeft = Math.max(
    150,
    Math.min(screenPos.containerWidth - 150, screenPos.x),
  );
  const placeBelow = screenPos.y < 190;
  const legalLabel =
    formatLegalDossierProgressLabel(item.project.legalDossier) ||
    item.project.legalStatus ||
    "Đang cập nhật";

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        left: `${clampedLeft}px`,
        top: `${placeBelow ? screenPos.y + 14 : screenPos.y - 44}px`,
      }}
      className={cn(
        "pointer-events-none absolute z-30 hidden w-[272px] -translate-x-1/2 overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated shadow-xl sm:block",
        placeBelow ? "translate-y-0" : "-translate-y-full",
      )}
    >
      <div className="flex gap-3 p-3">
        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-[6px] bg-tlc-media">
          <Image
            src={getProjectImageSource(
              item.project.thumbnailUrl || "/images/project-fallback.svg",
            )}
            alt={item.project.name}
            fill
            sizes="80px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5">
            <ProductTypeBadge productType={item.project.productType} compact />
            {item.project.salesStatus && (
              <span className="truncate text-[10px] font-medium text-tlc-muted">
                {getSalesStatusLabel(item.project.salesStatus)}
              </span>
            )}
          </div>
          <p className="line-clamp-1 font-heading text-xs font-bold text-tlc-ink">
            {item.project.name}
          </p>
          <p className="line-clamp-1 text-[11px] text-tlc-muted">
            {item.project.location || "Tây Hồ, Hà Nội"}
          </p>
        </div>
      </div>

      <div className="space-y-1.5 border-t border-tlc-border bg-tlc-surface/80 px-3 py-2 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-tlc-muted">Giá thực tế</span>
          <span className="font-bold tabular-nums text-tlc-ink">
            {item.project.priceRange || item.pricePill}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-tlc-muted">Pháp lý</span>
          <span className="font-semibold text-tlc-safe">{legalLabel}</span>
        </div>
        {item.project.expectedYield && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-tlc-muted">Lợi suất</span>
            <span className="line-clamp-1 font-medium text-tlc-ink">
              {item.project.expectedYield}
            </span>
          </div>
        )}
        <p className="pt-0.5 text-[10px] font-medium text-tlc-pine">
          Nhấn vào ghim để xem hồ sơ hoặc so sánh →
        </p>
      </div>
    </div>
  );
}

interface SelectedProjectCardProps {
  item: MappableProject;
  onClose: () => void;
}

export function MapSelectedProjectCard({
  item,
  onClose,
}: SelectedProjectCardProps) {
  const tray = useOptionalCompareTray();
  const isCompared = tray ? tray.isSelected(item.project.slug) : false;

  return (
    <div className="absolute right-2 bottom-2 left-2 z-30 rounded-[10px] border border-tlc-border bg-tlc-elevated/98 p-2.5 shadow-xl backdrop-blur-md sm:right-auto sm:bottom-3 sm:left-3 sm:w-[356px] sm:p-3.5">
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng thông tin dự án đang ghim"
        className="absolute top-2.5 right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-tlc-border bg-tlc-surface text-tlc-muted transition-colors hover:border-tlc-pine hover:text-tlc-ink"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="flex gap-3 pr-7">
        <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-[6px] bg-tlc-media">
          <Image
            src={getProjectImageSource(
              item.project.thumbnailUrl || "/images/project-fallback.svg",
            )}
            alt={item.project.name}
            fill
            sizes="96px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <ProductTypeBadge productType={item.project.productType} />
            {item.project.salesStatus && (
              <span className="text-[10px] font-semibold text-tlc-muted">
                {getSalesStatusLabel(item.project.salesStatus)}
              </span>
            )}
          </div>
          <h3 className="line-clamp-1 font-heading text-sm font-bold text-tlc-ink">
            {item.project.name}
          </h3>
          <p className="line-clamp-1 text-[11px] text-tlc-muted">
            {item.coords.address || item.project.location || "Tây Hồ, Hà Nội"}
          </p>
          <p className="text-xs font-bold tabular-nums text-tlc-ink">
            {item.project.priceRange || item.pricePill}
          </p>
        </div>
      </div>

      <div className="mt-2 space-y-2 border-t border-tlc-border pt-2 sm:mt-2.5 sm:pt-2.5">
        {item.project.legalDossier ? (
          <LegalProgressBar legalDossier={item.project.legalDossier} compact />
        ) : (
          <p className="text-[11px] text-tlc-muted">
            Pháp lý:{" "}
            <span className="font-medium text-tlc-ink">
              {item.project.legalStatus || "Đang cập nhật"}
            </span>
          </p>
        )}

        {item.project.expectedYield && (
          <p className="line-clamp-1 text-[11px] text-tlc-body">
            <span className="text-tlc-muted">Lợi suất dự kiến: </span>
            <span className="font-semibold text-tlc-ink">
              {item.project.expectedYield}
            </span>
          </p>
        )}

        <div className="flex items-center gap-2 pt-0.5">
          <Link
            href={`/projects/${item.project.slug}`}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-tlc-pine px-3 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
          >
            Xem hồ sơ
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          {tray && (
            <button
              type="button"
              onClick={() =>
                tray.toggleItem({
                  id: item.project.id,
                  slug: item.project.slug,
                  name: item.project.name,
                  location: item.project.location || "Tây Hồ, Hà Nội",
                  priceRange: item.project.priceRange || item.pricePill,
                  thumbnailUrl:
                    item.project.thumbnailUrl || "/images/project-fallback.svg",
                })
              }
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 text-xs font-semibold transition-colors",
                isCompared
                  ? "border-tlc-pine bg-tlc-pine-tint text-tlc-pine"
                  : "border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
              )}
            >
              {isCompared ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Đang chọn
                </>
              ) : (
                <>
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  So sánh
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
