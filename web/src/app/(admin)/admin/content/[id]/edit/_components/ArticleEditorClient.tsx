"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  deleteDraftArticleAction,
  saveArticleAction,
} from "@/features/insights/actions";
import { ArticleContentRenderer } from "@/features/insights/components/ArticleContentRenderer";
import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import type {
  AdminArticle,
  ArticlePublicationAction,
  ContentSource,
} from "@/features/insights/schemas";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";

const CATEGORIES = [
  "Thị trường",
  "Đầu tư",
  "Quy hoạch",
  "Pháp lý",
  "Phong thủy",
  "Phong cách sống",
];

const BLOCK_SNIPPETS: Array<{ label: string; snippet: string }> = [
  {
    label: "+ Nhận định chuyên gia",
    snippet: `\n<ExpertInsight name="Thế Nam Advisory Expert">\n  Nội dung nhận định cốt lõi dành cho nhà đầu tư...\n</ExpertInsight>\n`,
  },
  {
    label: "+ Thẻ thông số nổi bật",
    snippet: `\n<ProjectHighlight items='[{"label":"Chỉ tiêu 1","value":"Giá trị 1"},{"label":"Chỉ tiêu 2","value":"Giá trị 2"}]' />\n`,
  },
  {
    label: "+ CTA Liên hệ",
    snippet: `\n<ContactCta title="Nhận phân tích chi tiết" description="Đăng ký trao đổi riêng với cố vấn đầu tư Thế Nam Advisory." />\n`,
  },
];

export function ArticleEditorClient({
  initialArticle,
  canPublish,
}: {
  initialArticle: AdminArticle;
  canPublish: boolean;
}) {
  const router = useRouter();
  const [article, setArticle] = useState(initialArticle);
  const [title, setTitle] = useState(initialArticle.title);
  const [slug, setSlug] = useState(initialArticle.slug);
  const [category, setCategory] = useState(initialArticle.category);
  const [readTime, setReadTime] = useState(initialArticle.readTime);
  const [cover, setCover] = useState(initialArticle.cover);
  const [excerpt, setExcerpt] = useState(initialArticle.excerpt);
  const [summary, setSummary] = useState(initialArticle.summary);
  const [methodology, setMethodology] = useState(initialArticle.methodology);
  const [content, setContent] = useState(initialArticle.content);
  const [author, setAuthor] = useState(initialArticle.author ?? "");
  const [authorUrl, setAuthorUrl] = useState(initialArticle.authorUrl ?? "");
  const [reviewer, setReviewer] = useState(initialArticle.reviewer ?? "");
  const [reviewerUrl, setReviewerUrl] = useState(
    initialArticle.reviewerUrl ?? "",
  );
  const [sources, setSources] = useState<ContentSource[]>(
    initialArticle.sources ?? [],
  );
  const [indexable, setIndexable] = useState(initialArticle.indexable);
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [isPending, startTransition] = useTransition();

  const gateIssues = useMemo(
    () =>
      getPostIndexabilityIssues({
        title: title.trim() || "Bài viết",
        date: article.date,
        updated: new Date().toISOString().slice(0, 10),
        category,
        author: author.trim() || undefined,
        authorUrl: authorUrl.trim() || undefined,
        reviewer: reviewer.trim() || undefined,
        reviewerUrl: reviewerUrl.trim() || undefined,
        readTime: readTime.trim() || "5 phút đọc",
        excerpt: excerpt.trim(),
        summary: summary.trim(),
        methodology: methodology.trim(),
        sources,
        indexable,
        cover: cover.trim() || "/window.svg",
      }),
    [
      title,
      article.date,
      category,
      author,
      authorUrl,
      reviewer,
      reviewerUrl,
      readTime,
      excerpt,
      summary,
      methodology,
      sources,
      indexable,
      cover,
    ],
  );

  const runSave = (requestedAction: ArticlePublicationAction) => {
    if (isPending) return;
    startTransition(async () => {
      const result = await saveArticleAction(article.id, {
        title,
        slug,
        category,
        readTime,
        cover,
        excerpt,
        summary,
        methodology,
        content,
        author: author.trim() || null,
        authorUrl: authorUrl.trim() || null,
        reviewer: reviewer.trim() || null,
        reviewerUrl: reviewerUrl.trim() || null,
        sources,
        indexable,
        requestedAction,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setArticle(result.article);
      toast.success(
        requestedAction === "PUBLISH"
          ? "Đã xuất bản bài viết."
          : requestedAction === "ARCHIVE"
            ? "Đã lưu trữ bài viết."
            : requestedAction === "RESTORE_DRAFT"
              ? "Đã chuyển bài viết về bản nháp."
              : "Đã lưu thay đổi bài viết.",
      );
      router.refresh();
    });
  };

  const handleDeleteDraft = () => {
    if (isPending || article.status !== "DRAFT") return;
    startTransition(async () => {
      const result = await deleteDraftArticleAction(article.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Đã xóa bài viết bản nháp.");
      router.push("/admin/content");
    });
  };

  const addSource = () => {
    setSources((prev) => [
      ...prev,
      {
        title: "",
        url: "https://",
        publisher: "",
        accessedAt: new Date().toISOString().slice(0, 10),
      },
    ]);
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20";
  const labelClass =
    "block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Danh sách bài viết
          </Link>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {article.status}
          </span>
          {article.status === "PUBLISHED" && (
            <Link
              href={`/expert-insights/${article.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1F3A32] hover:underline"
            >
              <Eye size={14} aria-hidden="true" />
              Xem bài công khai
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => runSave("NONE")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            {isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} aria-hidden="true" />
            )}
            Lưu thay đổi
          </button>

          {canPublish && article.status !== "PUBLISHED" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => runSave("PUBLISH")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Send size={14} aria-hidden="true" />
              Xuất bản
            </button>
          )}

          {canPublish && article.status === "PUBLISHED" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => runSave("ARCHIVE")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <Archive size={14} aria-hidden="true" />
              Lưu trữ
            </button>
          )}

          {canPublish && article.status === "ARCHIVED" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => runSave("RESTORE_DRAFT")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Khôi phục nháp
            </button>
          )}

          {canPublish && article.status === "DRAFT" && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleDeleteDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              <Trash2 size={14} aria-hidden="true" />
              Xóa nháp
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-800">
              Thông tin bài viết &amp; SEO
            </h2>

            <div>
              <label htmlFor="art-title" className={labelClass}>
                Tiêu đề
              </label>
              <input
                id="art-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="art-slug" className={labelClass}>
                  Slug URL
                </label>
                <input
                  id="art-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>
              <div>
                <label htmlFor="art-cat" className={labelClass}>
                  Danh mục
                </label>
                <select
                  id="art-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="art-read" className={labelClass}>
                  Thời gian đọc
                </label>
                <input
                  id="art-read"
                  value={readTime}
                  onChange={(e) => setReadTime(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex items-end pb-1.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={indexable}
                    onChange={(e) => setIndexable(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1F3A32] accent-[#1F3A32]"
                  />
                  Cho phép Google Index
                </label>
              </div>
            </div>

            <div>
              <label className={labelClass}>Ảnh bìa (R2 Media)</label>
              <MediaPickerInput
                value={cover}
                onChange={setCover}
                folder="general"
                placeholder="/api/media/... hoặc URL ảnh"
              />
            </div>

            <div>
              <label htmlFor="art-excerpt" className={labelClass}>
                Mô tả ngắn (Meta Description / Excerpt)
              </label>
              <textarea
                id="art-excerpt"
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className={inputClass}
              />
            </div>
          </section>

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
                <label htmlFor="art-author" className={labelClass}>
                  Tác giả
                </label>
                <input
                  id="art-author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="art-author-url" className={labelClass}>
                  Link tác giả
                </label>
                <input
                  id="art-author-url"
                  value={authorUrl}
                  onChange={(e) => setAuthorUrl(e.target.value)}
                  placeholder="/about"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="art-reviewer" className={labelClass}>
                  Reviewer
                </label>
                <input
                  id="art-reviewer"
                  value={reviewer}
                  onChange={(e) => setReviewer(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="art-reviewer-url" className={labelClass}>
                  Link Reviewer
                </label>
                <input
                  id="art-reviewer-url"
                  value={reviewerUrl}
                  onChange={(e) => setReviewerUrl(e.target.value)}
                  placeholder="/about"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="art-summary" className={labelClass}>
                Tóm tắt kết luận (&ge; 40 ký tự)
              </label>
              <textarea
                id="art-summary"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="art-method" className={labelClass}>
                Phương pháp &amp; Giả định (&ge; 20 ký tự)
              </label>
              <textarea
                id="art-method"
                rows={2}
                value={methodology}
                onChange={(e) => setMethodology(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={labelClass}>Nguồn tham chiếu</span>
                <button
                  type="button"
                  onClick={addSource}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:underline cursor-pointer"
                >
                  <Plus size={13} />
                  Thêm nguồn
                </button>
              </div>
              {sources.map((src, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200 p-2.5 space-y-2 bg-slate-50/50"
                >
                  <input
                    value={src.title}
                    onChange={(e) =>
                      setSources((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Tên nguồn / Văn bản"
                    className={inputClass}
                  />
                  <div className="flex gap-2">
                    <input
                      value={src.url}
                      onChange={(e) =>
                        setSources((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, url: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="https://..."
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSources((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-lg border border-red-200 px-2.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("edit")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeTab === "edit"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Soạn thảo Markdown
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("preview")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeTab === "preview"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Xem trước giao diện
                </button>
              </div>

              {activeTab === "edit" && (
                <div className="flex flex-wrap gap-1.5">
                  {BLOCK_SNIPPETS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setContent((prev) => prev + item.snippet)}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeTab === "edit" ? (
              <textarea
                aria-label="Nội dung bài viết Markdown"
                rows={28}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full p-5 font-mono text-xs leading-6 text-slate-800 focus:outline-none"
              />
            ) : (
              <div className="p-6 md:p-8 max-h-[760px] overflow-y-auto bg-white">
                <ArticleContentRenderer source={content} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
