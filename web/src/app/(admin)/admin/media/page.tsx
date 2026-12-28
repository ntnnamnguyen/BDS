import { Image as ImageIcon } from "lucide-react";

import { MediaLibraryClient } from "@/app/(admin)/admin/media/_components/MediaLibraryClient";
import type {
  MediaAreaOption,
  MediaArticleOption,
  MediaProjectOption,
} from "@/app/(admin)/admin/media/_components/MediaMetadataDialog";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getAdminMedia } from "@/features/media/api.server";
import {
  MEDIA_AI_STATUSES,
  MEDIA_ASSET_KINDS,
  MEDIA_ENTITY_TYPES,
  type MediaAiStatus,
  type MediaAssetKind,
  type MediaEntityType,
  type MediaItem,
} from "@/features/media/schemas";
import { HANOI_AREAS } from "@/features/projects/areas";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { PaginationMeta } from "@/lib/api/schemas";
import { withMockFallback } from "@/lib/mock-fallback.server";
import { MOCK_PROJECTS } from "@/lib/mocks/projects";
import { getPrisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";

interface AdminMediaPageProps {
  searchParams?: Promise<{
    folder?: string;
    assetKind?: string;
    aiStatus?: string;
    entityType?: string;
    entityId?: string;
    unscoped?: string;
    search?: string;
    usage?: string;
    page?: string;
  }>;
}

const VALID_ASSET_KINDS = new Set<string>(MEDIA_ASSET_KINDS);
const VALID_AI_STATUSES = new Set<string>(MEDIA_AI_STATUSES);
const VALID_ENTITY_TYPES = new Set<string>(MEDIA_ENTITY_TYPES);

export default async function AdminMediaPage({
  searchParams,
}: AdminMediaPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const activeFolder = resolvedParams.folder?.trim() || undefined;
  const rawAssetKind = resolvedParams.assetKind?.trim().toUpperCase();
  const activeAssetKind =
    rawAssetKind && VALID_ASSET_KINDS.has(rawAssetKind)
      ? (rawAssetKind as MediaAssetKind)
      : undefined;
  const rawAiStatus = resolvedParams.aiStatus?.trim().toUpperCase();
  const activeAiStatus =
    rawAiStatus && VALID_AI_STATUSES.has(rawAiStatus)
      ? (rawAiStatus as MediaAiStatus)
      : undefined;
  const rawEntityType = resolvedParams.entityType?.trim().toUpperCase();
  const activeEntityType =
    rawEntityType && VALID_ENTITY_TYPES.has(rawEntityType)
      ? (rawEntityType as MediaEntityType)
      : undefined;
  const activeEntityId = resolvedParams.entityId?.trim() || undefined;
  const activeUnscoped = resolvedParams.unscoped === "true";
  const searchQuery = resolvedParams.search?.trim() || undefined;
  const activeUsage: "all" | "unused" | "used" =
    resolvedParams.usage === "unused"
      ? "unused"
      : resolvedParams.usage === "used"
        ? "used"
        : "all";
  const parsedPage = Number(resolvedParams.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let items: MediaItem[] = [];
  let meta: PaginationMeta = {
    page: currentPage,
    limit: 24,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };
  let usingMock = false;
  let backendError: string | null = null;

  try {
    const result = await getAdminMedia({
      page: currentPage,
      limit: 24,
      folder: activeFolder,
      assetKind: activeAssetKind,
      aiStatus: activeAiStatus,
      ...(activeUnscoped
        ? { unscoped: true }
        : activeEntityType
          ? {
              entityType: activeEntityType,
              ...(activeEntityId ? { entityId: activeEntityId } : {}),
            }
          : {}),
      search: searchQuery,
      usage: activeUsage,
    });
    items = result.response.data;
    meta = result.response.meta;
    usingMock = result.usingMock;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  let projectOptions: MediaProjectOption[] = [];
  let articleOptions: MediaArticleOption[] = [];
  const areaOptions: MediaAreaOption[] = HANOI_AREAS.map((area) => ({
    key: area.key,
    label: area.label,
  }));

  try {
    const loadedOptions = await withMockFallback(
      async () => {
        const prisma = getPrisma();
        const [projects, articles] = await Promise.all([
          prisma.project.findMany({
            select: { id: true, name: true },
            orderBy: { name: "asc" },
          }),
          prisma.article.findMany({
            select: { id: true, title: true },
            orderBy: { updatedAt: "desc" },
          }),
        ]);
        return { projects, articles };
      },
      () => ({
        projects: MOCK_PROJECTS.map((project) => ({
          id: project.id,
          name: project.name,
        })),
        articles: [],
      }),
    );
    projectOptions = loadedOptions.projects;
    articleOptions = loadedOptions.articles;
  } catch {
    projectOptions = [];
    articleOptions = [];
  }

  const initialScopeMode = activeUnscoped
    ? "UNSCOPED"
    : activeEntityType ?? "ALL";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Thư viện Media (Cloudflare R2 · DAM)"
        description="Quản lý tập trung tài sản theo loại, phạm vi Dự án / Bài viết / Khu vực và trạng thái phân tích AI"
        usingMock={usingMock}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#EDF3F0] px-2.5 py-1 text-xs font-bold text-[#1F3A32] border border-[#C5D8CF] tabular-nums">
            <ImageIcon size={14} aria-hidden="true" />
            {meta.total} tệp
          </span>
        }
      />

      {backendError && (
        <AdminErrorAlert
          title="Không tải được thư viện Media từ backend."
          message={backendError}
        />
      )}

      <MediaLibraryClient
        key={`${meta.page}-${activeFolder ?? ""}-${activeAssetKind ?? ""}-${activeAiStatus ?? ""}-${initialScopeMode}-${activeEntityId ?? ""}-${activeUsage}-${searchQuery ?? ""}`}
        initialItems={items}
        initialMeta={meta}
        projectOptions={projectOptions}
        articleOptions={articleOptions}
        areaOptions={areaOptions}
        initialFilters={{
          scopeMode: initialScopeMode,
          entityId: activeEntityId ?? "",
          assetKind: activeAssetKind ?? "",
          aiStatus: activeAiStatus ?? "",
          usage: activeUsage,
          search: searchQuery ?? "",
        }}
      />
    </div>
  );
}
