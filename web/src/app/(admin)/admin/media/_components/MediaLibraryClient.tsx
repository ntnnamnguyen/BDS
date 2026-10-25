"use client";

import React, { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  Check,
  CloudUpload,
  Copy,
  ExternalLink,
  FileText,
  Folder,
  Loader2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  deleteMediaAction,
  uploadMediaAction,
} from "@/features/media/actions";
import {
  MEDIA_FOLDER_LABELS,
  MEDIA_FOLDERS,
  type MediaFolderPreset,
  type MediaItem,
} from "@/features/media/schemas";

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Không xác định";
  return formatDistanceToNow(date, { addSuffix: true, locale: vi });
}

function isPdfMedia(item: MediaItem): boolean {
  return (
    item.url.toLowerCase().endsWith(".pdf") ||
    item.url.startsWith("data:application/pdf") ||
    Boolean(item.fileName?.toLowerCase().endsWith(".pdf"))
  );
}

interface MediaLibraryClientProps {
  initialItems: MediaItem[];
}

export function MediaLibraryClient({ initialItems }: MediaLibraryClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MediaItem[]>(initialItems);
  const [selectedFolder, setSelectedFolder] =
    useState<MediaFolderPreset>("projects");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isUploading, startUploadTransition] = useTransition();

  const handleUploadFile = (file: File | undefined) => {
    if (!file || isUploading) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", selectedFolder);

    startUploadTransition(async () => {
      const result = await uploadMediaAction(formData);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      if (result.success) {
        setItems((prev) => [result.media, ...prev]);
        toast.success(`Đã tải lên "${file.name}" thành công!`);
        router.refresh();
        return;
      }

      toast.error(result.error);
    });
  };

  const handleCopyUrl = async (item: MediaItem) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      toast.success("Đã sao chép đường dẫn URL vào bộ nhớ tạm.");
      setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 2000);
    } catch {
      toast.error("Không thể sao chép tự động. Vui lòng thử lại.");
    }
  };

  const handleDelete = async (item: MediaItem) => {
    if (
      !confirm(
        `Bạn có chắc chắn muốn xóa tệp "${item.fileName || item.publicId}" khỏi thư viện và Cloudinary?`,
      )
    ) {
      return;
    }

    setDeletingId(item.id);
    try {
      const result = await deleteMediaAction(item.id);
      if (result.success) {
        setItems((prev) => prev.filter((candidate) => candidate.id !== item.id));
        toast.success("Đã xóa tệp khỏi thư viện Media.");
        router.refresh();
        return;
      }
      toast.error(result.error);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Khu vực Upload lên Cloudinary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              Tải tệp mới lên Cloudinary
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hỗ trợ ảnh chất lượng cao (JPG, PNG, WEBP, AVIF, SVG) và tài liệu PDF (tối đa 15MB)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="media-folder-select"
              className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1"
            >
              <Folder size={14} className="text-indigo-500" />
              Thư mục đích:
            </label>
            <select
              id="media-folder-select"
              value={selectedFolder}
              disabled={isUploading}
              onChange={(e) =>
                setSelectedFolder(e.target.value as MediaFolderPreset)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {MEDIA_FOLDERS.map((folder) => (
                <option key={folder} value={folder}>
                  {MEDIA_FOLDER_LABELS[folder]} ({folder})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingOver(false);
            const droppedFile = e.dataTransfer.files?.[0];
            handleUploadFile(droppedFile);
          }}
          onClick={() => {
            if (!isUploading) fileInputRef.current?.click();
          }}
          className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center transition-all cursor-pointer ${
            isDraggingOver
              ? "border-indigo-500 bg-indigo-50/60"
              : "border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/20"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml,application/pdf"
            className="hidden"
            onChange={(e) => handleUploadFile(e.target.files?.[0])}
          />

          <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
            {isUploading ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <CloudUpload size={24} />
            )}
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-700">
              {isUploading
                ? "Đang tải tệp lên Cloudinary và đồng bộ cơ sở dữ liệu..."
                : "Kéo thả tệp vào đây hoặc nhấn để chọn tệp từ máy tính"}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Tệp sẽ được lưu vào thư mục{" "}
              <code className="font-mono text-indigo-600">
                hanoi-estate/{selectedFolder}
              </code>
            </p>
          </div>
        </div>
      </div>

      {/* Lưới hiển thị các tệp Media */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center text-slate-400 italic">
          Chưa có tệp media nào trong thư viện. Hãy tải lên hình ảnh hoặc PDF đầu tiên.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => {
            const isPdf = isPdfMedia(item);
            const isCopied = copiedId === item.id;
            const isDeleting = deletingId === item.id;

            return (
              <div
                key={item.id}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col"
              >
                {/* Khung xem trước ảnh / PDF */}
                <div className="relative aspect-video bg-slate-100 overflow-hidden flex items-center justify-center">
                  {isPdf ? (
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <FileText size={40} className="text-red-500" />
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Tài liệu PDF
                      </span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.url}
                      alt={item.fileName || item.publicId}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  )}

                  {item.folder && (
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-slate-900/75 backdrop-blur-xs px-2 py-0.5 text-[10px] font-mono text-white">
                      {item.folder}
                    </span>
                  )}
                </div>

                {/* Thông tin file */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div
                      className="text-sm font-bold text-slate-800 truncate"
                      title={item.fileName || item.publicId}
                    >
                      {item.fileName || item.publicId.split("/").pop()}
                    </div>
                    <div
                      className="text-[11px] text-slate-400 font-mono truncate mt-0.5"
                      title={item.publicId}
                    >
                      {item.publicId}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono font-medium">
                        {formatFileSize(item.size)}
                      </span>
                      <span>{formatCreatedAt(item.createdAt)}</span>
                    </div>
                  </div>

                  {/* Thao tác nhanh: Copy URL, Mở file, Xóa */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        isCopied
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      }`}
                    >
                      {isCopied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{isCopied ? "Đã chép URL" : "Chép URL"}</span>
                    </button>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Mở tệp gốc"
                    >
                      <ExternalLink size={16} />
                    </a>

                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete(item)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                      title="Xóa tệp"
                    >
                      {isDeleting ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

