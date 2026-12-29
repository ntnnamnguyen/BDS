'use client';

import { Building2, ChevronDown, ChevronUp } from 'lucide-react';
import { useId, useState } from 'react';

import { SafeImage } from '@/components/ui/safe-image';
import { getProjectImageSource } from '@/features/projects/image';
import type { ProjectOverviewBlockData } from '@/features/projects/schemas';
import { cn } from '@/lib/utils';

const DEFAULT_VISIBLE_PARAGRAPHS = 2;
const DEFAULT_VISIBLE_HIGHLIGHTS = 4;
const LONG_PARAGRAPH_CHARS = 260;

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
    imageFit = 'cover',
    imageAlt,
    keyFacts = [],
    highlights = [],
  } = data;

  const headingId = useId();
  const overviewKey = `${heading}:${content.length}:${highlights.length}`;
  const [prevOverviewKey, setPrevOverviewKey] = useState(overviewKey);
  const [isContentExpanded, setIsContentExpanded] = useState(false);
  const [isHighlightsExpanded, setIsHighlightsExpanded] = useState(false);

  if (overviewKey !== prevOverviewKey) {
    setPrevOverviewKey(overviewKey);
    setIsContentExpanded(false);
    setIsHighlightsExpanded(false);
  }

  const paragraphs = content
    .split(/\n{2,}|\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const hasLongParagraph = paragraphs
    .slice(0, DEFAULT_VISIBLE_PARAGRAPHS)
    .some((paragraph) => paragraph.length > LONG_PARAGRAPH_CHARS);
  const canExpandContent =
    paragraphs.length > DEFAULT_VISIBLE_PARAGRAPHS || hasLongParagraph;
  const visibleParagraphs = isContentExpanded
    ? paragraphs
    : paragraphs.slice(0, DEFAULT_VISIBLE_PARAGRAPHS);

  const canExpandHighlights = highlights.length > DEFAULT_VISIBLE_HIGHLIGHTS;
  const visibleHighlights = isHighlightsExpanded
    ? highlights
    : highlights.slice(0, DEFAULT_VISIBLE_HIGHLIGHTS);
  const hiddenHighlightsCount = highlights.length - DEFAULT_VISIBLE_HIGHLIGHTS;

  const hasImage = Boolean(image?.trim());
  const hasKeyFacts = keyFacts.length > 0;
  const hasRightPanel = hasImage || hasKeyFacts;
  const imageCaption = imageAlt?.trim() || '';

  return (
    <section
      aria-labelledby={headingId}
      className="border-t border-tlc-border bg-tlc-surface py-16 md:py-20"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <div
          className={cn(
            'grid min-w-0 grid-cols-1 gap-8',
            hasRightPanel &&
              'lg:grid-cols-[minmax(0,54%)_minmax(0,46%)] lg:items-start lg:gap-x-10 lg:gap-y-7',
            hasRightPanel && highlights.length > 0 && 'lg:grid-rows-[auto_1fr]',
          )}
        >
          {/* Khối 1: Tiêu đề, lead & tối đa 2 đoạn mô tả ngắn (~54%) */}
          <div
            className={cn(
              'min-w-0 space-y-5',
              hasRightPanel && 'lg:col-start-1 lg:row-start-1',
            )}
          >
            <header className="space-y-3">
              {tagline && (
                <p className="font-sans text-xs font-medium text-tlc-pine">
                  {tagline}
                </p>
              )}
              <h2
                id={headingId}
                className="font-heading text-3xl font-normal leading-tight text-tlc-ink md:text-4xl lg:text-[42px]"
              >
                {heading}
              </h2>
            </header>

            {leadParagraph.trim() && (
              <p className="font-heading text-lg italic leading-relaxed text-tlc-ink md:text-xl">
                {leadParagraph}
              </p>
            )}

            {visibleParagraphs.length > 0 && (
              <div className="space-y-3.5 font-sans text-sm leading-relaxed text-tlc-body md:text-[15px]">
                {visibleParagraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={cn(
                      !isContentExpanded &&
                        paragraph.length > LONG_PARAGRAPH_CHARS &&
                        'line-clamp-4',
                    )}
                  >
                    {paragraph}
                  </p>
                ))}

                {canExpandContent && (
                  <button
                    type="button"
                    aria-expanded={isContentExpanded}
                    onClick={() => setIsContentExpanded((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1 font-sans text-xs font-medium text-tlc-pine hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                  >
                    <span>{isContentExpanded ? 'Thu gọn' : 'Đọc thêm'}</span>
                    {isContentExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Khối 2: Ảnh kiến trúc + Thông số quy mô gom chung 1 surface (~46%) */}
          {hasRightPanel && (
            <div className="min-w-0 overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-elevated lg:col-start-2 lg:row-span-2 lg:row-start-1 dark:bg-tlc-canvas">
              {hasImage && image && (
                <figure className="min-w-0">
                  <SafeImage
                    src={getProjectImageSource(image)}
                    alt={imageCaption || heading}
                    fit={imageFit}
                    aspectClassName="aspect-[16/10]"
                    sizes="(min-width: 1024px) 580px, 100vw"
                    className="my-0 rounded-none"
                    frameClassName="rounded-none"
                    imageClassName="rounded-none"
                  />
                  {imageCaption && (
                    <figcaption className="border-t border-tlc-border bg-tlc-surface/70 px-5 py-2 font-heading text-[12px] italic text-tlc-muted dark:bg-tlc-surface/40">
                      {imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {hasKeyFacts && (
                <div
                  className={cn(
                    'min-w-0 p-5 sm:p-6',
                    hasImage && 'border-t border-tlc-border',
                  )}
                >
                  <div className="flex items-center gap-2 border-b border-tlc-border pb-3.5">
                    <Building2
                      className="h-4 w-4 shrink-0 text-tlc-pine"
                      aria-hidden="true"
                    />
                    <h3 className="font-heading text-lg font-medium text-tlc-ink sm:text-xl">
                      Thông số quy mô dự án
                    </h3>
                  </div>

                  <dl className="mt-4 divide-y divide-tlc-border">
                    {keyFacts.map((fact, idx) => (
                      <div
                        key={`${fact.label}-${idx}`}
                        className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                      >
                        <dt className="min-w-0 text-xs text-tlc-muted">
                          {fact.label}
                        </dt>
                        <dd className="min-w-0 text-right">
                          <span className="block break-words font-sans text-sm font-semibold tabular-nums text-tlc-ink">
                            {fact.value}
                          </span>
                          {fact.note && (
                            <span className="block break-words font-heading text-[12px] italic text-tlc-muted">
                              {fact.note}
                            </span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <p className="mt-4 border-t border-tlc-border pt-3 font-sans text-[12px] leading-relaxed text-tlc-muted">
                    * Thông số quy mô mang tính tham khảo theo hồ sơ quy hoạch
                    và công bố của chủ đầu tư.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Khối 3: Điểm nhấn quy hoạch & định vị (tối đa 4 mục mặc định + toggle) */}
          {highlights.length > 0 && (
            <div
              className={cn(
                'min-w-0 border-t border-tlc-border pt-6',
                hasRightPanel && 'lg:col-start-1 lg:row-start-2',
              )}
            >
              <h3 className="font-sans text-xs font-semibold text-tlc-pine">
                Điểm nhấn quy hoạch &amp; định vị
              </h3>
              <ul className="mt-3.5 grid grid-cols-1 gap-x-5 gap-y-2.5 sm:grid-cols-2">
                {visibleHighlights.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-tlc-ink/90"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-px w-3 shrink-0 bg-tlc-brand-gold"
                    />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>

              {canExpandHighlights && (
                <button
                  type="button"
                  aria-expanded={isHighlightsExpanded}
                  onClick={() => setIsHighlightsExpanded((prev) => !prev)}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1 font-sans text-xs font-medium text-tlc-pine hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                >
                  <span>
                    {isHighlightsExpanded
                      ? 'Thu gọn'
                      : `Xem thêm (${hiddenHighlightsCount})`}
                  </span>
                  {isHighlightsExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default ProjectOverviewBlock;
