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
  isHighlighted?: boolean;
  onHoverChange?: (hovered: boolean) => void;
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
  legalSummaryLabel,
  legalDossier,
  notSuitableFor,
  enableCompare = false,
  isHighlighted = false,
  onHoverChange,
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
    <article
      data-project-id={projectId ?? slug}
      onMouseEnter={onHoverChange ? () => onHoverChange(true) : undefined}
      onMouseLeave={onHoverChange ? () => onHoverChange(false) : undefined}
      className={cn(
        "group relative grid min-w-0 grid-cols-1 gap-y-2 overflow-hidden rounded-[10px] border bg-tlc-elevated transition-all hover:border-tlc-border-strong has-[>a:focus-visible]:ring-2 has-[>a:focus-visible]:ring-tlc-pine has-[>a:focus-visible]:ring-offset-2 has-[>a:focus-visible]:ring-offset-tlc-canvas sm:gap-y-2.5 md:row-span-6 md:grid-rows-subgrid",
        isHighlighted
          ? "border-tlc-pine ring-2 ring-tlc-pine/30"
          : "border-tlc-border",
      )}
    >
      {/* Lớp 1 (Track 1): Ảnh thực địa + nút so sánh (min-h-10) & tem phân loại */}
      <div className="relative min-w-0 aspect-[16/9] overflow-hidden bg-tlc-media sm:aspect-[4/3]">
        {enableCompare && tray && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              tray.toggleItem({
                id: projectId ?? slug,
                slug,
                name: title,
                location,
                priceRange: price,
                thumbnailUrl: image,
              });
            }}
            aria-pressed={selectedForCompare}
            aria-label={
              selectedForCompare
                ? `Bỏ chọn so sánh ${title}`
                : `Thêm ${title} vào so sánh`
            }
            className={cn(
              "absolute top-2.5 right-2.5 z-10 inline-flex h-10 min-h-10 cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 font-sans text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine",
              selectedForCompare
                ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on shadow-sm"
                : "border-tlc-border bg-tlc-elevated/95 text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
            )}
          >
            {selectedForCompare ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{selectedForCompare ? "Đang chọn" : "+ So sánh"}</span>
          </button>
        )}

        <Link
          href={`/projects/${slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="block h-full w-full cursor-pointer"
        >
          <Image
            src={getProjectImageSource(image)}
            alt=""
            fill
            loading="eager"
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />

          <div
            className={cn(
              "absolute top-2.5 left-2.5",
              enableCompare && tray ? "right-32" : "right-2.5",
            )}
          >
            <span
              className={cn(
                "inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em]",
                productBadgeClass,
              )}
            >
              {productTypeLabel}
            </span>
          </div>
          {photoTakenAt && (
            <span className="absolute bottom-2.5 left-2.5 hidden items-center rounded-full bg-tlc-scrim/85 px-2.5 py-0.5 text-[10px] font-medium text-tlc-on-scrim sm:inline-flex">
              Chụp {photoTakenAt}
            </span>
          )}
        </Link>
      </div>

      {/* Tracks 2–6: display:contents để 5 phần tử con khớp đúng md:row-span-6 theo Subgrid */}
      <Link
        href={`/projects/${slug}`}
        aria-label={`Xem hồ sơ thẩm định: ${title}`}
        className="contents cursor-pointer"
      >
        {/* Lớp 2 (Track 2): Khu vực & Trạng thái */}
        <div className="flex min-w-0 items-center justify-between gap-2 px-4 pt-1 sm:px-5 sm:pt-1.5">
          <p className="min-w-0 flex-1 truncate text-[11px] font-semibold uppercase tracking-[0.05em] text-tlc-muted">
            {location}
          </p>
          {salesStatus && (
            <span
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                SALES_STATUS_BADGE_CLASS[salesStatus],
              )}
            >
              {statusLabel}
            </span>
          )}
        </div>

        {/* Lớp 3 (Track 3): Tên dự án */}
        <h3 className="min-w-0 line-clamp-2 px-4 font-heading text-base font-semibold leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine sm:px-5 sm:text-lg">
          {title}
        </h3>

        {/* Lớp 4 (Track 4): Khoảng giá thực tế */}
        <p className="min-w-0 truncate px-4 font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:px-5 sm:text-[15px]">
          {price}
        </p>

        {/* Lớp 5a (Track 5): Thanh 6 mốc pháp lý gọn + tối đa 1 dòng điểm lưu ý */}
        <div className="min-w-0 space-y-2 px-4 sm:px-5">
          <div className="min-w-0">
            {legalDossier ? (
              <LegalProgressBar legalDossier={legalDossier} compact />
            ) : legalSummaryLabel ? (
              <span className="inline-flex max-w-full items-center truncate rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[11px] font-semibold text-tlc-ink">
                {legalSummaryLabel}
              </span>
            ) : (
              <span className="inline-flex max-w-full items-center truncate rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[11px] font-medium text-tlc-muted">
                Đang chuẩn hóa 6 mốc pháp lý
              </span>
            )}
          </div>

          {notSuitableFor && (
            <div className="min-w-0 rounded-[6px] border border-tlc-risk-border border-l-3 border-l-tlc-risk bg-tlc-risk-bg px-2.5 py-1.5">
              <p className="line-clamp-1 text-[11px] leading-snug text-tlc-body sm:text-xs">
                <span className="font-bold text-tlc-risk">Lưu ý: </span>
                <span>{notSuitableFor}</span>
              </p>
            </div>
          )}
        </div>

        {/* Lớp 5b (Track 6): Chân thẻ CTA */}
        <div className="mx-4 mt-auto mb-3.5 flex min-w-0 items-center justify-between gap-2 border-t border-tlc-border pt-2.5 text-xs font-semibold text-tlc-pine sm:mx-5 sm:mb-4 sm:pt-2.5">
          <span className="truncate">Xem hồ sơ chi tiết</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </Link>
    </article>
  );
}
