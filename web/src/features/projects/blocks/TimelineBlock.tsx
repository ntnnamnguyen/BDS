'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { MetaList } from '@/components/ui/layout-primitives';
import { ResponsiveImage } from '@/components/ui/responsive-image';
import { CheckCircle2, Clock, Construction } from 'lucide-react';

import {
  normalizeTimelineStepImages,
  type NormalizedTimelineImage,
} from '@/features/projects/field-log';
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

function isFieldLogTimelineStep(
  step: TimelineBlockData['steps'][number],
  photoCount: number,
): boolean {
  return (
    step.kind === 'field_log' ||
    (step.kind !== 'milestone' && step.status !== 'upcoming' && photoCount > 0)
  );
}

export function TimelineBlock({ data }: { data: TimelineBlockData }) {
  const { heading, subHeading, currentStatus, steps } = data;
  const [activeImageIndex, setActiveImageIndex] = useState<number | null>(null);

  const { stepImagesList, zoomItems, stepPhotoOffsets } = useMemo(() => {
    const perStep: NormalizedTimelineImage[][] = [];
    const collected: Array<{
      id: string;
      src: string;
      alt: string;
      title: string;
      description?: string;
      meta: string;
    }> = [];
    const offsets: number[] = [];

    steps.forEach((step, stepIndex) => {
      const normalized = normalizeTimelineStepImages(step);
      perStep.push(normalized);
      offsets.push(collected.length);

      const isFieldLog = isFieldLogTimelineStep(step, normalized.length);
      normalized.forEach((image, photoIndex) => {
        const displayDate = image.capturedAt || step.date;
        collected.push({
          id: `${step.id}-${stepIndex}-${photoIndex}`,
          src: getProjectImageSource(image.src),
          alt: image.alt,
          title: image.caption || step.title,
          description: step.description,
          meta: isFieldLog ? `Ảnh thực địa · ${displayDate}` : displayDate,
        });
      });
    });

    return {
      stepImagesList: perStep,
      zoomItems: collected,
      stepPhotoOffsets: offsets,
    };
  }, [steps]);

  const safeIndex =
    activeImageIndex !== null && zoomItems.length > 0
      ? Math.min(activeImageIndex, zoomItems.length - 1)
      : null;

  return (
    <section
      id="timeline-progress-section"
      className="scroll-mt-36 overflow-x-clip bg-tlc-canvas px-4 py-14 sm:px-6 sm:py-20"
    >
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
            const stepImages = stepImagesList[stepIndex] ?? [];
            const photoOffset = stepPhotoOffsets[stepIndex] ?? 0;
            const isFieldLog = isFieldLogTimelineStep(step, stepImages.length);

            return (
              <li
                key={step.id}
                id={`timeline-step-${step.id}`}
                className="relative scroll-mt-36 pl-9 sm:pl-12"
              >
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
                  className={`rounded-[4px] border p-3.5 transition-colors sm:p-5 ${
                    isOngoing
                      ? 'border-tlc-border border-l-2 border-l-tlc-pine bg-tlc-elevated dark:bg-tlc-surface'
                      : 'border-tlc-border/70 bg-transparent hover:border-tlc-border hover:bg-tlc-elevated/60 dark:hover:bg-tlc-surface/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-sans text-xs font-semibold tabular-nums text-tlc-bronze">
                        {step.date}
                      </span>
                      {isFieldLog && (
                        <span className="font-sans text-xs font-medium text-tlc-pine">
                          Khảo sát thực địa
                        </span>
                      )}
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

                  {stepImages.length === 1 && stepImages[0] && (
                    <figure className="mt-3 max-w-md">
                      <button
                        type="button"
                        onClick={() => setActiveImageIndex(photoOffset)}
                        className="group relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-none border border-tlc-border bg-tlc-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine focus-visible:ring-offset-2 focus-visible:ring-offset-tlc-canvas"
                        aria-label={`Xem ảnh lớn: ${stepImages[0].alt}`}
                      >
                        <ResponsiveImage
                          src={getProjectImageSource(stepImages[0].src)}
                          alt={stepImages[0].alt}
                          preset="card"
                          fill
                          sizes="(min-width: 640px) 448px, 100vw"
                          className="rounded-none object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </button>
                      {(stepImages[0].caption || stepImages[0].capturedAt) && (
                        <figcaption className="mt-1.5">
                          <MetaList
                            showDotFrom="sm"
                            className="text-xs text-tlc-muted"
                            items={[
                              stepImages[0].caption ? (
                                <span
                                  key="caption"
                                  className="font-heading italic text-tlc-body"
                                >
                                  {stepImages[0].caption}
                                </span>
                              ) : null,
                              stepImages[0].capturedAt ? (
                                <span
                                  key="date"
                                  className="font-sans tabular-nums text-tlc-muted"
                                >
                                  {stepImages[0].capturedAt}
                                </span>
                              ) : null,
                            ]}
                          />
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {stepImages.length >= 2 && (
                    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {stepImages.map((img, photoIndex) => (
                        <figure key={`${step.id}-${img.src}-${photoIndex}`}>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveImageIndex(photoOffset + photoIndex)
                            }
                            className="group relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-none border border-tlc-border bg-tlc-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine focus-visible:ring-offset-2 focus-visible:ring-offset-tlc-canvas"
                            aria-label={`Xem ảnh lớn: ${img.alt}`}
                          >
                            <ResponsiveImage
                              src={getProjectImageSource(img.src)}
                              alt={img.alt}
                              preset="card"
                              fill
                              sizes="(min-width: 640px) 220px, 50vw"
                              className="rounded-none object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </button>
                          {(img.caption || img.capturedAt) && (
                            <figcaption className="mt-1">
                              <MetaList
                                showDotFrom="sm"
                                className="text-[11px] text-tlc-muted"
                                items={[
                                  img.caption ? (
                                    <span
                                      key="caption"
                                      className="font-heading italic text-tlc-body"
                                    >
                                      {img.caption}
                                    </span>
                                  ) : null,
                                  img.capturedAt ? (
                                    <span
                                      key="date"
                                      className="font-sans tabular-nums text-tlc-muted"
                                    >
                                      {img.capturedAt}
                                    </span>
                                  ) : null,
                                ]}
                              />
                            </figcaption>
                          )}
                        </figure>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
          </ol>
        </div>
      </div>

      {safeIndex !== null && zoomItems.length > 0 && (
        <LazySafeImageZoomModal
          items={zoomItems.map((item) => ({
            src: item.src,
            alt: item.alt,
            title: item.title,
            description: item.description,
            meta: item.meta,
          }))}
          activeIndex={safeIndex}
          onActiveIndexChange={setActiveImageIndex}
          onClose={() => setActiveImageIndex(null)}
        />
      )}
    </section>
  );
}
