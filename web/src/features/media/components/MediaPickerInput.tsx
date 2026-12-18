"use client";

import React, { useRef, useState, useTransition } from "react";
import { CloudUpload, FileText, FolderOpen, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  listMediaAction,
  uploadMediaAction,
} from "@/features/media/actions";
import { MediaLibraryModal } from "@/features/media/components/MediaLibraryModal";
import type { MediaItem } from "@/features/media/schemas";
import {
  isPdfMediaUrl,
  isPreviewableImageUrl,
  isSvgFile,
  MAX_MEDIA_FILE_SIZE_BYTES,
} from "@/features/media/utils";

interface MediaPickerInputProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
  accept?: "image" | "pdf" | "all";
}

const ACCEPT_ATTR_BY_KIND: Record<
  NonNullable<MediaPickerInputProps["accept"]>,
  string
> = {
  pdf: "application/pdf",
  image: "image/jpeg,image/png,image/webp,image/avif,image/gif",
  all: "image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf",
};

export function MediaPickerInput({
  value,
  onChange,
  folder = "projects",
  placeholder = "/api/media/... hoặc URL ảnh",
  accept = "image",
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
  const [isUploading, startUploadTransition] = useTransition();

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

  const handleDirectUpload = (file: File | undefined) => {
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

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    startUploadTransition(async () => {
      const result = await uploadMediaAction(formData);
      clearFileInput();

      if (result.success) {
        onChange(result.media.url);
        setLibraryItems((prev) =>
          prev.some((existing) => existing.id === result.media.id)
            ? prev
            : [result.media, ...prev],
        );
        setTotalItems((prev) => prev + 1);
        toast.success(
          `Đã tải lên "${result.media.fileName || file.name}" và gán vào trường dữ liệu.`,
        );
        return;
      }

      toast.error(result.error);
    });
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        {value && (
          <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
            {isPdfMediaUrl(value) ? (
              <FileText size={16} className="text-red-500" aria-hidden="true" />
            ) : isPreviewableImageUrl(value) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value}
                alt="Preview"
                className="w-full h-full object-cover"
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
