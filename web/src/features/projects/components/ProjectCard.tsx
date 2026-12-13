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
  expectedYield,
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
        "group relative grid grid-cols-1 gap-y-2 overflow-hidden rounded-[10px] border bg-tlc-elevated transition-all hover:border-tlc-border-strong sm:gap-y-3 md:grid-rows-subgrid md:row-span-8",
        isHighlighted
          ? "border-tlc-pine ring-2 ring-tlc-pine/30"
          : "border-tlc-border",
      )}
    >
      {/* Track 1: Ảnh thực địa + nút so sánh & tem phân loại */}
      <div className="relative aspect-[16/9] overflow-hidden bg-tlc-media sm:aspect-[4/3]">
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
        </Link>
      </div>

      {/* Tracks 2–8: display:contents để các hàng con căn thẳng trực tiếp theo Subgrid */}
      <Link
        href={`/projects/${slug}`}
        aria-label={`Xem hồ sơ thẩm định: ${title}`}
        className="contents cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
      >
        {/* Track 2: Địa chỉ & Trạng thái */}
        <div className="flex items-start justify-between gap-2 px-4 pt-1 sm:px-5 sm:pt-2">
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

        {/* Track 3: Tên dự án */}
        <h3 className="px-4 font-heading text-base font-semibold leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine sm:px-5 sm:text-lg">
          {title}
        </h3>

        {/* Track 4: Khoảng giá */}
        <p className="px-4 font-sans text-sm font-bold tabular-nums text-tlc-ink sm:px-5 sm:text-[15px]">
          {price}
        </p>

        {/* Track 5: Thanh 6 mốc pháp lý (hoặc slot giữ chỗ) */}
        <div className="px-4 sm:px-5">
          {legalDossier ? (
            <LegalProgressBar legalDossier={legalDossier} compact />
          ) : legalSummaryLabel ? (
            <span className="inline-flex w-fit items-center rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[11px] font-semibold text-tlc-ink">
              {legalSummaryLabel}
            </span>
          ) : (
            <span className="inline-flex w-fit items-center rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[11px] font-medium text-tlc-muted">
              Đang chuẩn hóa 6 mốc pháp lý
            </span>
          )}
        </div>

        {/* Track 6: Lợi suất / khai thác (chỉ giữ chỗ từ md trở lên) */}
        {expectedYield ? (
          <p className="line-clamp-1 px-4 text-[11px] text-tlc-body sm:line-clamp-none sm:px-5 sm:text-xs">
            <span className="text-tlc-muted">Lợi suất / khai thác: </span>
            <span className="font-medium text-tlc-ink">{expectedYield}</span>
          </p>
        ) : (
          <div className="hidden md:block" aria-hidden="true" />
        )}

        {/* Track 7: Khung cảnh báo Không phù hợp nếu… (chỉ giữ chỗ từ md trở lên) */}
        {notSuitableFor ? (
          <div className="px-4 sm:px-5">
            <div className="h-full rounded-[6px] border border-tlc-risk-border border-l-4 border-l-tlc-risk bg-tlc-risk-bg px-2.5 py-1.5 text-[11px] leading-snug text-tlc-body sm:px-3 sm:py-2 sm:text-xs sm:leading-relaxed">
              <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-risk">
                Không phù hợp nếu…
              </span>
              <span className="line-clamp-2">{notSuitableFor}</span>
            </div>
          </div>
        ) : (
          <div className="hidden md:block" aria-hidden="true" />
        )}

        {/* Track 8: Chân thẻ CTA */}
        <div className="mx-4 mt-auto mb-3.5 flex items-center justify-between border-t border-tlc-border pt-2.5 text-xs font-semibold text-tlc-pine sm:mx-5 sm:mb-5 sm:pt-3">
          <span>Xem hồ sơ thẩm định chi tiết</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </Link>
    </article>
  );
}
