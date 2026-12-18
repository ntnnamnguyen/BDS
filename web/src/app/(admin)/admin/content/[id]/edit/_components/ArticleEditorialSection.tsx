"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Plus } from "lucide-react";

import {
  adminInputClass,
  adminLabelClass,
} from "@/components/admin/form-styles";
import type { ContentSource } from "@/features/insights/schemas";

import type { ArticleDraft } from "./ArticleMetadataSection";

interface ArticleEditorialSectionProps {
  draft: ArticleDraft;
  gateIssues: string[];
  onUpdate: (patch: Partial<ArticleDraft>) => void;
}

export function ArticleEditorialSection({
  draft,
  gateIssues,
  onUpdate,
}: ArticleEditorialSectionProps) {
  const updateSource = (index: number, patch: Partial<ContentSource>) => {
    onUpdate({
      sources: draft.sources.map((source, sourceIndex) =>
        sourceIndex === index ? { ...source, ...patch } : source,
      ),
    });
  };

  const addSource = () => {
    onUpdate({
      sources: [
        ...draft.sources,
        {
          title: "",
          url: "https://",
          publisher: "",
          accessedAt: new Date().toISOString().slice(0, 10),
        },
      ],
    });
  };

  const removeSource = (index: number) => {
    onUpdate({
      sources: draft.sources.filter((_, sourceIndex) => sourceIndex !== index),
    });
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-800">
          Editorial Gate (E-E-A-T)
        </h2>
        {gateIssues.length === 0 ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={14} aria-hidden="true" />
            Đạt chuẩn Index
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
            <AlertCircle size={14} aria-hidden="true" />
            Còn {gateIssues.length} thiếu sót
          </span>
        )}
      </div>

      {gateIssues.length > 0 && (
        <ul className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 list-disc pl-6 space-y-1">
          {gateIssues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="art-author" className={adminLabelClass}>
            Tác giả
          </label>
          <input
            id="art-author"
            value={draft.author}
            onChange={(event) => onUpdate({ author: event.target.value })}
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="art-author-url" className={adminLabelClass}>
            Link tác giả
          </label>
          <input
            id="art-author-url"
            value={draft.authorUrl}
            onChange={(event) => onUpdate({ authorUrl: event.target.value })}
            placeholder="/about"
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="art-reviewer" className={adminLabelClass}>
            Reviewer
          </label>
          <input
            id="art-reviewer"
            value={draft.reviewer}
            onChange={(event) => onUpdate({ reviewer: event.target.value })}
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="art-reviewer-url" className={adminLabelClass}>
            Link Reviewer
          </label>
          <input
            id="art-reviewer-url"
            value={draft.reviewerUrl}
            onChange={(event) => onUpdate({ reviewerUrl: event.target.value })}
            placeholder="/about"
            className={adminInputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="art-summary" className={adminLabelClass}>
          Tóm tắt kết luận (&ge; 40 ký tự)
        </label>
        <textarea
          id="art-summary"
          rows={2}
          value={draft.summary}
          onChange={(event) => onUpdate({ summary: event.target.value })}
          className={adminInputClass}
        />
      </div>

      <div>
        <label htmlFor="art-method" className={adminLabelClass}>
          Phương pháp &amp; Giả định (&ge; 20 ký tự)
        </label>
        <textarea
          id="art-method"
          rows={2}
          value={draft.methodology}
          onChange={(event) => onUpdate({ methodology: event.target.value })}
          className={adminInputClass}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={adminLabelClass}>Nguồn tham chiếu</span>
          <button
            type="button"
            onClick={addSource}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:underline cursor-pointer"
          >
            <Plus size={13} aria-hidden="true" />
            Thêm nguồn
          </button>
        </div>
        {draft.sources.map((source, index) => (
          <div
            key={index}
            className="rounded-lg border border-slate-200 p-2.5 space-y-2 bg-slate-50/50"
          >
            <input
              value={source.title}
              onChange={(event) => updateSource(index, { title: event.target.value })}
              placeholder="Tên nguồn / Văn bản"
              className={adminInputClass}
            />
            <div className="flex gap-2">
              <input
                value={source.url}
                onChange={(event) => updateSource(index, { url: event.target.value })}
                placeholder="https://..."
                className={adminInputClass}
              />
              <button
                type="button"
                onClick={() => removeSource(index)}
                className="rounded-lg border border-red-200 px-2.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
