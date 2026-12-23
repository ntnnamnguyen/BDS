import Link from "next/link";
import { Image as ImageIcon, Search } from "lucide-react";

import { MediaLibraryClient } from "@/app/(admin)/admin/media/_components/MediaLibraryClient";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { getAdminMedia } from "@/features/media/api.server";
import {
  MEDIA_FOLDER_LABELS,
  MEDIA_FOLDERS,
  type MediaItem,
} from "@/features/media/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";
import { buildQueryHref } from "@/lib/format";

export const dynamic = "force-dynamic";

interface AdminMediaPageProps {
  searchParams?: Promise<{
    folder?: string;
    search?: string;
    usage?: string;
    page?: string;
  }>;
}

export default async function AdminMediaPage({
  searchParams,
}: AdminMediaPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const activeFolder = resolvedParams.folder?.trim() || undefined;
  const searchQuery = resolvedParams.search?.trim() || undefined;
  const activeUsage: "all" | "unused" =
    resolvedParams.usage === "unused" ? "unused" : "all";
  const usageParam = activeUsage === "unused" ? "unused" : undefined;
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
      usage: activeUsage,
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
      <AdminPageHeader
        title="Thư viện Media (Cloudflare R2)"
        description="Quản lý tập trung hình ảnh phối cảnh, mặt bằng và tài liệu PDF trên Cloudflare R2"
        usingMock={usingMock}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF3F0] px-3 py-1 text-xs font-bold text-[#1F3A32] border border-[#C5D8CF]">
            <ImageIcon size={14} aria-hidden="true" />
            {totalItems} tệp
          </span>
        }
        actions={
          <form action="/admin/media" method="GET" className="flex flex-wrap items-center gap-2">
            {activeFolder && (
              <input type="hidden" name="folder" value={activeFolder} />
            )}
            {usageParam && (
              <input type="hidden" name="usage" value={usageParam} />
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
                className="w-64 max-w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
            >
              Tìm
            </button>
            {(activeFolder || searchQuery || usageParam) && (
              <Link
                href="/admin/media"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Xóa lọc
              </Link>
            )}
          </form>
        }
      />

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildQueryHref("/admin/media", {
              search: searchQuery,
              usage: usageParam,
            })}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
              !activeFolder
                ? "bg-[#1F3A32] text-white border-[#1F3A32] shadow-xs"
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
                href={buildQueryHref("/admin/media", {
                  folder,
                  search: searchQuery,
                  usage: usageParam,
                })}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
                  isActive
                    ? "bg-[#1F3A32] text-white border-[#1F3A32] shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {MEDIA_FOLDER_LABELS[folder]}
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildQueryHref("/admin/media", {
              folder: activeFolder,
              search: searchQuery,
            })}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
              activeUsage === "all"
                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Tất cả
          </Link>
          <Link
            href={buildQueryHref("/admin/media", {
              folder: activeFolder,
              search: searchQuery,
              usage: "unused",
            })}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
              activeUsage === "unused"
                ? "bg-amber-700 text-white border-amber-700 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Chưa sử dụng
          </Link>
        </div>
      </div>

      {backendError && (
        <AdminErrorAlert
          title="Không tải được thư viện Media từ backend."
          message={backendError}
        />
      )}

      <MediaLibraryClient
        key={`${currentPage}-${activeFolder ?? "all"}-${activeUsage}-${searchQuery ?? ""}-${items.length}`}
        initialItems={items}
      />

      <PaginationBar
        page={currentPage}
        totalPages={totalPages}
        total={totalItems}
        itemLabel="tệp"
        hrefForPage={(page) =>
          buildQueryHref("/admin/media", {
            folder: activeFolder,
            search: searchQuery,
            usage: usageParam,
            page,
          })
        }
      />
    </div>
  );
}
