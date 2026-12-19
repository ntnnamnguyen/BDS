'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';

import { getProjectImageSource } from '@/features/projects/image';
import type { GalleryBlockData } from '@/features/projects/schemas';

const ASPECT_RATIO_CLASSES: Record<GalleryBlockData['aspectRatio'], string> = {
  square: 'aspect-square',
  video: 'aspect-video',
  portrait: 'aspect-[3/4]',
};

export function GalleryBlock({ data }: { data: GalleryBlockData }) {
  const { heading, subHeading, layout, aspectRatio, images } = data;
  const [filter, setFilter] = useState('all');

  const categories = [
    'all',
    ...new Set(images.flatMap((image) => (image.category ? [image.category] : []))),
  ];

  const filteredImages =
    filter === 'all'
      ? images
      : images.filter((image) => image.category === filter);

  const ratioClass = ASPECT_RATIO_CLASSES[aspectRatio] ?? 'aspect-video';

  return (
    <section className="py-24 bg-tlc-canvas px-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header & Filter */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
          <div className="max-w-2xl">
            {heading && <h2 className="text-4xl font-serif text-tlc-ink mb-4">{heading}</h2>}
            {subHeading && <p className="text-tlc-body font-light">{subHeading}</p>}
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap gap-4 border-b border-tlc-border pb-2">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setFilter(category)}
                  className={`relative cursor-pointer pb-2 text-[10px] font-bold uppercase tracking-[0.2em] transition-all ${
                    filter === category
                      ? 'text-tlc-bronze'
                      : 'text-tlc-muted hover:text-tlc-ink'
                  }`}
                >
                  {category === 'all' ? 'Tất cả' : category}
                  {filter === category && (
                    <motion.div
                      layoutId="underline"
                      className="absolute right-0 bottom-0 left-0 h-[2px] bg-tlc-brand-gold"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Layout Engine */}
        <motion.div 
          layout
          className={`grid gap-4 ${
            layout === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 
            layout === 'masonry' ? 'columns-1 md:columns-2 lg:columns-3 space-y-4 gap-4' : 
            'grid-cols-1'
          }`}
        >
          <AnimatePresence mode='popLayout'>
            {filteredImages.map((img) => (
              <motion.div
                key={img.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.4 }}
                className={`${layout === 'masonry' ? 'break-inside-avoid' : ''}`}
              >
                <div className="group relative overflow-hidden bg-tlc-surface">
                  <Zoom>
                    <div className={`relative w-full ${layout === 'masonry' ? 'h-auto' : ratioClass}`}>
                      <Image
                        src={getProjectImageSource(img.url)}
                        alt={img.alt}
                        width={layout === 'masonry' ? 800 : undefined}
                        height={layout === 'masonry' ? 600 : undefined}
                        fill={layout !== 'masonry'}
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                        className="object-cover transition-transform duration-1000 group-hover:scale-110"
                      />
                    </div>
                  </Zoom>

                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-tlc-scrim/85 via-transparent to-transparent p-6 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                    {img.category && (
                      <span className="mb-2 text-[9px] font-bold uppercase tracking-[0.3em] text-tlc-bronze">
                        {img.category}
                      </span>
                    )}
                    {img.caption && (
                      <p className="text-sm font-light tracking-wide text-tlc-on-scrim italic">
                        {img.caption}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
