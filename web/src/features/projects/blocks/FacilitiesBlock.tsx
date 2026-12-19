'use client';

import Image from 'next/image';
import {
  Dumbbell,
  GlassWater,
  Home,
  Monitor,
  Sparkles,
  Trees,
  Waves,
  Zap,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Card, CardContent } from '@/components/ui/card';
import { getProjectImageSource } from '@/features/projects/image';
import type { FacilitiesBlockData } from '@/features/projects/schemas';

const FACILITY_ICONS: Record<string, LucideIcon> = {
  Dumbbell,
  GlassWater,
  Home,
  Monitor,
  Sparkles,
  Trees,
  Waves,
  Zap,
};

function FacilityIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = FACILITY_ICONS[name] ?? Zap;
  return <Icon {...props} />;
}

export function FacilitiesBlock({ data }: { data: FacilitiesBlockData }) {
  const { heading, subHeading, items } = data;

  return (
    <section className="py-24 bg-tlc-canvas px-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-14 flex flex-col gap-6 text-center lg:flex-row lg:items-end lg:justify-between lg:text-left">
          <div className="max-w-2xl space-y-2.5">
            {subHeading && (
              <p className="font-sans text-xs font-medium text-tlc-bronze">
                {subHeading}
              </p>
            )}
            <h2 className="font-heading text-3xl font-normal leading-tight text-tlc-ink md:text-5xl">
              {heading}
            </h2>
          </div>
          <div className="mb-3 hidden h-px w-24 bg-tlc-brand-gold lg:block" />
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="row-span-2 grid grid-cols-1 grid-rows-subgrid gap-y-4">
              <Card className="group contents rounded-none border-none bg-transparent shadow-none">
                <CardContent className="contents p-0">
                  <div className="relative overflow-hidden rounded-none">
                    <AspectRatio ratio={4 / 5}>
                      {item.image ? (
                        <Image
                          src={getProjectImageSource(item.image)}
                          alt={item.title}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                          className="rounded-none object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center rounded-none bg-tlc-surface">
                          <FacilityIcon name={item.iconName || 'Home'} className="h-12 w-12 text-tlc-muted" />
                        </div>
                      )}
                    </AspectRatio>

                    {item.description && (
                      <div className="absolute inset-0 flex items-center justify-center bg-tlc-scrim/60 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                        <div className="p-6 text-center">
                          <p className="font-heading text-sm italic leading-relaxed text-tlc-on-scrim">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-3.5">
                    {item.iconName && (
                      <div className="rounded-[4px] border border-tlc-bronze-border p-2">
                        <FacilityIcon name={item.iconName} className="h-4 w-4 text-tlc-bronze" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      {item.category && (
                        <p className="truncate font-sans text-xs text-tlc-muted">
                          {item.category}
                        </p>
                      )}
                      <h3 className="font-heading text-xl font-medium text-tlc-ink transition-colors group-hover:text-tlc-bronze">
                        {item.title}
                      </h3>
                      <div className="h-px w-0 bg-tlc-brand-gold transition-all duration-500 group-hover:w-full" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
