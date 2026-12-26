"use client";

import React, { useState } from "react";
import { CloudUpload, Folder, Loader2 } from "lucide-react";

import {
  MEDIA_FOLDER_LABELS,
  MEDIA_FOLDERS,
  type MediaFolderPreset,
} from "@/features/media/schemas";

interface MediaUploadDropzoneProps {
  selectedFolder: MediaFolderPreset;
  onSelectFolder: (folder: MediaFolderPreset) => void;
  preserveOriginal: boolean;
  onPreserveOriginalChange: (preserve: boolean) => void;
  isUploading: boolean;
  uploadProgress: { completed: number; total: number } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFilesSelected: (files: FileList | File[]) => void;
}

export function MediaUploadDropzone({
  selectedFolder,
  onSelectFolder,
  preserveOriginal,
  onPreserveOriginalChange,
  isUploading,
  uploadProgress,
  fileInputRef,
  onFilesSelected,
}: MediaUploadDropzoneProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const actionVerb = preserveOriginal ? "Đang tải lên ảnh gốc" : "Đang tối ưu & tải lên";
  const progressText =
    uploadProgress && uploadProgress.total > 0
      ? `${actionVerb} ${uploadProgress.completed}/${uploadProgress.total} tệp...`
      : `${actionVerb}...`;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            Tải tệp mới lên Cloudflare R2
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chỉ hỗ trợ ảnh đã xác minh chữ ký (JPG, PNG, WEBP, AVIF, GIF) và PDF (tối đa 15MB, đã tắt SVG)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="media-preserve-original"
            title="Bỏ qua bước nén WebP phía trình duyệt — dùng cho tổng mặt bằng đại đô thị siêu nét hoặc ảnh bảng giá nhiều chữ nhỏ"
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors select-none ${
              preserveOriginal
                ? "border-[#1F3A32] bg-[#EDF3F0] text-[#1F3A32]"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            } ${isUploading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
          >
            <input
              id="media-preserve-original"
              type="checkbox"
              checked={preserveOriginal}
              disabled={isUploading}
              onChange={(event) => onPreserveOriginalChange(event.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 accent-[#1F3A32] cursor-pointer disabled:cursor-not-allowed"
            />
            <span>Giữ nguyên ảnh gốc (không nén)</span>
          </label>

          <div className="flex items-center gap-2">
            <label
              htmlFor="media-folder-select"
              className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1"
            >
              <Folder size={14} className="text-[#1F3A32]" aria-hidden="true" />
              Thư mục đích:
            </label>
            <select
              id="media-folder-select"
              value={selectedFolder}
              disabled={isUploading}
              onChange={(event) =>
                onSelectFolder(event.target.value as MediaFolderPreset)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#1F3A32] focus:outline-none"
            >
              {MEDIA_FOLDERS.map((folder) => (
                <option key={folder} value={folder}>
                  {MEDIA_FOLDER_LABELS[folder]} ({folder})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={isUploading}
        aria-busy={isUploading}
        onDragOver={(event) => {
          event.preventDefault();
          if (!isUploading) setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDraggingOver(false);
          if (!isUploading && event.dataTransfer.files?.length > 0) {
            onFilesSelected(event.dataTransfer.files);
          }
        }}
        onClick={() => {
          if (!isUploading) fileInputRef.current?.click();
        }}
        className={`w-full border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-80 ${
          isDraggingOver
            ? "border-[#1F3A32] bg-[#EDF3F0]/80"
            : "border-slate-200 bg-slate-50/50 hover:border-[#8DB3A4] hover:bg-[#EDF3F0]/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf"
          className="hidden"
          onChange={(event) => {
            if (event.target.files?.length) {
              onFilesSelected(event.target.files);
            }
          }}
        />

        <div className="w-12 h-12 rounded-full bg-[#EDF3F0] text-[#1F3A32] flex items-center justify-center">
          {isUploading ? (
            <Loader2 size={24} className="animate-spin" aria-hidden="true" />
          ) : (
            <CloudUpload size={24} aria-hidden="true" />
          )}
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-700">
            {isUploading
              ? progressText
              : "Kéo thả một hoặc nhiều tệp vào đây hoặc nhấn để chọn từ máy tính"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Tệp sẽ được lưu vào thư mục{" "}
            <code className="font-mono text-[#1F3A32]">
              ho-so-chung-cu/{selectedFolder}
            </code>
          </p>
        </div>
      </button>
    </div>
  );
}
