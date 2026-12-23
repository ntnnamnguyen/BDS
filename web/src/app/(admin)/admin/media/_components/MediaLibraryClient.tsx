"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  deleteMediaAction,
  getMediaUsageAction,
  reconcileMediaAction,
} from "@/features/media/actions";
import { compressMediaFileForUpload } from "@/features/media/client-compress";
import type { MediaFolderPreset, MediaItem } from "@/features/media/schemas";
import { isSvgFile, MAX_MEDIA_FILE_SIZE_BYTES } from "@/features/media/utils";

import { MediaAssetCard } from "./MediaAssetCard";
import { MediaDeleteDialog } from "./MediaDeleteDialog";
import { MediaUploadDropzone } from "./MediaUploadDropzone";
import {
  MediaUsageDialog,
  type MediaUsageModalState,
} from "./MediaUsageDialog";

const MAX_UPLOAD_CONCURRENCY = 2;

interface MediaUploadApiResponse {
  success?: boolean;
  media?: MediaItem;
  error?: string;
}

interface SingleUploadOutcome {
  media?: MediaItem;
  savedBytes: number;
  error?: string;
  fileName: string;
}

function formatSavedBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

async function uploadSingleMediaFile(
  file: File,
  folder: MediaFolderPreset,
  preserveOriginal: boolean,
): Promise<SingleUploadOutcome> {
  try {
    const compressed = await compressMediaFileForUpload(file, folder, {
      preserveOriginal,
    });
    const formData = new FormData();
    formData.append("file", compressed.file);
    formData.append("folder", folder);

    const response = await fetch("/api/admin/media/upload", {
      method: "POST",
      body: formData,
    });
    const payload = (await response
      .json()
      .catch(() => null)) as MediaUploadApiResponse | null;

    if (response.ok && payload?.success && payload.media) {
      return {
        media: payload.media,
        savedBytes: compressed.savedBytes,
        fileName: file.name,
      };
    }

    return {
      savedBytes: 0,
      fileName: file.name,
      error: payload?.error || `Tải lên "${file.name}" thất bại.`,
    };
  } catch {
    return {
      savedBytes: 0,
      fileName: file.name,
      error: `Không thể kết nối máy chủ khi tải lên "${file.name}".`,
    };
  }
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
  const [preserveOriginal, setPreserveOriginal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);

  const [usageTarget, setUsageTarget] = useState<MediaUsageModalState | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);

  const handleUploadFiles = async (rawFiles: FileList | File[]) => {
    if (isUploading) return;

    const selectedFiles = Array.from(rawFiles);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (selectedFiles.length === 0) return;

    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of selectedFiles) {
      if (isSvgFile(file)) {
        errors.push(`"${file.name}": không hỗ trợ tệp SVG vì lý do bảo mật.`);
        continue;
      }
      if (file.size > MAX_MEDIA_FILE_SIZE_BYTES) {
        errors.push(`"${file.name}": vượt quá giới hạn tối đa 15MB.`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      toast.error(
        errors.length === 1
          ? errors[0]
          : `Không có tệp hợp lệ (${errors.length} lỗi). ${errors[0] ?? ""}`,
      );
      return;
    }

    const total = validFiles.length;
    setIsUploading(true);
    setUploadProgress({ completed: 0, total });

    try {
      const targetFolder = selectedFolder;
      const keepOriginal = preserveOriginal;
      let nextIndex = 0;
      let completed = 0;
      let totalSavedBytes = 0;
      const uploadedItems: MediaItem[] = [];

      const workerCount = Math.min(MAX_UPLOAD_CONCURRENCY, total);
      const workers = Array.from({ length: workerCount }, async () => {
        while (nextIndex < total) {
          const currentIndex = nextIndex;
          nextIndex += 1;
          const file = validFiles[currentIndex];
          if (!file) continue;
          const outcome = await uploadSingleMediaFile(
            file,
            targetFolder,
            keepOriginal,
          );
          completed += 1;
          setUploadProgress({ completed, total });

          if (outcome.media) {
            uploadedItems.push(outcome.media);
            totalSavedBytes += outcome.savedBytes;
          } else if (outcome.error) {
            errors.push(outcome.error);
          }
        }
      });

      await Promise.all(workers);

      if (uploadedItems.length > 0) {
        setItems((prev) => {
          const existingIds = new Set(prev.map((existing) => existing.id));
          const fresh = uploadedItems.filter((item) => !existingIds.has(item.id));
          return fresh.length > 0 ? [...fresh.reverse(), ...prev] : prev;
        });
      }

      const savedNote =
        totalSavedBytes > 0 ? ` (tiết kiệm ${formatSavedBytes(totalSavedBytes)})` : "";

      if (uploadedItems.length > 0 && errors.length === 0) {
        const firstUploaded = uploadedItems[0];
        toast.success(
          uploadedItems.length === 1 && firstUploaded
            ? `Đã tải lên "${firstUploaded.fileName || firstUploaded.publicId}" thành công${savedNote}!`
            : `Đã tải lên ${uploadedItems.length} tệp thành công${savedNote}!`,
        );
      } else if (uploadedItems.length > 0 && errors.length > 0) {
        toast.warning(
          `Đã tải lên ${uploadedItems.length} tệp${savedNote}, lỗi ${errors.length} tệp: ${errors[0]}`,
        );
      } else {
        toast.error(
          errors.length === 1
            ? errors[0]
            : `Tải lên thất bại ${errors.length} tệp. ${errors[0] ?? ""}`,
        );
      }

      if (uploadedItems.length > 0) {
        router.refresh();
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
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

  const handleInspectUsage = async (item: MediaItem) => {
    setUsageTarget({ item, references: [], loading: true });
    const result = await getMediaUsageAction(item.id);
    if (result.success) {
      setUsageTarget({
        item,
        references: result.usage.references,
        loading: false,
      });
      return;
    }
    setUsageTarget(null);
    toast.error(result.error);
  };

  const handleRequestDelete = async (item: MediaItem) => {
    if (item.status === "DELETING" || deletingId === item.id) return;
    setDeletingId(item.id);
    try {
      const usageResult = await getMediaUsageAction(item.id);
      if (usageResult.success && usageResult.usage.inUse) {
        setUsageTarget({
          item,
          references: usageResult.usage.references,
          loading: false,
          deleteBlocked: true,
        });
        return;
      }
      setDeleteTarget(item);
    } finally {
      setDeletingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const item = deleteTarget;
    setDeleteTarget(null);
    setDeletingId(item.id);
    try {
      const result = await deleteMediaAction(item.id);
      if (result.success) {
        setItems((prev) => prev.filter((candidate) => candidate.id !== item.id));
        toast.success("Đã xóa tệp khỏi thư viện Media và Cloudflare R2.");
        router.refresh();
        return;
      }

      if (result.code === "MEDIA_IN_USE" && result.references) {
        setUsageTarget({
          item,
          references: result.references,
          loading: false,
          deleteBlocked: true,
        });
      }
      toast.error(result.error);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  };

  const handleReconcile = async (item: MediaItem) => {
    setReconcilingId(item.id);
    try {
      const result = await reconcileMediaAction(item.id);
      if (result.success) {
        setItems((prev) => prev.filter((candidate) => candidate.id !== item.id));
        toast.success("Đã đồng bộ và hoàn tất xóa tệp.");
        router.refresh();
        return;
      }
      toast.error(result.error);
    } finally {
      setReconcilingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <MediaUploadDropzone
        selectedFolder={selectedFolder}
        onSelectFolder={setSelectedFolder}
        preserveOriginal={preserveOriginal}
        onPreserveOriginalChange={setPreserveOriginal}
        isUploading={isUploading}
        uploadProgress={uploadProgress}
        fileInputRef={fileInputRef}
        onFilesSelected={handleUploadFiles}
      />

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center text-slate-400 italic">
          Chưa có tệp media nào phù hợp. Hãy tải lên hình ảnh hoặc PDF đầu tiên.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => (
            <MediaAssetCard
              key={item.id}
              item={item}
              isCopied={copiedId === item.id}
              isDeleting={deletingId === item.id || item.status === "DELETING"}
              isReconciling={reconcilingId === item.id}
              onCopyUrl={handleCopyUrl}
              onInspectUsage={handleInspectUsage}
              onRequestDelete={handleRequestDelete}
              onReconcile={handleReconcile}
            />
          ))}
        </div>
      )}

      <MediaUsageDialog
        usageTarget={usageTarget}
        onClose={() => setUsageTarget(null)}
      />

      <MediaDeleteDialog
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
