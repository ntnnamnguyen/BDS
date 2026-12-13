'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar, Clock, Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
    <main className="min-h-screen bg-tlc-canvas py-10 text-tlc-ink sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header sáng chuẩn Dual-Theme */}
        <header className="mb-8 space-y-3 border-b border-tlc-border pb-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
            Báo cáo thực địa · Cập nhật hàng tuần
          </p>
          <h1 className="font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl">
            Ghi chép công trường &amp; Phân tích dữ liệu Tây Hồ
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-tlc-body sm:text-[15px]">
            Mỗi báo cáo đều kèm bối cảnh khảo sát, bảng dữ liệu đối chiếu,
            phương pháp kiểm chứng và tóm tắt nhanh trong 30 giây trước khi
            đọc sâu.
          </p>

          {/* Thanh lọc chuyên mục & tìm kiếm */}
          <div className="flex flex-col gap-4 pt-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={cn(
                      'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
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

            <div className="relative w-full md:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tlc-muted"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Tìm kiếm báo cáo thực địa"
                placeholder="Tìm Starlake, Ciputra, pháp lý..."
                className="h-10 rounded-[6px] border-tlc-border bg-tlc-surface pl-9 text-xs text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:ring-0"
              />
            </div>
          </div>
        </header>

        {/* Bài nổi bật Split Card */}
        {featuredPost ? (
          <section className="mb-12" aria-label="Báo cáo nổi bật">
            <Link
              href={`/expert-insights/${featuredPost.slug}`}
              className="group grid grid-cols-1 overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated transition-colors hover:border-tlc-border-strong lg:grid-cols-12"
            >
              <div className="relative aspect-[16/10] bg-tlc-media lg:col-span-6 lg:aspect-auto lg:min-h-[340px]">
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

              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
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
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {listPosts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/expert-insights/${post.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated transition-colors hover:border-tlc-border-strong"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-tlc-media">
                    <Image
                      src={getProjectImageSource(post.cover)}
                      alt={post.title}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute top-3 left-3">
                      <Badge className="rounded-full border border-tlc-border bg-tlc-elevated/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-ink hover:bg-tlc-elevated">
                        {post.category}
                      </Badge>
                    </div>
                  </div>

                  <article className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center gap-3 text-[11px] font-medium tabular-nums text-tlc-muted">
                      <span>{post.date}</span>
                      <span>·</span>
                      <span>{post.readTime}</span>
                    </div>

                    <h3 className="font-heading text-lg font-semibold leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine">
                      {post.title}
                    </h3>

                    <p className="text-xs leading-relaxed text-tlc-body line-clamp-3">
                      {post.excerpt}
                    </p>

                    <div className="mt-auto flex items-center justify-between border-t border-tlc-border pt-3 text-xs font-semibold text-tlc-pine">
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
