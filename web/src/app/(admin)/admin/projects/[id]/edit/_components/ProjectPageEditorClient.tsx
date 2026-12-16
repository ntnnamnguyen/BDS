"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import {
  BadgePercent,
  Building2,
  Calculator,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  ListOrdered,
  Loader2,
  MapPin,
  Plus,
  Save,
  Settings2,
  Trash2,
  Type,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import {
  deleteDraftProject,
  saveProjectPageAction,
} from "@/features/projects/actions";
import { getProjectCompletenessIssues } from "@/features/projects/completeness";
import { normalizeLegalDossier } from "@/features/projects/legal-dossier";
import { normalizeProjectTags } from "@/features/projects/tags";
import type {
  ProjectBlock,
  ProjectBlockType,
  ProjectDetail,
  ProjectPublicationAction,
} from "@/features/projects/schemas";

import {
  CREATABLE_BLOCK_TYPES,
  createDefaultBlock,
  getBlockSummary,
  getBlockTitle,
  UNRENDERED_LEGACY_BLOCK_TYPES,
} from "./block-defaults";
import { BlockEditorDialog } from "./BlockEditorDialog";
import {
  ProjectQualityEditor,
  type ProjectQualityDraft,
} from "./ProjectQualityEditor";

const blockIcons: Record<string, React.ReactNode> = {
  HERO: <ImageIcon size={18} />,
  PROJECT_OVERVIEW: <Building2 size={18} />,
  LOCATION: <MapPin size={18} />,
  LOCATION_MAP: <MapPin size={18} />,
  FACILITIES_GRID: <LayoutGrid size={18} />,
  IMAGE_GALLERY: <ImageIcon size={18} />,
  RICH_TEXT: <Type size={18} />,
  PRICING_TABLE: <ListOrdered size={18} />,
  FLOOR_PLAN: <FileText size={18} />,
  TIMELINE_PROGRESS: <Clock size={18} />,
  FINANCIAL_LAB: <Calculator size={18} />,
  SALES_POLICY: <BadgePercent size={18} />,
};

function ensureStableBlockIds(blocks: readonly ProjectBlock[]): ProjectBlock[] {
  return blocks.map((block, index) => {
    if (block.id && block.id.trim().length > 0) return block;
    return {
      ...block,
      id: `block-${block.type.toLowerCase()}-${index + 1}`,
    };
  });
}

function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

function toIsoDate(value: string): string | null {
  return value ? `${value}T00:00:00.000Z` : null;
}

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function toNullableBillion(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

interface ProjectPageEditorClientProps {
  project: ProjectDetail;
  showMockData: boolean;
  canPublish?: boolean;
  canDeleteDraft?: boolean;
}

export function ProjectPageEditorClient({
  project,
  showMockData,
  canPublish = true,
  canDeleteDraft = true,
}: ProjectPageEditorClientProps) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<ProjectBlock[]>(() =>
    ensureStableBlockIds(project.page?.blocks ?? []),
  );
  const [expectedVersion, setExpectedVersion] = useState<number>(
    project.page?.version ?? 1,
  );
  const [expectedProjectVersion, setExpectedProjectVersion] = useState<number>(
    project.contentVersion,
  );
  const [name, setName] = useState<string>(project.name);
  const [slug, setSlug] = useState<string>(project.slug);
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(
    project.thumbnailUrl ?? "",
  );
  const [quality, setQuality] = useState<ProjectQualityDraft>(() => ({
    description: project.description ?? "",
    location: project.location ?? "",
    productType: project.productType ?? "APARTMENT",
    priceRange: project.priceRange ?? "",
    minPriceBillion:
      project.minPriceBillion !== null && project.minPriceBillion !== undefined
        ? String(project.minPriceBillion)
        : "",
    maxPriceBillion:
      project.maxPriceBillion !== null && project.maxPriceBillion !== undefined
        ? String(project.maxPriceBillion)
        : "",
    photoTakenAt: project.photoTakenAt ?? "",
    priceAsOf: toDateInput(project.priceAsOf),
    salesStatus: project.salesStatus ?? "COMING_SOON",
    legalStatus: project.legalStatus ?? "",
    legalSourceUrl: project.legalSourceUrl ?? "",
    legalCheckedAt: toDateInput(project.legalCheckedAt),
    legalDossier: project.legalDossier
      ? normalizeLegalDossier(project.legalDossier)
      : null,
    expectedYield: project.expectedYield ?? "",
    yieldAssumptions: project.yieldAssumptions ?? "",
    analystName: project.analystName ?? "",
    reviewerName: project.reviewerName ?? "",
    pros: project.analysis?.pros.join("\n") ?? "",
    cons: project.analysis?.cons.join("\n") ?? "",
    notSuitableFor: (project.analysis?.notSuitableFor ?? []).join("\n"),
    investmentTarget: project.analysis?.investmentTarget ?? "",
    commercialDisclosure: project.commercialDisclosure ?? "",
    imageRightsConfirmed: project.imageRightsConfirmed,
    seoTitle: project.seoTitle ?? "",
    seoDescription: project.seoDescription ?? "",
    featured: project.featured,
    sortOrder: project.sortOrder,
    features: (project.features ?? []).join("\n"),
    tags: normalizeProjectTags(project.tags),
  }));
  const [publicationStatus, setPublicationStatus] = useState(
    project.publicationStatus,
  );
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [hasConflict, setHasConflict] = useState<boolean>(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState<boolean>(false);
  const [isPending, startTransition] = useTransition();

  const qualityIssues = getProjectCompletenessIssues({
    ...project,
    name,
    slug,
    thumbnailUrl: thumbnailUrl.trim() || null,
    description: quality.description.trim() || null,
    location: quality.location.trim() || null,
    productType: quality.productType,
    priceRange: quality.priceRange.trim() || null,
    minPriceBillion: toNullableBillion(quality.minPriceBillion),
    maxPriceBillion: toNullableBillion(quality.maxPriceBillion),
    photoTakenAt: quality.photoTakenAt.trim() || null,
    priceAsOf: toIsoDate(quality.priceAsOf),
    salesStatus: quality.salesStatus,
    legalStatus: quality.legalStatus.trim() || null,
    legalSourceUrl: quality.legalSourceUrl.trim() || null,
    legalCheckedAt: toIsoDate(quality.legalCheckedAt),
    legalDossier: quality.legalDossier
      ? normalizeLegalDossier(quality.legalDossier)
      : null,
    expectedYield: quality.expectedYield.trim() || null,
    yieldAssumptions: quality.yieldAssumptions.trim() || null,
    analystName: quality.analystName.trim() || null,
    reviewerName: quality.reviewerName.trim() || null,
    commercialDisclosure: quality.commercialDisclosure.trim() || null,
    imageRightsConfirmed: quality.imageRightsConfirmed,
    analysis: {
      pros: splitLines(quality.pros),
      cons: splitLines(quality.cons),
      notSuitableFor: splitLines(quality.notSuitableFor),
      investmentTarget: quality.investmentTarget.trim(),
    },
  });

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;
    if (sourceIndex === destinationIndex) return;

    setBlocks((prev) => {
      const reordered = Array.from(prev);
      const [moved] = reordered.splice(sourceIndex, 1);
      if (!moved) return prev;
      reordered.splice(destinationIndex, 0, moved);
      return reordered;
    });
    setIsDirty(true);
  };

  const handleAddBlock = (type: ProjectBlockType) => {
    const newBlock = createDefaultBlock(type);
    const nextIndex = blocks.length;
    setBlocks((prev) => [...prev, newBlock]);
    setIsDirty(true);
    setIsAddDialogOpen(false);
    setEditingIndex(nextIndex);
  };

  const handleRemoveBlock = (index: number) => {
    const target = blocks[index];
    if (!target) return;
    setBlocks((prev) => prev.filter((_, idx) => idx !== index));
    setIsDirty(true);
    toast.info(`Đã xóa khối ${target.type} khỏi danh sách.`);
  };

  const handleUpdateBlock = (index: number, updated: ProjectBlock) => {
    setBlocks((prev) => {
      const next = [...prev];
      next[index] = updated;
      return next;
    });
    setIsDirty(true);
  };

  const handleSaveChanges = (
    requestedPublicationAction: ProjectPublicationAction = "NONE",
  ) => {
    if (isPending) return;

    startTransition(async () => {
      const result = await saveProjectPageAction(project.id, {
        blocks,
        expectedProjectVersion,
        expectedPageVersion: expectedVersion,
        requestedPublicationAction,
        metadata: {
          name,
          slug,
          thumbnailUrl: thumbnailUrl.trim() || null,
          description: quality.description.trim() || null,
          location: quality.location.trim() || null,
          productType: quality.productType,
          priceRange: quality.priceRange.trim() || null,
          minPriceBillion: toNullableBillion(quality.minPriceBillion),
          maxPriceBillion: toNullableBillion(quality.maxPriceBillion),
          photoTakenAt: quality.photoTakenAt.trim() || null,
          priceAsOf: toIsoDate(quality.priceAsOf),
          salesStatus: quality.salesStatus,
          legalStatus: quality.legalStatus.trim() || null,
          legalSourceUrl: quality.legalSourceUrl.trim() || null,
          legalCheckedAt: toIsoDate(quality.legalCheckedAt),
          legalDossier: quality.legalDossier
            ? normalizeLegalDossier(quality.legalDossier)
            : null,
          expectedYield: quality.expectedYield.trim() || null,
          yieldAssumptions: quality.yieldAssumptions.trim() || null,
          analystName: quality.analystName.trim() || null,
          reviewerName: quality.reviewerName.trim() || null,
          commercialDisclosure: quality.commercialDisclosure.trim() || null,
          imageRightsConfirmed: quality.imageRightsConfirmed,
          analysis: {
            pros: splitLines(quality.pros),
            cons: splitLines(quality.cons),
            notSuitableFor: splitLines(quality.notSuitableFor),
            investmentTarget: quality.investmentTarget.trim(),
          },
          seoTitle: quality.seoTitle.trim() || null,
          seoDescription: quality.seoDescription.trim() || null,
          featured: quality.featured,
          sortOrder: quality.sortOrder,
          features: splitLines(quality.features),
          tags: normalizeProjectTags(quality.tags),
        },
      });

      if (result.success) {
        setExpectedVersion(result.page.version);
        setExpectedProjectVersion(result.project.contentVersion);
        setBlocks(ensureStableBlockIds(result.page.blocks));
        setPublicationStatus(result.project.publicationStatus);
        setHasConflict(false);
        setIsDirty(false);
        toast.success(
          `Đã lưu cấu trúc trang thành công (Phiên bản v${result.page.version}).`,
        );
        router.refresh();
        return;
      }

      if (result.conflict) setHasConflict(true);
      toast.error(result.error);
    });
  };

  const activeBlock = editingIndex !== null ? (blocks[editingIndex] ?? null) : null;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      {/* --- HEADER --- */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link
            href="/admin/projects"
            className="hover:text-[#1F3A32] transition-colors"
          >
            Dự án
          </Link>
          <ChevronRight size={14} />
          <span className="text-slate-900 font-medium">{name}</span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
            v{expectedVersion}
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
            <Eye size={16} /> Xem trang dự án
          </Link>
          {publicationStatus === "PUBLISHED" && (
            <Link
              href={`/projects/${slug}`}
              target="_blank"
              className="flex items-center gap-2 px-4 py-2 bg-white border border-emerald-200 rounded-lg text-sm font-medium hover:bg-emerald-50 text-emerald-700 transition-all"
            >
              <Eye size={16} /> Xem công khai
            </Link>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleSaveChanges("NONE")}
            className="flex items-center gap-2 px-4 py-2 bg-[#1F3A32] text-white rounded-lg text-sm font-medium hover:bg-[#162B25] disabled:opacity-60 shadow-lg shadow-[#1F3A32]/10 transition-all cursor-pointer"
          >
            {isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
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
                void navigator.clipboard.writeText(
                  JSON.stringify({ name, slug, thumbnailUrl, quality, blocks }, null, 2),
                );
                toast.success("Đã sao chép bản nháp cục bộ.");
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
        {/* --- CỘT TRÁI (5/12): QUẢN LÝ BLOCKS (DRAG & DROP) --- */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Cấu trúc trang (Blocks)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Kéo thả biểu tượng nắm tay bên trái để sắp xếp thứ tự hiển thị
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddDialogOpen(true)}
                className="flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-bold text-[#1F3A32] hover:bg-[#DCEAE3] uppercase tracking-wider transition-colors cursor-pointer shrink-0"
              >
                <Plus size={14} /> Thêm Block
              </button>
            </div>

            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="project-page-blocks">
                {(provided) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className="space-y-3"
                  >
                    {blocks.map((block, index) => {
                      const draggableId =
                        block.id || `block-${block.type}-${index}`;

                      return (
                        <Draggable
                          key={draggableId}
                          draggableId={draggableId}
                          index={index}
                        >
                          {(draggableProvided, snapshot) => (
                            <div
                              ref={draggableProvided.innerRef}
                              {...draggableProvided.draggableProps}
                              className={`group flex items-center justify-between p-3.5 border rounded-xl transition-all ${
                                snapshot.isDragging
                                  ? "bg-white border-[#1F3A32] shadow-xl ring-2 ring-[#1F3A32]/20 z-20"
                                  : "bg-slate-50 border-slate-100 hover:border-[#8DB3A4] hover:bg-white hover:shadow-md"
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                                <div
                                  {...draggableProvided.dragHandleProps}
                                  className="cursor-grab active:cursor-grabbing text-slate-300 group-hover:text-slate-500 transition-colors p-1 -ml-1"
                                  title="Kéo để đổi vị trí"
                                >
                                  <GripVertical size={20} />
                                </div>
                                <div className="w-10 h-10 rounded-lg bg-white border border-slate-100 flex items-center justify-center text-[#1F3A32] shadow-sm shrink-0">
                                  {blockIcons[block.type] || (
                                    <Settings2 size={18} />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                    <span className="text-[10px] font-bold text-[#1F3A32] uppercase tracking-widest leading-none">
                                      {block.type}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      #{index + 1}
                                    </span>
                                    {UNRENDERED_LEGACY_BLOCK_TYPES.has(block.type) && (
                                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                        Legacy · không hiển thị công khai
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm font-bold text-slate-700 truncate">
                                    {getBlockTitle(block)}
                                  </div>
                                  <div className="text-xs text-slate-400 truncate mt-0.5">
                                    {getBlockSummary(block)}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setEditingIndex(index)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#1F3A32] hover:bg-[#EDF3F0] rounded-lg transition-colors cursor-pointer"
                                  title="Chỉnh sửa nội dung Block"
                                >
                                  <Settings2 size={16} />
                                  <span className="hidden xl:inline">
                                    Chỉnh sửa
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveBlock(index)}
                                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                  title="Xóa Block"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      );
                    })}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>

            <button
              type="button"
              onClick={() => setIsAddDialogOpen(true)}
              className="mt-6 w-full p-5 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-2 text-slate-400 hover:border-[#8DB3A4] hover:bg-[#EDF3F0]/50 hover:text-[#1F3A32] transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-[#DCEAE3] group-hover:text-[#1F3A32] transition-colors">
                <Plus size={18} />
              </div>
              <span className="text-sm font-medium">
                Nhấn để thêm khối nội dung mới (Bản đồ POI, Thư viện ảnh, Bảng giá...)
              </span>
            </button>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-sm shadow-[#1F3A32]/10 text-white">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#63A68B]/20 flex items-center justify-center text-[#63A68B]">
                <FileText size={18} />
              </div>
              <h3 className="font-bold text-sm">Hành trình khách hàng</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Dự án BĐS Luxury nên bắt đầu bằng{" "}
              <strong className="text-[#63A68B]">LOCATION</strong> để khẳng định vị
              thế độc tôn, tiếp nối bằng{" "}
              <strong className="text-[#63A68B]">FACILITIES_GRID</strong> &amp;{" "}
              <strong className="text-[#63A68B]">IMAGE_GALLERY</strong> để khơi
              gợi cảm xúc, và kết thúc bằng{" "}
              <strong className="text-[#63A68B]">PRICING_TABLE</strong> /{" "}
              <strong className="text-[#63A68B]">SALES_POLICY</strong>.
            </p>
          </div>
        </div>

        {/* --- CỘT PHẢI (7/12): THÔNG TIN DỰ ÁN & CHẤT LƯỢNG XUẤT BẢN --- */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-100 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-800 text-base">
                  Thông tin dự án &amp; Trạng thái
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cấu hình định danh, đường dẫn URL, trạng thái xuất bản và ảnh đại diện.
                </p>
              </div>
              <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700">
                {publicationStatus}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                  Tên dự án
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setIsDirty(true);
                  }}
                  className="w-full mt-1.5 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20 focus:border-[#1F3A32] transition-all"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                  Slug (Đường dẫn)
                </label>
                <div className="flex items-center gap-1 mt-1.5 p-3 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 font-mono">
                  <span className="shrink-0">/projects/</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setIsDirty(true);
                    }}
                    className="bg-transparent border-none focus:outline-none w-full text-slate-800"
                  />
                </div>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
                Thao tác xuất bản
              </span>
              <div className="flex flex-wrap gap-2">
                {publicationStatus === "DRAFT" && (
                  <>
                    {canPublish && (
                      <button
                        type="button"
                        disabled={isPending || qualityIssues.length > 0}
                        onClick={() => handleSaveChanges("PUBLISH")}
                        className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        title={
                          qualityIssues.length > 0
                            ? "Hoàn tất checklist chất lượng trước khi xuất bản"
                            : "Lưu và xuất bản"
                        }
                      >
                        Xuất bản
                      </button>
                    )}
                    {canDeleteDraft && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setIsDeleteDialogOpen(true)}
                        className="rounded-lg border border-red-200 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                      >
                        Xóa bản nháp
                      </button>
                    )}
                  </>
                )}
                {publicationStatus === "PUBLISHED" && canPublish && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleSaveChanges("ARCHIVE")}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    Lưu trữ
                  </button>
                )}
                {publicationStatus === "ARCHIVED" && canPublish && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleSaveChanges("RESTORE_DRAFT")}
                    className="rounded-lg bg-[#1F3A32] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#162B25] disabled:opacity-50 cursor-pointer"
                  >
                    Khôi phục về bản nháp
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1.5">
                Ảnh đại diện dự án (Thumbnail)
              </label>
              <MediaPickerInput
                value={thumbnailUrl}
                onChange={(url) => {
                  setThumbnailUrl(url);
                  setIsDirty(true);
                }}
                folder="projects"
                placeholder="Chọn từ Thư viện hoặc Tải ảnh lên..."
              />
            </div>
          </div>

          <ProjectQualityEditor
            value={quality}
            issues={qualityIssues}
            onChange={(patch) => {
              setQuality((current) => ({ ...current, ...patch }));
              setIsDirty(true);
            }}
          />
        </div>
      </div>

      {/* Thanh lưu nhanh cố định dưới cùng để thuận tiện khi cuộn dài */}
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
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            <span>{isPending ? "Đang lưu..." : "Lưu thay đổi ngay"}</span>
          </button>
        </div>
      )}

      {/* --- DIALOG CHỌN LOẠI BLOCK MỚI --- */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-2xl bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-800">
              Thêm khối nội dung mới
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Chọn loại Block phù hợp để bổ sung vào trang chi tiết dự án.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 max-h-[65vh] overflow-y-auto pr-1">
            {CREATABLE_BLOCK_TYPES.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => handleAddBlock(item.type)}
                className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-left hover:border-[#1F3A32] hover:bg-[#EDF3F0]/60 transition-all cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EDF3F0] text-[#1F3A32] flex items-center justify-center shrink-0 group-hover:bg-[#1F3A32] group-hover:text-white transition-colors">
                  {blockIcons[item.type] || <Settings2 size={18} />}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800 group-hover:text-[#1F3A32]">
                    {item.label}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* --- DIALOG XÁC NHẬN XÓA BẢN NHÁP --- */}
      <Dialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open);
          if (!open) setDeleteConfirmation("");
        }}
      >
        <DialogContent className="bg-white p-6 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Xóa vĩnh viễn bản nháp</DialogTitle>
            <DialogDescription>
              Thao tác này không thể hoàn tác. Nhập chính xác slug
              <strong className="mx-1 font-mono text-slate-900">{slug}</strong>
              để xác nhận.
            </DialogDescription>
          </DialogHeader>
          <input
            type="text"
            value={deleteConfirmation}
            onChange={(event) => setDeleteConfirmation(event.target.value)}
            autoComplete="off"
            className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
            aria-label="Nhập slug để xác nhận xóa"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsDeleteDialogOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isPending || deleteConfirmation !== slug}
              onClick={() => {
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
              }}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Xóa vĩnh viễn
            </button>
          </div>
        </DialogContent>
      </Dialog>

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
  );
}
