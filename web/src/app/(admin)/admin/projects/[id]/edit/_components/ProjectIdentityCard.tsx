"use client";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type {
  ProjectPublicationAction,
  PublicationStatus,
} from "@/features/projects/schemas";

interface ProjectIdentityCardProps {
  name: string;
  slug: string;
  thumbnailUrl: string;
  publicationStatus: PublicationStatus;
  canPublish: boolean;
  canDeleteDraft: boolean;
  isPending: boolean;
  hasQualityIssues: boolean;
  onNameChange: (name: string) => void;
  onSlugChange: (slug: string) => void;
  onThumbnailChange: (url: string) => void;
  onPublicationAction: (action: ProjectPublicationAction) => void;
  onOpenRevertToDraftDialog: () => void;
  onOpenDeleteDialog: () => void;
}

export function ProjectIdentityCard({
  name,
  slug,
  thumbnailUrl,
  publicationStatus,
  canPublish,
  canDeleteDraft,
  isPending,
  hasQualityIssues,
  onNameChange,
  onSlugChange,
  onThumbnailChange,
  onPublicationAction,
  onOpenRevertToDraftDialog,
  onOpenDeleteDialog,
}: ProjectIdentityCardProps) {
  return (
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
            onChange={(event) => onNameChange(event.target.value)}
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
              onChange={(event) => onSlugChange(event.target.value)}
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
                  disabled={isPending || hasQualityIssues}
                  onClick={() => onPublicationAction("PUBLISH")}
                  className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  title={
                    hasQualityIssues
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
                  onClick={onOpenDeleteDialog}
                  className="rounded-lg border border-red-200 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                >
                  Xóa bản nháp
                </button>
              )}
            </>
          )}
          {publicationStatus === "PUBLISHED" && canPublish && (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={onOpenRevertToDraftDialog}
                className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
              >
                Chuyển về bản nháp
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => onPublicationAction("ARCHIVE")}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Lưu trữ
              </button>
            </>
          )}
          {publicationStatus === "ARCHIVED" && canPublish && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => onPublicationAction("RESTORE_DRAFT")}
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
          onChange={onThumbnailChange}
          folder="projects"
          recommendedAspect="landscape-16-10"
          placeholder="Chọn từ Thư viện hoặc Tải ảnh lên..."
        />
      </div>
    </div>
  );
}
