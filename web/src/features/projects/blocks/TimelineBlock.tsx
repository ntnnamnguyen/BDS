'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ResponsiveImage } from '@/components/ui/responsive-image';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Construction,
  ZoomIn,
} from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getProjectImageSource } from '@/features/projects/image';
import type { TimelineBlockData } from '@/features/projects/schemas';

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
  const activeStep = safeIndex !== null ? imageSteps[safeIndex] : null;
  const isLightboxOpen = activeStep !== null;
  const hasMultipleImages = imageSteps.length > 1;

  const goPrev = useCallback(() => {
    if (imageSteps.length <= 1) return;
    setActiveImageIndex((prev) => {
      if (prev === null) return 0;
      return (prev - 1 + imageSteps.length) % imageSteps.length;
    });
  }, [imageSteps.length]);

  const goNext = useCallback(() => {
    if (imageSteps.length <= 1) return;
    setActiveImageIndex((prev) => {
      if (prev === null) return 0;
      return (prev + 1) % imageSteps.length;
    });
  }, [imageSteps.length]);

  useEffect(() => {
    if (!isLightboxOpen || !hasMultipleImages) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, hasMultipleImages, goPrev, goNext]);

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
                      <span className="metric-value font-sans text-xs font-semibold text-tlc-bronze">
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

      {imageSteps.length > 0 && (
        <Dialog
          open={isLightboxOpen}
          onOpenChange={(open) => {
            if (!open) setActiveImageIndex(null);
          }}
        >
          <DialogContent className="max-h-[92dvh] max-w-[calc(100%-2rem)] gap-4 overflow-y-auto rounded-[4px] border-tlc-border bg-tlc-elevated p-4 text-tlc-ink sm:max-w-4xl sm:p-6 dark:bg-tlc-surface">
            {activeStep && safeIndex !== null && (
              <>
                <DialogHeader className="gap-1.5 pr-10 text-left">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="metric-value font-sans text-xs font-semibold text-tlc-bronze">
                      {activeStep.date}
                    </span>
                    <span className="metric-value font-sans text-xs font-medium text-tlc-muted">
                      {safeIndex + 1} / {imageSteps.length}
                    </span>
                  </div>
                  <DialogTitle className="font-heading text-lg font-medium leading-snug text-tlc-ink sm:text-xl">
                    {activeStep.title}
                  </DialogTitle>
                  <DialogDescription
                    className={
                      activeStep.description
                        ? 'font-sans text-sm leading-relaxed text-tlc-body'
                        : 'sr-only'
                    }
                  >
                    {activeStep.description ||
                      `Ảnh tiến độ công trường: ${activeStep.title}`}
                  </DialogDescription>
                </DialogHeader>

                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-none border border-tlc-border bg-tlc-canvas sm:aspect-[16/10] sm:max-h-[65dvh]">
                  <ResponsiveImage
                    src={getProjectImageSource(activeStep.image)}
                    alt={activeStep.title}
                    preset="hero"
                    fill
                    sizes="(min-width: 1024px) 848px, calc(100vw - 64px)"
                    className="rounded-none object-contain"
                  />
                </div>

                {hasMultipleImages && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={goPrev}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 font-sans text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                      aria-label="Ảnh trước"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Trước</span>
                    </button>

                    <button
                      type="button"
                      onClick={goNext}
                      className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 font-sans text-sm font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                      aria-label="Ảnh sau"
                    >
                      <span>Sau</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
