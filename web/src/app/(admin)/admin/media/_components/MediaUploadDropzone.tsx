"use client";

import React, { useState } from "react";
import { AlertTriangle, CloudUpload, Folder, Loader2 } from "lucide-react";

import {
  MEDIA_ASSET_KIND_LABELS,
  MEDIA_ASSET_KINDS,
  type MediaAssetKind,
  type MediaEntityType,
} from "@/features/media/schemas";

import type {
  MediaAreaOption,
  MediaArticleOption,
  MediaProjectOption,
} from "./MediaMetadataDialog";

export type UploadScopeType = "INBOX" | MediaEntityType;

interface MediaUploadDropzoneProps {
  selectedAssetKind: MediaAssetKind;
  onSelectAssetKind: (assetKind: MediaAssetKind) => void;
  selectedScopeType: UploadScopeType;
  onSelectScopeType: (scopeType: UploadScopeType) => void;
  selectedScopeId: string;
  onSelectScopeId: (scopeId: string) => void;
  projectOptions: readonly MediaProjectOption[];
  articleOptions: readonly MediaArticleOption[];
  areaOptions: readonly MediaAreaOption[];
  preserveOriginal: boolean;
  onPreserveOriginalChange: (preserve: boolean) => void;
  isUploading: boolean;
  uploadProgress: { completed: number; total: number } | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFilesSelected: (files: FileList | File[]) => void;
}

export function MediaUploadDropzone({
  selectedAssetKind,
  onSelectAssetKind,
  selectedScopeType,
  onSelectScopeType,
  selectedScopeId,
  onSelectScopeId,
  projectOptions,
  articleOptions,
  areaOptions,
  preserveOriginal,
  onPreserveOriginalChange,
  isUploading,
  uploadProgress,
  fileInputRef,
  onFilesSelected,
}: MediaUploadDropzoneProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const isPublicDocWarningVisible =
    selectedAssetKind === "LEGAL_DOC" || selectedAssetKind === "SALES_DOC";

  const actionVerb = preserveOriginal
    ? "Đang tải lên ảnh gốc"
    : "Đang tối ưu & tải lên";
  const progressText =
    uploadProgress && uploadProgress.total > 0
      ? `${actionVerb} ${uploadProgress.completed}/${uploadProgress.total} tệp...`
      : `${actionVerb}...`;

  return (
    <div className="bg-white rounded-[4px] border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">
            Tải tệp mới lên Cloudflare R2 (DAM)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Hỗ trợ JPG, PNG, WEBP, AVIF, GIF và PDF (tối đa 15MB, đã tắt SVG). Tự tạo preview 768px cho AI.
          </p>
        </div>

        <label
          htmlFor="media-preserve-original"
          title="Bỏ qua bước nén WebP phía trình duyệt — dùng cho tổng mặt bằng đại đô thị siêu nét hoặc ảnh bảng giá nhiều chữ nhỏ"
          className={`inline-flex items-center gap-2 rounded-[4px] border px-3 py-1.5 text-xs font-semibold transition-colors select-none ${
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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label
            htmlFor="media-asset-kind-select"
            className="text-xs font-semibold text-slate-600 flex items-center gap-1 mb-1"
          >
            <Folder size={13} className="text-[#1F3A32]" aria-hidden="true" />
            Loại tài sản (assetKind)
          </label>
          <select
            id="media-asset-kind-select"
            value={selectedAssetKind}
            disabled={isUploading}
            onChange={(event) =>
              onSelectAssetKind(event.target.value as MediaAssetKind)
            }
            className="w-full rounded-[4px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            {MEDIA_ASSET_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {MEDIA_ASSET_KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="media-scope-type-select"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Phạm vi mặc định
          </label>
          <select
            id="media-scope-type-select"
            value={selectedScopeType}
            disabled={isUploading}
            onChange={(event) => {
              onSelectScopeType(event.target.value as UploadScopeType);
              onSelectScopeId("");
            }}
            className="w-full rounded-[4px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            <option value="INBOX">Inbox / Chưa gán phạm vi</option>
            <option value="PROJECT">Dự án</option>
            <option value="ARTICLE">Bài phân tích & thị trường</option>
            <option value="AREA">Khu vực</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="media-scope-id-select"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Đối tượng gán sẵn
          </label>
          <select
            id="media-scope-id-select"
            value={selectedScopeId}
            disabled={isUploading || selectedScopeType === "INBOX"}
            onChange={(event) => onSelectScopeId(event.target.value)}
            className="w-full rounded-[4px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#1F3A32] focus:outline-none disabled:opacity-50"
          >
            <option value="">
              {selectedScopeType === "INBOX"
                ? "Không gán (lưu vào Inbox)"
                : "-- Chọn đối tượng --"}
            </option>
            {selectedScopeType === "PROJECT" &&
              projectOptions.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            {selectedScopeType === "ARTICLE" &&
              articleOptions.map((article) => (
                <option key={article.id} value={article.id}>
                  {article.title}
                </option>
              ))}
            {selectedScopeType === "AREA" &&
              areaOptions.map((area) => (
                <option key={area.key} value={area.key}>
                  {area.label}
                </option>
              ))}
          </select>
        </div>
      </div>

      {isPublicDocWarningVisible && (
        <p className="flex items-center gap-2 rounded-[4px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
          <AlertTriangle
            size={14}
            className="shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <span>
            Tệp là link công khai — không tải tài liệu mật nội bộ.
          </span>
        </p>
      )}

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
        className={`w-full border-2 border-dashed rounded-[4px] p-7 flex flex-col items-center justify-center gap-2.5 text-center transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-80 ${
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

        <div className="w-11 h-11 rounded-[4px] bg-[#EDF3F0] text-[#1F3A32] flex items-center justify-center">
          {isUploading ? (
            <Loader2 size={22} className="animate-spin" aria-hidden="true" />
          ) : (
            <CloudUpload size={22} aria-hidden="true" />
          )}
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-700">
            {isUploading
              ? progressText
              : "Kéo thả một hoặc nhiều tệp vào đây hoặc nhấn để chọn từ máy tính"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Lưu trữ phẳng trên R2 theo ngày:{" "}
            <code className="font-mono text-[#1F3A32]">
              ho-so-chung-cu/YYYY/MM/...
            </code>
          </p>
        </div>
      </button>
    </div>
  );
}
