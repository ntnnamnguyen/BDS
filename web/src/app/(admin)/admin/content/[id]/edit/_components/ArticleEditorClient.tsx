"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  Eye,
  ImagePlus,
  Loader2,
  PieChart,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmRevertToDraftDialog } from "@/components/admin/ConfirmRevertToDraftDialog";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  deleteDraftArticleAction,
  saveArticleAction,
} from "@/features/insights/actions";
import { ArticleContentRenderer } from "@/features/insights/components/ArticleContentRenderer";
import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import type {
  AdminArticle,
  ArticlePublicationAction,
} from "@/features/insights/schemas";

import { MediaScopeProvider } from "@/features/media/components/MediaScopeContext";
import { ArticleEditorialSection } from "./ArticleEditorialSection";
import {
  ArticleMetadataSection,
  type ArticleDraft,
} from "./ArticleMetadataSection";
import { InsertImageDialog } from "./InsertImageDialog";
import { InsertPieChartDialog } from "./InsertPieChartDialog";

const BLOCK_SNIPPETS: Array<{ label: string; snippet: string }> = [
  {
    label: "+ Biểu đồ cột",
    snippet: `\n<ChartEngine type="bar" title="So sánh đơn giá tham chiếu theo khu vực" xKey="name" yKey="value" unit="triệu/m²" data='[{"name":"Starlake","value":155},{"name":"Ciputra","value":128},{"name":"Quảng An","value":142}]' />\n`,
  },
  {
    label: "+ Nhận định chuyên gia",
    snippet: `\n<ExpertInsight name="Hồ Sơ Chung Cư">\n  Nội dung nhận định cốt lõi dành cho nhà đầu tư...\n</ExpertInsight>\n`,
  },
  {
    label: "+ Thẻ thông số nổi bật",
    snippet: `\n<ProjectHighlight items='[{"label":"Chỉ tiêu 1","value":"Giá trị 1"},{"label":"Chỉ tiêu 2","value":"Giá trị 2"}]' />\n`,
  },
  {
    label: "+ CTA Liên hệ",
    snippet: `\n<ContactCta title="Nhận phân tích chi tiết" description="Đăng ký trao đổi riêng với đội ngũ phân tích Hồ Sơ Chung Cư." />\n`,
  },
];

const SAVE_ACTION_TOAST: Record<ArticlePublicationAction, string> = {
  PUBLISH: "Đã xuất bản bài viết.",
  ARCHIVE: "Đã lưu trữ bài viết.",
  RESTORE_DRAFT: "Đã chuyển bài viết về bản nháp.",
  NONE: "Đã lưu thay đổi bài viết.",
};

function escapeAttrValue(value: string): string {
  return value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeJsonAttr(value: unknown): string {
  return JSON.stringify(value).replace(/'/g, "&#39;");
}

function toInitialDraft(article: AdminArticle): ArticleDraft {
  return {
    title: article.title,
    slug: article.slug,
    category: article.category,
    readTime: article.readTime,
    cover: article.cover,
    excerpt: article.excerpt,
    summary: article.summary,
    methodology: article.methodology,
    content: article.content,
    author: article.author ?? "",
    authorUrl: article.authorUrl ?? "",
    reviewer: article.reviewer ?? "",
    reviewerUrl: article.reviewerUrl ?? "",
    sources: article.sources ?? [],
    indexable: article.indexable,
  };
}

export function ArticleEditorClient({
  initialArticle,
  canPublish,
}: {
  initialArticle: AdminArticle;
  canPublish: boolean;
}) {
  const { isPending, runAction, router } = useAdminAction();
  const [article, setArticle] = useState(initialArticle);
  const [draft, setDraft] = useState<ArticleDraft>(() =>
    toInitialDraft(initialArticle),
  );
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [isPieDialogOpen, setIsPieDialogOpen] = useState(false);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [isRevertDraftDialogOpen, setIsRevertDraftDialogOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const selectionRef = useRef<{ start: number; end: number } | null>(null);

  const updateDraft = (patch: Partial<ArticleDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const captureSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    selectionRef.current = {
      start: el.selectionStart ?? draft.content.length,
      end: el.selectionEnd ?? draft.content.length,
    };
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    const start =
      selectionRef.current?.start ?? el?.selectionStart ?? draft.content.length;
    const end =
      selectionRef.current?.end ?? el?.selectionEnd ?? draft.content.length;

    updateDraft({
      content:
        draft.content.slice(0, start) + snippet + draft.content.slice(end),
    });
    selectionRef.current = null;

    requestAnimationFrame(() => {
      const target = textareaRef.current;
      if (!target) return;
      target.focus();
      const caret = start + snippet.length;
      target.setSelectionRange(caret, caret);
    });
  };

  const gateIssues = useMemo(
    () =>
      getPostIndexabilityIssues({
        title: draft.title.trim() || "Bài viết",
        date: article.date,
        updated: new Date().toISOString().slice(0, 10),
        category: draft.category,
        author: draft.author.trim() || undefined,
        authorUrl: draft.authorUrl.trim() || undefined,
        reviewer: draft.reviewer.trim() || undefined,
        reviewerUrl: draft.reviewerUrl.trim() || undefined,
        readTime: draft.readTime.trim() || "5 phút đọc",
        excerpt: draft.excerpt.trim(),
        summary: draft.summary.trim(),
        methodology: draft.methodology.trim(),
        sources: draft.sources,
        indexable: draft.indexable,
        cover: draft.cover.trim() || "/images/project-fallback.svg",
      }),
    [article.date, draft],
  );

  const runSave = (requestedAction: ArticlePublicationAction) => {
    runAction(
      () =>
        saveArticleAction(article.id, {
          title: draft.title,
          slug: draft.slug,
          category: draft.category,
          readTime: draft.readTime,
          cover: draft.cover,
          excerpt: draft.excerpt,
          summary: draft.summary,
          methodology: draft.methodology,
          content: draft.content,
          author: draft.author.trim() || null,
          authorUrl: draft.authorUrl.trim() || null,
          reviewer: draft.reviewer.trim() || null,
          reviewerUrl: draft.reviewerUrl.trim() || null,
          sources: draft.sources,
          indexable: draft.indexable,
          requestedAction,
        }),
      {
        successMessage: SAVE_ACTION_TOAST[requestedAction],
        onSuccess: (result) => {
          setArticle(result.article);
          setIsRevertDraftDialogOpen(false);
        },
        onError: () => setIsRevertDraftDialogOpen(false),
      },
    );
  };

  const handleDeleteDraft = () => {
    if (article.status !== "DRAFT") return;
    runAction(() => deleteDraftArticleAction(article.id), {
      successMessage: "Đã xóa bài viết bản nháp.",
      refresh: false,
      onSuccess: () => router.push("/admin/content"),
    });
  };

  const mediaScope = useMemo(
    () => ({
      entityType: "ARTICLE" as const,
      entityId: article.id,
      label: draft.title || article.title,
    }),
    [article.id, article.title, draft.title],
  );

  return (
    <MediaScopeProvider value={mediaScope}>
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
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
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
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setIsRevertDraftDialogOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw size={14} aria-hidden="true" />
                Chuyển về nháp
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => runSave("ARCHIVE")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                <Archive size={14} aria-hidden="true" />
                Lưu trữ
              </button>
            </>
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
          <ArticleMetadataSection draft={draft} onUpdate={updateDraft} />
          <ArticleEditorialSection
            draft={draft}
            gateIssues={gateIssues}
            onUpdate={updateDraft}
          />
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onMouseDown={captureSelection}
                    onClick={() => setIsPieDialogOpen(true)}
                    className="inline-flex items-center gap-1 rounded border border-[#C5D8CF] bg-[#EDF3F0] px-2.5 py-1 text-[11px] font-semibold text-[#1F3A32] hover:bg-[#DCEAE3] cursor-pointer"
                  >
                    <PieChart size={12} aria-hidden="true" />
                    <span>+ Biểu đồ tròn</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={captureSelection}
                    onClick={() => setIsImageDialogOpen(true)}
                    className="inline-flex items-center gap-1 rounded border border-[#C5D8CF] bg-[#EDF3F0] px-2.5 py-1 text-[11px] font-semibold text-[#1F3A32] hover:bg-[#DCEAE3] cursor-pointer"
                  >
                    <ImagePlus size={12} aria-hidden="true" />
                    <span>+ Thêm ảnh</span>
                  </button>
                  {BLOCK_SNIPPETS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onMouseDown={captureSelection}
                      onClick={() => insertAtCursor(item.snippet)}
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
                ref={textareaRef}
                aria-label="Nội dung bài viết Markdown"
                rows={28}
                value={draft.content}
                onChange={(event) => updateDraft({ content: event.target.value })}
                onSelect={captureSelection}
                onKeyUp={captureSelection}
                className="w-full p-5 font-mono text-xs leading-6 text-slate-800 focus:outline-none"
              />
            ) : (
              <div className="p-6 md:p-8 max-h-[760px] overflow-y-auto bg-white">
                <ArticleContentRenderer source={draft.content} />
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmRevertToDraftDialog
        open={isRevertDraftDialogOpen}
        entityLabel="bài viết"
        entityTitle={draft.title || article.title}
        publicPath={`/expert-insights/${article.slug}`}
        isPending={isPending}
        onOpenChange={setIsRevertDraftDialogOpen}
        onConfirm={() => runSave("RESTORE_DRAFT")}
      />

      <InsertPieChartDialog
        open={isPieDialogOpen}
        onOpenChange={setIsPieDialogOpen}
        onConfirm={({ title, unit, slices }) => {
          const snippet = `\n<ChartEngine type="pie" title="${escapeAttrValue(title)}" xKey="name" yKey="value" unit="${escapeAttrValue(unit)}" data='${escapeJsonAttr(slices)}' />\n`;
          setIsPieDialogOpen(false);
          insertAtCursor(snippet);
          toast.success("Đã chèn biểu đồ tròn vào nội dung bài viết.");
        }}
      />

      <InsertImageDialog
        open={isImageDialogOpen}
        onOpenChange={setIsImageDialogOpen}
        onConfirm={({ src, alt, caption }) => {
          const captionAttr = caption
            ? ` caption="${escapeAttrValue(caption)}"`
            : "";
          const snippet = `\n<SafeImage src="${escapeAttrValue(src)}" alt="${escapeAttrValue(alt)}"${captionAttr} />\n`;
          setIsImageDialogOpen(false);
          insertAtCursor(snippet);
          toast.success("Đã chèn hình ảnh vào nội dung bài viết.");
        }}
      />
      </div>
    </MediaScopeProvider>
  );
}
