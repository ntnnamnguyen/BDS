'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar, Clock, Search, X } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SectionHeading } from '@/components/ui/section-heading';
import { getProjectImageSource } from '@/features/projects/image';
import type { PostSummary } from '@/features/insights/schemas';
import { cn } from '@/lib/utils';

interface Props {
  initialPosts: PostSummary[];
}

export function InsightsExplorer({ initialPosts }: Props) {
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(
    () => [
      'Tất cả',
      ...Array.from(new Set(initialPosts.map((post) => post.category))).sort(
        (left, right) => left.localeCompare(right, 'vi'),
      ),
    ],
    [initialPosts],
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('vi');
    return initialPosts.filter((post) => {
      const matchesCategory =
        activeCategory === 'Tất cả' || post.category === activeCategory;
      const matchesSearch =
        !q ||
        post.title.toLocaleLowerCase('vi').includes(q) ||
        post.excerpt.toLocaleLowerCase('vi').includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery, initialPosts]);

  const featuredPost = filteredPosts[0];
  const listPosts = filteredPosts.slice(1);

  return (
    <main className="min-h-screen bg-tlc-canvas py-6 text-tlc-ink sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header sáng chuẩn Dual-Theme */}
        <header className="mb-5 border-b border-tlc-border pb-5 sm:mb-8 sm:pb-8">
          <SectionHeading
            as="h1"
            subtitle="Báo cáo thực địa · Cập nhật hàng tuần"
            title="Ghi chép công trường & Phân tích dữ liệu Tây Hồ"
            description="Mỗi báo cáo đều kèm bối cảnh khảo sát, bảng dữ liệu đối chiếu, phương pháp kiểm chứng và tóm tắt nhanh trong 30 giây trước khi đọc sâu."
            className="mb-0 sm:mb-0"
          />

          {/* Tìm kiếm (trên mobile đặt trước dải lọc chuyên mục) & Lọc chuyên mục */}
          <div className="flex flex-col gap-3 pt-4 md:flex-row-reverse md:items-center md:justify-between md:gap-4 md:pt-5">
            <div className="relative w-full md:w-72 md:shrink-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tlc-muted"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Tìm kiếm báo cáo thực địa"
                placeholder="Tìm Starlake, Ciputra, pháp lý..."
                className="h-10 rounded-[6px] border-tlc-border bg-tlc-surface pl-9 pr-8 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:ring-0 md:text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-tlc-muted hover:text-tlc-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="relative min-w-0 md:static">
              <div className="flex flex-nowrap gap-2 overflow-x-auto pr-8 pb-1 md:flex-wrap md:overflow-visible md:pr-0 md:pb-0">
                {categories.map((cat) => {
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={cn(
                        'shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5',
                        isActive
                          ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                          : 'border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine',
                      )}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-tlc-canvas to-transparent md:hidden"
              />
            </div>
          </div>
        </header>

        {/* Bài nổi bật Split Card */}
        {featuredPost ? (
          <section className="mb-7 sm:mb-12" aria-label="Báo cáo nổi bật">
            <Link
              href={`/expert-insights/${featuredPost.slug}`}
              className="group grid grid-cols-1 overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated transition-colors hover:border-tlc-border-strong lg:grid-cols-12"
            >
              <div className="relative aspect-[16/9] bg-tlc-media lg:col-span-6 lg:aspect-auto lg:min-h-[340px]">
                <Image
                  src={getProjectImageSource(featuredPost.cover)}
                  alt={featuredPost.title}
                  fill
                  priority
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute top-3 left-3">
                  <Badge className="rounded-full border border-tlc-pine-border bg-tlc-pine-tint px-3 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-tlc-pine hover:bg-tlc-pine-tint">
                    {featuredPost.category}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-col justify-between p-4 sm:p-8 lg:col-span-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-tlc-muted">
                    <span className="font-bold uppercase tracking-[0.05em] text-tlc-pine">
                      Báo cáo tiêu điểm
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {featuredPost.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {featuredPost.readTime}
                    </span>
                  </div>

                  <h2 className="font-heading text-2xl font-bold leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine sm:text-3xl">
                    {featuredPost.title}
                  </h2>

                  <p className="text-sm leading-relaxed text-tlc-body line-clamp-3">
                    {featuredPost.excerpt}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-tlc-border pt-4 text-xs font-semibold text-tlc-pine">
                  <span>Đọc báo cáo chi tiết</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </Link>
          </section>
        ) : (
          <div className="rounded-[10px] border border-dashed border-tlc-border bg-tlc-surface px-6 py-16 text-center">
            <p className="font-heading text-lg font-semibold text-tlc-ink">
              Không tìm thấy báo cáo nào khớp với tiêu chí lọc.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('Tất cả');
                setSearchQuery('');
              }}
              className="mt-4 inline-flex h-10 cursor-pointer items-center rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on hover:bg-tlc-pine-hover"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        )}

        {/* Lưới danh sách các báo cáo còn lại */}
        {listPosts.length > 0 && (
          <section aria-label="Danh sách báo cáo thực địa">
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2 md:gap-y-7 lg:grid-cols-3 lg:gap-x-7">
              {listPosts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/expert-insights/${post.slug}`}
                  className="group grid grid-cols-[104px_1fr] items-center gap-x-3.5 overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated p-3 transition-colors hover:border-tlc-border-strong md:grid-cols-1 md:grid-rows-subgrid md:row-span-5 md:items-stretch md:gap-y-3 md:p-0"
                >
                  <div className="relative h-24 w-full overflow-hidden rounded-[6px] bg-tlc-media md:h-auto md:aspect-[16/10] md:rounded-none">
                    <Image
                      src={getProjectImageSource(post.cover)}
                      alt={post.title}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 104px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute top-3 left-3 hidden md:block">
                      <Badge className="rounded-full border border-tlc-border bg-tlc-elevated/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-ink hover:bg-tlc-elevated">
                        {post.category}
                      </Badge>
                    </div>
                  </div>

                  <article className="flex min-w-0 flex-col justify-center gap-1 md:contents">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium tabular-nums text-tlc-muted md:gap-3 md:px-5 md:pt-2">
                      <span className="max-w-[9rem] truncate font-bold uppercase tracking-[0.05em] text-tlc-pine md:hidden">
                        {post.category}
                      </span>
                      <span className="shrink-0 md:hidden" aria-hidden="true">·</span>
                      <span className="shrink-0">{post.date}</span>
                      <span className="shrink-0" aria-hidden="true">·</span>
                      <span className="shrink-0">{post.readTime}</span>
                    </div>

                    <h3 className="line-clamp-2 font-heading text-sm font-semibold leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine md:line-clamp-none md:px-5 md:text-lg">
                      {post.title}
                    </h3>

                    <p className="line-clamp-1 text-xs leading-relaxed text-tlc-body md:line-clamp-3 md:px-5">
                      {post.excerpt}
                    </p>

                    <div className="mx-5 mt-auto mb-5 hidden items-center justify-between border-t border-tlc-border pt-3 text-xs font-semibold text-tlc-pine md:flex">
                      <span>Đọc báo cáo thực địa</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
