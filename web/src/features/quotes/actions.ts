"use server";

import { revalidatePath, updateTag } from "next/cache";

import {
  createQuoteSnapshotInputSchema,
  quoteSnapshotIdInputSchema,
  type AdminQuoteSnapshot,
  type CreateQuoteSnapshotInput,
} from "@/features/quotes/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import {
  getApiErrorMessage,
  isApiError,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import {
  createProjectQuoteSnapshot,
  deleteRevokedQuoteSnapshot,
  restoreProjectQuoteSnapshot,
  revokeProjectQuoteSnapshot,
} from "@/server/quotes/quotes.service";

type QuoteActionResult =
  | { success: true; quote: AdminQuoteSnapshot }
  | { success: false; error: string; code?: string };

type DeleteQuoteActionResult =
  | { success: true; id: string }
  | { success: false; error: string; code?: string };

function toQuoteActionFailure(
  context: string,
  error: unknown,
  fallback: string,
) {
  logUnexpectedActionError(context, error);
  return {
    success: false as const,
    code: isApiError(error) ? error.code : undefined,
    error: getApiErrorMessage(error, fallback),
  };
}

function invalidateQuotePaths(shortCode: string) {
  updateTag("admin-quotes");
  revalidatePath("/admin/quotes");
  revalidatePath(`/q/${shortCode}`);
}

export async function createProjectQuoteSnapshotAction(
  rawInput: CreateQuoteSnapshotInput,
): Promise<QuoteActionResult> {
  const parsed = createQuoteSnapshotInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      code: "QUOTE_INPUT_INVALID",
      error: "Dữ liệu phiếu tính giá không hợp lệ. Vui lòng kiểm tra lại.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const result = await createProjectQuoteSnapshot(parsed.data, actor);
    invalidateQuotePaths(result.quote.shortCode);
    return { success: true, quote: result.quote };
  } catch (error: unknown) {
    return toQuoteActionFailure(
      "createProjectQuoteSnapshotAction",
      error,
      "Không thể tạo phiếu tính giá lúc này.",
    );
  }
}

export async function revokeProjectQuoteSnapshotAction(
  id: string,
): Promise<QuoteActionResult> {
  const parsedId = quoteSnapshotIdInputSchema.safeParse({ id });
  if (!parsedId.success) {
    return {
      success: false,
      code: "QUOTE_ID_INVALID",
      error: "Thiếu mã phiếu tính giá cần thu hồi.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const result = await revokeProjectQuoteSnapshot(parsedId.data.id, actor);
    invalidateQuotePaths(result.quote.shortCode);
    return { success: true, quote: result.quote };
  } catch (error: unknown) {
    return toQuoteActionFailure(
      "revokeProjectQuoteSnapshotAction",
      error,
      "Không thể thu hồi phiếu tính giá lúc này.",
    );
  }
}

export async function restoreProjectQuoteSnapshotAction(
  id: string,
): Promise<QuoteActionResult> {
  const parsedId = quoteSnapshotIdInputSchema.safeParse({ id });
  if (!parsedId.success) {
    return {
      success: false,
      code: "QUOTE_ID_INVALID",
      error: "Thiếu mã phiếu tính giá cần khôi phục.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const result = await restoreProjectQuoteSnapshot(parsedId.data.id, actor);
    invalidateQuotePaths(result.quote.shortCode);
    return { success: true, quote: result.quote };
  } catch (error: unknown) {
    return toQuoteActionFailure(
      "restoreProjectQuoteSnapshotAction",
      error,
      "Không thể mở lại phiếu tính giá lúc này.",
    );
  }
}

export async function deleteRevokedQuoteSnapshotAction(
  id: string,
): Promise<DeleteQuoteActionResult> {
  const parsedId = quoteSnapshotIdInputSchema.safeParse({ id });
  if (!parsedId.success) {
    return {
      success: false,
      code: "QUOTE_ID_INVALID",
      error: "Thiếu mã phiếu tính giá cần xóa.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:delete_draft");
    const result = await deleteRevokedQuoteSnapshot(parsedId.data.id, actor);
    invalidateQuotePaths(result.shortCode);
    return { success: true, id: result.id };
  } catch (error: unknown) {
    return toQuoteActionFailure(
      "deleteRevokedQuoteSnapshotAction",
      error,
      "Không thể xóa phiếu tính giá lúc này.",
    );
  }
}
