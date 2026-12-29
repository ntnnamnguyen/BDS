'use client';

import { useState } from 'react';

import { MetaList } from '@/components/ui/layout-primitives';
import { SafeImage } from '@/components/ui/safe-image';
import { resolveGallerySourceType } from '@/features/projects/field-log';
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
    <section className="bg-tlc-canvas px-6 py-24">
      <div className="mx-auto max-w-7xl">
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
                  className={`-mb-px cursor-pointer rounded-none border-b-[1.5px] pb-2.5 font-sans text-xs font-medium transition-colors ${
                    filter === category
                      ? 'border-tlc-pine text-tlc-pine'
                      : 'border-transparent text-tlc-muted hover:text-tlc-ink'
                  }`}
                >
                  {category === 'all' ? 'Tất cả' : category}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Layout Engine */}
        <div
          className={`grid gap-5 ${
            layout === 'grid'
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
              : layout === 'masonry'
                ? 'columns-1 gap-5 space-y-5 md:columns-2 lg:columns-3'
                : 'grid-cols-1'
          }`}
        >
          {filteredImages.map((img) => {
            const sourceType = resolveGallerySourceType(img);
            const capturedAt = img.capturedAt?.trim() || null;
            const hasMeta = Boolean(sourceType || capturedAt || img.category);

            return (
              <div
                key={img.id}
                className={layout === 'masonry' ? 'break-inside-avoid' : undefined}
              >
                <figure className="group">
                  <SafeImage
                    src={getProjectImageSource(img.url)}
                    alt={img.alt}
                    aspectClassName={layout === 'masonry' ? undefined : ratioClass}
                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                    className="my-0"
                    frameClassName="rounded-none bg-tlc-surface"
                    imageClassName="rounded-none transition-transform duration-700 group-hover:scale-105"
                  />

                  {(hasMeta || img.caption) && (
                    <figcaption className="mt-2.5 flex flex-col gap-0.5">
                      {hasMeta && (
                        <MetaList
                          showDotFrom="sm"
                          className="font-sans text-[11px] text-tlc-muted"
                          items={[
                            sourceType === 'actual' ? (
                              <span
                                key="source"
                                className="font-medium text-tlc-pine"
                              >
                                Ảnh thực địa
                              </span>
                            ) : sourceType === 'render' ? (
                              <span
                                key="source"
                                className="font-medium text-tlc-muted"
                              >
                                Phối cảnh 3D · CĐT
                              </span>
                            ) : null,
                            capturedAt ? (
                              <span
                                key="date"
                                className="font-heading italic tabular-nums text-tlc-muted"
                              >
                                {capturedAt}
                              </span>
                            ) : null,
                            img.category ? (
                              <span key="category" className="font-medium">
                                {img.category}
                              </span>
                            ) : null,
                          ]}
                        />
                      )}
                      {img.caption && (
                        <p className="font-heading text-sm italic text-tlc-body">
                          {img.caption}
                        </p>
                      )}
                    </figcaption>
                  )}
                </figure>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
