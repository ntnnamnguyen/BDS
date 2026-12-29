"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { MetaList } from "@/components/ui/layout-primitives";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import type { LatestFieldInspection } from "@/features/projects/field-log";
import { getProjectImageSource } from "@/features/projects/image";

const LazySafeImageZoomModal = dynamic(
  () =>
    import.meta.env.SSR
      ? Promise.resolve(() => null)
      : import("@/components/ui/SafeImageZoomModal").then(
          (mod) => mod.SafeImageZoomModal,
        ),
  { ssr: false },
);

interface FieldInspectionSummarySectionProps {
  inspection: LatestFieldInspection | null;
}

export function FieldInspectionSummarySection({
  inspection,
}: FieldInspectionSummarySectionProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!inspection || inspection.images.length === 0) {
    return null;
  }

  const displayedImages = inspection.images.slice(0, 4);
  const remainingCount = Math.max(
    0,
    inspection.totalFieldPhotosCount - displayedImages.length,
  );
  const targetId = inspection.stepId
    ? `timeline-step-${inspection.stepId}`
    : "timeline-progress-section";

  const handleJumpToTimeline = () => {
    window.dispatchEvent(
      new CustomEvent("ho-so-chung-cu:select-project-tab", {
        detail: { tab: "timeline", targetId },
      }),
    );
  };

  return (
    <section
      id="field-inspection-summary"
      aria-labelledby="field-inspection-heading"
      className="scroll-mt-24 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 sm:p-5 dark:bg-tlc-surface"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2
            id="field-inspection-heading"
            className="font-heading text-xl font-normal text-tlc-ink sm:text-2xl"
          >
            Ghi nhận thực địa mới nhất
          </h2>
          <MetaList
            showDotFrom="sm"
            className="mt-1 text-xs text-tlc-muted"
            items={[
              <span key="date" className="font-heading italic text-tlc-muted">
                {inspection.date}
              </span>,
              <span key="title" className="font-medium text-tlc-ink">
                {inspection.title}
              </span>,
            ]}
          />
        </div>

        <button
          type="button"
          onClick={handleJumpToTimeline}
          className="inline-flex shrink-0 cursor-pointer items-center self-start whitespace-nowrap rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint px-3 py-1.5 font-sans text-xs font-medium text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:self-center"
        >
          Xem chi tiết tiến độ →
        </button>
      </div>

      {inspection.description && (
        <p className="mt-3 line-clamp-2 font-sans text-sm leading-relaxed text-tlc-body">
          {inspection.description}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {displayedImages.map((img, index) => (
          <button
            key={`${inspection.stepId}-${img.src}-${index}`}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={`Phóng to ảnh thực địa: ${img.alt}`}
            className="group relative aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-none border border-tlc-border bg-tlc-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine focus-visible:ring-offset-2 focus-visible:ring-offset-tlc-canvas"
          >
            <ResponsiveImage
              src={getProjectImageSource(img.src)}
              alt={img.alt}
              preset="card"
              fill
              sizes="(min-width: 1024px) 180px, (min-width: 640px) 25vw, 50vw"
              className="rounded-none object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>

      {remainingCount > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={handleJumpToTimeline}
            className="cursor-pointer font-sans text-xs font-medium text-tlc-pine underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
          >
            +{remainingCount} ảnh khác trong nhật ký tiến độ →
          </button>
        </div>
      )}

      {activeIndex !== null && (
        <LazySafeImageZoomModal
          items={inspection.images.map((img) => ({
            src: getProjectImageSource(img.src),
            alt: img.alt,
            title: img.caption || inspection.title,
            description: inspection.description,
            meta: `Ảnh thực địa · ${img.capturedAt || inspection.date}`,
          }))}
          activeIndex={activeIndex}
          onActiveIndexChange={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </section>
  );
}
