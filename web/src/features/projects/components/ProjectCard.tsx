"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Scale } from "lucide-react";

import { useOptionalCompareTray } from "@/features/projects/components/CompareTrayContext";
import { LegalProgressBar } from "@/features/projects/components/LegalProgressBar";
import { getProjectImageSource } from "@/features/projects/image";
import {
  getProductTypeLabel,
  getSalesStatusLabel,
  type LegalDossier,
  type ProjectProductType,
  type SalesStatus,
} from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface ProjectProps {
  projectId?: string;
  title: string;
  location: string;
  price: string;
  image: string;
  slug: string;
  productType?: ProjectProductType | null;
  photoTakenAt?: string | null;
  salesStatus?: SalesStatus | null;
  expectedYield?: string | null;
  legalSummaryLabel?: string | null;
  legalDossier?: LegalDossier | null;
  notSuitableFor?: string | null;
  enableCompare?: boolean;
}

const SALES_STATUS_BADGE_CLASS: Record<SalesStatus, string> = {
  OPEN_FOR_SALE:
    "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine",
  COMING_SOON:
    "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze",
  HANDED_OVER:
    "border-tlc-border bg-tlc-surface text-tlc-body",
};

export function ProjectCard({
  projectId,
  title,
  location,
  price,
  image,
  slug,
  productType = "APARTMENT",
  photoTakenAt,
  salesStatus,
  expectedYield,
  legalSummaryLabel,
  legalDossier,
  notSuitableFor,
  enableCompare = false,
}: ProjectProps) {
  const tray = useOptionalCompareTray();
  const statusLabel = getSalesStatusLabel(salesStatus ?? null);
  const resolvedProductType = productType ?? "APARTMENT";
  const productTypeLabel = getProductTypeLabel(resolvedProductType);
  const selectedForCompare = tray ? tray.isSelected(slug) : false;

  const isLowRise = resolvedProductType === "LOW_RISE";
  const productBadgeClass = isLowRise
    ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
    : "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine";

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated transition-colors hover:border-tlc-border-strong">
      {enableCompare && tray && (
        <button
          type="button"
          onClick={() =>
            tray.toggleItem({
              id: projectId ?? slug,
              slug,
              name: title,
              location,
              priceRange: price,
              thumbnailUrl: image,
            })
          }
          aria-pressed={selectedForCompare}
          aria-label={
            selectedForCompare
              ? `Bỏ chọn so sánh ${title}`
              : `Thêm ${title} vào so sánh`
          }
          className={cn(
            "absolute top-3 right-3 z-10 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 font-sans text-[11px] font-semibold transition-colors",
            selectedForCompare
              ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on shadow-sm"
              : "border-tlc-border bg-tlc-elevated/95 text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
          )}
        >
          {selectedForCompare ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{selectedForCompare ? "Đang chọn" : "+ So sánh"}</span>
        </button>
      )}

      <Link
        href={`/projects/${slug}`}
        className="flex flex-1 flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
        aria-label={`Xem hồ sơ thẩm định: ${title}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-tlc-media">
          <Image
            src={getProjectImageSource(image)}
            alt={title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />

          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pr-28">
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]",
                productBadgeClass,
              )}
            >
              {productTypeLabel}
            </span>
            {photoTakenAt && (
              <span className="inline-flex items-center rounded-full bg-tlc-scrim/85 px-2.5 py-0.5 text-[10px] font-medium text-tlc-on-scrim">
                Chụp {photoTakenAt}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-tlc-muted line-clamp-1">
              {location}
            </p>
            {salesStatus && (
              <span
                className={cn(
                  "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                  SALES_STATUS_BADGE_CLASS[salesStatus],
                )}
              >
                {statusLabel}
              </span>
            )}
          </div>

          <h3 className="font-heading text-lg font-semibold leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine">
            {title}
          </h3>

          <p className="font-sans text-[15px] font-bold tabular-nums text-tlc-ink">
            {price}
          </p>

          {legalDossier ? (
            <LegalProgressBar legalDossier={legalDossier} compact />
          ) : (
            legalSummaryLabel && (
              <span className="inline-flex w-fit items-center rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[11px] font-semibold text-tlc-ink">
                {legalSummaryLabel}
              </span>
            )
          )}

          {expectedYield && (
            <p className="text-xs text-tlc-body">
              <span className="text-tlc-muted">Lợi suất / khai thác: </span>
              <span className="font-medium text-tlc-ink">{expectedYield}</span>
            </p>
          )}

          {notSuitableFor && (
            <div className="rounded-[6px] border border-tlc-risk-border border-l-4 border-l-tlc-risk bg-tlc-risk-bg px-3 py-2 text-xs leading-relaxed text-tlc-body">
              <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-risk">
                Không phù hợp nếu…
              </span>
              <span className="line-clamp-2">{notSuitableFor}</span>
            </div>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-tlc-border pt-3 text-xs font-semibold text-tlc-pine">
            <span>Xem hồ sơ thẩm định chi tiết</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </div>
      </Link>
    </article>
  );
}
