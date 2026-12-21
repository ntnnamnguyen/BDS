'use client';

import { Building2 } from 'lucide-react';

import { SafeImage } from '@/components/ui/safe-image';
import { getProjectImageSource } from '@/features/projects/image';
import type { ProjectOverviewBlockData } from '@/features/projects/schemas';

export function ProjectOverviewBlock({
  data,
}: {
  data: ProjectOverviewBlockData;
}) {
  const {
    tagline,
    heading,
    leadParagraph,
    content,
    image,
    imageAlt,
    keyFacts = [],
    highlights = [],
  } = data;

  const paragraphs = content
    .split(/\n{2,}|\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <section
      aria-labelledby="project-overview-heading"
      className="border-t border-tlc-border bg-tlc-surface py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Cột nội dung tổng quan (7/12) */}
          <div className="min-w-0 space-y-8 lg:col-span-7">
            <header className="space-y-3">
              {tagline && (
                <p className="font-sans text-xs font-medium text-tlc-pine">
                  {tagline}
                </p>
              )}
              <h2
                id="project-overview-heading"
                className="font-heading text-3xl font-normal text-tlc-ink md:text-5xl"
              >
                {heading}
              </h2>
            </header>

            {leadParagraph.trim() && (
              <p className="font-heading text-xl italic leading-relaxed text-tlc-ink md:text-2xl">
                {leadParagraph}
              </p>
            )}

            {paragraphs.length > 0 && (
              <div className="space-y-4 font-sans text-sm leading-relaxed text-tlc-body md:text-base">
                {paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            )}

            {highlights.length > 0 && (
              <div className="border-t border-tlc-border pt-6">
                <h3 className="font-sans text-xs font-semibold text-tlc-pine">
                  Điểm nhấn quy hoạch &amp; định vị
                </h3>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {highlights.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-tlc-ink/90"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-px w-3 shrink-0 bg-tlc-brand-gold"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Cột ảnh + bảng thông số quy mô (5/12) */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            {image?.trim() && (
              <div className="overflow-hidden rounded-none border border-tlc-border bg-tlc-media/40">
                <SafeImage
                  src={getProjectImageSource(image)}
                  alt={imageAlt?.trim() || heading}
                  className="my-0 rounded-none"
                  imageClassName="aspect-[4/3] w-full rounded-none object-cover"
                />
              </div>
            )}

            {keyFacts.length > 0 && (
              <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 md:p-8 dark:bg-tlc-surface">
                <div className="flex items-center gap-2 border-b border-tlc-border pb-4">
                  <Building2
                    className="h-4 w-4 text-tlc-pine"
                    aria-hidden="true"
                  />
                  <h3 className="font-heading text-xl font-medium text-tlc-ink">
                    Thông số quy mô dự án
                  </h3>
                </div>
                <dl className="mt-5 divide-y divide-tlc-border">
                  {keyFacts.map((fact, idx) => (
                    <div
                      key={`${fact.label}-${idx}`}
                      className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <dt className="min-w-0 text-xs text-tlc-muted">{fact.label}</dt>
                      <dd className="min-w-0 text-right">
                        <span className="block break-words font-sans text-sm font-semibold tabular-nums text-tlc-ink">
                          {fact.value}
                        </span>
                        {fact.note && (
                          <span className="block break-words font-heading text-[11px] italic text-tlc-muted">
                            {fact.note}
                          </span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProjectOverviewBlock;
