"use client";

import React, { useRef, useState, useTransition } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Search,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  listMediaAction,
  uploadMediaAction,
} from "@/features/media/actions";
import {
  MEDIA_FOLDER_LABELS,
  MEDIA_FOLDERS,
  type MediaItem,
} from "@/features/media/schemas";

interface MediaPickerInputProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
  accept?: "image" | "pdf" | "all";
}

function isPdfUrl(url: string): boolean {
  const clean = url.split("?")[0]?.toLowerCase() ?? "";
  return (
    clean.endsWith(".pdf") ||
    url.startsWith("data:application/pdf")
  );
}

function isPreviewableImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || isPdfUrl(trimmed)) return false;
  if (trimmed.startsWith("data:image/")) return true;
  if (trimmed.startsWith("/api/media/")) return true;
  const clean = trimmed.split("?")[0]?.toLowerCase() ?? "";
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/.test(clean) ||
    trimmed.includes("images.unsplash.com");
}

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

  const fileAcceptAttr =
    accept === "pdf"
      ? "application/pdf"
      : accept === "image"
        ? "image/jpeg,image/png,image/webp,image/avif,image/gif"
        : "image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf";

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

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    startUploadTransition(async () => {
      const result = await uploadMediaAction(formData);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      if (result.success) {
        onChange(result.media.url);
        setLibraryItems((prev) =>
          prev.some((existing) => existing.id === result.media.id)
            ? prev
            : [result.media, ...prev],
        );
        setTotalItems((prev) => prev + 1);
        toast.success(`Đã tải lên "${result.media.fileName || file.name}" và gán vào trường dữ liệu.`);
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
            {isPdfUrl(value) ? (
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
          accept={fileAcceptAttr}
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

      {/* Modal chọn ảnh/PDF từ Thư viện Media */}
      <Dialog open={isLibraryOpen} onOpenChange={setIsLibraryOpen}>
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

          {/* Thanh lọc thư mục, tìm kiếm & nút tải nhanh */}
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
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      loadLibrary({ search: searchQuery, page: 1 });
                    }
                  }}
                  placeholder="Tìm tên tệp hoặc publicId..."
                  aria-label="Tìm tệp trong thư viện"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => loadLibrary({ search: searchQuery, page: 1 })}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tìm
              </button>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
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
                  setActiveFolderFilter("");
                  loadLibrary({ folder: "", page: 1 });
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
                    setActiveFolderFilter(itemFolder);
                    loadLibrary({ folder: itemFolder, page: 1 });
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

          {/* Danh sách tệp trong Modal */}
          <div className="flex-1 overflow-y-auto min-h-[280px] pr-1">
            {isLoadingLibrary ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
                <Loader2 size={24} className="animate-spin text-indigo-500" aria-hidden="true" />
                <span className="text-xs">Đang tải thư viện Media...</span>
              </div>
            ) : libraryItems.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400 italic">
                Chưa có tệp nào phù hợp. Nhấn &quot;Tải tệp mới&quot; để tải lên.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {libraryItems.map((item) => {
                  const isSelected = item.url === value;
                  const isPdf = isPdfUrl(item.url);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onChange(item.url);
                        setIsLibraryOpen(false);
                      }}
                      className={`group relative rounded-xl border overflow-hidden text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/20"
                          : "border-slate-200 hover:border-indigo-300 bg-white"
                      }`}
                    >
                      <div className="aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
                        {isPdf ? (
                          <FileText size={28} className="text-red-500" aria-hidden="true" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.url}
                            alt={item.fileName || item.publicId}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        )}
                      </div>
                      <div className="p-2">
                        <div className="text-xs font-semibold text-slate-700 truncate">
                          {item.fileName || item.publicId.split("/").pop()}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          {item.folder || "hanoi-estate"}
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

          {/* Phân trang trong Modal */}
          {totalItems > 0 && (
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
              <span>
                Trang {page}/{totalPages} · {totalItems} tệp
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1 || isLoadingLibrary}
                  onClick={() => loadLibrary({ page: page - 1 })}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={13} aria-hidden="true" />
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || isLoadingLibrary}
                  onClick={() => loadLibrary({ page: page + 1 })}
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
    </div>
  );
}
