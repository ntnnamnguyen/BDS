"use server";

import { revalidatePath } from "next/cache";

import {
  createArticleInputSchema,
  updateArticleInputSchema,
  type AdminArticle,
  type CreateArticleInput,
  type UpdateArticleInput,
} from "@/features/insights/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { runActionResult } from "@/lib/api/errors";
import type { ActionResult } from "@/lib/api/schemas";
import {
  createArticle,
  deleteDraftArticle,
  updateArticle,
} from "@/server/articles/articles.service";

function invalidateArticlePaths(id: string, slug?: string) {
  revalidatePath("/admin/content");
  revalidatePath(`/admin/content/${id}/edit`);
  revalidatePath("/expert-insights");
  if (slug) revalidatePath(`/expert-insights/${slug}`);
  revalidatePath("/sitemap.xml");
}

export async function createArticleAction(
  input: CreateArticleInput,
): Promise<{ success: true; id: string } | { success: false; error: string }> {
  return runActionResult(async () => {
    const actor = await requireAdminPermission("content:write");
    const parsed = createArticleInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Vui lòng nhập tiêu đề (3–200 ký tự) và danh mục hợp lệ.",
      };
    }

    const created = await createArticle(parsed.data, actor);
    invalidateArticlePaths(created.id, created.slug);
    return { success: true, id: created.id };
  }, "Không thể tạo bài viết mới.");
}

export async function saveArticleAction(
  id: string,
  input: UpdateArticleInput,
): Promise<
  { success: true; article: AdminArticle } | { success: false; error: string }
> {
  return runActionResult(async () => {
    const parsed = updateArticleInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ||
          "Dữ liệu bài viết không hợp lệ. Kiểm tra lại các trường bắt buộc.",
      };
    }

    const requiredPermission =
      parsed.data.requestedAction === "NONE"
        ? "content:write"
        : "content:publish";
    const actor = await requireAdminPermission(requiredPermission);

    const updated = await updateArticle(id.trim(), parsed.data, actor);
    invalidateArticlePaths(updated.id, updated.slug);
    return { success: true, article: updated };
  }, "Không thể lưu bài viết.");
}

export async function deleteDraftArticleAction(
  id: string,
): Promise<ActionResult> {
  return runActionResult(async () => {
    const actor = await requireAdminPermission("content:publish");
    await deleteDraftArticle(id.trim(), actor);
    invalidateArticlePaths(id.trim());
    return { success: true };
  }, "Không thể xóa bài viết bản nháp.");
}
