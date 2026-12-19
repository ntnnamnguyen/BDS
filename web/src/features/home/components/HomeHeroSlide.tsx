"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

import { MetaList } from "@/components/ui/layout-primitives";
import { cn } from "@/lib/utils";

export interface HomeHeroSlideItem {
  id: string;
  name: string;
  slug: string | null;
  location: string;
  imageUrl: string;
  photoTakenAt: string | null;
  legalLabel: string | null;
}

interface HomeHeroSlideProps {
  slides: HomeHeroSlideItem[];
  showcaseCount: number;
}

const SLIDE_INTERVAL_MS = 6500;

const FALLBACK_SLIDE: HomeHeroSlideItem = {
  id: "fallback-hero",
  name: "Khảo sát thực địa Tây Hồ & Hà Nội",
  slug: null,
  location: "Tây Hồ, Hà Nội",
  imageUrl: "/images/project-fallback.svg",
  photoTakenAt: null,
  legalLabel: "6 mốc pháp lý gốc",
};

export function HomeHeroSlide({ slides, showcaseCount }: HomeHeroSlideProps) {
  const safeSlides: HomeHeroSlideItem[] =
    slides.length > 0 ? slides : [FALLBACK_SLIDE];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  const slideCount = safeSlides.length;

  useEffect(() => {
    if (slideCount <= 1 || isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slideCount, isPaused, prefersReducedMotion]);

  const currentIndex = activeIndex % slideCount;
  const activeSlide = safeSlides[currentIndex] ?? FALLBACK_SLIDE;

  return (
    <section
      className="bg-tlc-canvas pb-6 pt-3 sm:pb-10 sm:pt-5 lg:pb-12 lg:pt-6"
      aria-label="Giới thiệu Thế Nam Advisory và ảnh thực địa"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative isolate flex min-h-[430px] flex-col justify-between overflow-hidden rounded-[12px] border border-tlc-border bg-tlc-scrim sm:min-h-[490px] lg:min-h-[540px]">
          {/* Background Crossfade Field Photos */}
          <div className="pointer-events-none absolute inset-0 -z-20">
            {safeSlides.map((slide, index) => {
              const isActive = index === currentIndex;
              return (
                <div
                  key={slide.id}
                  aria-hidden={!isActive}
                  className={cn(
                    "absolute inset-0 transition-opacity duration-[1200ms] ease-out motion-reduce:transition-none",
                    isActive ? "opacity-100" : "opacity-0",
                  )}
                >
                  <Image
                    src={slide.imageUrl}
                    alt={`Ảnh thực địa dự án ${slide.name} tại ${slide.location}`}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    className="object-cover object-center"
                  />
                </div>
              );
            })}
          </div>

          {/* Dual-Theme Safe Scrim Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-tlc-scrim/60 via-tlc-scrim/68 to-tlc-scrim/88"
          />

          {/* Centered Editorial Copy (No CTA Box Buttons) */}
          <div className="flex flex-1 flex-col items-center justify-center px-4 pb-8 pt-12 text-center sm:px-10 sm:pb-10 sm:pt-16 lg:px-16">
            <h1 className="max-w-3xl font-heading text-[length:var(--text-fluid-hero)] font-semibold leading-[1.12] tracking-tight text-tlc-on-scrim">
              Nhìn rõ rủi ro &amp; dòng tiền, trước khi xuống tiền.
            </h1>
            <p className="mt-4 max-w-[34ch] text-[length:var(--text-fluid-body)] leading-relaxed text-tlc-on-scrim/85 sm:mt-5 sm:max-w-xl">
              Thẩm định độc lập BĐS Hà Nội — 6 mốc pháp lý gốc &amp;{" "}
              <span className="whitespace-nowrap">Stress-Test dòng tiền.</span>
            </p>
            <MetaList
              align="center"
              showDotFrom="sm"
              dotClassName="text-tlc-on-scrim/45"
              className="mt-5 font-sans text-[11px] font-medium text-tlc-on-scrim/75 sm:mt-6 sm:text-xs sm:tracking-[0.01em]"
              items={[
                <span key="showcase-count" className="tabular-nums">
                  {showcaseCount} hồ sơ thực địa
                </span>,
                "6 mốc pháp lý gốc",
                "Không gọi làm phiền",
              ]}
            />
          </div>

          {/* Bottom Bar: Minimal Progress Indicators + Field Photo Caption */}
          <div className="flex items-center justify-between gap-2 border-t border-tlc-on-scrim/12 bg-tlc-scrim/35 px-3 py-2.5 backdrop-blur-sm sm:gap-4 sm:px-6 sm:py-3.5">
            {/* Left: Slide progress bars & pause/play */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
              {slideCount > 1 && (
                <>
                  <span className="metric-value font-mono text-[10px] font-medium text-tlc-on-scrim/80 sm:text-[11px]">
                    {String(currentIndex + 1).padStart(2, "0")}
                    <span className="mx-0.5 sm:mx-1">/</span>
                    {String(slideCount).padStart(2, "0")}
                  </span>
                  <div
                    className="flex items-center gap-1 sm:gap-1.5"
                    role="tablist"
                    aria-label="Chọn ảnh thực địa"
                  >
                    {safeSlides.map((slide, index) => {
                      const isActive = index === currentIndex;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`Xem ảnh thực địa ${slide.name}`}
                          onClick={() => setActiveIndex(index)}
                          className="group flex h-6 cursor-pointer items-center py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-on-scrim"
                        >
                          <span
                            className={cn(
                              "block h-[2px] rounded-full transition-all duration-300",
                              isActive
                                ? "w-4 bg-tlc-brand-panel-gold sm:w-8"
                                : "w-1.5 bg-tlc-on-scrim/35 group-hover:bg-tlc-on-scrim/65 sm:w-4",
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPaused((prev) => !prev)}
                    aria-label={
                      isPaused
                        ? "Tiếp tục chuyển ảnh nền"
                        : "Tạm dừng chuyển ảnh nền"
                    }
                    className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-tlc-on-scrim/25 bg-tlc-scrim/40 text-tlc-on-scrim/85 transition-colors hover:border-tlc-on-scrim/60 hover:text-tlc-on-scrim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-on-scrim sm:size-7"
                  >
                    {isPaused || prefersReducedMotion ? (
                      <Play className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
                    ) : (
                      <Pause className="h-2.5 w-2.5 sm:h-3 sm:w-3" aria-hidden="true" />
                    )}
                  </button>
                </>
              )}
            </div>

            {/* Right: Live Field Location Pill */}
            {activeSlide.slug ? (
              <Link
                href={`/projects/${activeSlide.slug}`}
                className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-tlc-on-scrim/20 bg-tlc-scrim/55 px-2.5 py-1 text-[11px] text-tlc-on-scrim/90 transition-colors hover:border-tlc-on-scrim/50 hover:bg-tlc-scrim/75 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs"
              >
                <MapPin
                  className="h-3 w-3 shrink-0 text-tlc-brand-panel-gold sm:h-3.5 sm:w-3.5"
                  aria-hidden="true"
                />
                <span className="truncate font-medium">{activeSlide.name}</span>
                {activeSlide.photoTakenAt && (
                  <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-tlc-on-scrim/70 md:inline">
                    · Thực địa {activeSlide.photoTakenAt}
                  </span>
                )}
                {activeSlide.legalLabel && (
                  <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-tlc-on-scrim/75 sm:inline">
                    · {activeSlide.legalLabel}
                  </span>
                )}
                <ArrowUpRight
                  className="h-3 w-3 shrink-0 text-tlc-on-scrim/75 sm:h-3.5 sm:w-3.5"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-tlc-on-scrim/20 bg-tlc-scrim/55 px-2.5 py-1 text-[11px] text-tlc-on-scrim/85 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs">
                <MapPin
                  className="h-3 w-3 shrink-0 text-tlc-brand-panel-gold sm:h-3.5 sm:w-3.5"
                  aria-hidden="true"
                />
                <span className="truncate font-medium">{activeSlide.name}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
