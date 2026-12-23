"use client";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

export interface HeroGalleryImage {
  id: string;
  url: string;
  alt: string;
  caption?: string;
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
      aria-label={total > 1 ? "Bộ ảnh thực địa dự án" : undefined}
      onKeyDown={(event) => {
        if (total <= 1) return;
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
              className="relative aspect-[16/10] w-full shrink-0 snap-center bg-tlc-media sm:aspect-[4/3]"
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
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-tlc-border bg-tlc-elevated px-3.5 py-2.5 dark:bg-tlc-surface">
          <p className="min-w-0 flex-1 truncate font-heading text-xs italic text-tlc-body">
            {currentSlide?.caption || fallbackCaption}
            {photoTakenAt ? ` · Ảnh thực địa ${photoTakenAt}` : ""}
            {!photoTakenAt && productLabel ? ` · ${productLabel}` : ""}
          </p>

          {total > 1 && (
            <div className="flex shrink-0 items-center gap-2.5">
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
            </div>
          )}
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
    </div>
  );
}
