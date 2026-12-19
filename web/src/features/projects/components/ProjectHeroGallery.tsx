"use client";

import Image from "next/image";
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
      <div className="group relative overflow-hidden rounded-[12px] border border-tlc-border bg-tlc-elevated">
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
              <Image
                src={item.url}
                alt={item.alt}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover select-none"
                priority={index === 0}
                draggable={false}
              />
            </div>
          ))}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
        />

        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-tlc-scrim/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-tlc-on-scrim">
            {productLabel}
          </span>
          {photoTakenAt && (
            <span className="rounded-full bg-tlc-pine px-2.5 py-1 text-[10px] font-semibold text-tlc-pine-on">
              Chụp: {photoTakenAt}
            </span>
          )}
        </div>

        {total > 1 && (
          <>
            <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-tlc-scrim/80 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-tlc-on-scrim backdrop-blur-sm">
              {clampedIndex + 1} / {total}
            </span>

            <button
              type="button"
              onClick={() => scrollToIndex(clampedIndex - 1)}
              aria-label="Ảnh trước"
              className="absolute top-1/2 left-3 z-20 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-tlc-scrim/75 text-tlc-on-scrim opacity-85 backdrop-blur-sm transition-all hover:bg-tlc-scrim hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => scrollToIndex(clampedIndex + 1)}
              aria-label="Ảnh tiếp theo"
              className="absolute top-1/2 right-3 z-20 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-tlc-scrim/75 text-tlc-on-scrim opacity-85 backdrop-blur-sm transition-all hover:bg-tlc-scrim hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}

        <div className="pointer-events-none absolute inset-x-3.5 bottom-3 z-20 flex items-end justify-between gap-3">
          <p className="min-w-0 truncate text-xs font-medium text-white/95 drop-shadow-sm">
            {currentSlide?.caption || fallbackCaption}
          </p>

          {total > 1 && (
            <div
              className="pointer-events-auto flex shrink-0 items-center gap-1.5"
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
                      "h-1.5 cursor-pointer rounded-full transition-all",
                      isActive
                        ? "w-5 bg-tlc-brand-panel-gold"
                        : "w-1.5 bg-white/50 hover:bg-white/80",
                    )}
                  />
                );
              })}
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
                  "relative h-12 w-[72px] shrink-0 cursor-pointer overflow-hidden rounded-[6px] border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                  isActive
                    ? "border-tlc-brand-gold ring-2 ring-tlc-brand-gold/40"
                    : "border-tlc-border opacity-70 hover:opacity-100",
                )}
              >
                <Image
                  src={item.url}
                  alt={item.alt}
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
