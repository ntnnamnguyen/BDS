'use server'

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import {
  archiveAdminProject,
  createAdminProject,
  publishAdminProject,
  updateAdminProject,
  updateAdminProjectPage,
} from "@/features/projects/api.server";
import {
  parseUpdateProjectPageInput,
  publicationStatusSchema,
  type ProjectPageContent,
  type PublicationStatus,
} from "@/features/projects/schemas";
import { getApiErrorMessage, isApiError } from "@/lib/api/errors";

export interface SaveProjectPageInput {
  blocks: unknown;
  expectedVersion: number;
  metadata?: {
    name?: string;
    slug?: string;
    thumbnailUrl?: string;
    publicationStatus?: PublicationStatus;
    initialPublicationStatus?: PublicationStatus;
  };
}

export type SaveProjectPageResult =
  | {
      success: true;
      page: ProjectPageContent;
    }
  | {
      success: false;
      error: string;
    };

export async function createProject(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  if (name.length < 2) {
    throw new Error("Tên dự án phải có ít nhất 2 ký tự.");
  }

  const project = await createAdminProject({ name });

  updateTag("admin-projects");
  revalidatePath("/admin/projects");
  redirect(`/admin/projects/${project.id}/edit`);
}

export async function deleteProject(id: string) {
  if (!id.trim()) throw new Error("Thiếu mã dự án cần lưu trữ.");

  await archiveAdminProject(id);
  updateTag("admin-projects");
  updateTag("projects");
  revalidatePath("/admin/projects");
}

export async function saveProjectPageAction(
  id: string,
  input: SaveProjectPageInput,
): Promise<SaveProjectPageResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return {
      success: false,
      error: "Thiếu mã dự án cần lưu.",
    };
  }

  let validatedPageInput;
  try {
    validatedPageInput = parseUpdateProjectPageInput({
      blocks: input.blocks,
      expectedVersion: input.expectedVersion,
    });
  } catch {
    return {
      success: false,
      error: "Cấu trúc dữ liệu các khối (Blocks) không hợp lệ. Vui lòng kiểm tra lại.",
    };
  }

  try {
    const updatedPage = await updateAdminProjectPage(cleanId, validatedPageInput);

    if (input.metadata) {
      const name = input.metadata.name?.trim();
      const slug = input.metadata.slug?.trim();
      const thumbnailUrl = input.metadata.thumbnailUrl?.trim();

      if (name || slug || thumbnailUrl) {
        await updateAdminProject(cleanId, {
          ...(name ? { name } : {}),
          ...(slug ? { slug } : {}),
          ...(thumbnailUrl ? { thumbnailUrl } : {}),
        });
      }

      const nextStatus = input.metadata.publicationStatus;
      const prevStatus = input.metadata.initialPublicationStatus;
      if (
        nextStatus &&
        nextStatus !== prevStatus &&
        publicationStatusSchema.safeParse(nextStatus).success
      ) {
        if (nextStatus === "PUBLISHED") {
          await publishAdminProject(cleanId);
        } else if (nextStatus === "ARCHIVED") {
          await archiveAdminProject(cleanId);
        }
      }
    }

    updateTag("admin-projects");
    updateTag("projects");
    revalidatePath("/admin/projects");
    revalidatePath(`/admin/projects/${cleanId}/edit`);

    return {
      success: true,
      page: updatedPage,
    };
  } catch (error: unknown) {
    if (isApiError(error) && error.status === 409) {
      return {
        success: false,
        error:
          "Trang dự án đã được cập nhật từ phiên làm việc khác. Vui lòng tải lại trang trước khi lưu.",
      };
    }

    return {
      success: false,
      error: getApiErrorMessage(
        error,
        "Không thể lưu thay đổi dự án lúc này. Vui lòng thử lại.",
      ),
    };
  }
}

