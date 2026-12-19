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
        <div className="mb-16 text-center lg:text-left flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-tlc-bronze font-bold tracking-[0.3em] uppercase text-xs mb-4">
              {subHeading}
            </p>
            <h2 className="text-4xl md:text-5xl font-serif text-tlc-ink leading-tight">
              {heading}
            </h2>
          </div>
          <div className="hidden lg:block w-32 h-px bg-tlc-brand-gold mb-4" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
          {items.map((item) => (
            <div key={item.id} className="grid grid-cols-1 grid-rows-subgrid row-span-2 gap-y-5">
              <Card className="group contents border-none shadow-none bg-transparent">
                <CardContent className="contents p-0">
                  <div className="relative overflow-hidden">
                    <AspectRatio ratio={4 / 5}>
                      {item.image ? (
                        <Image
                          src={getProjectImageSource(item.image)}
                          alt={item.title}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="w-full h-full bg-tlc-surface flex items-center justify-center">
                          <FacilityIcon name={item.iconName || 'Home'} className="w-12 h-12 text-tlc-muted" />
                        </div>
                      )}
                    </AspectRatio>

                    <div className="absolute inset-0 bg-tlc-scrim/60 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center">
                      <div className="p-6 text-center scale-90 group-hover:scale-100 transition-transform duration-500">
                        <p className="text-tlc-on-scrim text-sm font-light leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {item.category && (
                      <div className="absolute top-4 left-4">
                        <span className="bg-tlc-elevated/95 text-tlc-ink backdrop-blur-sm text-[10px] font-bold uppercase tracking-widest px-3 py-1">
                          {item.category}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-4">
                    {item.iconName && (
                      <div className="p-2 border border-tlc-bronze-border rounded-sm">
                        <FacilityIcon name={item.iconName} className="w-5 h-5 text-tlc-bronze" />
                      </div>
                    )}
                    <div>
                      <h3 className="text-xl font-serif text-tlc-ink mb-2 group-hover:text-tlc-bronze transition-colors">
                        {item.title}
                      </h3>
                      <div className="h-[2px] w-0 group-hover:w-full bg-tlc-brand-gold transition-all duration-500" />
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
