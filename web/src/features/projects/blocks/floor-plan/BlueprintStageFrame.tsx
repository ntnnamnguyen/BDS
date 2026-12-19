"use client";

import type { ReactNode } from "react";

import { SafeImage } from "@/components/ui/safe-image";
import { getProjectImageSource } from "@/features/projects/image";

const BLUEPRINT_GRID_STYLE = {
  backgroundImage:
    "linear-gradient(to right, rgba(26,26,26,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,26,26,0.035) 1px, transparent 1px)",
  backgroundSize: "32px 32px",
} as const;

interface BlueprintStageFrameProps {
  stageId?: string;
  imageKey?: string;
  src: string;
  alt: string;
  caption?: string;
  imageClassName?: string;
  header?: ReactNode;
  footer?: ReactNode;
}

/** Shared architectural blueprint canvas frame with subtle grid background and zoomable image. */
export function BlueprintStageFrame({
  stageId,
  imageKey,
  src,
  alt,
  caption,
  imageClassName = "aspect-[16/10] object-contain bg-tlc-elevated p-2 md:p-4",
  header,
  footer,
}: BlueprintStageFrameProps) {
  return (
    <div className="rounded-none border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">
      {header}
      <div id={stageId} className="p-4 md:p-10" style={BLUEPRINT_GRID_STYLE}>
        <SafeImage
          key={imageKey}
          src={getProjectImageSource(src)}
          alt={alt}
          caption={caption}
          className="my-0 rounded-none"
          imageClassName={imageClassName}
        />
      </div>
      {footer}
    </div>
  );
}
