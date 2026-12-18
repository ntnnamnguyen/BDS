"use client";

import React from "react";

import {
  adminInputClass,
  adminLabelClass,
} from "@/components/admin/form-styles";
import {
  ARTICLE_CATEGORIES,
  type ContentSource,
} from "@/features/insights/schemas";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";

export interface ArticleDraft {
  title: string;
  slug: string;
  category: string;
  readTime: string;
  cover: string;
  excerpt: string;
  summary: string;
  methodology: string;
  content: string;
  author: string;
  authorUrl: string;
  reviewer: string;
  reviewerUrl: string;
  sources: ContentSource[];
  indexable: boolean;
}

interface ArticleMetadataSectionProps {
  draft: ArticleDraft;
  onUpdate: (patch: Partial<ArticleDraft>) => void;
}

export function ArticleMetadataSection({
  draft,
  onUpdate,
}: ArticleMetadataSectionProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
      <h2 className="text-sm font-bold text-slate-800">
        Thông tin bài viết &amp; SEO
      </h2>

      <div>
        <label htmlFor="art-title" className={adminLabelClass}>
          Tiêu đề
        </label>
        <input
          id="art-title"
          value={draft.title}
          onChange={(event) => onUpdate({ title: event.target.value })}
          className={adminInputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="art-slug" className={adminLabelClass}>
            Slug URL
          </label>
          <input
            id="art-slug"
            value={draft.slug}
            onChange={(event) => onUpdate({ slug: event.target.value })}
            className={`${adminInputClass} font-mono text-xs`}
          />
        </div>
        <div>
          <label htmlFor="art-cat" className={adminLabelClass}>
            Danh mục
          </label>
          <select
            id="art-cat"
            value={draft.category}
            onChange={(event) => onUpdate({ category: event.target.value })}
            className={adminInputClass}
          >
            {ARTICLE_CATEGORIES.map((categoryOption) => (
              <option key={categoryOption} value={categoryOption}>
                {categoryOption}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="art-read" className={adminLabelClass}>
            Thời gian đọc
          </label>
          <input
            id="art-read"
            value={draft.readTime}
            onChange={(event) => onUpdate({ readTime: event.target.value })}
            className={adminInputClass}
          />
        </div>
        <div className="flex items-end pb-1.5">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.indexable}
              onChange={(event) => onUpdate({ indexable: event.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-[#1F3A32] accent-[#1F3A32]"
            />
            Cho phép Google Index
          </label>
        </div>
      </div>

      <div>
        <label className={adminLabelClass}>Ảnh bìa (R2 Media)</label>
        <MediaPickerInput
          value={draft.cover}
          onChange={(cover) => onUpdate({ cover })}
          folder="general"
          placeholder="/api/media/... hoặc URL ảnh"
        />
      </div>

      <div>
        <label htmlFor="art-excerpt" className={adminLabelClass}>
          Mô tả ngắn (Meta Description / Excerpt)
        </label>
        <textarea
          id="art-excerpt"
          rows={2}
          value={draft.excerpt}
          onChange={(event) => onUpdate({ excerpt: event.target.value })}
          className={adminInputClass}
        />
      </div>
    </section>
  );
}
