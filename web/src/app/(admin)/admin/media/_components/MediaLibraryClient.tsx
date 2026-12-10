"use client";

import React, { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  AlertTriangle,
  Check,
  CloudUpload,
  Copy,
  ExternalLink,
  FileText,
  Folder,
  Info,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  deleteMediaAction,
  getMediaUsageAction,
  reconcileMediaAction,
  uploadMediaAction,
} from "@/features/media/actions";
import {
  MEDIA_FOLDER_LABELS,
  MEDIA_FOLDERS,
  type MediaFolderPreset,
  type MediaItem,
  type MediaUsageReference,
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
    item.mimeType === "application/pdf" ||
    item.url.toLowerCase().endsWith(".pdf") ||
    item.url.startsWith("data:application/pdf") ||
    Boolean(item.fileName?.toLowerCase().endsWith(".pdf"))
  );
}

function formatMediaSpecs(item: MediaItem): string {
  const parts: string[] = [];
  if (item.mimeType) parts.push(item.mimeType.replace("image/", "").replace("application/", "").toUpperCase());
  if (item.width && item.height) parts.push(`${item.width}×${item.height}`);
  if (item.pageCount) parts.push(`${item.pageCount} trang`);
  return parts.join(" · ");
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
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isUploading, startUploadTransition] = useTransition();

  const [usageTarget, setUsageTarget] = useState<{
    item: MediaItem;
    references: MediaUsageReference[];
    loading: boolean;
    deleteBlocked?: boolean;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaItem | null>(null);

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
      {/* Khu vực Upload lên Cloudflare R2 */}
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
              <Folder size={14} className="text-indigo-500" aria-hidden="true" />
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

        <button
          type="button"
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
          className={`w-full border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center transition-all cursor-pointer ${
            isDraggingOver
              ? "border-indigo-500 bg-indigo-50/60"
              : "border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/20"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf"
            className="hidden"
            onChange={(e) => handleUploadFile(e.target.files?.[0])}
          />

          <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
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
              <code className="font-mono text-indigo-600">
                hanoi-estate/{selectedFolder}
              </code>
            </p>
          </div>
        </button>
      </div>

      {/* Lưới hiển thị các tệp Media */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-20 text-center text-slate-400 italic">
          Chưa có tệp media nào phù hợp. Hãy tải lên hình ảnh hoặc PDF đầu tiên.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => {
            const isPdf = isPdfMedia(item);
            const isCopied = copiedId === item.id;
            const isDeleting =
              deletingId === item.id || item.status === "DELETING";
            const isDeleteFailed = item.status === "DELETE_FAILED";
            const specs = formatMediaSpecs(item);

            return (
              <div
                key={item.id}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col"
              >
                {/* Khung xem trước ảnh / PDF */}
                <div className="relative aspect-video bg-slate-100 overflow-hidden flex items-center justify-center">
                  {isPdf ? (
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <FileText size={40} className="text-red-500" aria-hidden="true" />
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

                  {(item.usageCount ?? 0) > 0 && (
                    <span className="absolute bottom-2.5 left-2.5 rounded-md bg-emerald-900/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Đang dùng: {item.usageCount} dự án
                    </span>
                  )}

                  {isDeleteFailed && (
                    <span className="absolute top-2.5 right-2.5 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      Lỗi xóa storage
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
                    {specs && (
                      <div className="mt-1 text-[11px] font-medium text-indigo-600">
                        {specs}
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono font-medium">
                        {formatFileSize(item.size)}
                      </span>
                      <span>{formatCreatedAt(item.createdAt)}</span>
                    </div>
                    {isDeleteFailed && item.deleteError && (
                      <p className="mt-2 rounded bg-red-50 px-2 py-1 text-[11px] text-red-700">
                        {item.deleteError}
                      </p>
                    )}
                  </div>

                  {/* Thao tác nhanh */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        isCopied
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      }`}
                    >
                      {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      <span>{isCopied ? "Đã chép" : "Chép URL"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleInspectUsage(item)}
                      aria-label={`Kiểm tra nơi sử dụng ${item.fileName || item.publicId}`}
                      title="Kiểm tra nơi đang sử dụng"
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Info size={16} aria-hidden="true" />
                    </button>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Mở tệp gốc ${item.fileName || item.publicId}`}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="Mở tệp gốc"
                    >
                      <ExternalLink size={16} aria-hidden="true" />
                    </a>

                    {isDeleteFailed ? (
                      <button
                        type="button"
                        disabled={reconcilingId === item.id}
                        onClick={() => handleReconcile(item)}
                        aria-label={`Thử xóa lại ${item.fileName || item.publicId}`}
                        title="Thử đồng bộ xóa lại"
                        className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {reconcilingId === item.id ? (
                          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <RefreshCw size={16} aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleRequestDelete(item)}
                        aria-label={`Xóa ${item.fileName || item.publicId}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                        title={
                          item.status === "DELETING"
                            ? "Đang xử lý xóa..."
                            : "Xóa tệp"
                        }
                      >
                        {isDeleting ? (
                          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 size={16} aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialog kiểm tra nơi sử dụng / cảnh báo MEDIA_IN_USE */}
      <Dialog
        open={usageTarget !== null}
        onOpenChange={(open) => {
          if (!open) setUsageTarget(null);
        }}
      >
        <DialogContent className="bg-white p-6 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              {usageTarget?.deleteBlocked && (
                <AlertTriangle size={18} className="text-amber-600" aria-hidden="true" />
              )}
              {usageTarget?.deleteBlocked
                ? "Không thể xóa tệp đang được sử dụng"
                : "Phạm vi sử dụng tệp Media"}
            </DialogTitle>
            <DialogDescription>
              {usageTarget?.deleteBlocked
                ? `Tệp "${usageTarget.item.fileName || usageTarget.item.publicId}" đang được gắn vào các dự án sau. Hãy gỡ hoặc thay thế ảnh trong dự án trước khi xóa.`
                : `Danh sách dự án đang tham chiếu "${usageTarget?.item.fileName || usageTarget?.item.publicId}".`}
            </DialogDescription>
          </DialogHeader>

          {usageTarget?.loading ? (
            <div className="flex items-center justify-center py-8 text-sm text-slate-500 gap-2">
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              Đang kiểm tra tham chiếu...
            </div>
          ) : usageTarget && usageTarget.references.length === 0 ? (
            <p className="py-4 text-sm text-slate-600">
              Tệp này hiện không được sử dụng trong dự án nào.
            </p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto py-2">
              {usageTarget?.references.map((ref) => (
                <li
                  key={ref.projectId}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">
                      {ref.projectName}{" "}
                      <span className="ml-1 text-[11px] font-mono text-slate-500">
                        ({ref.publicationStatus})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Vị trí: {ref.locations.join(", ")}
                    </p>
                  </div>
                  <Link
                    href={`/admin/projects/${ref.projectId}/edit`}
                    className="shrink-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                  >
                    Mở dự án
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <DialogFooter>
            <button
              type="button"
              onClick={() => setUsageTarget(null)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Đóng
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog xác nhận xóa khi tệp không được dùng */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="bg-white p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Xác nhận xóa tệp Media</DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa tệp{" "}
              <strong className="text-slate-900">
                {deleteTarget?.fileName || deleteTarget?.publicId}
              </strong>{" "}
              khỏi Cloudflare R2 và cơ sở dữ liệu?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
            >
              Xóa tệp
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
