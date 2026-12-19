'use client';

import Image from 'next/image';
import { CheckCircle2, Clock, Construction } from 'lucide-react';

import { getProjectImageSource } from '@/features/projects/image';
import type { TimelineBlockData } from '@/features/projects/schemas';

export function TimelineBlock({ data }: { data: TimelineBlockData }) {
  const { heading, subHeading, currentStatus, steps } = data;

  return (
    <section className="overflow-hidden bg-tlc-canvas px-6 py-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-16 text-center">
          <h2 className="mb-5 font-heading text-3xl font-normal text-tlc-ink md:text-5xl">
            {heading}
          </h2>
          <div className="flex items-center justify-center gap-3">
            <div className="h-px w-10 bg-tlc-brand-gold/45" />
            <span className="inline-flex items-center gap-2 rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-3.5 py-1 font-sans text-xs font-medium text-tlc-bronze">
              <Construction className="h-3.5 w-3.5" aria-hidden="true" />
              {currentStatus}
            </span>
            <div className="h-px w-10 bg-tlc-brand-gold/45" />
          </div>
          {subHeading && (
            <p className="mt-5 font-heading text-base italic text-tlc-body">
              {subHeading}
            </p>
          )}
        </div>

        <div className="relative">
          <div className="absolute left-4 h-full w-px bg-tlc-border md:left-1/2 md:-translate-x-1/2" />

          <div className="space-y-12">
            {steps.map((step, index) => {
              const isCompleted = step.status === 'completed';
              const isOngoing = step.status === 'ongoing';
              const isReversed = index % 2 !== 0;

              return (
                <div
                  key={step.id}
                  className={`relative flex flex-col items-start md:flex-row ${
                    isReversed ? 'md:flex-row-reverse' : ''
                  }`}
                >
                  <div className="absolute left-4 z-10 flex -translate-x-1/2 items-center justify-center md:left-1/2">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-[4px] border ${
                        isCompleted
                          ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                          : isOngoing
                            ? 'border-tlc-pine bg-tlc-elevated text-tlc-pine'
                            : 'border-tlc-border bg-tlc-surface text-tlc-muted'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : isOngoing ? (
                        <Clock className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <div className="h-1.5 w-1.5 rounded-full bg-current" />
                      )}
                    </div>
                  </div>

                  <div className="w-full pl-12 md:w-1/2 md:px-10">
                    <div
                      className={`p-6 transition-colors ${
                        isOngoing
                          ? 'rounded-[4px] border border-tlc-border border-l-2 border-l-tlc-pine bg-tlc-elevated dark:bg-tlc-surface'
                          : 'border border-transparent bg-transparent'
                      }`}
                    >
                      <div
                        className={`mb-2 flex items-center gap-2.5 ${
                          isReversed ? 'md:flex-row-reverse' : ''
                        }`}
                      >
                        <span className="metric-value font-sans text-xs font-semibold text-tlc-bronze">
                          {step.date}
                        </span>
                        {isOngoing && (
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-tlc-pine" aria-hidden="true" />
                        )}
                      </div>

                      <h3
                        className={`mb-2.5 font-heading text-xl font-medium text-tlc-ink ${
                          isReversed ? 'md:text-right' : ''
                        }`}
                      >
                        {step.title}
                      </h3>

                      {step.description && (
                        <p
                          className={`mb-5 font-sans text-sm leading-relaxed text-tlc-body ${
                            isReversed ? 'md:text-right' : ''
                          }`}
                        >
                          {step.description}
                        </p>
                      )}

                      {step.image && (
                        <figure className="group">
                          <div className="relative aspect-video overflow-hidden rounded-none bg-tlc-surface md:aspect-[16/10]">
                            <Image
                              src={getProjectImageSource(step.image)}
                              alt={step.title}
                              fill
                              sizes="(min-width: 768px) 50vw, 100vw"
                              className="rounded-none object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          </div>
                          <figcaption
                            className={`mt-2 font-heading text-xs italic text-tlc-muted ${
                              isReversed ? 'md:text-right' : ''
                            }`}
                          >
                            Ảnh thực tế tại công trường · {step.date}
                          </figcaption>
                        </figure>
                      )}
                    </div>
                  </div>

                  <div className="hidden md:block md:w-1/2" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
