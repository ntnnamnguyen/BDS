"use client";

import React from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  FileText,
  Image as ImageIcon,
  Loader2,
  Search,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import type { MediaScopeValue } from "@/features/media/components/MediaScopeContext";
import {
  MEDIA_ASSET_KIND_LABELS,
  MEDIA_ASSET_KINDS,
  type MediaAssetKind,
  type MediaItem,
} from "@/features/media/schemas";
import {
  isPdfMediaUrl,
  isPreviewableImageUrl,
} from "@/features/media/utils";

interface MediaLibraryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedUrl: string;
  items: readonly MediaItem[];
  scope?: MediaScopeValue | null;
  scopeMode?: "scoped" | "all";
  activeAssetKindFilter?: MediaAssetKind | "";
  activeFolderFilter?: string;
  searchQuery: string;
  page: number;
  totalPages: number;
  totalItems: number;
  isLoading: boolean;
  isUploading: boolean;
  onSearchQueryChange: (value: string) => void;
  onScopeModeChange?: (mode: "scoped" | "all") => void;
  onSelectAssetKind?: (assetKind: MediaAssetKind | "") => void;
  onSelectFolder?: (folder: string) => void;
  onLoadPage: (opts: {
    scopeMode?: "scoped" | "all";
    assetKind?: MediaAssetKind | "";
    folder?: string;
    search?: string;
    page?: number;
  }) => void;
  onSelectItem: (url: string) => void;
  onSelectAsset?: (asset: MediaItem) => void;
  onRequestUpload: () => void;
}

function getScopeTabLabel(scope: MediaScopeValue): string {
  if (scope.entityType === "ARTICLE") return "Của bài viết này";
  if (scope.entityType === "AREA") return "Của khu vực này";
  return "Của dự án này";
}

/** Modal browser for selecting or uploading files in the Cloudflare R2 media library. */
export function MediaLibraryModal({
  open,
  onOpenChange,
  selectedUrl,
  items,
  scope = null,
  scopeMode = "all",
  activeAssetKindFilter = "",
  searchQuery,
  page,
  totalPages,
  totalItems,
  isLoading,
  isUploading,
  onSearchQueryChange,
  onScopeModeChange,
  onSelectAssetKind,
  onLoadPage,
  onSelectItem,
  onSelectAsset,
  onRequestUpload,
}: MediaLibraryModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col bg-white p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ImageIcon size={18} className="text-[#1F3A32]" aria-hidden="true" />
            Chọn tệp từ Thư viện Media (Cloudflare R2)
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Chọn tệp sẵn có hoặc tải tệp mới (JPG, PNG, WEBP, AVIF, GIF, PDF).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pb-3 border-b border-slate-100">
          {scope && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-slate-200 bg-slate-50 p-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onScopeModeChange?.("scoped");
                    onLoadPage({ scopeMode: "scoped", page: 1 });
                  }}
                  className={`rounded-[4px] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    scopeMode === "scoped"
                      ? "bg-[#1F3A32] text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {getScopeTabLabel(scope)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onScopeModeChange?.("all");
                    onLoadPage({ scopeMode: "all", page: 1 });
                  }}
                  className={`rounded-[4px] px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    scopeMode === "all"
                      ? "bg-[#1F3A32] text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  Toàn thư viện
                </button>
              </div>
              {scope.label && (
                <span className="text-[11px] font-medium text-slate-500 truncate max-w-[260px] pr-1">
                  {scope.label}
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                size={14}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onLoadPage({ search: searchQuery, page: 1 });
                  }
                }}
                placeholder="Tìm tiêu đề, mô tả AI, tên tệp..."
                aria-label="Tìm tệp trong thư viện"
                className="w-full rounded-[4px] border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 focus:border-[#1F3A32] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onLoadPage({ search: searchQuery, page: 1 })}
              className="rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Tìm
            </button>
            <button
              type="button"
              disabled={isUploading}
              onClick={onRequestUpload}
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] disabled:opacity-50 cursor-pointer"
            >
              {isUploading ? (
                <Loader2 size={13} className="animate-spin" aria-hidden="true" />
              ) : (
                <CloudUpload size={13} aria-hidden="true" />
              )}
              <span>Tải tệp mới</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onSelectAssetKind?.("");
                onLoadPage({ assetKind: "", page: 1 });
              }}
              className={`rounded-[4px] px-2.5 py-1 text-xs font-semibold transition-all border cursor-pointer ${
                activeAssetKindFilter === ""
                  ? "bg-[#1F3A32] text-white border-[#1F3A32]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Tất cả loại
            </button>
            {MEDIA_ASSET_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => {
                  onSelectAssetKind?.(kind);
                  onLoadPage({ assetKind: kind, page: 1 });
                }}
                className={`rounded-[4px] px-2.5 py-1 text-xs font-semibold transition-all border cursor-pointer ${
                  activeAssetKindFilter === kind
                    ? "bg-[#1F3A32] text-white border-[#1F3A32]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {MEDIA_ASSET_KIND_LABELS[kind]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-[280px] pr-1">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
              <Loader2 size={24} className="animate-spin text-[#1F3A32]" aria-hidden="true" />
              <span className="text-xs">Đang tải thư viện Media...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 italic space-y-2">
              <p>Chưa có tệp nào phù hợp trong phạm vi đang chọn.</p>
              {scope && scopeMode === "scoped" && (
                <button
                  type="button"
                  onClick={() => {
                    onScopeModeChange?.("all");
                    onLoadPage({ scopeMode: "all", page: 1 });
                  }}
                  className="rounded-[4px] border border-slate-300 bg-white px-3 py-1 text-xs font-semibold not-italic text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Xem toàn thư viện
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item) => {
                const isSelected = item.url === selectedUrl;
                const isPdf = isPdfMediaUrl(item.url);
                const canPreviewImage = isPreviewableImageUrl(item.url);
                const displayTitle =
                  item.title?.trim() ||
                  item.fileName ||
                  item.publicId.split("/").pop();

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectItem(item.url);
                      onSelectAsset?.(item);
                      onOpenChange(false);
                    }}
                    className={`group relative rounded-[4px] border overflow-hidden text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#1F3A32] ring-2 ring-[#1F3A32]/20 bg-[#EDF3F0]/30"
                        : "border-slate-200 hover:border-[#8DB3A4] bg-white"
                    }`}
                  >
                    <div className="relative aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
                      {isPdf ? (
                        <FileText size={28} className="text-red-500" aria-hidden="true" />
                      ) : canPreviewImage ? (
                        <ResponsiveImage
                          src={item.url}
                          alt={item.altText || displayTitle || item.publicId}
                          preset="thumb"
                          fill
                          sizes="(min-width: 768px) 180px, (min-width: 640px) 33vw, 50vw"
                          className="object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <FileText size={28} className="text-[#1F3A32]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="p-2 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-700 truncate">
                        {displayTitle}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {MEDIA_ASSET_KIND_LABELS[item.assetKind]}
                      </div>
                    </div>
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-[4px] bg-[#1F3A32] text-white flex items-center justify-center shadow-xs">
                        <Check size={12} aria-hidden="true" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {totalItems > 0 && (
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Trang {page}/{totalPages} · {totalItems} tệp
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => onLoadPage({ page: page - 1 })}
                className="inline-flex items-center gap-1 rounded-[4px] border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={13} aria-hidden="true" />
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages || isLoading}
                onClick={() => onLoadPage({ page: page + 1 })}
                className="inline-flex items-center gap-1 rounded-[4px] border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Sau
                <ChevronRight size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
