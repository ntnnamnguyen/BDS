'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { ResponsiveImage } from '@/components/ui/responsive-image';
import {
  CheckCircle2,
  Clock,
  Construction,
  ZoomIn,
} from 'lucide-react';

import { getProjectImageSource } from '@/features/projects/image';
import type { TimelineBlockData } from '@/features/projects/schemas';

const LazySafeImageZoomModal = dynamic(
  () =>
    import.meta.env.SSR
      ? Promise.resolve(() => null)
      : import('@/components/ui/SafeImageZoomModal').then(
          (mod) => mod.SafeImageZoomModal,
        ),
  { ssr: false },
);

export function TimelineBlock({ data }: { data: TimelineBlockData }) {
  const { heading, subHeading, currentStatus, steps } = data;
  const [activeImageIndex, setActiveImageIndex] = useState<number | null>(null);

  const { imageSteps, imageIndexByStepIndex } = useMemo(() => {
    const collected: Array<{
      id: string;
      date: string;
      title: string;
      description?: string;
      image: string;
    }> = [];
    const indexMap = new Map<number, number>();

    steps.forEach((step, stepIndex) => {
      if (!step.image) return;
      indexMap.set(stepIndex, collected.length);
      collected.push({
        id: step.id,
        date: step.date,
        title: step.title,
        description: step.description,
        image: step.image,
      });
    });

    return { imageSteps: collected, imageIndexByStepIndex: indexMap };
  }, [steps]);

  const safeIndex =
    activeImageIndex !== null && imageSteps.length > 0
      ? Math.min(activeImageIndex, imageSteps.length - 1)
      : null;

  return (
    <section className="overflow-x-clip bg-tlc-canvas px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 text-center sm:mb-12">
          <h2 className="mb-4 font-heading text-3xl font-normal text-tlc-ink sm:text-4xl">
            {heading}
          </h2>
          <div className="flex items-center justify-center gap-3">
            <div className="hidden h-px w-10 bg-tlc-brand-gold/45 sm:block" />
            <span className="inline-flex items-center gap-2 rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-3 py-1 font-sans text-xs font-medium text-tlc-bronze">
              <Construction className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{currentStatus}</span>
            </span>
            <div className="hidden h-px w-10 bg-tlc-brand-gold/45 sm:block" />
          </div>
          {subHeading && (
            <p className="mt-4 font-heading text-sm italic text-tlc-body sm:text-base">
              {subHeading}
            </p>
          )}
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-3.5 top-0 w-px -translate-x-1/2 bg-tlc-border sm:left-4"
          />

          <ol className="relative space-y-4 sm:space-y-5">
          {steps.map((step, stepIndex) => {
            const isCompleted = step.status === 'completed';
            const isOngoing = step.status === 'ongoing';
            const imageIndex = imageIndexByStepIndex.get(stepIndex);

            return (
              <li key={step.id} className="relative pl-9 sm:pl-12">
                <div
                  aria-hidden="true"
                  className={`absolute left-0 top-4 z-10 flex h-7 w-7 items-center justify-center rounded-[4px] border sm:h-8 sm:w-8 ${
                    isCompleted
                      ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                      : isOngoing
                        ? 'border-tlc-pine bg-tlc-elevated text-tlc-pine dark:bg-tlc-surface'
                        : 'border-tlc-border bg-tlc-surface text-tlc-muted'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  ) : isOngoing ? (
                    <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </div>

                <div
                  className={`flex items-start justify-between gap-3 rounded-[4px] border p-3.5 transition-colors sm:gap-5 sm:p-5 ${
                    isOngoing
                      ? 'border-tlc-border border-l-2 border-l-tlc-pine bg-tlc-elevated dark:bg-tlc-surface'
                      : 'border-tlc-border/70 bg-transparent hover:border-tlc-border hover:bg-tlc-elevated/60 dark:hover:bg-tlc-surface/50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-sans text-xs font-semibold tabular-nums text-tlc-bronze">
                        {step.date}
                      </span>
                      {isOngoing && (
                        <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-tlc-pine">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-tlc-pine"
                          />
                          <span>Đang triển khai</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-heading text-lg font-medium leading-snug text-tlc-ink sm:text-xl">
                      {step.title}
                    </h3>

                    {step.description && (
                      <p className="mt-1.5 font-sans text-sm leading-relaxed text-tlc-body">
                        {step.description}
                      </p>
                    )}
                  </div>

                  {step.image && imageIndex !== undefined && (
                    <button
                      type="button"
                      onClick={() => setActiveImageIndex(imageIndex)}
                      className="group relative aspect-[3/2] w-28 shrink-0 cursor-zoom-in overflow-hidden rounded-none border border-tlc-border bg-tlc-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine focus-visible:ring-offset-2 focus-visible:ring-offset-tlc-canvas sm:w-36"
                      aria-label={`Xem ảnh lớn: ${step.title}`}
                    >
                      <ResponsiveImage
                        src={getProjectImageSource(step.image)}
                        alt={step.title}
                        preset="card"
                        fill
                        sizes="(min-width: 640px) 144px, 112px"
                        className={`rounded-none object-cover transition-all duration-300 ${
                          isOngoing
                            ? 'group-hover:scale-[1.03]'
                            : 'opacity-80 grayscale group-hover:scale-[1.03] group-hover:opacity-100 group-hover:grayscale-0'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-1.5 bottom-1.5 inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-tlc-scrim/80 text-tlc-on-scrim transition-colors group-hover:bg-tlc-scrim"
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
          </ol>
        </div>
      </div>

      {safeIndex !== null && imageSteps.length > 0 && (
        <LazySafeImageZoomModal
          items={imageSteps.map((step) => ({
            src: getProjectImageSource(step.image),
            alt: step.title,
            title: step.title,
            description: step.description,
            meta: step.date,
          }))}
          activeIndex={safeIndex}
          onActiveIndexChange={setActiveImageIndex}
          onClose={() => setActiveImageIndex(null)}
        />
      )}
    </section>
  );
}
