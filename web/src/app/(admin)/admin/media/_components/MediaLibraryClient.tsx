"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  deleteMediaAction,
  getMediaUsageAction,
  reconcileMediaAction,
  uploadMediaAction,
} from "@/features/media/actions";
import type { MediaFolderPreset, MediaItem } from "@/features/media/schemas";
import { isSvgFile, MAX_MEDIA_FILE_SIZE_BYTES } from "@/features/media/utils";

import { MediaAssetCard } from "./MediaAssetCard";
import { MediaDeleteDialog } from "./MediaDeleteDialog";
import { MediaUploadDropzone } from "./MediaUploadDropzone";
import {
  MediaUsageDialog,
  type MediaUsageModalState,
} from "./MediaUsageDialog";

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
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [isUploading, startUploadTransition] = useTransition();

  const [usageTarget, setUsageTarget] = useState<MediaUsageModalState | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);

  const handleUploadFile = (file: File | undefined) => {
    if (!file || isUploading) return;

    if (isSvgFile(file)) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.error("Không hỗ trợ tệp SVG vì lý do bảo mật.");
      return;
    }

    if (file.size > MAX_MEDIA_FILE_SIZE_BYTES) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.error("Tệp vượt quá giới hạn tối đa 15MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", selectedFolder);

    startUploadTransition(async () => {
      const result = await uploadMediaAction(formData);
      if (fileInputRef.current) fileInputRef.current.value = "";

      if (result.success) {
        setItems((prev) =>
          prev.some((existing) => existing.id === result.media.id)
            ? prev
            : [result.media, ...prev],
        );
        toast.success(`Đã tải lên "${result.media.fileName || file.name}" thành công!`);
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
        isUploading={isUploading}
        fileInputRef={fileInputRef}
        onFileSelected={handleUploadFile}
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
