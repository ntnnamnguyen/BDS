"use client";

import React, { useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  CloudUpload,
  FileText,
  FolderOpen,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import { listMediaAction } from "@/features/media/actions";
import { compressMediaFileForUpload } from "@/features/media/client-compress";
import { MediaLibraryModal } from "@/features/media/components/MediaLibraryModal";
import type { MediaItem } from "@/features/media/schemas";
import {
  isPdfMediaUrl,
  isPreviewableImageUrl,
  isSvgFile,
  MAX_MEDIA_FILE_SIZE_BYTES,
} from "@/features/media/utils";

import {
  evaluateImageAspectMatch,
  MEDIA_ASPECT_PRESETS,
  type MediaAspectPresetKey,
} from "@/lib/media/aspect-ratio";

interface MediaPickerInputProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
  accept?: "image" | "pdf" | "all";
  recommendedAspect?: MediaAspectPresetKey;
  hint?: string;
}

const ACCEPT_ATTR_BY_KIND: Record<
  NonNullable<MediaPickerInputProps["accept"]>,
  string
> = {
  pdf: "application/pdf",
  image: "image/jpeg,image/png,image/webp,image/avif,image/gif",
  all: "image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf",
};

interface MediaUploadApiResponse {
  success?: boolean;
  media?: MediaItem;
  error?: string;
}

function formatSavedBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function MediaPickerInput({
  value,
  onChange,
  folder = "projects",
  placeholder = "/api/media/... hoặc URL ảnh",
  accept = "image",
  recommendedAspect,
  hint,
}: MediaPickerInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [libraryItems, setLibraryItems] = useState<MediaItem[]>([]);
  const [activeFolderFilter, setActiveFolderFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [isLoadingLibrary, startLibraryTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const [detectedDimensions, setDetectedDimensions] = useState<{
    forUrl: string;
    width: number;
    height: number;
  } | null>(null);

  const isImageValue = accept !== "pdf" && !isPdfMediaUrl(value);
  const activeDimensions =
    isImageValue && detectedDimensions?.forUrl === value
      ? detectedDimensions
      : null;
  const aspectMatch =
    recommendedAspect && activeDimensions
      ? evaluateImageAspectMatch(
          activeDimensions.width,
          activeDimensions.height,
          recommendedAspect,
        )
      : null;

  const clearFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const loadLibrary = (opts?: {
    folder?: string;
    search?: string;
    page?: number;
  }) => {
    const targetFolder = opts?.folder ?? activeFolderFilter;
    const targetSearch = opts?.search ?? searchQuery;
    const targetPage = opts?.page ?? page;

    startLibraryTransition(async () => {
      const result = await listMediaAction({
        folder: targetFolder || undefined,
        search: targetSearch || undefined,
        page: targetPage,
        limit: 24,
      });
      if (result.success) {
        setLibraryItems(result.items);
        setPage(result.meta.page);
        setTotalPages(result.meta.totalPages);
        setTotalItems(result.meta.total);
        return;
      }
      toast.error(result.error);
    });
  };

  const handleOpenLibrary = () => {
    setIsLibraryOpen(true);
    loadLibrary({ folder: activeFolderFilter, search: searchQuery, page: 1 });
  };

  const handleDirectUpload = async (file: File | undefined) => {
    if (!file || isUploading) return;

    if (isSvgFile(file)) {
      clearFileInput();
      toast.error(
        "Định dạng SVG đã bị tắt vì lý do bảo mật. Vui lòng dùng JPG, PNG, WEBP, AVIF, GIF hoặc PDF.",
      );
      return;
    }

    if (file.size > MAX_MEDIA_FILE_SIZE_BYTES) {
      clearFileInput();
      toast.error("Dung lượng tệp vượt quá giới hạn 15MB.");
      return;
    }

    setIsUploading(true);
    try {
      const compressed = await compressMediaFileForUpload(file, folder);
      const formData = new FormData();
      formData.append("file", compressed.file);
      formData.append("folder", folder);

      const response = await fetch("/api/admin/media/upload", {
        method: "POST",
        body: formData,
      });
      const result = (await response
        .json()
        .catch(() => null)) as MediaUploadApiResponse | null;

      if (response.ok && result?.success && result.media) {
        const uploaded = result.media;
        if (
          uploaded.width &&
          uploaded.height &&
          accept !== "pdf" &&
          !isPdfMediaUrl(uploaded.url)
        ) {
          setDetectedDimensions({
            forUrl: uploaded.url,
            width: uploaded.width,
            height: uploaded.height,
          });
        }
        onChange(uploaded.url);
        setLibraryItems((prev) =>
          prev.some((existing) => existing.id === uploaded.id)
            ? prev
            : [uploaded, ...prev],
        );
        setTotalItems((prev) => prev + 1);
        const savedNote =
          compressed.savedBytes > 0
            ? ` (tiết kiệm ${formatSavedBytes(compressed.savedBytes)})`
            : "";
        toast.success(
          `Đã tải lên "${uploaded.fileName || file.name}" và gán vào trường dữ liệu${savedNote}.`,
        );
        return;
      }

      toast.error(result?.error || "Không thể tải tệp lên Cloudflare R2.");
    } catch {
      toast.error("Không thể kết nối máy chủ khi tải tệp lên.");
    } finally {
      clearFileInput();
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        {value && (
          <div className="relative w-9 h-9 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
            {isPdfMediaUrl(value) ? (
              <FileText size={16} className="text-red-500" aria-hidden="true" />
            ) : isPreviewableImageUrl(value) ? (
              <ResponsiveImage
                src={value}
                alt="Preview"
                preset="thumb"
                fill
                sizes="36px"
                className="object-cover"
                onLoad={(event) => {
                  if (!isImageValue) return;
                  const width = event.currentTarget.naturalWidth;
                  const height = event.currentTarget.naturalHeight;
                  if (width > 0 && height > 0) {
                    setDetectedDimensions((prev) =>
                      prev &&
                      prev.forUrl === value &&
                      prev.width === width &&
                      prev.height === height
                        ? prev
                        : { forUrl: value, width, height },
                    );
                  }
                }}
              />
            ) : (
              <FileText size={16} className="text-indigo-600" aria-hidden="true" />
            )}
          </div>
        )}

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_ATTR_BY_KIND[accept]}
          className="hidden"
          onChange={(e) => handleDirectUpload(e.target.files?.[0])}
        />

        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 shrink-0 transition-colors cursor-pointer"
          title="Tải tệp mới từ máy tính lên Cloudflare R2"
        >
          {isUploading ? (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          ) : (
            <CloudUpload size={14} aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Tải lên</span>
        </button>

        <button
          type="button"
          onClick={handleOpenLibrary}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 transition-colors cursor-pointer"
          title="Chọn tệp có sẵn trong Thư viện Media"
        >
          <FolderOpen size={14} className="text-slate-500" aria-hidden="true" />
          <span className="hidden sm:inline">Thư viện</span>
        </button>
      </div>

      {recommendedAspect && (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] leading-snug text-slate-500">
            <span>{hint ?? MEDIA_ASPECT_PRESETS[recommendedAspect].guidance}</span>
            {activeDimensions && aspectMatch?.status === "ok" && (
              <span className="shrink-0 font-mono text-[10px] text-emerald-700 tabular-nums">
                {activeDimensions.width}×{activeDimensions.height}px ·{" "}
                {(activeDimensions.width / activeDimensions.height).toFixed(2)}:1
              </span>
            )}
          </div>
          {aspectMatch?.status === "mismatch" && aspectMatch.message && (
            <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-snug text-amber-800">
              <AlertTriangle
                size={13}
                className="mt-0.5 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span>{aspectMatch.message}</span>
            </p>
          )}
        </div>
      )}

      <MediaLibraryModal
        open={isLibraryOpen}
        onOpenChange={setIsLibraryOpen}
        selectedUrl={value}
        items={libraryItems}
        activeFolderFilter={activeFolderFilter}
        searchQuery={searchQuery}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        isLoading={isLoadingLibrary}
        isUploading={isUploading}
        onSearchQueryChange={setSearchQuery}
        onSelectFolder={setActiveFolderFilter}
        onLoadPage={loadLibrary}
        onSelectItem={onChange}
        onRequestUpload={() => fileInputRef.current?.click()}
      />
    </div>
  );
}
