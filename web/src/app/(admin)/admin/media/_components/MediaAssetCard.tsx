"use client";

import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import {
  MEDIA_AI_STATUS_LABELS,
  MEDIA_ASSET_KIND_LABELS,
  MEDIA_ENTITY_TYPE_LABELS,
  type MediaAiStatus,
  type MediaItem,
} from "@/features/media/schemas";
import { isPdfMediaUrl } from "@/features/media/utils";
import { formatBytesVi, formatRelativeTimeVi } from "@/lib/format";

const AI_STATUS_BADGE_CLASS: Record<MediaAiStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 border border-amber-200",
  ANALYZED: "bg-sky-100 text-sky-800 border border-sky-200",
  VERIFIED: "bg-emerald-100 text-emerald-800 border border-emerald-200",
  SKIPPED: "bg-slate-200 text-slate-700 border border-slate-300",
};

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  return formatBytesVi(bytes);
}

function isPdfMedia(item: MediaItem): boolean {
  return (
    item.mimeType === "application/pdf" ||
    isPdfMediaUrl(item.url) ||
    Boolean(item.fileName?.toLowerCase().endsWith(".pdf"))
  );
}

function formatMediaSpecs(item: MediaItem): string {
  const parts: string[] = [];
  if (item.mimeType) {
    parts.push(
      item.mimeType.replace("image/", "").replace("application/", "").toUpperCase(),
    );
  }
  if (item.width && item.height) parts.push(`${item.width}×${item.height}`);
  if (item.pageCount) parts.push(`${item.pageCount} trang`);
  return parts.join(" · ");
}

interface MediaAssetCardProps {
  item: MediaItem;
  isSelected: boolean;
  isCopied: boolean;
  isDeleting: boolean;
  isReconciling: boolean;
  onToggleSelect: (id: string) => void;
  onCopyUrl: (item: MediaItem) => void;
  onEditMetadata: (item: MediaItem) => void;
  onInspectUsage: (item: MediaItem) => void;
  onRequestDelete: (item: MediaItem) => void;
  onReconcile: (item: MediaItem) => void;
}

export function MediaAssetCard({
  item,
  isSelected,
  isCopied,
  isDeleting,
  isReconciling,
  onToggleSelect,
  onCopyUrl,
  onEditMetadata,
  onInspectUsage,
  onRequestDelete,
  onReconcile,
}: MediaAssetCardProps) {
  const isPdf = isPdfMedia(item);
  const isDeleteFailed = item.status === "DELETE_FAILED";
  const specs = formatMediaSpecs(item);
  const displayName = item.title?.trim() || item.fileName || item.publicId;
  const scopes = item.scopes ?? [];
  const visibleScopes = scopes.slice(0, 2);
  const remainingScopes = Math.max(0, scopes.length - visibleScopes.length);

  return (
    <div
      className={`group bg-white rounded-[4px] border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col ${
        isSelected
          ? "border-[#1F3A32] ring-2 ring-[#1F3A32]/20"
          : "border-slate-200 hover:border-[#8DB3A4]"
      }`}
    >
      <div className="relative aspect-video bg-slate-100 overflow-hidden flex items-center justify-center">
        {isPdf ? (
          <div className="flex flex-col items-center gap-2 text-slate-500">
            <FileText size={40} className="text-red-500" aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Tài liệu PDF
            </span>
          </div>
        ) : (
          <ResponsiveImage
            src={item.url}
            alt={item.altText || displayName}
            preset="thumb"
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        )}

        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <label className="flex h-5 w-5 items-center justify-center rounded-[4px] bg-white/95 border border-slate-300 shadow-xs cursor-pointer">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect(item.id)}
              aria-label={`Chọn ${displayName}`}
              className="h-3.5 w-3.5 accent-[#1F3A32] cursor-pointer"
            />
          </label>
          <span className="rounded-[4px] bg-slate-900/80 backdrop-blur-xs px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {MEDIA_ASSET_KIND_LABELS[item.assetKind]}
          </span>
        </div>

        <div className="absolute top-2 right-2">
          {isDeleteFailed ? (
            <span className="rounded-[4px] bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              Lỗi xóa storage
            </span>
          ) : (
            <span
              className={`rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold ${AI_STATUS_BADGE_CLASS[item.aiStatus]}`}
            >
              {MEDIA_AI_STATUS_LABELS[item.aiStatus]}
            </span>
          )}
        </div>

        {(item.usageCount ?? 0) > 0 && (
          <span className="absolute bottom-2 left-2 rounded-[4px] bg-emerald-900/90 px-2 py-0.5 text-[10px] font-semibold text-white">
            Đang dùng: {item.usageCount} nội dung
          </span>
        )}
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div className="space-y-1.5">
          <div
            className="text-sm font-bold text-slate-800 truncate"
            title={displayName}
          >
            {displayName}
          </div>
          {item.fileName && item.title && (
            <div
              className="text-[11px] text-slate-400 font-mono truncate"
              title={item.fileName}
            >
              {item.fileName}
            </div>
          )}
          {specs && (
            <div className="text-[11px] font-medium text-[#1F3A32]">{specs}</div>
          )}

          <div className="flex flex-wrap gap-1 pt-0.5">
            {visibleScopes.length === 0 ? (
              <span className="rounded-[4px] border border-dashed border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-500">
                Inbox chưa gán
              </span>
            ) : (
              visibleScopes.map((scope) => (
                <span
                  key={`${scope.entityType}:${scope.entityId}`}
                  className="rounded-[4px] border border-[#C5D8CF] bg-[#EDF3F0] px-1.5 py-0.5 text-[10px] font-medium text-[#1F3A32] max-w-full truncate"
                  title={`${MEDIA_ENTITY_TYPE_LABELS[scope.entityType]}: ${scope.label ?? scope.entityId}`}
                >
                  {MEDIA_ENTITY_TYPE_LABELS[scope.entityType]}:{" "}
                  {scope.label ?? scope.entityId}
                </span>
              ))
            )}
            {remainingScopes > 0 && (
              <span className="rounded-[4px] border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                +{remainingScopes}
              </span>
            )}
          </div>

          <div className="pt-0.5 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono font-medium tabular-nums">
              {formatFileSize(item.size)}
            </span>
            <span>{formatRelativeTimeVi(item.createdAt)}</span>
          </div>
          {isDeleteFailed && item.deleteError && (
            <p className="mt-1 rounded-[4px] bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {item.deleteError}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => onCopyUrl(item)}
            className={`flex-1 inline-flex items-center justify-center gap-1 rounded-[4px] px-2 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              isCopied
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-[#EDF3F0] text-[#1F3A32] hover:bg-[#DCEAE3]"
            }`}
          >
            {isCopied ? (
              <Check size={13} aria-hidden="true" />
            ) : (
              <Copy size={13} aria-hidden="true" />
            )}
            <span>{isCopied ? "Đã chép" : "Chép URL"}</span>
          </button>

          <button
            type="button"
            onClick={() => onEditMetadata(item)}
            aria-label={`Sửa metadata ${displayName}`}
            title="Chỉnh sửa metadata & phạm vi"
            className="p-1.5 text-slate-500 hover:text-[#1F3A32] hover:bg-[#EDF3F0] rounded-[4px] transition-colors cursor-pointer"
          >
            <Pencil size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onInspectUsage(item)}
            aria-label={`Kiểm tra nơi sử dụng ${displayName}`}
            title="Kiểm tra nơi đang sử dụng"
            className="p-1.5 text-slate-400 hover:text-[#1F3A32] hover:bg-[#EDF3F0] rounded-[4px] transition-colors cursor-pointer"
          >
            <Info size={15} aria-hidden="true" />
          </button>

          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Mở tệp gốc ${displayName}`}
            className="p-1.5 text-slate-400 hover:text-[#1F3A32] hover:bg-[#EDF3F0] rounded-[4px] transition-colors"
            title="Mở tệp gốc"
          >
            <ExternalLink size={15} aria-hidden="true" />
          </a>

          {isDeleteFailed ? (
            <button
              type="button"
              disabled={isReconciling}
              onClick={() => onReconcile(item)}
              aria-label={`Thử xóa lại ${displayName}`}
              title="Thử đồng bộ xóa lại"
              className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-[4px] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isReconciling ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw size={15} aria-hidden="true" />
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onRequestDelete(item)}
              aria-label={`Xóa ${displayName}`}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-[4px] transition-colors disabled:opacity-50 cursor-pointer"
              title={
                item.status === "DELETING" ? "Đang xử lý xóa..." : "Xóa tệp"
              }
            >
              {isDeleting ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 size={15} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
