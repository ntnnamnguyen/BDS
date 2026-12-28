"use client";

import { useState } from "react";
import { FileText, Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { updateMediaMetadataAction } from "@/features/media/actions";
import {
  MEDIA_AI_STATUS_LABELS,
  MEDIA_AI_STATUSES,
  MEDIA_ASSET_KIND_LABELS,
  MEDIA_ASSET_KINDS,
  MEDIA_ENTITY_TYPE_LABELS,
  MEDIA_ENTITY_TYPES,
  type MediaAiStatus,
  type MediaAssetKind,
  type MediaEntityType,
  type MediaItem,
  type MediaScopeInput,
} from "@/features/media/schemas";
import { isPdfMediaUrl } from "@/features/media/utils";

export interface MediaProjectOption {
  id: string;
  name: string;
}

export interface MediaArticleOption {
  id: string;
  title: string;
}

export interface MediaAreaOption {
  key: string;
  label: string;
}

interface MediaMetadataDialogProps {
  item: MediaItem | null;
  projectOptions: readonly MediaProjectOption[];
  articleOptions: readonly MediaArticleOption[];
  areaOptions: readonly MediaAreaOption[];
  onClose: () => void;
  onSaved: (updated: MediaItem) => void;
}

function resolveScopeLabel(
  scope: MediaScopeInput,
  projectOptions: readonly MediaProjectOption[],
  articleOptions: readonly MediaArticleOption[],
  areaOptions: readonly MediaAreaOption[],
): string {
  if (scope.entityType === "PROJECT") {
    return (
      projectOptions.find((p) => p.id === scope.entityId)?.name ??
      scope.entityId
    );
  }
  if (scope.entityType === "ARTICLE") {
    return (
      articleOptions.find((a) => a.id === scope.entityId)?.title ??
      scope.entityId
    );
  }
  return (
    areaOptions.find((a) => a.key === scope.entityId)?.label ?? scope.entityId
  );
}

function MediaMetadataForm({
  item,
  projectOptions,
  articleOptions,
  areaOptions,
  onClose,
  onSaved,
}: {
  item: MediaItem;
  projectOptions: readonly MediaProjectOption[];
  articleOptions: readonly MediaArticleOption[];
  areaOptions: readonly MediaAreaOption[];
  onClose: () => void;
  onSaved: (updated: MediaItem) => void;
}) {
  const [assetKind, setAssetKind] = useState<MediaAssetKind>(item.assetKind);
  const [aiStatus, setAiStatus] = useState<MediaAiStatus>(item.aiStatus);
  const [title, setTitle] = useState(item.title ?? "");
  const [altText, setAltText] = useState(item.altText ?? "");
  const [caption, setCaption] = useState(item.caption ?? "");
  const [aiSummary, setAiSummary] = useState(item.aiSummary ?? "");
  const [aiTags, setAiTags] = useState<string[]>(item.aiTags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const [capturedAt, setCapturedAt] = useState(item.capturedAt ?? "");
  const [sourceCredit, setSourceCredit] = useState(item.sourceCredit ?? "");
  const [scopes, setScopes] = useState<MediaScopeInput[]>(() =>
    (item.scopes ?? []).map((s) => ({
      entityType: s.entityType,
      entityId: s.entityId,
    })),
  );
  const [newScopeType, setNewScopeType] = useState<MediaEntityType>("PROJECT");
  const [newScopeId, setNewScopeId] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const isPdf =
    item.mimeType === "application/pdf" || isPdfMediaUrl(item.url);

  const handleAddTag = () => {
    const clean = tagDraft.trim();
    if (!clean) return;
    if (aiTags.length >= 20) {
      toast.error("Tối đa 20 thẻ từ khóa cho mỗi tệp.");
      return;
    }
    if (!aiTags.includes(clean)) {
      setAiTags((prev) => [...prev, clean]);
    }
    setTagDraft("");
  };

  const handleAddScope = () => {
    const cleanId = newScopeId.trim();
    if (!cleanId) return;
    const exists = scopes.some(
      (s) => s.entityType === newScopeType && s.entityId === cleanId,
    );
    if (!exists) {
      setScopes((prev) => [
        ...prev,
        { entityType: newScopeType, entityId: cleanId },
      ]);
    }
    setNewScopeId("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      const result = await updateMediaMetadataAction(item.id, {
        assetKind,
        aiStatus,
        title: title.trim() || null,
        altText: altText.trim() || null,
        caption: caption.trim() || null,
        aiSummary: aiSummary.trim() || null,
        aiTags,
        capturedAt: capturedAt.trim() || null,
        sourceCredit: sourceCredit.trim() || null,
        replaceScopes: scopes,
      });

      if (result.success) {
        toast.success("Đã cập nhật metadata và phạm vi media.");
        onSaved(result.media);
        onClose();
        return;
      }
      toast.error(result.error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start gap-4 rounded-[4px] border border-slate-200 bg-slate-50 p-3">
        <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-[4px] border border-slate-200 bg-white flex items-center justify-center">
          {isPdf ? (
            <FileText size={28} className="text-red-500" aria-hidden="true" />
          ) : (
            <ResponsiveImage
              src={item.url}
              alt={altText || title || item.fileName || item.publicId}
              preset="thumb"
              fill
              sizes="112px"
              className="object-cover"
            />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-semibold text-slate-900 truncate">
            {item.fileName || item.publicId}
          </p>
          <p className="text-[11px] font-mono text-slate-500 truncate">
            {item.publicId}
          </p>
          <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 tabular-nums">
            {item.width && item.height ? (
              <span>
                {item.width}×{item.height}px
              </span>
            ) : null}
            {item.aspectRatio ? <span>Tỷ lệ {item.aspectRatio}:1</span> : null}
            {item.previewPublicId ? (
              <span className="text-emerald-700 font-medium">
                Có preview 768px
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="meta-asset-kind"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Loại tài sản (assetKind)
          </label>
          <select
            id="meta-asset-kind"
            value={assetKind}
            onChange={(e) => setAssetKind(e.target.value as MediaAssetKind)}
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          >
            {MEDIA_ASSET_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {MEDIA_ASSET_KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="meta-ai-status"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Trạng thái kiểm duyệt AI
          </label>
          <select
            id="meta-ai-status"
            value={aiStatus}
            onChange={(e) => setAiStatus(e.target.value as MediaAiStatus)}
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          >
            {MEDIA_AI_STATUSES.map((status) => (
              <option key={status} value={status}>
                {MEDIA_AI_STATUS_LABELS[status]} ({status})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="meta-title"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Tiêu đề tài sản
          </label>
          <input
            id="meta-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="VD: Mặt bằng tầng điển hình tháp A"
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="meta-alt"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Alt text (SEO & mô tả ảnh)
          </label>
          <input
            id="meta-alt"
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            maxLength={300}
            placeholder="VD: Mặt bằng bố trí 12 căn hộ tầng điển hình tháp A"
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="meta-caption"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Chú thích hiển thị (Caption)
          </label>
          <input
            id="meta-caption"
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={500}
            placeholder="VD: Nguồn hồ sơ CĐT cập nhật T12/2026"
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="meta-ai-summary"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Tóm tắt ngữ nghĩa AI (aiSummary)
          </label>
          <textarea
            id="meta-ai-summary"
            rows={2}
            value={aiSummary}
            onChange={(e) => setAiSummary(e.target.value)}
            maxLength={1000}
            placeholder="Mô tả ngắn nội dung ảnh để AI tái sử dụng chính xác..."
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2 space-y-1.5">
          <label
            htmlFor="meta-ai-tag-input"
            className="block text-xs font-semibold text-slate-700"
          >
            Thẻ từ khóa ({aiTags.length}/20)
          </label>
          <div className="flex items-center gap-2">
            <input
              id="meta-ai-tag-input"
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Nhập tag rồi nhấn Enter..."
              className="flex-1 rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="inline-flex items-center gap-1 rounded-[4px] border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Plus size={13} aria-hidden="true" />
              Thêm tag
            </button>
          </div>
          {aiTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {aiTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700"
                >
                  {tag}
                  <button
                    type="button"
                    aria-label={`Xóa tag ${tag}`}
                    onClick={() =>
                      setAiTags((prev) => prev.filter((item) => item !== tag))
                    }
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="meta-captured-at"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Ngày chụp / phát hành
          </label>
          <input
            id="meta-captured-at"
            type="text"
            value={capturedAt}
            onChange={(e) => setCapturedAt(e.target.value)}
            maxLength={40}
            placeholder="VD: 2026-12 hoặc Q4/2026"
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="meta-source-credit"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Nguồn ảnh / Bản quyền
          </label>
          <input
            id="meta-source-credit"
            type="text"
            value={sourceCredit}
            onChange={(e) => setSourceCredit(e.target.value)}
            maxLength={200}
            placeholder="VD: Khảo sát thực tế / CĐT cung cấp"
            className="w-full rounded-[4px] border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#1F3A32] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2 rounded-[4px] border border-slate-200 bg-slate-50/70 p-3">
        <p className="text-xs font-semibold text-slate-800">
          Phạm vi gán tổ chức (SCOPE)
        </p>

        {scopes.length === 0 ? (
          <p className="text-[11px] text-slate-500 italic">
            Chưa gán phạm vi (đang ở Inbox / Kho chung).
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {scopes.map((scope) => (
              <span
                key={`${scope.entityType}:${scope.entityId}`}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#C5D8CF] bg-[#EDF3F0] px-2 py-0.5 text-[11px] font-medium text-[#1F3A32]"
              >
                <span>
                  {MEDIA_ENTITY_TYPE_LABELS[scope.entityType]}:{" "}
                  {resolveScopeLabel(
                    scope,
                    projectOptions,
                    articleOptions,
                    areaOptions,
                  )}
                </span>
                <button
                  type="button"
                  aria-label={`Gỡ phạm vi ${scope.entityId}`}
                  onClick={() =>
                    setScopes((prev) =>
                      prev.filter(
                        (entry) =>
                          !(
                            entry.entityType === scope.entityType &&
                            entry.entityId === scope.entityId
                          ),
                      ),
                    )
                  }
                  className="text-[#1F3A32]/70 hover:text-red-600 cursor-pointer"
                >
                  <X size={11} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <select
            aria-label="Loại phạm vi cần thêm"
            value={newScopeType}
            onChange={(e) => {
              setNewScopeType(e.target.value as MediaEntityType);
              setNewScopeId("");
            }}
            className="rounded-[4px] border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            {MEDIA_ENTITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {MEDIA_ENTITY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>

          <select
            aria-label="Đối tượng phạm vi cần thêm"
            value={newScopeId}
            onChange={(e) => setNewScopeId(e.target.value)}
            className="flex-1 min-w-[180px] rounded-[4px] border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            <option value="">-- Chọn đối tượng --</option>
            {newScopeType === "PROJECT" &&
              projectOptions.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            {newScopeType === "ARTICLE" &&
              articleOptions.map((article) => (
                <option key={article.id} value={article.id}>
                  {article.title}
                </option>
              ))}
            {newScopeType === "AREA" &&
              areaOptions.map((area) => (
                <option key={area.key} value={area.key}>
                  {area.label}
                </option>
              ))}
          </select>

          <button
            type="button"
            disabled={!newScopeId}
            onClick={handleAddScope}
            className="inline-flex items-center gap-1 rounded-[4px] border border-[#C5D8CF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#EDF3F0] disabled:opacity-40 cursor-pointer"
          >
            <Plus size={13} aria-hidden="true" />
            Gán phạm vi
          </button>
        </div>
      </div>

      <DialogFooter className="pt-2">
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          className="rounded-[4px] border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1F3A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162B25] disabled:opacity-60 cursor-pointer"
        >
          {isSaving ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : (
            <Save size={14} aria-hidden="true" />
          )}
          <span>{isSaving ? "Đang lưu..." : "Lưu metadata"}</span>
        </button>
      </DialogFooter>
    </form>
  );
}

export function MediaMetadataDialog({
  item,
  projectOptions,
  articleOptions,
  areaOptions,
  onClose,
  onSaved,
}: MediaMetadataDialogProps) {
  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="bg-white p-6 sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-slate-900">
            Chỉnh sửa Metadata & Phạm vi Media
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Cập nhật loại tài sản, SEO Alt/Caption, thẻ AI, trạng thái kiểm duyệt (VERIFIED) và phạm vi gán tổ chức.
          </DialogDescription>
        </DialogHeader>

        {item && (
          <MediaMetadataForm
            key={item.id}
            item={item}
            projectOptions={projectOptions}
            articleOptions={articleOptions}
            areaOptions={areaOptions}
            onClose={onClose}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
