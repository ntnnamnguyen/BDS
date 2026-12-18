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
  isUploading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelected: (file: File | undefined) => void;
}

export function MediaUploadDropzone({
  selectedFolder,
  onSelectFolder,
  isUploading,
  fileInputRef,
  onFileSelected,
}: MediaUploadDropzoneProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);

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

      <button
        type="button"
        onDragOver={(event) => {
          event.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDraggingOver(false);
          onFileSelected(event.dataTransfer.files?.[0]);
        }}
        onClick={() => {
          if (!isUploading) fileInputRef.current?.click();
        }}
        className={`w-full border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center transition-all cursor-pointer ${
          isDraggingOver
            ? "border-[#1F3A32] bg-[#EDF3F0]/80"
            : "border-slate-200 bg-slate-50/50 hover:border-[#8DB3A4] hover:bg-[#EDF3F0]/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf"
          className="hidden"
          onChange={(event) => onFileSelected(event.target.files?.[0])}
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
              ? "Đang kiểm tra chữ ký tệp và tải lên..."
              : "Kéo thả tệp vào đây hoặc nhấn để chọn tệp từ máy tính"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Tệp sẽ được lưu vào thư mục{" "}
            <code className="font-mono text-[#1F3A32]">
              hanoi-estate/{selectedFolder}
            </code>
          </p>
        </div>
      </button>
    </div>
  );
}
