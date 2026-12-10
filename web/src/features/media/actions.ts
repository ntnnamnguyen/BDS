"use server";

import { revalidatePath } from "next/cache";

import {
  deleteAdminMedia,
  getAdminMedia,
  getAdminMediaUsage,
  reconcileAdminMedia,
  uploadAdminMedia,
} from "@/features/media/api.server";
import type {
  MediaItem,
  MediaUsageReference,
  MediaUsageSummary,
} from "@/features/media/schemas";
import { getApiErrorMessage, isApiError } from "@/lib/api/errors";
import type { ActionResult, PaginationMeta } from "@/lib/api/schemas";

export type ListMediaActionResult =
  | {
      success: true;
      items: MediaItem[];
      meta: PaginationMeta;
    }
  | {
      success: false;
      error: string;
    };

export async function listMediaAction(
  input?:
    | string
    | { folder?: string; search?: string; page?: number; limit?: number },
): Promise<ListMediaActionResult> {
  const params = typeof input === "string" ? { folder: input } : (input ?? {});
  try {
    const result = await getAdminMedia({
      page: params.page ?? 1,
      limit: params.limit ?? 24,
      folder: params.folder?.trim() || undefined,
      search: params.search?.trim() || undefined,
    });
    return {
      success: true,
      items: result.response.data,
      meta: result.response.meta,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể tải danh sách thư viện Media."),
    };
  }
}

export type UploadMediaActionResult =
  | {
      success: true;
      media: MediaItem;
    }
  | {
      success: false;
      error: string;
      code?: string;
    };

export async function uploadMediaAction(
  formData: FormData,
): Promise<UploadMediaActionResult> {
  const fileEntry = formData.get("file");
  const folderEntry = formData.get("folder");
  const folder =
    typeof folderEntry === "string" && folderEntry.trim().length > 0
      ? folderEntry.trim()
      : undefined;

  if (!(fileEntry instanceof File) || fileEntry.size <= 0) {
    return {
      success: false,
      code: "MEDIA_FILE_EMPTY",
      error: "Vui lòng chọn một tệp hình ảnh hoặc PDF hợp lệ để tải lên.",
    };
  }

  if (fileEntry.size > 15 * 1024 * 1024) {
    return {
      success: false,
      code: "MEDIA_FILE_TOO_LARGE",
      error: "Dung lượng tệp vượt quá giới hạn 15MB.",
    };
  }

  if (fileEntry.type === "image/svg+xml") {
    return {
      success: false,
      code: "MEDIA_UNSUPPORTED_TYPE",
      error: "Định dạng SVG đã bị tắt vì lý do bảo mật. Vui lòng dùng JPG, PNG, WEBP, AVIF, GIF hoặc PDF.",
    };
  }

  try {
    const media = await uploadAdminMedia(fileEntry, folder);
    revalidatePath("/admin/media");
    return {
      success: true,
      media,
    };
  } catch (error: unknown) {
    return {
      success: false,
      code: isApiError(error) ? error.code : undefined,
      error: getApiErrorMessage(
        error,
        "Không thể tải tệp lên Cloudflare R2 lúc này. Vui lòng kiểm tra cấu hình.",
      ),
    };
  }
}

export type MediaUsageActionResult =
  | { success: true; usage: MediaUsageSummary }
  | { success: false; error: string };

export async function getMediaUsageAction(
  id: string,
): Promise<MediaUsageActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return { success: false, error: "Thiếu mã tệp media." };
  }
  try {
    const usage = await getAdminMediaUsage(cleanId);
    return { success: true, usage };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể kiểm tra mức độ sử dụng media."),
    };
  }
}

export type DeleteMediaActionResult =
  | { success: true }
  | {
      success: false;
      error: string;
      code?: string;
      references?: MediaUsageReference[];
    };

export async function deleteMediaAction(
  id: string,
  options?: { force?: boolean },
): Promise<DeleteMediaActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return {
      success: false,
      error: "Thiếu mã tệp media cần xóa.",
    };
  }

  try {
    await deleteAdminMedia(cleanId, options);
    revalidatePath("/admin/media");
    return { success: true };
  } catch (error: unknown) {
    const details =
      isApiError(error) &&
      error.details &&
      typeof error.details === "object" &&
      "references" in error.details &&
      Array.isArray((error.details as { references?: unknown }).references)
        ? ((error.details as { references: MediaUsageReference[] }).references)
        : undefined;

    return {
      success: false,
      code: isApiError(error) ? error.code : undefined,
      references: details,
      error: getApiErrorMessage(error, "Không thể xóa tệp media lúc này."),
    };
  }
}

export async function reconcileMediaAction(id: string): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return { success: false, error: "Thiếu mã tệp media." };
  }
  try {
    await reconcileAdminMedia(cleanId);
    revalidatePath("/admin/media");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể đồng bộ xóa tệp media lúc này."),
    };
  }
}
