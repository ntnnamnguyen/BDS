"use client";

import dynamic from "next/dynamic";
import { MetaList } from "@/components/ui/layout-primitives";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";

import { cn } from "@/lib/utils";

const LazySafeImageZoomModal = dynamic(
  () =>
    import.meta.env.SSR
      ? Promise.resolve(() => null)
      : import("@/components/ui/SafeImageZoomModal").then(
          (mod) => mod.SafeImageZoomModal,
        ),
  { ssr: false },
);

export interface HeroGalleryImage {
  id: string;
  url: string;
  alt: string;
  caption?: string;
  sourceType?: "actual" | "render" | null;
  capturedAt?: string | null;
}

interface ProjectHeroGalleryProps {
  images: readonly HeroGalleryImage[];
  productLabel: string;
  photoTakenAt?: string | null;
  fallbackCaption: string;
}

export function ProjectHeroGallery({
  images,
  productLabel,
  photoTakenAt,
  fallbackCaption,
}: ProjectHeroGalleryProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);

  const safeImages = images.length > 0 ? images : [];
  const total = safeImages.length;
  const clampedIndex = Math.min(activeIndex, Math.max(0, total - 1));
  const currentSlide = safeImages[clampedIndex];

  const scrollToIndex = (nextIndex: number) => {
    const track = trackRef.current;
    if (!track || total <= 1) return;
    const target = ((nextIndex % total) + total) % total;
    setActiveIndex(target);
    track.scrollTo({
      left: target * track.clientWidth,
      behavior: "smooth",
    });
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const nextIndex = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIndex >= 0 && nextIndex < total && nextIndex !== activeIndex) {
      setActiveIndex(nextIndex);
    }
  };

  return (
    <div
      className="min-w-0"
      tabIndex={total > 1 ? 0 : undefined}
      aria-roledescription={total > 1 ? "carousel" : undefined}
      aria-label={total > 1 ? "Bộ hình ảnh dự án" : undefined}
      onKeyDown={(event) => {
        if (total <= 1 || zoomIndex !== null) return;
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          scrollToIndex(clampedIndex - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          scrollToIndex(clampedIndex + 1);
        }
      }}
    >
      <div className="group relative overflow-hidden rounded-none border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {safeImages.map((item, index) => (
            <div
              key={item.id}
              className="relative aspect-[16/10] w-full shrink-0 snap-center bg-tlc-media"
            >
              <button
                type="button"
                onClick={() => setZoomIndex(index)}
                aria-label={`Phóng to ảnh: ${item.alt}`}
                className="relative block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-tlc-pine"
              >
                <ResponsiveImage
                  src={item.url}
                  alt={item.alt}
                  preset="hero"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover select-none"
                  priority={index === 0}
                  draggable={false}
                />
              </button>
            </div>
          ))}
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToIndex(clampedIndex - 1)}
              aria-label="Ảnh trước"
              className="absolute top-1/2 left-3 z-20 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] bg-tlc-scrim/75 text-tlc-on-scrim opacity-85 backdrop-blur-sm transition-all hover:bg-tlc-scrim hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => scrollToIndex(clampedIndex + 1)}
              aria-label="Ảnh tiếp theo"
              className="absolute top-1/2 right-3 z-20 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] bg-tlc-scrim/75 text-tlc-on-scrim opacity-85 backdrop-blur-sm transition-all hover:bg-tlc-scrim hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Gallery Caption Bar beneath clean 0px photo — zero corner stickers on image */}
        <div className="flex flex-col gap-2 border-t border-tlc-border bg-tlc-elevated px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 dark:bg-tlc-surface">
          <div className="min-w-0 flex-1 space-y-0.5">
            {currentSlide?.sourceType === "actual" ? (
              <>
                <MetaList
                  showDotFrom="sm"
                  className="text-[11px] text-tlc-muted"
                  items={[
                    <span
                      key="source"
                      className="font-sans font-medium text-tlc-pine"
                    >
                      Ảnh thực địa
                    </span>,
                    currentSlide.capturedAt?.trim() || photoTakenAt?.trim() ? (
                      <span
                        key="date"
                        className="font-heading italic tabular-nums text-tlc-muted"
                      >
                        {currentSlide.capturedAt?.trim() || photoTakenAt?.trim()}
                      </span>
                    ) : null,
                  ]}
                />
                <p className="truncate font-heading text-xs italic text-tlc-body">
                  {currentSlide.caption || fallbackCaption}
                </p>
              </>
            ) : currentSlide?.sourceType === "render" ? (
              <>
                <span className="block font-sans text-[11px] font-medium text-tlc-muted">
                  Phối cảnh 3D · CĐT
                </span>
                <p className="truncate font-heading text-xs italic text-tlc-body">
                  {currentSlide.caption || fallbackCaption}
                </p>
              </>
            ) : (
              <p className="truncate font-heading text-xs italic text-tlc-body">
                {currentSlide?.caption || fallbackCaption}
                {photoTakenAt ? ` · Cập nhật ${photoTakenAt}` : ""}
                {!photoTakenAt && productLabel ? ` · ${productLabel}` : ""}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
            {total > 1 && (
              <>
                <div
                  className="flex items-center gap-1"
                  role="tablist"
                  aria-label="Chọn ảnh trong bộ sưu tập"
                >
                  {safeImages.map((item, index) => {
                    const isActive = index === clampedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Xem ảnh ${index + 1}`}
                        onClick={() => scrollToIndex(index)}
                        className={cn(
                          "h-[2px] cursor-pointer rounded-none transition-all",
                          isActive
                            ? "w-5 bg-tlc-pine"
                            : "w-2 bg-tlc-border-strong hover:bg-tlc-muted",
                        )}
                      />
                    );
                  })}
                </div>
                <span className="font-sans text-[11px] font-medium tabular-nums text-tlc-muted">
                  {clampedIndex + 1}/{total}
                </span>
              </>
            )}

            {total > 0 && (
              <button
                type="button"
                onClick={() => setZoomIndex(clampedIndex)}
                aria-label="Phóng to ảnh đang xem"
                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-2 font-sans text-[11px] font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-canvas"
              >
                <Maximize2 className="h-3 w-3 text-tlc-pine" aria-hidden="true" />
                <span>Phóng to</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {total > 1 && (
        <div
          className="mt-2.5 hidden gap-2 overflow-x-auto pb-0.5 sm:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Ảnh thu nhỏ dự án"
        >
          {safeImages.map((item, index) => {
            const isActive = index === clampedIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToIndex(index)}
                aria-label={`Chuyển đến ảnh ${index + 1}: ${item.alt}`}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "relative h-12 w-[72px] shrink-0 cursor-pointer overflow-hidden rounded-none border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  isActive
                    ? "border-tlc-brand-gold ring-1 ring-tlc-brand-gold"
                    : "border-tlc-border opacity-70 hover:opacity-100",
                )}
              >
                <ResponsiveImage
                  src={item.url}
                  alt={item.alt}
                  preset="thumb"
                  fill
                  sizes="72px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
      {zoomIndex !== null && safeImages.length > 0 && (
        <LazySafeImageZoomModal
          items={safeImages.map((item) => {
            const actualDate =
              item.capturedAt?.trim() || photoTakenAt?.trim() || null;
            const meta =
              item.sourceType === "actual"
                ? actualDate
                  ? `Ảnh thực địa · ${actualDate}`
                  : "Ảnh thực địa"
                : item.sourceType === "render"
                  ? "Phối cảnh 3D · CĐT"
                  : photoTakenAt
                    ? `Cập nhật ${photoTakenAt}`
                    : productLabel || undefined;
            return {
              src: item.url,
              alt: item.alt,
              title: item.caption || fallbackCaption,
              meta,
            };
          })}
          activeIndex={zoomIndex}
          onActiveIndexChange={(next) => {
            setZoomIndex(next);
            scrollToIndex(next);
          }}
          onClose={() => setZoomIndex(null)}
        />
      )}
    </div>
  );
}
