"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import { cn } from "@/lib/utils";

interface SafeImageZoomModalProps {
  src: string;
  hdSrc?: string;
  alt: string;
  onClose: () => void;
}

export function SafeImageZoomModal({
  src,
  hdSrc,
  alt,
  onClose,
}: SafeImageZoomModalProps) {
  const [loadedHD, setLoadedHD] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-[999]"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/90 backdrop-blur-xl"
      />

      <div className="relative flex h-full w-full items-center justify-center">
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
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
  );
}
