'use client';

import React from 'react';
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
import type { FacilitiesBlockData } from '@/features/projects/schemas';
// Shadcn UI
import { Card, CardContent } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";
// Helper để lấy Icon động
const iconRegistry: Record<string, LucideIcon> = {
  Dumbbell,
  GlassWater,
  Home,
  Monitor,
  Sparkles,
  Trees,
  Waves,
  Zap,
};

const IconRender = ({ name, ...props }: { name: string } & LucideProps) => {
  const LucideIcon = iconRegistry[name] || Zap;
  return <LucideIcon {...props} />;
};

export function FacilitiesBlock({ data }: { data: FacilitiesBlockData }) {
  const { heading, subHeading, items } = data;

  return (
    <section className="py-24 bg-tlc-canvas px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-16 text-center lg:text-left flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-luxury-bronze font-bold tracking-[0.3em] uppercase text-xs mb-4">
              {subHeading}
            </p>
            <h2 className="text-4xl md:text-5xl font-serif text-tlc-ink leading-tight">
              {heading}
            </h2>
          </div>
          <div className="hidden lg:block w-32 h-[1px] bg-luxury-bronze mb-4" />
        </div>

        {/* Grid System */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
          {items.map((item) => (
            <div key={item.id} className="grid grid-cols-1 grid-rows-subgrid row-span-2 gap-y-5">
              <Card className="group contents border-none shadow-none bg-transparent">
                <CardContent className="contents p-0">
                  {/* Image Area (Track 1) */}
                  <div className="relative overflow-hidden">
                    <AspectRatio ratio={4 / 5}>
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="w-full h-full bg-tlc-surface flex items-center justify-center">
                          <IconRender name={item.iconName || 'Home'} className="w-12 h-12 text-slate-300" />
                        </div>
                      )}
                    </AspectRatio>
                    
                    {/* Overlay khi hover */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center">
                       <div className="p-6 text-center scale-90 group-hover:scale-100 transition-transform duration-500">
                          <p className="text-white text-sm font-light leading-relaxed">
                            {item.description}
                          </p>
                       </div>
                    </div>

                    {/* Category Badge (Top Left) */}
                    {item.category && (
                      <div className="absolute top-4 left-4">
                        <span className="bg-tlc-elevated/95 text-tlc-ink backdrop-blur-sm text-[10px] font-bold uppercase tracking-widest px-3 py-1">
                          {item.category}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Info Area (Track 2) */}
                  <div className="flex items-start gap-4">
                    {item.iconName && (
                      <div className="p-2 border border-luxury-bronze/20 rounded-sm">
                        <IconRender name={item.iconName} className="w-5 h-5 text-luxury-bronze" />
                      </div>
                    )}
                    <div>
                      <h3 className="text-xl font-serif text-tlc-ink mb-2 group-hover:text-luxury-bronze transition-colors">
                        {item.title}
                      </h3>
                      <div className="h-[2px] w-0 group-hover:w-full bg-luxury-bronze transition-all duration-500" />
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
