"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

import { cn } from "@/lib/utils";

interface SafeImageProps {
  src: string;
  hdSrc?: string;
  alt: string;
  caption?: string;
  blurDataURL?: string;
  fit?: "cover" | "contain";
  aspectClassName?: string;
  frameClassName?: string;
  sizes?: string;
  className?: string;
  imageClassName?: string;
}

export const SafeImage = ({
  src,
  hdSrc,
  alt,
  caption,
  fit = "cover",
  aspectClassName,
  frameClassName,
  sizes = "(min-width: 1024px) 960px, 100vw",
  className,
  imageClassName,
}: SafeImageProps) => {
  const [open, setOpen] = useState(false);
  const [loadedHD, setLoadedHD] = useState(false);

  const triggerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const preloadedSrcRef = useRef<string | null>(null);

  const preloadHD = useCallback(() => {
    if (!hdSrc || preloadedSrcRef.current === hdSrc) return;

    preloadedSrcRef.current = hdSrc;
    const img = new window.Image();
    img.src = hdSrc;
    img.onerror = () => {
      if (preloadedSrcRef.current === hdSrc) preloadedSrcRef.current = null;
    };
  }, [hdSrc]);

  const openModal = useCallback(() => {
    preloadHD();
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : triggerRef.current;
    setOpen(true);
    setLoadedHD(false);
  }, [preloadHD]);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();

      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };

      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      (previousFocusRef.current ?? triggerRef.current)?.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  return (
    <figure className={cn("group my-10", className)}>
      <div
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-label={`Phóng to ảnh: ${alt}`}
        data-zoom-trigger="true"
        onMouseEnter={preloadHD}
        onClick={openModal}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openModal();
          }
        }}
        className={cn(
          aspectClassName
            ? cn(
                "relative cursor-zoom-in overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
                aspectClassName,
                fit === "contain"
                  ? "bg-tlc-elevated dark:bg-tlc-canvas"
                  : "bg-tlc-media",
              )
            : "relative cursor-zoom-in overflow-hidden rounded-sm bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
          frameClassName,
        )}
      >
        {aspectClassName ? (
          <ResponsiveImage
            src={src}
            alt={alt}
            preset="hero"
            fill
            sizes={sizes}
            className={cn(
              "transition-transform duration-700",
              fit === "contain"
                ? "object-contain p-2 sm:p-3 group-hover:scale-[1.01]"
                : "object-cover group-hover:scale-105",
              imageClassName,
            )}
          />
        ) : (
          <ResponsiveImage
            src={src}
            alt={alt}
            preset="hero"
            sizes={sizes}
            width={1200}
            height={800}
            className={cn(
              "h-auto w-full transition-transform duration-700",
              fit === "contain"
                ? "object-contain group-hover:scale-[1.01]"
                : "object-cover group-hover:scale-105",
              imageClassName,
            )}
          />
        )}

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-500 group-hover:bg-black/20">
          <Plus className="text-white opacity-0 transition-all group-hover:opacity-100" />
        </div>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          className="fixed inset-0 z-[999]"
        >
          <div
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/90 backdrop-blur-xl"
          />

          <div className="relative flex h-full w-full items-center justify-center">
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng"
              className="absolute top-6 right-6 z-50 cursor-pointer rounded-[4px] p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={28} aria-hidden="true" />
            </button>

            <TransformWrapper
              initialScale={1}
              minScale={0.5}
              maxScale={8}
              centerOnInit
              doubleClick={{ mode: "zoomIn", step: 1 }}
              wheel={{ step: 0.01 }}
            >
              {({ zoomIn, zoomOut, resetTransform }) => (
                <>
                  <div className="absolute bottom-6 left-1/2 z-50 -translate-x-1/2 pb-[env(safe-area-inset-bottom)]">
                    <div className="flex gap-2 rounded-[4px] border border-white/20 bg-white/10 p-1.5 backdrop-blur-xl">
                      <button
                        type="button"
                        onClick={() => zoomIn()}
                        aria-label="Phóng to"
                        className="cursor-pointer rounded-[4px] p-2 text-white transition-colors hover:bg-white/10"
                      >
                        <Plus size={18} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => zoomOut()}
                        aria-label="Thu nhỏ"
                        className="cursor-pointer rounded-[4px] p-2 text-white transition-colors hover:bg-white/10"
                      >
                        <Minus size={18} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => resetTransform()}
                        aria-label="Đặt lại"
                        className="cursor-pointer rounded-[4px] p-2 text-white transition-colors hover:bg-white/10"
                      >
                        <RotateCcw size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex h-full w-full items-center justify-center"
                  >
                    <TransformComponent
                      wrapperStyle={{ width: "100vw", height: "100vh" }}
                    >
                      <div className="relative">
                        <ResponsiveImage
                          src={src}
                          alt=""
                          preset="thumb"
                          fill
                          loading="eager"
                          sizes="100vw"
                          className="scale-110 object-contain opacity-70 blur-xl"
                        />

                        <ResponsiveImage
                          src={hdSrc || src}
                          alt={alt}
                          preset="original"
                          loading="eager"
                          width={2400}
                          height={1600}
                          onLoad={() => setLoadedHD(true)}
                          className={cn(
                            "relative h-auto max-w-full object-contain transition-opacity duration-700",
                            loadedHD ? "opacity-100" : "opacity-0",
                          )}
                          draggable={false}
                        />
                      </div>
                    </TransformComponent>
                  </div>
                </>
              )}
            </TransformWrapper>
          </div>
        </div>
      )}

      {caption && (
        <figcaption className="mt-4 text-center text-xs italic text-tlc-muted">
          — {caption}
        </figcaption>
      )}
    </figure>
  );
};
