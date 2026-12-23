'use client';

import { useState } from 'react';
import { ResponsiveImage } from '@/components/ui/responsive-image';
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
        <div className="mb-14 flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            {heading && (
              <h2 className="mb-3 font-heading text-3xl font-normal text-tlc-ink md:text-4xl">
                {heading}
              </h2>
            )}
            {subHeading && (
              <p className="font-heading text-base italic text-tlc-body">
                {subHeading}
              </p>
            )}
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap gap-5 border-b border-tlc-border">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setFilter(category)}
                  className={`relative cursor-pointer rounded-none pb-2.5 font-sans text-xs font-medium transition-colors ${
                    filter === category
                      ? 'text-tlc-pine'
                      : 'text-tlc-muted hover:text-tlc-ink'
                  }`}
                >
                  {category === 'all' ? 'Tất cả' : category}
                  {filter === category && (
                    <motion.div
                      layoutId="gallery-underline"
                      className="absolute right-0 bottom-[-1px] left-0 h-[1.5px] bg-tlc-pine"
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
          className={`grid gap-5 ${
            layout === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 
            layout === 'masonry' ? 'columns-1 gap-5 space-y-5 md:columns-2 lg:columns-3' : 
            'grid-cols-1'
          }`}
        >
          <AnimatePresence mode='popLayout'>
            {filteredImages.map((img) => (
              <motion.div
                key={img.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35 }}
                className={`${layout === 'masonry' ? 'break-inside-avoid' : ''}`}
              >
                <figure className="group">
                  <div className="overflow-hidden rounded-none bg-tlc-surface">
                    <Zoom>
                      <div className={`relative w-full ${layout === 'masonry' ? 'h-auto' : ratioClass}`}>
                        <ResponsiveImage
                          src={getProjectImageSource(img.url)}
                          alt={img.alt}
                          preset="hero"
                          width={layout === 'masonry' ? 800 : undefined}
                          height={layout === 'masonry' ? 600 : undefined}
                          fill={layout !== 'masonry'}
                          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                          className="rounded-none object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    </Zoom>
                  </div>

                  {(img.category || img.caption) && (
                    <figcaption className="mt-2.5 flex flex-col gap-0.5">
                      {img.category && (
                        <span className="font-sans text-[11px] font-medium text-tlc-muted">
                          {img.category}
                        </span>
                      )}
                      {img.caption && (
                        <p className="font-heading text-sm italic text-tlc-body">
                          {img.caption}
                        </p>
                      )}
                    </figcaption>
                  )}
                </figure>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
