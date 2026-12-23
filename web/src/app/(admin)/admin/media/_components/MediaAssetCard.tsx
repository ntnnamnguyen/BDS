"use client";

import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import type { MediaItem } from "@/features/media/schemas";
import { isPdfMediaUrl } from "@/features/media/utils";
import { formatRelativeTimeVi } from "@/lib/format";

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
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
  isCopied: boolean;
  isDeleting: boolean;
  isReconciling: boolean;
  onCopyUrl: (item: MediaItem) => void;
  onInspectUsage: (item: MediaItem) => void;
  onRequestDelete: (item: MediaItem) => void;
  onReconcile: (item: MediaItem) => void;
}

export function MediaAssetCard({
  item,
  isCopied,
  isDeleting,
  isReconciling,
  onCopyUrl,
  onInspectUsage,
  onRequestDelete,
  onReconcile,
}: MediaAssetCardProps) {
  const isPdf = isPdfMedia(item);
  const isDeleteFailed = item.status === "DELETE_FAILED";
  const specs = formatMediaSpecs(item);
  const displayName = item.fileName || item.publicId;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-[#8DB3A4] transition-all flex flex-col">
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
            alt={displayName}
            preset="thumb"
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        )}

        {item.folder && (
          <span className="absolute top-2.5 left-2.5 rounded-md bg-slate-900/75 backdrop-blur-xs px-2 py-0.5 text-[10px] font-mono text-white">
            {item.folder}
          </span>
        )}

        {(item.usageCount ?? 0) > 0 && (
          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-emerald-900/85 px-2 py-0.5 text-[10px] font-semibold text-white">
            Đang dùng: {item.usageCount} dự án
          </span>
        )}

        {isDeleteFailed && (
          <span className="absolute top-2.5 right-2.5 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
            Lỗi xóa storage
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-slate-800 truncate" title={displayName}>
            {item.fileName || item.publicId.split("/").pop()}
          </div>
          <div
            className="text-[11px] text-slate-400 font-mono truncate mt-0.5"
            title={item.publicId}
          >
            {item.publicId}
          </div>
          {specs && (
            <div className="mt-1 text-[11px] font-medium text-[#1F3A32]">{specs}</div>
          )}
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono font-medium">{formatFileSize(item.size)}</span>
            <span>{formatRelativeTimeVi(item.createdAt)}</span>
          </div>
          {isDeleteFailed && item.deleteError && (
            <p className="mt-2 rounded bg-red-50 px-2 py-1 text-[11px] text-red-700">
              {item.deleteError}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => onCopyUrl(item)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              isCopied
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-[#EDF3F0] text-[#1F3A32] hover:bg-[#DCEAE3]"
            }`}
          >
            {isCopied ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>{isCopied ? "Đã chép" : "Chép URL"}</span>
          </button>

          <button
            type="button"
            onClick={() => onInspectUsage(item)}
            aria-label={`Kiểm tra nơi sử dụng ${displayName}`}
            title="Kiểm tra nơi đang sử dụng"
            className="p-1.5 text-slate-400 hover:text-[#1F3A32] hover:bg-[#EDF3F0] rounded-lg transition-colors cursor-pointer"
          >
            <Info size={16} aria-hidden="true" />
          </button>

          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Mở tệp gốc ${displayName}`}
            className="p-1.5 text-slate-400 hover:text-[#1F3A32] hover:bg-[#EDF3F0] rounded-lg transition-colors"
            title="Mở tệp gốc"
          >
            <ExternalLink size={16} aria-hidden="true" />
          </a>

          {isDeleteFailed ? (
            <button
              type="button"
              disabled={isReconciling}
              onClick={() => onReconcile(item)}
              aria-label={`Thử xóa lại ${displayName}`}
              title="Thử đồng bộ xóa lại"
              className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isReconciling ? (
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw size={16} aria-hidden="true" />
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onRequestDelete(item)}
              aria-label={`Xóa ${displayName}`}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
              title={
                item.status === "DELETING" ? "Đang xử lý xóa..." : "Xóa tệp"
              }
            >
              {isDeleting ? (
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 size={16} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
