'use client';

import Image from 'next/image';
import { Camera, CheckCircle2, Clock, Construction } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { getProjectImageSource } from '@/features/projects/image';
import type { TimelineBlockData } from '@/features/projects/schemas';

export function TimelineBlock({ data }: { data: TimelineBlockData }) {
  const { heading, subHeading, currentStatus, steps } = data;

  return (
    <section className="overflow-hidden bg-tlc-canvas px-6 py-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-20 text-center">
          <h2 className="mb-6 font-serif text-4xl text-tlc-ink md:text-5xl">
            {heading}
          </h2>
          <div className="flex items-center justify-center gap-3">
            <div className="h-px w-12 bg-tlc-brand-gold/45" />
            <Badge
              variant="outline"
              className="border-tlc-bronze-border bg-tlc-bronze-tint px-4 py-1 text-[10px] uppercase tracking-widest text-tlc-bronze"
            >
              <Construction className="mr-2 h-3 w-3 animate-pulse" aria-hidden="true" />
              {currentStatus}
            </Badge>
            <div className="h-px w-12 bg-tlc-brand-gold/45" />
          </div>
          <p className="mt-6 font-light tracking-wide text-tlc-body">
            {subHeading}
          </p>
        </div>

        <div className="relative">
          <div className="absolute left-4 h-full w-px bg-tlc-border md:left-1/2 md:-translate-x-1/2" />

          <div className="space-y-16">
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
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-4 border-tlc-canvas shadow-sm ${
                        isCompleted
                          ? 'bg-tlc-pine text-tlc-pine-on'
                          : isOngoing
                            ? 'border-tlc-brand-gold bg-tlc-elevated text-tlc-bronze'
                            : 'border-tlc-border bg-tlc-surface text-tlc-muted'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      ) : isOngoing ? (
                        <Clock className="h-5 w-5 animate-spin-slow" aria-hidden="true" />
                      ) : (
                        <div className="h-2 w-2 rounded-full bg-current" />
                      )}
                    </div>
                  </div>

                  <div className="w-full pl-12 md:w-1/2 md:px-12">
                    <div
                      className={`border p-8 transition-all duration-500 ${
                        isOngoing
                          ? 'rounded-[10px] border-tlc-pine-border bg-tlc-elevated'
                          : 'border-transparent bg-transparent'
                      }`}
                    >
                      <div
                        className={`mb-2 flex items-center gap-3 ${
                          isReversed ? 'md:flex-row-reverse' : ''
                        }`}
                      >
                        <span className="font-mono text-xs font-bold uppercase tracking-tighter text-tlc-bronze">
                          {step.date}
                        </span>
                        {isOngoing && (
                          <span className="flex h-2 w-2">
                            <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-tlc-brand-gold opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-tlc-brand-gold" />
                          </span>
                        )}
                      </div>

                      <h3
                        className={`mb-3 font-serif text-xl text-tlc-ink ${
                          isReversed ? 'md:text-right' : ''
                        }`}
                      >
                        {step.title}
                      </h3>

                      {step.description && (
                        <p
                          className={`mb-6 text-sm font-light leading-relaxed text-tlc-body ${
                            isReversed ? 'md:text-right' : ''
                          }`}
                        >
                          {step.description}
                        </p>
                      )}

                      {step.image && (
                        <div className="group relative aspect-video overflow-hidden bg-tlc-surface md:aspect-[16/10]">
                          <Image
                            src={getProjectImageSource(step.image)}
                            alt={step.title}
                            fill
                            sizes="(min-width: 768px) 50vw, 100vw"
                            className="object-cover grayscale-[0.5] transition-transform duration-1000 group-hover:scale-110 group-hover:grayscale-0"
                          />
                          <div className="absolute top-4 right-4">
                            <Badge className="border-none bg-tlc-scrim/75 text-[10px] text-tlc-on-scrim backdrop-blur-md">
                              <Camera className="mr-1 h-3 w-3" aria-hidden="true" />
                              Thực tế
                            </Badge>
                          </div>
                        </div>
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
