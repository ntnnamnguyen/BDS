"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

const LazySafeImageZoomModal = dynamic(
  () =>
    import.meta.env.SSR
      ? Promise.resolve(() => null)
      : import("./SafeImageZoomModal").then((mod) => mod.SafeImageZoomModal),
  { ssr: false },
);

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

  const triggerRef = useRef<HTMLDivElement | null>(null);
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
  }, [preloadHD]);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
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
        <LazySafeImageZoomModal
          src={src}
          hdSrc={hdSrc}
          alt={alt}
          onClose={() => setOpen(false)}
        />
      )}

      {caption && (
        <figcaption className="mt-4 text-center text-xs italic text-tlc-muted">
          — {caption}
        </figcaption>
      )}
    </figure>
  );
};
