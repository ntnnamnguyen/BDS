"use server";

import { revalidatePath } from "next/cache";

import {
  deleteAdminMedia,
  getAdminMedia,
  uploadAdminMedia,
} from "@/features/media/api.server";
import type { MediaItem } from "@/features/media/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { ActionResult } from "@/lib/api/schemas";

export type ListMediaActionResult =
  | {
      success: true;
      items: MediaItem[];
    }
  | {
      success: false;
      error: string;
    };

export async function listMediaAction(
  folder?: string,
): Promise<ListMediaActionResult> {
  try {
    const result = await getAdminMedia({
      page: 1,
      limit: 60,
      folder: folder?.trim() || undefined,
    });
    return {
      success: true,
      items: result.response.data,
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
      error: "Vui lòng chọn một tệp hình ảnh hoặc PDF hợp lệ để tải lên.",
    };
  }

  if (fileEntry.size > 15 * 1024 * 1024) {
    return {
      success: false,
      error: "Dung lượng tệp vượt quá giới hạn 15MB.",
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
      error: getApiErrorMessage(
        error,
        "Không thể tải tệp lên Cloudinary lúc này. Vui lòng kiểm tra cấu hình.",
      ),
    };
  }
}

export async function deleteMediaAction(id: string): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return {
      success: false,
      error: "Thiếu mã tệp media cần xóa.",
    };
  }

  try {
    await deleteAdminMedia(cleanId);
    revalidatePath("/admin/media");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể xóa tệp media lúc này."),
    };
  }
}

