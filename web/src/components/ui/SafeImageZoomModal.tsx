"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, X } from "lucide-react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

import { ResponsiveImage } from "@/components/ui/responsive-image";

export interface SafeImageZoomItem {
  src: string;
  hdSrc?: string;
  alt: string;
  title?: string;
  description?: string;
  meta?: string;
}

export interface SafeImageZoomModalProps {
  src?: string;
  hdSrc?: string;
  alt?: string;
  title?: string;
  description?: string;
  meta?: string;
  items?: readonly SafeImageZoomItem[];
  activeIndex?: number;
  onActiveIndexChange?: (nextIndex: number) => void;
  onClose: () => void;
}

export function SafeImageZoomModal({
  src,
  hdSrc,
  alt,
  title,
  description,
  meta,
  items,
  activeIndex = 0,
  onActiveIndexChange,
  onClose,
}: SafeImageZoomModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const resolvedItems: readonly SafeImageZoomItem[] =
    items && items.length > 0
      ? items
      : src
        ? [{ src, hdSrc, alt: alt ?? "", title, description, meta }]
        : [];

  const total = resolvedItems.length;
  const safeIndex =
    total > 0 ? Math.max(0, Math.min(total - 1, activeIndex)) : 0;
  const currentItem = resolvedItems[safeIndex] ?? null;
  const activeSrc = currentItem ? currentItem.hdSrc || currentItem.src : "";
  const hasMultiple = total > 1;
  const canNavigate = hasMultiple && typeof onActiveIndexChange === "function";

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (!canNavigate || !onActiveIndexChange) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onActiveIndexChange((safeIndex - 1 + total) % total);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onActiveIndexChange((safeIndex + 1) % total);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [canNavigate, onActiveIndexChange, onClose, safeIndex, total]);

  if (!currentItem || typeof document === "undefined") return null;

  const headerMeta = [
    currentItem.meta?.trim() || null,
    hasMultiple ? `${safeIndex + 1} / ${total}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentItem.title || currentItem.alt || "Xem ảnh phóng to"}
      className="fixed inset-0 z-[999] flex flex-col bg-black/92 backdrop-blur-md"
    >
      <header
        onClick={(event) => event.stopPropagation()}
        className="z-50 flex shrink-0 items-start justify-between gap-4 border-b border-white/10 bg-black/45 px-4 py-3 sm:px-6"
      >
        <div className="min-w-0 space-y-0.5 text-white">
          {headerMeta && (
            <p className="font-sans text-xs font-medium tabular-nums text-white/70">
              {headerMeta}
            </p>
          )}
          {currentItem.title && (
            <h2 className="truncate font-heading text-base font-medium leading-snug text-white sm:text-lg">
              {currentItem.title}
            </h2>
          )}
          {currentItem.description && (
            <p className="line-clamp-2 max-w-3xl font-sans text-xs leading-relaxed text-white/75 sm:text-sm">
              {currentItem.description}
            </p>
          )}
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-white/15 bg-white/10 text-white/90 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div
        onPointerDown={(event) => {
          pointerDownPosRef.current = { x: event.clientX, y: event.clientY };
        }}
        onClick={(event) => {
          const start = pointerDownPosRef.current;
          pointerDownPosRef.current = null;
          if (
            start &&
            Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 6
          ) {
            return;
          }
          onClose();
        }}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
      >
        {canNavigate && onActiveIndexChange && (
          <>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onActiveIndexChange((safeIndex - 1 + total) % total);
              }}
              aria-label="Ảnh trước"
              className="absolute top-1/2 left-3 z-40 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] border border-white/20 bg-black/55 text-white/90 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:left-5"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onActiveIndexChange((safeIndex + 1) % total);
              }}
              aria-label="Ảnh sau"
              className="absolute top-1/2 right-3 z-40 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] border border-white/20 bg-black/55 text-white/90 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:right-5"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </>
        )}

        <TransformWrapper
          key={`${safeIndex}:${activeSrc}`}
          initialScale={1}
          minScale={0.5}
          maxScale={8}
          centerOnInit
          doubleClick={{ mode: "zoomIn", step: 1 }}
          wheel={{ step: 0.08 }}
        >
          {({ zoomIn, zoomOut, resetTransform }) => (
            <>
              <div className="flex h-full w-full items-center justify-center">
                <TransformComponent
                  wrapperClass="!w-full !h-full"
                  contentClass="!w-full !h-full flex items-center justify-center"
                  wrapperStyle={{ width: "100%", height: "100%" }}
                  contentStyle={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    onClick={(event) => event.stopPropagation()}
                    className="inline-flex items-center justify-center"
                  >
                    <ResponsiveImage
                      src={activeSrc}
                      alt={currentItem.alt}
                      preset="original"
                      loading="eager"
                      draggable={false}
                      className="h-auto w-auto max-h-[82dvh] max-w-[92vw] object-contain select-none"
                    />
                  </div>
                </TransformComponent>
              </div>

              <div
                onClick={(event) => event.stopPropagation()}
                className="absolute bottom-5 left-1/2 z-50 -translate-x-1/2 pb-[env(safe-area-inset-bottom)]"
              >
                <div className="flex gap-1.5 rounded-[4px] border border-white/20 bg-black/60 p-1.5 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => zoomIn()}
                    aria-label="Phóng to"
                    className="cursor-pointer rounded-[4px] p-2 text-white/90 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <Plus size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomOut()}
                    aria-label="Thu nhỏ"
                    className="cursor-pointer rounded-[4px] p-2 text-white/90 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <Minus size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => resetTransform()}
                    aria-label="Đặt lại"
                    className="cursor-pointer rounded-[4px] p-2 text-white/90 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <RotateCcw size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </TransformWrapper>
      </div>
    </div>,
    document.body,
  );
}
