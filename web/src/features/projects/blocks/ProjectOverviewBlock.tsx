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
      className="border-t border-[#E6E0D6] bg-[#FAF9F6] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Cột nội dung tổng quan (7/12) */}
          <div className="space-y-8 lg:col-span-7">
            <header className="space-y-3">
              {tagline && (
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-luxury-bronze">
                  {tagline}
                </p>
              )}
              <h2
                id="project-overview-heading"
                className="font-serif text-3xl font-light text-luxury-ink md:text-5xl"
              >
                {heading}
              </h2>
            </header>

            {leadParagraph.trim() && (
              <p className="font-serif text-xl leading-relaxed text-luxury-ink md:text-2xl">
                {leadParagraph}
              </p>
            )}

            {paragraphs.length > 0 && (
              <div className="space-y-4 font-sans text-sm leading-relaxed text-luxury-stone md:text-base">
                {paragraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            )}

            {highlights.length > 0 && (
              <div className="border-t border-[#E2DBD0] pt-6">
                <h3 className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-luxury-bronze">
                  Điểm nhấn quy hoạch &amp; định vị
                </h3>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {highlights.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-luxury-ink/90"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1 w-2.5 shrink-0 bg-luxury-bronze"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Cột ảnh + bảng thông số quy mô (5/12) */}
          <div className="space-y-6 lg:col-span-5">
            {image?.trim() && (
              <div className="overflow-hidden border border-[#E2DBD0] bg-luxury-taupe/30">
                <SafeImage
                  src={getProjectImageSource(image)}
                  alt={imageAlt?.trim() || heading}
                  className="my-0"
                  imageClassName="aspect-[4/3] w-full object-cover"
                />
              </div>
            )}

            {keyFacts.length > 0 && (
              <div className="border border-[#E2DBD0] bg-white p-6 md:p-8">
                <div className="flex items-center gap-2 border-b border-[#EAE5DD] pb-4">
                  <Building2
                    className="h-4 w-4 text-luxury-bronze"
                    aria-hidden="true"
                  />
                  <h3 className="font-serif text-xl text-luxury-ink">
                    Thông số quy mô dự án
                  </h3>
                </div>
                <dl className="mt-5 divide-y divide-[#F1ECE4]">
                  {keyFacts.map((fact, idx) => (
                    <div
                      key={`${fact.label}-${idx}`}
                      className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <dt className="text-xs text-luxury-stone">{fact.label}</dt>
                      <dd className="text-right">
                        <span className="block text-sm font-semibold text-luxury-ink">
                          {fact.value}
                        </span>
                        {fact.note && (
                          <span className="block text-[11px] text-luxury-stone">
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
