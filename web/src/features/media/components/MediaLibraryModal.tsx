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
import {
  MEDIA_FOLDER_LABELS,
  MEDIA_FOLDERS,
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
  activeFolderFilter: string;
  searchQuery: string;
  page: number;
  totalPages: number;
  totalItems: number;
  isLoading: boolean;
  isUploading: boolean;
  onSearchQueryChange: (value: string) => void;
  onSelectFolder: (folder: string) => void;
  onLoadPage: (opts: { folder?: string; search?: string; page?: number }) => void;
  onSelectItem: (url: string) => void;
  onRequestUpload: () => void;
}

/** Modal browser for selecting or uploading files in the Cloudflare R2 media library. */
export function MediaLibraryModal({
  open,
  onOpenChange,
  selectedUrl,
  items,
  activeFolderFilter,
  searchQuery,
  page,
  totalPages,
  totalItems,
  isLoading,
  isUploading,
  onSearchQueryChange,
  onSelectFolder,
  onLoadPage,
  onSelectItem,
  onRequestUpload,
}: MediaLibraryModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col bg-white p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ImageIcon size={18} className="text-indigo-600" aria-hidden="true" />
            Chọn tệp từ Thư viện Media (Cloudflare R2)
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Nhấn vào một tệp bên dưới để gắn trực tiếp vào dự án, hoặc tải tệp mới (JPG, PNG, WEBP, AVIF, GIF, PDF).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pb-3 border-b border-slate-100">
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
                placeholder="Tìm tên tệp hoặc publicId..."
                aria-label="Tìm tệp trong thư viện"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onLoadPage({ search: searchQuery, page: 1 })}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Tìm
            </button>
            <button
              type="button"
              disabled={isUploading}
              onClick={onRequestUpload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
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
                onSelectFolder("");
                onLoadPage({ folder: "", page: 1 });
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all border ${
                activeFolderFilter === ""
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              Tất cả
            </button>
            {MEDIA_FOLDERS.map((itemFolder) => (
              <button
                key={itemFolder}
                type="button"
                onClick={() => {
                  onSelectFolder(itemFolder);
                  onLoadPage({ folder: itemFolder, page: 1 });
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all border ${
                  activeFolderFilter === itemFolder
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {MEDIA_FOLDER_LABELS[itemFolder]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-[280px] pr-1">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
              <Loader2 size={24} className="animate-spin text-indigo-500" aria-hidden="true" />
              <span className="text-xs">Đang tải thư viện Media...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 italic">
              Chưa có tệp nào phù hợp. Nhấn &quot;Tải tệp mới&quot; để tải lên.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item) => {
                const isSelected = item.url === selectedUrl;
                const isPdf = isPdfMediaUrl(item.url);
                const canPreviewImage = isPreviewableImageUrl(item.url);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectItem(item.url);
                      onOpenChange(false);
                    }}
                    className={`group relative rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/20"
                        : "border-slate-200 hover:border-indigo-300 bg-white"
                    }`}
                  >
                    <div className="relative aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
                      {isPdf ? (
                        <FileText size={28} className="text-red-500" aria-hidden="true" />
                      ) : canPreviewImage ? (
                        <ResponsiveImage
                          src={item.url}
                          alt={item.fileName || item.publicId}
                          preset="thumb"
                          fill
                          sizes="(min-width: 768px) 180px, (min-width: 640px) 33vw, 50vw"
                          className="object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <FileText size={28} className="text-indigo-600" aria-hidden="true" />
                      )}
                    </div>
                    <div className="p-2">
                      <div className="text-xs font-semibold text-slate-700 truncate">
                        {item.fileName || item.publicId.split("/").pop()}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono truncate">
                        {item.folder || "ho-so-chung-cu"}
                      </div>
                    </div>
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                        <Check size={13} aria-hidden="true" />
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
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft size={13} aria-hidden="true" />
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages || isLoading}
                onClick={() => onLoadPage({ page: page + 1 })}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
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
