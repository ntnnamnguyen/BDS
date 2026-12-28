"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  Tags,
} from "lucide-react";
import { toast } from "sonner";

import {
  batchAssignMediaScopeAction,
  deleteMediaAction,
  getMediaUsageAction,
  listMediaAction,
  reconcileMediaAction,
  reconcileMediaUsageLinksAction,
} from "@/features/media/actions";
import {
  compressMediaFileForUpload,
  generateMediaPreviewForUpload,
} from "@/features/media/client-compress";
import {
  MEDIA_AI_STATUS_LABELS,
  MEDIA_AI_STATUSES,
  MEDIA_ASSET_KIND_LABELS,
  MEDIA_ASSET_KINDS,
  MEDIA_ENTITY_TYPE_LABELS,
  MEDIA_ENTITY_TYPES,
  resolveLegacyFolderFromAssetKind,
  type MediaAiStatus,
  type MediaAssetKind,
  type MediaEntityType,
  type MediaItem,
  type MediaScopeInput,
} from "@/features/media/schemas";
import { isSvgFile, MAX_MEDIA_FILE_SIZE_BYTES } from "@/features/media/utils";
import type { PaginationMeta } from "@/lib/api/schemas";
import { formatBytesVi } from "@/lib/format";

import { MediaAssetCard } from "./MediaAssetCard";
import { MediaDeleteDialog } from "./MediaDeleteDialog";
import {
  MediaMetadataDialog,
  type MediaAreaOption,
  type MediaArticleOption,
  type MediaProjectOption,
} from "./MediaMetadataDialog";
import {
  MediaUploadDropzone,
  type UploadScopeType,
} from "./MediaUploadDropzone";
import {
  MediaUsageDialog,
  type MediaUsageModalState,
} from "./MediaUsageDialog";

const MAX_UPLOAD_CONCURRENCY = 2;

type ScopeFilterMode = "ALL" | "UNSCOPED" | MediaEntityType;
type UsageFilterMode = "all" | "unused" | "used";

interface MediaUploadApiResponse {
  success?: boolean;
  media?: MediaItem;
  deduplicated?: boolean;
  error?: string;
}

interface SingleUploadOutcome {
  media?: MediaItem;
  deduplicated?: boolean;
  savedBytes: number;
  error?: string;
  fileName: string;
}

async function uploadSingleMediaFile(
  file: File,
  assetKind: MediaAssetKind,
  scopes: MediaScopeInput[],
  preserveOriginal: boolean,
): Promise<SingleUploadOutcome> {
  try {
    const [compressed, preview] = await Promise.all([
      compressMediaFileForUpload(file, assetKind, { preserveOriginal }),
      generateMediaPreviewForUpload(file),
    ]);
    const formData = new FormData();
    formData.append("file", compressed.file);
    formData.append("folder", resolveLegacyFolderFromAssetKind(assetKind));
    formData.append("assetKind", assetKind);
    if (scopes.length > 0) {
      formData.append("scopes", JSON.stringify(scopes));
    }
    if (preview) {
      formData.append("preview", preview);
    }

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
        deduplicated: Boolean(payload.deduplicated),
        savedBytes: payload.deduplicated ? 0 : compressed.savedBytes,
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

export interface MediaLibraryInitialFilters {
  scopeMode: ScopeFilterMode;
  entityId: string;
  assetKind: MediaAssetKind | "";
  aiStatus: MediaAiStatus | "";
  usage: UsageFilterMode;
  search: string;
}

interface MediaLibraryClientProps {
  initialItems: MediaItem[];
  initialMeta: PaginationMeta;
  projectOptions: readonly MediaProjectOption[];
  articleOptions: readonly MediaArticleOption[];
  areaOptions: readonly MediaAreaOption[];
  initialFilters?: Partial<MediaLibraryInitialFilters>;
}

export function MediaLibraryClient({
  initialItems,
  initialMeta,
  projectOptions,
  articleOptions,
  areaOptions,
  initialFilters,
}: MediaLibraryClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<MediaItem[]>(initialItems);
  const [meta, setMeta] = useState<PaginationMeta>(initialMeta);
  const [isFiltering, startFilterTransition] = useTransition();

  // Upload controls
  const [selectedAssetKind, setSelectedAssetKind] =
    useState<MediaAssetKind>("RENDER");
  const [selectedScopeType, setSelectedScopeType] =
    useState<UploadScopeType>("INBOX");
  const [selectedScopeId, setSelectedScopeId] = useState<string>("");
  const [preserveOriginal, setPreserveOriginal] = useState(false);

  // Filter controls
  const [filterScopeMode, setFilterScopeMode] = useState<ScopeFilterMode>(
    initialFilters?.scopeMode ?? "ALL",
  );
  const [filterEntityId, setFilterEntityId] = useState<string>(
    initialFilters?.entityId ?? "",
  );
  const [filterAssetKind, setFilterAssetKind] = useState<MediaAssetKind | "">(
    initialFilters?.assetKind ?? "",
  );
  const [filterAiStatus, setFilterAiStatus] = useState<MediaAiStatus | "">(
    initialFilters?.aiStatus ?? "",
  );
  const [filterUsage, setFilterUsage] = useState<UsageFilterMode>(
    initialFilters?.usage ?? "all",
  );
  const [filterSearch, setFilterSearch] = useState<string>(
    initialFilters?.search ?? "",
  );

  // Batch scope assignment
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchScopeType, setBatchScopeType] =
    useState<MediaEntityType>("PROJECT");
  const [batchScopeId, setBatchScopeId] = useState<string>("");
  const [isBatchAssigning, setIsBatchAssigning] = useState(false);
  const [isReconcilingUsage, setIsReconcilingUsage] = useState(false);

  // Per-item action states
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
  const [metadataTarget, setMetadataTarget] = useState<MediaItem | null>(null);

  const runFilterQuery = (overrides?: {
    scopeMode?: ScopeFilterMode;
    entityId?: string;
    assetKind?: MediaAssetKind | "";
    aiStatus?: MediaAiStatus | "";
    usage?: UsageFilterMode;
    search?: string;
    page?: number;
  }) => {
    const nextScopeMode = overrides?.scopeMode ?? filterScopeMode;
    const nextEntityId =
      overrides?.entityId !== undefined ? overrides.entityId : filterEntityId;
    const nextAssetKind =
      overrides?.assetKind !== undefined
        ? overrides.assetKind
        : filterAssetKind;
    const nextAiStatus =
      overrides?.aiStatus !== undefined ? overrides.aiStatus : filterAiStatus;
    const nextUsage = overrides?.usage ?? filterUsage;
    const nextSearch =
      overrides?.search !== undefined ? overrides.search : filterSearch;
    const nextPage = overrides?.page ?? 1;

    startFilterTransition(async () => {
      const result = await listMediaAction({
        page: nextPage,
        limit: 24,
        includeUsage: true,
        ...(nextScopeMode === "UNSCOPED"
          ? { unscoped: true }
          : nextScopeMode !== "ALL"
            ? {
                entityType: nextScopeMode,
                ...(nextEntityId ? { entityId: nextEntityId } : {}),
              }
            : {}),
        ...(nextAssetKind ? { assetKind: nextAssetKind } : {}),
        ...(nextAiStatus ? { aiStatus: nextAiStatus } : {}),
        usage: nextUsage,
        ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
      });

      if (result.success) {
        setItems(result.items);
        setMeta(result.meta);
        setSelectedIds([]);
        return;
      }
      toast.error(result.error);
    });
  };

  const handleResetFilters = () => {
    setFilterScopeMode("ALL");
    setFilterEntityId("");
    setFilterAssetKind("");
    setFilterAiStatus("");
    setFilterUsage("all");
    setFilterSearch("");
    runFilterQuery({
      scopeMode: "ALL",
      entityId: "",
      assetKind: "",
      aiStatus: "",
      usage: "all",
      search: "",
      page: 1,
    });
  };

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

    const uploadScopes: MediaScopeInput[] =
      selectedScopeType !== "INBOX" && selectedScopeId.trim()
        ? [{ entityType: selectedScopeType, entityId: selectedScopeId.trim() }]
        : [];

    const total = validFiles.length;
    setIsUploading(true);
    setUploadProgress({ completed: 0, total });

    try {
      const targetKind = selectedAssetKind;
      const keepOriginal = preserveOriginal;
      let nextIndex = 0;
      let completed = 0;
      let totalSavedBytes = 0;
      let deduplicatedCount = 0;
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
            targetKind,
            uploadScopes,
            keepOriginal,
          );
          completed += 1;
          setUploadProgress({ completed, total });

          if (outcome.media) {
            uploadedItems.push(outcome.media);
            totalSavedBytes += outcome.savedBytes;
            if (outcome.deduplicated) deduplicatedCount += 1;
          } else if (outcome.error) {
            errors.push(outcome.error);
          }
        }
      });

      await Promise.all(workers);

      if (uploadedItems.length > 0) {
        setItems((prev) => {
          const byId = new Map(prev.map((item) => [item.id, item]));
          for (const uploaded of uploadedItems) {
            byId.set(uploaded.id, uploaded);
          }
          const updatedExisting = prev.map(
            (existing) => byId.get(existing.id) ?? existing,
          );
          const existingIds = new Set(prev.map((existing) => existing.id));
          const fresh = uploadedItems.filter(
            (item) => !existingIds.has(item.id),
          );
          return fresh.length > 0
            ? [...fresh.reverse(), ...updatedExisting]
            : updatedExisting;
        });
      }

      const savedNote =
        totalSavedBytes > 0
          ? ` (tiết kiệm ${formatBytesVi(totalSavedBytes)})`
          : "";

      if (uploadedItems.length > 0 && errors.length === 0) {
        if (deduplicatedCount === uploadedItems.length) {
          toast.info(
            "Ảnh đã có sẵn trong thư viện, đã tự động gắn phạm vi mới mà không tải trùng lên R2.",
          );
        } else if (deduplicatedCount > 0) {
          toast.success(
            `Đã xử lý ${uploadedItems.length} tệp (${deduplicatedCount} tệp trùng đã tự gắn phạm vi mới)${savedNote}.`,
          );
        } else {
          const firstUploaded = uploadedItems[0];
          toast.success(
            uploadedItems.length === 1 && firstUploaded
              ? `Đã tải lên "${firstUploaded.fileName || firstUploaded.publicId}" thành công${savedNote}!`
              : `Đã tải lên ${uploadedItems.length} tệp thành công${savedNote}!`,
          );
        }
      } else if (uploadedItems.length > 0 && errors.length > 0) {
        toast.warning(
          `Đã xử lý ${uploadedItems.length} tệp${savedNote}, lỗi ${errors.length} tệp: ${errors[0]}`,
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

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleBatchAssign = async () => {
    if (selectedIds.length === 0 || !batchScopeId || isBatchAssigning) return;
    setIsBatchAssigning(true);
    try {
      const result = await batchAssignMediaScopeAction(selectedIds, {
        entityType: batchScopeType,
        entityId: batchScopeId,
      });
      if (result.success) {
        toast.success(
          `Đã gán phạm vi cho ${result.updatedCount} tệp media.`,
        );
        setSelectedIds([]);
        runFilterQuery({ page: meta.page });
        return;
      }
      toast.error(result.error);
    } finally {
      setIsBatchAssigning(false);
    }
  };

  const handleReconcileAllUsage = async () => {
    if (isReconcilingUsage) return;
    setIsReconcilingUsage(true);
    try {
      const result = await reconcileMediaUsageLinksAction();
      if (result.success) {
        const { projectsSynced, articlesSynced, errors } = result.result;
        if (errors.length > 0) {
          toast.warning(
            `Đã đồng bộ ${projectsSynced} dự án, ${articlesSynced} bài viết (${errors.length} lỗi).`,
          );
        } else {
          toast.success(
            `Đã đồng bộ lại tham chiếu: ${projectsSynced} dự án, ${articlesSynced} bài viết.`,
          );
        }
        runFilterQuery({ page: meta.page });
        return;
      }
      toast.error(result.error);
    } finally {
      setIsReconcilingUsage(false);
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
        setSelectedIds((prev) => prev.filter((id) => id !== item.id));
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
    <div className="space-y-6">
      <MediaUploadDropzone
        selectedAssetKind={selectedAssetKind}
        onSelectAssetKind={setSelectedAssetKind}
        selectedScopeType={selectedScopeType}
        onSelectScopeType={setSelectedScopeType}
        selectedScopeId={selectedScopeId}
        onSelectScopeId={setSelectedScopeId}
        projectOptions={projectOptions}
        articleOptions={articleOptions}
        areaOptions={areaOptions}
        preserveOriginal={preserveOriginal}
        onPreserveOriginalChange={setPreserveOriginal}
        isUploading={isUploading}
        uploadProgress={uploadProgress}
        fileInputRef={fileInputRef}
        onFilesSelected={handleUploadFiles}
      />

      <section className="rounded-[4px] border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-700">
            Lọc thư viện đa chiều ·{" "}
            <span className="tabular-nums text-[#1F3A32]">
              {meta.total} tệp
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isReconcilingUsage}
              onClick={handleReconcileAllUsage}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                size={13}
                className={isReconcilingUsage ? "animate-spin" : ""}
                aria-hidden="true"
              />
              <span>Đồng bộ lại tham chiếu</span>
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Xóa lọc
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            aria-label="Lọc theo phạm vi"
            value={filterScopeMode}
            onChange={(e) => {
              const mode = e.target.value as ScopeFilterMode;
              setFilterScopeMode(mode);
              setFilterEntityId("");
              runFilterQuery({ scopeMode: mode, entityId: "", page: 1 });
            }}
            className="rounded-[4px] border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            <option value="ALL">Phạm vi: Tất cả</option>
            <option value="UNSCOPED">Inbox / Chưa gán</option>
            <option value="PROJECT">Theo Dự án</option>
            <option value="ARTICLE">Theo Bài viết</option>
            <option value="AREA">Theo Khu vực</option>
          </select>

          <select
            aria-label="Lọc theo loại tài sản"
            value={filterAssetKind}
            onChange={(e) => {
              const kind = e.target.value as MediaAssetKind | "";
              setFilterAssetKind(kind);
              runFilterQuery({ assetKind: kind, page: 1 });
            }}
            className="rounded-[4px] border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            <option value="">Loại: Tất cả</option>
            {MEDIA_ASSET_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {MEDIA_ASSET_KIND_LABELS[kind]}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo trạng thái AI"
            value={filterAiStatus}
            onChange={(e) => {
              const status = e.target.value as MediaAiStatus | "";
              setFilterAiStatus(status);
              runFilterQuery({ aiStatus: status, page: 1 });
            }}
            className="rounded-[4px] border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            <option value="">AI: Tất cả</option>
            {MEDIA_AI_STATUSES.map((status) => (
              <option key={status} value={status}>
                {MEDIA_AI_STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo tình trạng sử dụng"
            value={filterUsage}
            onChange={(e) => {
              const usage = e.target.value as UsageFilterMode;
              setFilterUsage(usage);
              runFilterQuery({ usage, page: 1 });
            }}
            className="rounded-[4px] border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
          >
            <option value="all">Sử dụng: Tất cả</option>
            <option value="unused">Chưa sử dụng</option>
            <option value="used">Đang sử dụng</option>
          </select>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runFilterQuery({ search: filterSearch, page: 1 });
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative flex-1 min-w-0">
              <Search
                size={13}
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                aria-label="Tìm tên tệp, tiêu đề, mô tả AI"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                placeholder="Tìm tên, alt, tag AI..."
                className="w-full rounded-[4px] border border-slate-200 bg-slate-50 pl-7 pr-2.5 py-2 text-xs text-slate-700 focus:border-[#1F3A32] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isFiltering}
              className="rounded-[4px] bg-[#1F3A32] px-3 py-2 text-xs font-semibold text-white hover:bg-[#162B25] disabled:opacity-50 cursor-pointer"
            >
              Tìm
            </button>
          </form>
        </div>

        {(filterScopeMode === "PROJECT" ||
          filterScopeMode === "ARTICLE" ||
          filterScopeMode === "AREA") && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-entity-id"
              className="text-xs font-medium text-slate-600 shrink-0"
            >
              Chọn {MEDIA_ENTITY_TYPE_LABELS[filterScopeMode]}:
            </label>
            <select
              id="filter-entity-id"
              value={filterEntityId}
              onChange={(e) => {
                const entityId = e.target.value;
                setFilterEntityId(entityId);
                runFilterQuery({ entityId, page: 1 });
              }}
              className="flex-1 max-w-md rounded-[4px] border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#1F3A32] focus:outline-none"
            >
              <option value="">
                Tất cả {MEDIA_ENTITY_TYPE_LABELS[filterScopeMode]}
              </option>
              {filterScopeMode === "PROJECT" &&
                projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              {filterScopeMode === "ARTICLE" &&
                articleOptions.map((article) => (
                  <option key={article.id} value={article.id}>
                    {article.title}
                  </option>
                ))}
              {filterScopeMode === "AREA" &&
                areaOptions.map((area) => (
                  <option key={area.key} value={area.key}>
                    {area.label}
                  </option>
                ))}
            </select>
          </div>
        )}
      </section>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#C5D8CF] bg-[#EDF3F0] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1F3A32]">
            <Tags size={14} aria-hidden="true" />
            <span>Đã chọn {selectedIds.length} tệp</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Loại phạm vi gán hàng loạt"
              value={batchScopeType}
              onChange={(e) => {
                setBatchScopeType(e.target.value as MediaEntityType);
                setBatchScopeId("");
              }}
              className="rounded-[4px] border border-[#C5D8CF] bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              {MEDIA_ENTITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {MEDIA_ENTITY_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
            <select
              aria-label="Đối tượng gán hàng loạt"
              value={batchScopeId}
              onChange={(e) => setBatchScopeId(e.target.value)}
              className="min-w-[180px] rounded-[4px] border border-[#C5D8CF] bg-white px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">-- Chọn đối tượng --</option>
              {batchScopeType === "PROJECT" &&
                projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              {batchScopeType === "ARTICLE" &&
                articleOptions.map((article) => (
                  <option key={article.id} value={article.id}>
                    {article.title}
                  </option>
                ))}
              {batchScopeType === "AREA" &&
                areaOptions.map((area) => (
                  <option key={area.key} value={area.key}>
                    {area.label}
                  </option>
                ))}
            </select>
            <button
              type="button"
              disabled={!batchScopeId || isBatchAssigning}
              onClick={handleBatchAssign}
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] disabled:opacity-50 cursor-pointer"
            >
              {isBatchAssigning && (
                <Loader2 size={13} className="animate-spin" aria-hidden="true" />
              )}
              Gán phạm vi hàng loạt
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-[4px] border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Bỏ chọn
            </button>
          </div>
        </div>
      )}

      {isFiltering ? (
        <div className="flex items-center justify-center gap-2 rounded-[4px] border border-slate-200 bg-white py-20 text-sm text-slate-500">
          <Loader2 size={18} className="animate-spin text-[#1F3A32]" aria-hidden="true" />
          Đang lọc thư viện Media...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[4px] border border-slate-200 bg-white py-20 text-center text-slate-400 italic">
          Chưa có tệp media nào phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => (
            <MediaAssetCard
              key={item.id}
              item={item}
              isSelected={selectedIds.includes(item.id)}
              isCopied={copiedId === item.id}
              isDeleting={deletingId === item.id || item.status === "DELETING"}
              isReconciling={reconcilingId === item.id}
              onToggleSelect={handleToggleSelect}
              onCopyUrl={handleCopyUrl}
              onEditMetadata={setMetadataTarget}
              onInspectUsage={handleInspectUsage}
              onRequestDelete={handleRequestDelete}
              onReconcile={handleReconcile}
            />
          ))}
        </div>
      )}

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-[4px] border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <span className="tabular-nums">
            Trang {meta.page}/{meta.totalPages} · {meta.total} tệp
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage || isFiltering}
              onClick={() => runFilterQuery({ page: meta.page - 1 })}
              className="inline-flex items-center gap-1 rounded-[4px] border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Trước
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage || isFiltering}
              onClick={() => runFilterQuery({ page: meta.page + 1 })}
              className="inline-flex items-center gap-1 rounded-[4px] border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Sau
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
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

      <MediaMetadataDialog
        item={metadataTarget}
        projectOptions={projectOptions}
        articleOptions={articleOptions}
        areaOptions={areaOptions}
        onClose={() => setMetadataTarget(null)}
        onSaved={(updated) => {
          setItems((prev) =>
            prev.map((candidate) =>
              candidate.id === updated.id ? updated : candidate,
            ),
          );
          router.refresh();
        }}
      />
    </div>
  );
}
