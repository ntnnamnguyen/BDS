"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DropResult } from "@hello-pangea/dnd";
import { ChevronRight, Eye, Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { ConfirmRevertToDraftDialog } from "@/components/admin/ConfirmRevertToDraftDialog";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { MediaScopeProvider } from "@/features/media/components/MediaScopeContext";
import {
  deleteDraftProject,
  saveProjectPageAction,
} from "@/features/projects/actions";
import {
  getProjectCompletenessIssues,
  getProjectPublishReadinessIssues,
} from "@/features/projects/completeness";
import type {
  ProjectBlock,
  ProjectBlockType,
  ProjectDetail,
  ProjectPublicationAction,
} from "@/features/projects/schemas";
import type { ProjectSalesPolicyRecord } from "@/server/projects/sales-policy.service";

import { AddBlockDialog } from "./AddBlockDialog";
import {
  createDefaultBlock,
  findExistingSingletonBlockIndex,
  SINGLETON_BLOCK_TYPES,
} from "./block-defaults";
import { BlockEditorDialog } from "./BlockEditorDialog";
import { DeleteDraftDialog } from "./DeleteDraftDialog";
import {
  buildCompletenessCandidate,
  buildProjectMetadataPayload,
  createInitialQualityDraft,
  ensureStableBlockIds,
} from "./project-metadata";
import { ProjectBlocksPanel } from "./ProjectBlocksPanel";
import { ProjectIdentityCard } from "./ProjectIdentityCard";
import {
  ProjectQualityEditor,
  type ProjectQualityDraft,
} from "./ProjectQualityEditor";
import { ProjectSalesPoliciesPanel } from "./sales-policies/ProjectSalesPoliciesPanel";

interface ProjectPageEditorClientProps {
  project: ProjectDetail;
  showMockData: boolean;
  canPublish?: boolean;
  canDeleteDraft?: boolean;
  initialSalesPolicies?: ProjectSalesPolicyRecord[];
}

export function ProjectPageEditorClient({
  project,
  showMockData,
  canPublish = false,
  canDeleteDraft = false,
  initialSalesPolicies = [],
}: ProjectPageEditorClientProps) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<ProjectBlock[]>(() =>
    ensureStableBlockIds(project.page?.blocks ?? []),
  );
  const [expectedPageVersion, setExpectedPageVersion] = useState<number>(
    project.page?.version ?? 1,
  );
  const [expectedProjectVersion, setExpectedProjectVersion] = useState<number>(
    project.contentVersion,
  );
  const [name, setName] = useState<string>(project.name);
  const [slug, setSlug] = useState<string>(project.slug);
  const [persistedSlug, setPersistedSlug] = useState<string>(project.slug);
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(
    project.thumbnailUrl ?? "",
  );
  const [quality, setQuality] = useState<ProjectQualityDraft>(() =>
    createInitialQualityDraft(project),
  );
  const [publicationStatus, setPublicationStatus] = useState(
    project.publicationStatus,
  );
  const [publishedAt, setPublishedAt] = useState<string | null>(
    project.publishedAt ?? null,
  );
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [hasConflict, setHasConflict] = useState<boolean>(false);
  const [isRevertDraftDialogOpen, setIsRevertDraftDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState<boolean>(false);
  const [isPending, startTransition] = useTransition();

  const completenessCandidate = buildCompletenessCandidate(
    project,
    { name, slug, thumbnailUrl, publicationStatus, publishedAt },
    quality,
  );
  const qualityIssues =
    publicationStatus === "PUBLISHED"
      ? getProjectCompletenessIssues(completenessCandidate)
      : getProjectPublishReadinessIssues(completenessCandidate);

  const markDirty = (mutate: () => void) => {
    mutate();
    setIsDirty(true);
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;
    if (sourceIndex === destinationIndex) return;

    markDirty(() => {
      setBlocks((prev) => {
        const reordered = Array.from(prev);
        const [moved] = reordered.splice(sourceIndex, 1);
        if (!moved) return prev;
        reordered.splice(destinationIndex, 0, moved);
        return reordered;
      });
    });
  };

  const handleAddBlock = (type: ProjectBlockType) => {
    if (SINGLETON_BLOCK_TYPES.has(type)) {
      const existingIndex = findExistingSingletonBlockIndex(blocks, type);
      if (existingIndex >= 0) {
        setIsAddDialogOpen(false);
        setEditingIndex(existingIndex);
        toast.info(`Khối ${type} đã có trên trang — đang mở để chỉnh sửa.`);
        return;
      }
    }
    const newBlock = createDefaultBlock(type);
    const nextIndex = blocks.length;
    markDirty(() => setBlocks((prev) => [...prev, newBlock]));
    setIsAddDialogOpen(false);
    setEditingIndex(nextIndex);
  };

  const existingBlockTypes = new Set<ProjectBlockType>(
    blocks.map((block) => block.type),
  );

  const handleRemoveBlock = (index: number) => {
    const target = blocks[index];
    if (!target) return;
    markDirty(() => setBlocks((prev) => prev.filter((_, idx) => idx !== index)));
    toast.info(`Đã xóa khối ${target.type} khỏi danh sách.`);
  };

  const handleUpdateBlock = (index: number, updated: ProjectBlock) => {
    markDirty(() =>
      setBlocks((prev) => {
        const next = [...prev];
        next[index] = updated;
        return next;
      }),
    );
  };

  const handleCopyLocalDraft = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify({ name, slug, thumbnailUrl, quality, blocks }, null, 2),
      );
      toast.success("Đã sao chép bản nháp cục bộ.");
    } catch {
      toast.error("Không thể sao chép tự động vào clipboard.");
    }
  };

  const handleSaveChanges = (
    requestedPublicationAction: ProjectPublicationAction = "NONE",
  ) => {
    if (isPending) return;

    startTransition(async () => {
      const result = await saveProjectPageAction(project.id, {
        blocks,
        expectedProjectVersion,
        expectedPageVersion,
        requestedPublicationAction,
        metadata: buildProjectMetadataPayload({
          name,
          slug,
          thumbnailUrl,
          quality,
        }),
      });

      if (result.success) {
        setExpectedPageVersion(result.page.version);
        setExpectedProjectVersion(result.project.contentVersion);
        setBlocks(ensureStableBlockIds(result.page.blocks));
        setPersistedSlug(result.project.slug);
        setPublicationStatus(result.project.publicationStatus);
        setPublishedAt(result.project.publishedAt ?? null);
        setHasConflict(false);
        setIsDirty(false);
        setIsRevertDraftDialogOpen(false);
        const successMessage: Record<ProjectPublicationAction, string> = {
          PUBLISH: "Đã xuất bản dự án.",
          ARCHIVE: "Đã lưu trữ dự án.",
          RESTORE_DRAFT: "Đã chuyển dự án về bản nháp.",
          NONE: `Đã lưu cấu trúc trang thành công (Phiên bản v${result.page.version}).`,
        };
        toast.success(successMessage[requestedPublicationAction]);
        router.refresh();
        return;
      }

      setIsRevertDraftDialogOpen(false);
      if (result.conflict) setHasConflict(true);
      toast.error(result.error);
    });
  };

  const handleDeleteDraft = () => {
    startTransition(async () => {
      try {
        await deleteDraftProject(project.id);
        toast.success("Đã xóa vĩnh viễn bản nháp.");
        router.push("/admin/projects");
        router.refresh();
      } catch {
        toast.error("Không thể xóa dự án. Chỉ bản nháp mới được xóa.");
      }
    });
  };

  const activeBlock = editingIndex !== null ? (blocks[editingIndex] ?? null) : null;
  const mediaScope = useMemo(
    () => ({
      entityType: "PROJECT" as const,
      entityId: project.id,
      label: name || project.name,
    }),
    [name, project.id, project.name],
  );

  return (
    <MediaScopeProvider value={mediaScope}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link
            href="/admin/projects"
            className="hover:text-[#1F3A32] transition-colors"
          >
            Dự án
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="text-slate-900 font-medium">{name}</span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
            v{expectedPageVersion}
          </span>
          {isDirty && (
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
              Chưa lưu thay đổi
            </span>
          )}
          {showMockData && (
            <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
          )}
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/admin/projects/${project.id}/preview`}
            target="_blank"
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 text-slate-700 transition-all"
          >
            <Eye size={16} aria-hidden="true" /> Xem trang dự án
          </Link>
          {publicationStatus === "PUBLISHED" && (
            <Link
              href={`/projects/${slug}`}
              target="_blank"
              className="flex items-center gap-2 px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-medium hover:bg-emerald-50 text-emerald-700 transition-all"
            >
              <Eye size={16} aria-hidden="true" /> Xem công khai
            </Link>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSaveChanges("NONE")}
            className="flex items-center gap-2 px-4 py-2 bg-[#1F3A32] text-white rounded-lg text-sm font-medium hover:bg-[#162B25] disabled:opacity-60 shadow-lg shadow-[#1F3A32]/10 transition-all cursor-pointer"
          >
            {isPending ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={16} aria-hidden="true" />
            )}
            <span>{isPending ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>
        </div>
      </div>

      {hasConflict && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p className="font-semibold">Có phiên bản mới hơn trên máy chủ.</p>
          <p className="mt-1">
            Bản nháp trên màn hình vẫn được giữ. Hãy sao chép trước khi tải lại
            nếu bạn cần đối chiếu thay đổi.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void handleCopyLocalDraft();
              }}
              className="rounded-lg border border-amber-400 bg-white px-3 py-2 font-medium"
            >
              Sao chép bản nháp
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-amber-900 px-3 py-2 font-medium text-white"
            >
              Tải dữ liệu mới
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <ProjectBlocksPanel
            blocks={blocks}
            onDragEnd={handleDragEnd}
            onOpenAddDialog={() => setIsAddDialogOpen(true)}
            onEditBlock={setEditingIndex}
            onRemoveBlock={handleRemoveBlock}
          />
        </div>

        <div className="lg:col-span-7 space-y-6">
          <ProjectIdentityCard
            name={name}
            slug={slug}
            thumbnailUrl={thumbnailUrl}
            publicationStatus={publicationStatus}
            canPublish={canPublish}
            canDeleteDraft={canDeleteDraft}
            isPending={isPending}
            hasQualityIssues={qualityIssues.length > 0}
            onNameChange={(nextName) => markDirty(() => setName(nextName))}
            onSlugChange={(nextSlug) => markDirty(() => setSlug(nextSlug))}
            onThumbnailChange={(url) => markDirty(() => setThumbnailUrl(url))}
            onPublicationAction={handleSaveChanges}
            onOpenRevertToDraftDialog={() => setIsRevertDraftDialogOpen(true)}
            onOpenDeleteDialog={() => setIsDeleteDialogOpen(true)}
          />

          <ProjectQualityEditor
            value={quality}
            issues={qualityIssues}
            onChange={(patch) =>
              markDirty(() =>
                setQuality((current) => ({ ...current, ...patch })),
              )
            }
          />
        </div>
      </div>

      <ProjectSalesPoliciesPanel
        projectId={project.id}
        initialPolicies={initialSalesPolicies}
        canPublish={canPublish}
        canDeleteDraft={canDeleteDraft}
      />

      {isDirty && (
        <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1F3A32]/25 bg-white/95 px-5 py-3 shadow-lg backdrop-blur-md">
          <p className="text-xs font-medium text-slate-700">
            Bạn đang có thay đổi chưa lưu trên hồ sơ{" "}
            <strong className="font-semibold text-slate-900">{name}</strong>.
          </p>
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSaveChanges("NONE")}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1F3A32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162B25] disabled:opacity-60 cursor-pointer"
          >
            {isPending ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={14} aria-hidden="true" />
            )}
            <span>{isPending ? "Đang lưu..." : "Lưu thay đổi ngay"}</span>
          </button>
        </div>
      )}

      <AddBlockDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSelectType={handleAddBlock}
        existingBlockTypes={existingBlockTypes}
      />

      <ConfirmRevertToDraftDialog
        open={isRevertDraftDialogOpen}
        entityLabel="dự án"
        entityTitle={name || project.name}
        publicPath={`/projects/${persistedSlug}`}
        isPending={isPending}
        onOpenChange={setIsRevertDraftDialogOpen}
        onConfirm={() => handleSaveChanges("RESTORE_DRAFT")}
      />

      <DeleteDraftDialog
        open={isDeleteDialogOpen}
        slug={slug}
        isPending={isPending}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDeleteDraft}
      />

      <BlockEditorDialog
        block={activeBlock}
        open={editingIndex !== null}
        onOpenChange={(open) => {
          if (!open) setEditingIndex(null);
        }}
        onSave={(updatedBlock) => {
          if (editingIndex !== null) {
            handleUpdateBlock(editingIndex, updatedBlock);
          }
        }}
      />
      </div>
    </MediaScopeProvider>
  );
}
