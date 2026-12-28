"use client";

import Link from "next/link";
import { AlertTriangle, Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { MediaItem, MediaUsageReference } from "@/features/media/schemas";

export interface MediaUsageModalState {
  item: MediaItem;
  references: MediaUsageReference[];
  loading: boolean;
  deleteBlocked?: boolean;
}

export function MediaUsageDialog({
  usageTarget,
  onClose,
}: {
  usageTarget: MediaUsageModalState | null;
  onClose: () => void;
}) {
  const fileName =
    usageTarget?.item.title ||
    usageTarget?.item.fileName ||
    usageTarget?.item.publicId ||
    "";

  return (
    <Dialog
      open={usageTarget !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="bg-white p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900">
            {usageTarget?.deleteBlocked && (
              <AlertTriangle
                size={18}
                className="text-amber-600"
                aria-hidden="true"
              />
            )}
            {usageTarget?.deleteBlocked
              ? "Không thể xóa tệp đang được sử dụng"
              : "Phạm vi sử dụng tệp Media"}
          </DialogTitle>
          <DialogDescription>
            {usageTarget?.deleteBlocked
              ? `Tệp "${fileName}" đang được gắn vào các nội dung sau. Hãy gỡ hoặc thay thế tệp trong nội dung trước khi xóa.`
              : `Danh sách nội dung đang tham chiếu "${fileName}".`}
          </DialogDescription>
        </DialogHeader>

        {usageTarget?.loading ? (
          <div className="flex items-center justify-center py-8 text-sm text-slate-500 gap-2">
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            Đang kiểm tra tham chiếu...
          </div>
        ) : usageTarget && usageTarget.references.length === 0 ? (
          <p className="py-4 text-sm text-slate-600">
            Tệp này hiện không được sử dụng trong nội dung nào.
          </p>
        ) : (
          <ul className="max-h-72 space-y-2 overflow-y-auto py-2">
            {usageTarget?.references.map((reference) => {
              const isArticle = reference.entityType === "ARTICLE";
              const href = isArticle
                ? `/admin/content/${reference.projectId}/edit`
                : `/admin/projects/${reference.projectId}/edit`;
              const actionLabel = isArticle ? "Mở bài viết" : "Mở dự án";
              return (
                <li
                  key={`${reference.entityType ?? "PROJECT"}:${reference.projectId}`}
                  className="flex items-center justify-between gap-3 rounded-[4px] border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">
                      {reference.projectName}{" "}
                      <span className="ml-1 text-[11px] font-mono text-slate-500">
                        ({reference.publicationStatus})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Vị trí: {reference.locations.join(", ")}
                    </p>
                  </div>
                  <Link
                    href={href}
                    className="shrink-0 rounded-[4px] border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#1F3A32] hover:bg-[#EDF3F0]"
                  >
                    {actionLabel}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <DialogFooter>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[4px] bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Đóng
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
