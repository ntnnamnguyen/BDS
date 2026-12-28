"use server";

import { revalidatePath } from "next/cache";

import {
  batchAssignAdminMediaScope,
  deleteAdminMedia,
  getAdminMedia,
  getAdminMediaUsage,
  reconcileAdminMedia,
  reconcileAllAdminMediaUsage,
  updateAdminMediaMetadata,
  uploadAdminMedia,
  type UploadAdminMediaOptions,
} from "@/features/media/api.server";
import {
  MEDIA_ASSET_KINDS,
  mediaScopeInputSchema,
  mediaUsageReferenceSchema,
  type MediaAiStatus,
  type MediaAssetKind,
  type MediaEntityType,
  type MediaItem,
  type MediaScopeInput,
  type MediaUsageReference,
  type MediaUsageSummary,
} from "@/features/media/schemas";
import {
  isSvgFile,
  MAX_MEDIA_FILE_SIZE_BYTES,
} from "@/features/media/utils";
import {
  getApiErrorMessage,
  isApiError,
  logUnexpectedActionError,
  runActionResult,
} from "@/lib/api/errors";
import type { ActionResult, PaginationMeta } from "@/lib/api/schemas";
import type { ReconcileMediaUsageResult } from "@/server/media/media-links.service";

const VALID_ASSET_KINDS = new Set<string>(MEDIA_ASSET_KINDS);

function parseOptionalUploadOptions(
  formData: FormData,
): { options: UploadAdminMediaOptions } | { error: string; code: string } {
  const folderEntry = formData.get("folder");
  const assetKindEntry = formData.get("assetKind");
  const scopesEntry = formData.get("scopes");
  const titleEntry = formData.get("title");
  const altTextEntry = formData.get("altText");
  const captionEntry = formData.get("caption");
  const capturedAtEntry = formData.get("capturedAt");
  const sourceCreditEntry = formData.get("sourceCredit");
  const previewEntry = formData.get("preview");

  let assetKind: MediaAssetKind | undefined;
  if (typeof assetKindEntry === "string" && assetKindEntry.trim().length > 0) {
    const clean = assetKindEntry.trim().toUpperCase();
    if (!VALID_ASSET_KINDS.has(clean)) {
      return {
        code: "INVALID_MEDIA_ASSET_KIND",
        error: "Loại tài sản media (assetKind) không hợp lệ.",
      };
    }
    assetKind = clean as MediaAssetKind;
  }

  let scopes: MediaScopeInput[] | undefined;
  if (typeof scopesEntry === "string" && scopesEntry.trim().length > 0) {
    try {
      const decoded: unknown = JSON.parse(scopesEntry);
      const parsed = mediaScopeInputSchema.array().safeParse(decoded);
      if (!parsed.success) {
        return {
          code: "INVALID_MEDIA_SCOPES",
          error: "Danh sách phạm vi gán media (scopes) không hợp lệ.",
        };
      }
      scopes = parsed.data;
    } catch {
      return {
        code: "INVALID_MEDIA_SCOPES",
        error: "Trường scopes phải là chuỗi JSON hợp lệ.",
      };
    }
  }

  let previewFile: File | null = null;
  if (previewEntry instanceof File && previewEntry.size > 0) {
    if (isSvgFile(previewEntry)) {
      return {
        code: "MEDIA_UNSUPPORTED_TYPE",
        error: "Định dạng SVG đã bị tắt cho ảnh preview.",
      };
    }
    previewFile = previewEntry;
  }

  return {
    options: {
      folder:
        typeof folderEntry === "string" && folderEntry.trim().length > 0
          ? folderEntry.trim()
          : undefined,
      assetKind,
      scopes,
      title: typeof titleEntry === "string" ? titleEntry.trim() || null : undefined,
      altText:
        typeof altTextEntry === "string" ? altTextEntry.trim() || null : undefined,
      caption:
        typeof captionEntry === "string" ? captionEntry.trim() || null : undefined,
      capturedAt:
        typeof capturedAtEntry === "string"
          ? capturedAtEntry.trim() || null
          : undefined,
      sourceCredit:
        typeof sourceCreditEntry === "string"
          ? sourceCreditEntry.trim() || null
          : undefined,
      previewFile,
    },
  };
}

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
    | {
        folder?: string;
        entityType?: MediaEntityType;
        entityId?: string;
        unscoped?: boolean;
        assetKind?: MediaAssetKind;
        aiStatus?: MediaAiStatus;
        search?: string;
        page?: number;
        limit?: number;
        includeUsage?: boolean;
        usage?: "all" | "unused" | "used";
      },
): Promise<ListMediaActionResult> {
  const params = typeof input === "string" ? { folder: input } : (input ?? {});
  return runActionResult(async (): Promise<ListMediaActionResult> => {
    const result = await getAdminMedia({
      page: params.page ?? 1,
      limit: params.limit ?? 24,
      folder: params.folder?.trim() || undefined,
      entityType: params.entityType,
      entityId: params.entityId?.trim() || undefined,
      unscoped: params.unscoped,
      assetKind: params.assetKind,
      aiStatus: params.aiStatus,
      search: params.search?.trim() || undefined,
      includeUsage: params.includeUsage ?? false,
      usage: params.usage,
    });
    return {
      success: true,
      items: result.response.data,
      meta: result.response.meta,
    };
  }, "Không thể tải danh sách thư viện Media.", "listMediaAction");
}

export type UploadMediaActionResult =
  | {
      success: true;
      media: MediaItem;
      deduplicated?: boolean;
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

  if (!(fileEntry instanceof File) || fileEntry.size <= 0) {
    return {
      success: false,
      code: "MEDIA_FILE_EMPTY",
      error: "Vui lòng chọn một tệp hình ảnh hoặc PDF hợp lệ để tải lên.",
    };
  }

  if (fileEntry.size > MAX_MEDIA_FILE_SIZE_BYTES) {
    return {
      success: false,
      code: "MEDIA_FILE_TOO_LARGE",
      error: "Dung lượng tệp vượt quá giới hạn 15MB.",
    };
  }

  if (isSvgFile(fileEntry)) {
    return {
      success: false,
      code: "MEDIA_UNSUPPORTED_TYPE",
      error:
        "Định dạng SVG đã bị tắt vì lý do bảo mật. Vui lòng dùng JPG, PNG, WEBP, AVIF, GIF hoặc PDF.",
    };
  }

  const parsedOptions = parseOptionalUploadOptions(formData);
  if ("error" in parsedOptions) {
    return {
      success: false,
      code: parsedOptions.code,
      error: parsedOptions.error,
    };
  }

  try {
    const { media, deduplicated } = await uploadAdminMedia(
      fileEntry,
      parsedOptions.options,
    );
    revalidatePath("/admin/media");
    return {
      success: true,
      media,
      deduplicated,
    };
  } catch (error: unknown) {
    logUnexpectedActionError("uploadMediaAction", error);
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

export type UpdateMediaMetadataActionResult =
  | { success: true; media: MediaItem }
  | { success: false; error: string };

export async function updateMediaMetadataAction(
  id: string,
  payload: unknown,
): Promise<UpdateMediaMetadataActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return { success: false, error: "Thiếu mã tệp media." };
  }
  return runActionResult(async (): Promise<UpdateMediaMetadataActionResult> => {
    const media = await updateAdminMediaMetadata(cleanId, payload);
    revalidatePath("/admin/media");
    return { success: true, media };
  }, "Không thể cập nhật metadata tệp media.", "updateMediaMetadataAction");
}

export type BatchAssignMediaScopeActionResult =
  | { success: true; updatedCount: number }
  | { success: false; error: string };

export async function batchAssignMediaScopeAction(
  mediaIds: string[],
  scope: MediaScopeInput,
): Promise<BatchAssignMediaScopeActionResult> {
  const parsedScope = mediaScopeInputSchema.safeParse(scope);
  if (!parsedScope.success) {
    return { success: false, error: "Phạm vi gán media không hợp lệ." };
  }
  return runActionResult(
    async (): Promise<BatchAssignMediaScopeActionResult> => {
      const result = await batchAssignAdminMediaScope(
        mediaIds,
        parsedScope.data,
      );
      revalidatePath("/admin/media");
      return { success: true, updatedCount: result.updatedCount };
    },
    "Không thể gán phạm vi hàng loạt cho tệp media.",
    "batchAssignMediaScopeAction",
  );
}

export type ReconcileMediaUsageActionResult =
  | { success: true; result: ReconcileMediaUsageResult }
  | { success: false; error: string };

export async function reconcileMediaUsageLinksAction(): Promise<ReconcileMediaUsageActionResult> {
  return runActionResult(
    async (): Promise<ReconcileMediaUsageActionResult> => {
      const result = await reconcileAllAdminMediaUsage();
      revalidatePath("/admin/media");
      return { success: true, result };
    },
    "Không thể đối soát lại liên kết sử dụng media.",
    "reconcileMediaUsageLinksAction",
  );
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
  return runActionResult(async (): Promise<MediaUsageActionResult> => {
    const usage = await getAdminMediaUsage(cleanId);
    return { success: true, usage };
  }, "Không thể kiểm tra mức độ sử dụng media.", "getMediaUsageAction");
}

export type DeleteMediaActionResult =
  | { success: true }
  | {
      success: false;
      error: string;
      code?: string;
      references?: MediaUsageReference[];
    };

function extractConflictReferences(
  error: unknown,
): MediaUsageReference[] | undefined {
  if (
    !isApiError(error) ||
    !error.details ||
    typeof error.details !== "object" ||
    !("references" in error.details)
  ) {
    return undefined;
  }
  const parsed = mediaUsageReferenceSchema
    .array()
    .safeParse((error.details as { references?: unknown }).references);
  return parsed.success ? parsed.data : undefined;
}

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
    logUnexpectedActionError("deleteMediaAction", error);
    return {
      success: false,
      code: isApiError(error) ? error.code : undefined,
      references: extractConflictReferences(error),
      error: getApiErrorMessage(error, "Không thể xóa tệp media lúc này."),
    };
  }
}

export async function reconcileMediaAction(id: string): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return { success: false, error: "Thiếu mã tệp media." };
  }
  return runActionResult(async () => {
    await reconcileAdminMedia(cleanId);
    revalidatePath("/admin/media");
    return { success: true };
  }, "Không thể đồng bộ xóa tệp media lúc này.", "reconcileMediaAction");
}
