"use client";

import { useState, type CSSProperties, type ReactEventHandler } from "react";

import {
  buildResponsiveImageAttrs,
  type ResponsiveImagePreset,
} from "@/lib/media/image-url";
import { cn } from "@/lib/utils";

const DEFAULT_FALLBACK_SRC = "/images/project-fallback.svg";

type FallbackStage = "primary" | "original" | "fallback";

export interface ResponsiveImageProps {
  src: string;
  alt: string;
  preset?: ResponsiveImagePreset;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  loading?: "eager" | "lazy";
  className?: string;
  style?: CSSProperties;
  fallbackSrc?: string;
  draggable?: boolean;
  onLoad?: ReactEventHandler<HTMLImageElement>;
  onError?: ReactEventHandler<HTMLImageElement>;
}

/**
 * Emits a bounded Cloudflare `srcSet` (`thumb`/`card`/`hero`) with a 2-stage
 * client fallback (`transformed` -> `original` -> local `fallbackSrc`).
 */
export function ResponsiveImage({
  src,
  alt,
  preset = "card",
  fill = false,
  width,
  height,
  sizes,
  priority = false,
  loading,
  className,
  style,
  fallbackSrc = DEFAULT_FALLBACK_SRC,
  draggable,
  onLoad,
  onError,
}: ResponsiveImageProps) {
  const [fallbackState, setFallbackState] = useState<{
    forSrc: string;
    stage: FallbackStage;
  }>({ forSrc: src, stage: "primary" });

  // Reset stage declaratively when `src` changes to avoid setState inside useEffect.
  const activeStage: FallbackStage =
    fallbackState.forSrc === src ? fallbackState.stage : "primary";

  const attrs = buildResponsiveImageAttrs(src, { preset, sizes });

  const resolvedSrc =
    activeStage === "primary"
      ? attrs.src || fallbackSrc
      : activeStage === "original"
        ? attrs.fallbackSrc || fallbackSrc
        : fallbackSrc;

  const resolvedSrcSet = activeStage === "primary" ? attrs.srcSet : undefined;
  const resolvedSizes = activeStage === "primary" ? attrs.sizes : undefined;

  const handleError: ReactEventHandler<HTMLImageElement> = (event) => {
    if (activeStage === "primary" && attrs.transformed) {
      setFallbackState({ forSrc: src, stage: "original" });
    } else if (
      activeStage !== "fallback" &&
      fallbackSrc &&
      fallbackSrc !== resolvedSrc
    ) {
      setFallbackState({ forSrc: src, stage: "fallback" });
    }

    onError?.(event);
  };

  const loadingProps = priority
    ? { loading: "eager" as const, fetchPriority: "high" as const }
    : { loading: loading ?? "lazy" };

  return (
    // eslint-disable-next-line @next/next/no-img-element -- vinext omits srcSet on remote fill next/image; ResponsiveImage emits bounded Cloudflare srcSet with fallback
    <img
      src={resolvedSrc}
      srcSet={resolvedSrcSet}
      sizes={resolvedSizes}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      decoding="async"
      draggable={draggable}
      style={style}
      className={cn(fill && "absolute inset-0 h-full w-full", className)}
      onLoad={onLoad}
      onError={handleError}
      {...loadingProps}
    />
  );
}
