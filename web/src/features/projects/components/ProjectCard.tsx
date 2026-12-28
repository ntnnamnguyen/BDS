"use client";

import { useRef, useState, type MouseEvent, type TouchEvent } from "react";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import Link from "next/link";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Scale } from "lucide-react";

import {
  toCompareProjectRef,
  useOptionalCompareTray,
} from "@/features/projects/components/CompareTrayContext";
import { LegalProgressBar } from "@/features/projects/components/LegalProgressBar";
import { TAG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import { getProjectImageSource } from "@/features/projects/image";
import {
  formatSecondaryPriceLabel,
  resolveProjectPriceDisplay,
} from "@/features/projects/price-display";
import {
  formatProjectHandoverLabel,
  getProductTypeLabel,
} from "@/features/projects/labels";
import type {
  LegalDossier,
  ProjectProductType,
  SalesStatus,
} from "@/features/projects/schemas";
import { normalizeProjectTags } from "@/features/projects/tags";
import { cn } from "@/lib/utils";

function formatCompactCardLocation(location: string): string {
  const trimmed = location.trim();
  if (!trimmed) return "Hà Nội";
  const withoutHanoiSuffix = trimmed.replace(/,\s*(?:TP\.?\s*)?Hà Nội$/i, "").trim();
  return withoutHanoiSuffix || trimmed;
}

interface ProjectProps {
  projectId?: string;
  title: string;
  location: string;
  price: string;
  image: string;
  images?: readonly string[];
  tags?: readonly string[];
  slug: string;
  productType?: ProjectProductType | null;
  photoTakenAt?: string | null;
  salesStatus?: SalesStatus | null;
  handoverTime?: string | null;
  expectedYield?: string | null;
  legalSummaryLabel?: string | null;
  legalDossier?: LegalDossier | null;
  notSuitableFor?: string | null;
  enableCompare?: boolean;
  isHighlighted?: boolean;
  priority?: boolean;
  onHoverChange?: (hovered: boolean) => void;
}

export function ProjectCard({
  projectId,
  title,
  location,
  price,
  image,
  images,
  tags,
  slug,
  productType = "APARTMENT",
  salesStatus,
  handoverTime,
  legalSummaryLabel,
  legalDossier,
  notSuitableFor,
  enableCompare = false,
  isHighlighted = false,
  priority = false,
  onHoverChange,
}: ProjectProps) {
  const tray = useOptionalCompareTray();
  const resolvedProductType = productType ?? "APARTMENT";
  const isLowRise = resolvedProductType === "LOW_RISE";
  const productTypeLabel = getProductTypeLabel(resolvedProductType);
  const compactLocation = formatCompactCardLocation(location);
  const handoverLabel = formatProjectHandoverLabel({
    handoverTime,
    salesStatus,
    legalDossier,
  });
  const priceDisplay = resolveProjectPriceDisplay({
    priceRange: price,
    productType: resolvedProductType,
    fallback: "Đang cập nhật giá thực tế",
  });
  const secondaryPriceLabel = formatSecondaryPriceLabel(priceDisplay);
  const selectedForCompare = tray ? tray.isSelected(slug) : false;

  const galleryImages = (() => {
    const unique: string[] = [];
    const seen = new Set<string>();
    const rawList = images && images.length > 0 ? images : [image];
    for (const raw of rawList) {
      const normalized = getProjectImageSource(raw);
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      unique.push(normalized);
    }
    return unique.length > 0 ? unique : [getProjectImageSource(image)];
  })();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);

  const safeImageIndex =
    activeImageIndex < galleryImages.length ? activeImageIndex : 0;
  const currentImage = galleryImages[safeImageIndex] ?? getProjectImageSource(image);
  const hasMultipleImages = galleryImages.length > 1;

  const goToPrevImage = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveImageIndex((prev) =>
      prev <= 0 ? galleryImages.length - 1 : prev - 1,
    );
  };

  const goToNextImage = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveImageIndex((prev) =>
      prev >= galleryImages.length - 1 ? 0 : prev + 1,
    );
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (!hasMultipleImages || event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    swipedRef.current = false;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (!hasMultipleImages || !touchStartRef.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      swipedRef.current = true;
      setActiveImageIndex((prev) =>
        dx < 0
          ? prev >= galleryImages.length - 1
            ? 0
            : prev + 1
          : prev <= 0
            ? galleryImages.length - 1
            : prev - 1,
      );
    }
  };

  const normalizedTags = normalizeProjectTags(tags ?? []);
  const visibleTags = normalizedTags.slice(0, TAG_DISPLAY_LIMITS.projectCard);
  const overflowTagCount = Math.max(0, normalizedTags.length - visibleTags.length);

  return (
    <article
      data-project-id={projectId ?? slug}
      onMouseEnter={onHoverChange ? () => onHoverChange(true) : undefined}
      onMouseLeave={onHoverChange ? () => onHoverChange(false) : undefined}
      className={cn(
        "group relative grid min-w-0 grid-cols-1 gap-y-2.5 overflow-hidden rounded-[4px] border bg-tlc-elevated transition-colors hover:border-tlc-border-strong has-[>a:focus-visible]:ring-2 has-[>a:focus-visible]:ring-tlc-pine has-[>a:focus-visible]:ring-offset-2 has-[>a:focus-visible]:ring-offset-tlc-canvas sm:gap-y-3 md:row-span-6 md:grid-rows-subgrid dark:bg-tlc-surface",
        isHighlighted
          ? "border-tlc-pine ring-1 ring-tlc-pine/40"
          : "border-tlc-border",
      )}
    >
      {/* Track 1: Ảnh dự án sạch 100% sắc góc 0px — hỗ trợ lướt nhanh thư viện ảnh */}
      <div
        className="relative min-w-0 aspect-[16/10] overflow-hidden rounded-none bg-tlc-media"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Link
          href={`/projects/${slug}`}
          tabIndex={-1}
          aria-hidden="true"
          onClick={(event) => {
            if (swipedRef.current) {
              event.preventDefault();
              swipedRef.current = false;
            }
          }}
          className="block h-full w-full cursor-pointer"
        >
          <ResponsiveImage
            key={currentImage}
            src={currentImage}
            alt=""
            preset="card"
            fill
            priority={Boolean(priority && safeImageIndex === 0)}
            loading={priority && safeImageIndex === 0 ? "eager" : "lazy"}
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        </Link>

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={goToPrevImage}
              aria-label={`Ảnh trước của ${title}`}
              className="absolute left-2 top-1/2 z-10 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] bg-tlc-scrim/65 text-tlc-on-scrim opacity-80 backdrop-blur-[2px] transition-opacity hover:bg-tlc-scrim/85 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goToNextImage}
              aria-label={`Ảnh tiếp theo của ${title}`}
              className="absolute right-2 top-1/2 z-10 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] bg-tlc-scrim/65 text-tlc-on-scrim opacity-80 backdrop-blur-[2px] transition-opacity hover:bg-tlc-scrim/85 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-1 bg-gradient-to-t from-tlc-scrim/55 to-transparent px-3 pb-2 pt-5"
              aria-label={`Đang xem ảnh ${safeImageIndex + 1} trên ${galleryImages.length}`}
            >
              {galleryImages.map((imgUrl, index) => (
                <button
                  key={imgUrl}
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setActiveImageIndex(index);
                  }}
                  aria-label={`Xem ảnh ${index + 1}/${galleryImages.length} của ${title}`}
                  aria-current={index === safeImageIndex ? "true" : undefined}
                  className="pointer-events-auto cursor-pointer py-1"
                >
                  <span
                    className={cn(
                      "block h-[2px] transition-all",
                      index === safeImageIndex
                        ? "w-5 bg-tlc-on-scrim"
                        : "w-2.5 bg-tlc-on-scrim/45 hover:bg-tlc-on-scrim/75",
                    )}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Tracks 2–5: display:contents để 4 phần tử con khớp đúng md:row-span-6 theo Subgrid */}
      <Link
        href={`/projects/${slug}`}
        aria-label={`Xem hồ sơ thẩm định: ${title}`}
        className="contents cursor-pointer"
      >
        {/* Track 2: Metadata biên tập cố định đúng 1 dòng (Địa chỉ trái · Loại hình phải) */}
        <div className="flex min-w-0 items-center justify-between gap-2.5 px-4 pt-1.5 text-xs leading-snug sm:px-5 sm:pt-2">
          <span
            title={location}
            className="min-w-0 truncate font-medium text-tlc-muted"
          >
            {compactLocation}
          </span>
          <span
            className={cn(
              "shrink-0 whitespace-nowrap font-medium",
              isLowRise ? "text-tlc-bronze" : "text-tlc-body",
            )}
          >
            {productTypeLabel}
          </span>
        </div>

        {/* Track 3: Tên dự án — Newsreader Medium */}
        <h3
          title={title}
          className="min-w-0 line-clamp-2 px-4 font-heading text-lg font-medium leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine sm:px-5 sm:text-[21px]"
        >
          {title}
        </h3>

        {/* Track 4: Khoảng giá thực tế (Hanken Grotesk 600 tabular-nums) + tối đa 2 nhãn tĩnh nhẹ */}
        <div className="min-w-0 space-y-1.5 px-4 sm:px-5">
          <div className="min-w-0 space-y-0.5">
            <p
              title={priceDisplay.primary}
              className="metric-value max-w-full truncate font-sans text-base font-semibold text-tlc-ink sm:text-[17px]"
            >
              {priceDisplay.primary}
            </p>
            {secondaryPriceLabel && (
              <p
                title={secondaryPriceLabel}
                className="truncate font-sans text-xs tabular-nums text-tlc-muted"
              >
                {secondaryPriceLabel}
              </p>
            )}
          </div>
          {visibleTags.length > 0 && (
            <div className="flex min-w-0 items-center gap-1 overflow-hidden">
              {visibleTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex min-w-0 items-center truncate rounded-[4px] border border-tlc-border bg-tlc-surface/65 px-1.5 py-0.5 text-[12px] font-normal leading-tight text-tlc-muted dark:bg-tlc-canvas/55"
                >
                  {tag}
                </span>
              ))}
              {overflowTagCount > 0 && (
                <span className="inline-flex shrink-0 items-center rounded-[4px] border border-tlc-border bg-tlc-surface/65 px-1.5 py-0.5 text-[12px] font-normal leading-tight text-tlc-muted tabular-nums dark:bg-tlc-canvas/55">
                  +{overflowTagCount}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Track 5: Thanh 6 mốc pháp lý mảnh 2px + thời điểm bàn giao bên phải + 1 dòng điểm lưu ý */}
        <div className="min-w-0 space-y-2.5 px-4 sm:px-5">
          <div className="min-w-0">
            {legalDossier ? (
              <LegalProgressBar
                legalDossier={legalDossier}
                compact
                rightMeta={
                  handoverLabel ? (
                    <span className="shrink-0 whitespace-nowrap font-normal text-tlc-muted">
                      {handoverLabel}
                    </span>
                  ) : undefined
                }
              />
            ) : (
              <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
                {legalSummaryLabel ? (
                  <p
                    title={legalSummaryLabel}
                    className="min-w-0 truncate font-medium text-tlc-body"
                  >
                    {legalSummaryLabel}
                  </p>
                ) : (
                  <p className="min-w-0 truncate font-heading italic text-tlc-muted">
                    Đang chuẩn hóa 6 mốc pháp lý
                  </p>
                )}
                {handoverLabel && (
                  <span className="shrink-0 whitespace-nowrap font-normal text-tlc-muted">
                    {handoverLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          {notSuitableFor && (
            <p
              title={notSuitableFor}
              className="line-clamp-1 border-l-2 border-tlc-risk pl-2.5 text-xs leading-snug text-tlc-body"
            >
              <span className="font-medium text-tlc-risk">Lưu ý: </span>
              <span>{notSuitableFor}</span>
            </p>
          )}
        </div>
      </Link>

      {/* Track 6: Chân thẻ biên tập — Đọc hồ sơ & nút + So sánh (tách khỏi <a> để hợp lệ HTML) */}
      <div className="mx-4 mt-auto mb-3.5 flex min-w-0 items-center justify-between gap-2 border-t border-tlc-border pt-2.5 sm:mx-5 sm:mb-4 sm:pt-3">
        <Link
          href={`/projects/${slug}`}
          className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-tlc-pine transition-colors hover:text-tlc-pine-hover"
        >
          <span className="truncate">Đọc hồ sơ thẩm định</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>

        {enableCompare && tray && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              tray.toggleItem(
                toCompareProjectRef({
                  id: projectId ?? slug,
                  slug,
                  name: title,
                  location,
                  priceRange: price,
                  thumbnailUrl: image,
                }),
              );
            }}
            aria-pressed={selectedForCompare}
            aria-label={
              selectedForCompare
                ? `Bỏ chọn so sánh ${title}`
                : `Thêm ${title} vào so sánh`
            }
            className={cn(
              "inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-[4px] px-2 py-1 font-sans text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine",
              selectedForCompare
                ? "bg-tlc-pine-tint font-medium text-tlc-pine"
                : "font-normal text-tlc-muted hover:text-tlc-pine",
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
      </div>
    </article>
  );
}
