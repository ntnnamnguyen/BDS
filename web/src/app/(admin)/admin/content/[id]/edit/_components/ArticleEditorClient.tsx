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
  ImagePlus,
  Loader2,
  PieChart,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

interface PieSliceDraft {
  id: string;
  label: string;
  value: string;
}

const DEFAULT_PIE_SLICES: PieSliceDraft[] = [
  { id: "slice-1", label: "Vốn tự có (Equity)", value: "50" },
  { id: "slice-2", label: "Vốn vay ngân hàng", value: "35" },
  { id: "slice-3", label: "Chi phí dự phòng & vận hành", value: "15" },
];

const BLOCK_SNIPPETS: Array<{ label: string; snippet: string }> = [
  {
    label: "+ Biểu đồ cột",
    snippet: `\n<ChartEngine type="bar" title="So sánh đơn giá tham chiếu theo khu vực" xKey="name" yKey="value" unit="triệu/m²" data='[{"name":"Starlake","value":155},{"name":"Ciputra","value":128},{"name":"Quảng An","value":142}]' />\n`,
  },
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

function escapeAttrValue(value: string): string {
  return value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeJsonAttr(value: unknown): string {
  return JSON.stringify(value).replace(/'/g, "&#39;");
}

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

  const [isPieDialogOpen, setIsPieDialogOpen] = useState(false);
  const [pieTitle, setPieTitle] = useState("Cơ cấu nguồn vốn & chi phí kịch bản");
  const [pieUnit, setPieUnit] = useState("%");
  const [pieSlices, setPieSlices] = useState<PieSliceDraft[]>(DEFAULT_PIE_SLICES);

  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageCaption, setImageCaption] = useState("");

  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const selectionRef = React.useRef<{ start: number; end: number } | null>(null);

  const captureSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    selectionRef.current = {
      start: el.selectionStart ?? content.length,
      end: el.selectionEnd ?? content.length,
    };
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    const start = selectionRef.current?.start ?? el?.selectionStart ?? content.length;
    const end = selectionRef.current?.end ?? el?.selectionEnd ?? content.length;

    const nextContent =
      content.slice(0, start) + snippet + content.slice(end);
    setContent(nextContent);
    selectionRef.current = null;

    requestAnimationFrame(() => {
      const target = textareaRef.current;
      if (!target) return;
      target.focus();
      const caret = start + snippet.length;
      target.setSelectionRange(caret, caret);
    });
  };

  const handleConfirmPieChart = (e: React.FormEvent) => {
    e.preventDefault();
    const rows = pieSlices
      .map((item) => ({
        name: item.label.trim(),
        value: Number(item.value),
      }))
      .filter((item) => item.name.length > 0 && Number.isFinite(item.value) && item.value > 0);

    if (rows.length === 0) {
      toast.error("Vui lòng nhập ít nhất 1 lát cắt hợp lệ (tên và giá trị lớn hơn 0).");
      return;
    }

    const snippet = `\n<ChartEngine type="pie" title="${escapeAttrValue(pieTitle.trim() || "Biểu đồ tỷ trọng")}" xKey="name" yKey="value" unit="${escapeAttrValue(pieUnit.trim())}" data='${escapeJsonAttr(rows)}' />\n`;
    setIsPieDialogOpen(false);
    insertAtCursor(snippet);
    toast.success("Đã chèn biểu đồ tròn vào nội dung bài viết.");
  };

  const handleConfirmInsertImage = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSrc = imageSrc.trim();
    if (!cleanSrc) {
      toast.error("Vui lòng chọn ảnh từ thư viện hoặc nhập đường dẫn ảnh hợp lệ.");
      return;
    }

    const altText = imageAlt.trim() || imageCaption.trim() || "Hình minh họa bài viết";
    const captionAttr = imageCaption.trim()
      ? ` caption="${escapeAttrValue(imageCaption.trim())}"`
      : "";
    const snippet = `\n<SafeImage src="${escapeAttrValue(cleanSrc)}" alt="${escapeAttrValue(altText)}"${captionAttr} />\n`;

    setIsImageDialogOpen(false);
    setImageSrc("");
    setImageAlt("");
    setImageCaption("");
    insertAtCursor(snippet);
    toast.success("Đã chèn hình ảnh vào nội dung bài viết.");
  };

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
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onSelect={captureSelection}
                onKeyUp={captureSelection}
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

      {/* Dialog điền nhanh Biểu đồ tròn (ChartEngine type="pie") */}
      <Dialog open={isPieDialogOpen} onOpenChange={setIsPieDialogOpen}>
        <DialogContent className="sm:max-w-lg bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">
              Chèn biểu đồ tròn (Pie Chart)
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Nhập tiêu đề và các lát cắt dữ liệu; hệ thống sẽ chèn đúng thẻ
              biểu đồ tròn vào vị trí con trỏ trong bài viết.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmPieChart} className="space-y-4 mt-2">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="pie-chart-title" className={labelClass}>
                  Tiêu đề biểu đồ
                </label>
                <input
                  id="pie-chart-title"
                  value={pieTitle}
                  onChange={(e) => setPieTitle(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="pie-chart-unit" className={labelClass}>
                  Đơn vị
                </label>
                <input
                  id="pie-chart-unit"
                  value={pieUnit}
                  onChange={(e) => setPieUnit(e.target.value)}
                  placeholder="%, tỷ VNĐ..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={labelClass}>Các lát cắt dữ liệu</span>
                <button
                  type="button"
                  onClick={() =>
                    setPieSlices((prev) => [
                      ...prev,
                      {
                        id: `slice-${Date.now()}-${prev.length + 1}`,
                        label: "",
                        value: "",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:underline cursor-pointer"
                >
                  <Plus size={13} aria-hidden="true" />
                  Thêm lát cắt
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {pieSlices.map((slice, idx) => (
                  <div key={slice.id} className="flex items-center gap-2">
                    <input
                      aria-label={`Tên lát cắt ${idx + 1}`}
                      value={slice.label}
                      onChange={(e) =>
                        setPieSlices((prev) =>
                          prev.map((item) =>
                            item.id === slice.id
                              ? { ...item, label: e.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Tên mục (VD: Vốn tự có)"
                      className={inputClass}
                    />
                    <input
                      aria-label={`Giá trị lát cắt ${idx + 1}`}
                      type="number"
                      step="any"
                      min="0.01"
                      value={slice.value}
                      onChange={(e) =>
                        setPieSlices((prev) =>
                          prev.map((item) =>
                            item.id === slice.id
                              ? { ...item, value: e.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Giá trị"
                      className={`${inputClass} w-28 shrink-0 tabular-nums`}
                    />
                    {pieSlices.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Xóa lát cắt ${idx + 1}`}
                        onClick={() =>
                          setPieSlices((prev) =>
                            prev.filter((item) => item.id !== slice.id),
                          )
                        }
                        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <button
                type="button"
                onClick={() => setIsPieDialogOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1F3A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
              >
                Chèn biểu đồ tròn
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog chèn ảnh từ R2 Media hoặc URL */}
      <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
        <DialogContent className="sm:max-w-lg bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">
              Chèn hình ảnh vào bài viết
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Chọn ảnh từ thư viện R2 hoặc dán URL ảnh, kèm mô tả và chú thích
              hiển thị dưới ảnh.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmInsertImage} className="space-y-4 mt-2">
            <div>
              <label className={labelClass}>Ảnh minh họa (R2 Media / URL)</label>
              <MediaPickerInput
                value={imageSrc}
                onChange={setImageSrc}
                folder="general"
                placeholder="/api/media/... hoặc https://..."
              />
            </div>

            <div>
              <label htmlFor="article-img-alt" className={labelClass}>
                Mô tả ảnh (Alt text)
              </label>
              <input
                id="article-img-alt"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="VD: Hiện trường trục đường Võ Chí Công — Tây Hồ"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="article-img-caption" className={labelClass}>
                Chú thích dưới ảnh (tùy chọn)
              </label>
              <input
                id="article-img-caption"
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="VD: Ảnh khảo sát thực địa tháng 12/2026"
                className={inputClass}
              />
            </div>

            <DialogFooter className="pt-2">
              <button
                type="button"
                onClick={() => setIsImageDialogOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1F3A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
              >
                Chèn ảnh
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
