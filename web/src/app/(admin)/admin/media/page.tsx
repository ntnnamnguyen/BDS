import Link from "next/link";
import { Image as ImageIcon, Search } from "lucide-react";

import { MediaLibraryClient } from "@/app/(admin)/admin/media/_components/MediaLibraryClient";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminMedia } from "@/features/media/api.server";
import {
  MEDIA_FOLDER_LABELS,
  MEDIA_FOLDERS,
  type MediaItem,
} from "@/features/media/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

interface AdminMediaPageProps {
  searchParams?: Promise<{
    folder?: string;
    search?: string;
    page?: string;
  }>;
}

function buildFilterHref(params: {
  folder?: string;
  search?: string;
  page?: number;
}): string {
  const query = new URLSearchParams();
  if (params.folder) query.set("folder", params.folder);
  if (params.search) query.set("search", params.search);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `/admin/media?${qs}` : "/admin/media";
}

export default async function AdminMediaPage({
  searchParams,
}: AdminMediaPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const activeFolder = resolvedParams.folder?.trim() || undefined;
  const searchQuery = resolvedParams.search?.trim() || undefined;
  const parsedPage = Number(resolvedParams.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let items: MediaItem[] = [];
  let totalItems = 0;
  let totalPages = 1;
  let usingMock = false;
  let backendError: string | null = null;

  try {
    const result = await getAdminMedia({
      page: currentPage,
      limit: 24,
      folder: activeFolder,
      search: searchQuery,
    });
    items = result.response.data;
    totalItems = result.response.meta.total;
    totalPages = result.response.meta.totalPages;
    usingMock = result.usingMock;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-800">
              Thư viện Media (Cloudflare R2)
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
              <ImageIcon size={14} aria-hidden="true" />
              {totalItems} tệp
            </span>
            {usingMock && (
              <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
            )}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Quản lý tập trung hình ảnh phối cảnh, mặt bằng và tài liệu PDF trên Cloudflare R2
          </p>
        </div>

        {/* Search box */}
        <form action="/admin/media" method="GET" className="flex flex-wrap items-center gap-2">
          {activeFolder && (
            <input type="hidden" name="folder" value={activeFolder} />
          )}
          <div className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              name="search"
              aria-label="Tìm tên file hoặc publicId"
              defaultValue={searchQuery ?? ""}
              placeholder="Tìm tên file, publicId..."
              className="w-64 max-w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Tìm
          </button>
          {(activeFolder || searchQuery) && (
            <Link
              href="/admin/media"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Xóa lọc
            </Link>
          )}
        </form>
      </div>

      {/* Bộ lọc theo Folder */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={buildFilterHref({ search: searchQuery })}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
            !activeFolder
              ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Tất cả thư mục
        </Link>
        {MEDIA_FOLDERS.map((folder) => {
          const isActive = activeFolder === folder;
          return (
            <Link
              key={folder}
              href={buildFilterHref({ folder, search: searchQuery })}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
                isActive
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {MEDIA_FOLDER_LABELS[folder]}
            </Link>
          );
        })}
      </div>

      {backendError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          <p className="font-semibold">Không tải được thư viện Media từ backend.</p>
          <p className="mt-1 text-xs text-red-600">{backendError}</p>
        </div>
      )}

      <MediaLibraryClient
        key={`${currentPage}-${activeFolder ?? "all"}-${searchQuery ?? ""}-${items.length}`}
        initialItems={items}
      />

      <PaginationBar
        page={currentPage}
        totalPages={totalPages}
        total={totalItems}
        itemLabel="tệp"
        hrefForPage={(page) =>
          buildFilterHref({ folder: activeFolder, search: searchQuery, page })
        }
      />
    </div>
  );
}
