"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";

import {
  createAdminProject,
  deleteAdminDraftProject,
  updateAdminProjectEditor,
} from "@/features/projects/api.server";
import {
  parseUpdateProjectEditorInput,
  type ProjectDetail,
  type ProjectPageContent,
  type UpdateProjectEditorInput,
} from "@/features/projects/schemas";
import { getApiErrorMessage, isApiError } from "@/lib/api/errors";

export type SaveProjectPageInput = UpdateProjectEditorInput;

export type SaveProjectPageResult =
  | { success: true; project: ProjectDetail; page: ProjectPageContent }
  | {
      success: false;
      error: string;
      code?: string;
      conflict?: boolean;
    };

export async function createProjectAction(
  rawName: string,
): Promise<{ success: true; id: string } | { success: false; error: string }> {
  const name = rawName.trim();
  if (name.length < 2 || name.length > 160) {
    return {
      success: false,
      error: "Tên dự án phải có từ 2 đến 160 ký tự.",
    };
  }

  try {
    const project = await createAdminProject({ name });
    updateTag("admin-projects");
    revalidatePath("/admin/projects");
    return { success: true, id: project.id };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(
        error,
        "Không thể tạo dự án. Tên hoặc slug có thể đã tồn tại.",
      ),
    };
  }
}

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

export async function deleteDraftProject(id: string) {
  const cleanId = id.trim();
  if (!cleanId) throw new Error("Thiếu mã dự án cần xóa.");

  await deleteAdminDraftProject(cleanId);
  invalidateProjectPaths(cleanId);
}

export async function saveProjectPageAction(
  id: string,
  input: SaveProjectPageInput,
): Promise<SaveProjectPageResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return { success: false, error: "Thiếu mã dự án cần lưu." };
  }

  let validatedInput: UpdateProjectEditorInput;
  try {
    validatedInput = parseUpdateProjectEditorInput(input);
  } catch {
    return {
      success: false,
      code: "PROJECT_EDITOR_INPUT_INVALID",
      error:
        "Dữ liệu dự án hoặc cấu trúc các khối nội dung không hợp lệ. Vui lòng kiểm tra lại.",
    };
  }

  try {
    const project = await updateAdminProjectEditor(cleanId, validatedInput);
    invalidateProjectPaths(cleanId, project.slug);
    return {
      success: true,
      project,
      page: project.page ?? {
        blocks: validatedInput.blocks,
        version: validatedInput.expectedPageVersion + 1,
      },
    };
  } catch (error: unknown) {
    if (isApiError(error) && error.status === 409) {
      return {
        success: false,
        code: error.code,
        conflict: true,
        error:
          "Dự án đã được cập nhật từ phiên làm việc khác. Bản nháp trên màn hình vẫn được giữ lại; hãy sao chép hoặc tải dữ liệu mới trước khi lưu lại.",
      };
    }

    return {
      success: false,
      code: isApiError(error) ? error.code : undefined,
      error: getApiErrorMessage(
        error,
        "Không thể lưu thay đổi dự án lúc này. Vui lòng thử lại.",
      ),
    };
  }
}

function invalidateProjectPaths(id: string, slug?: string) {
  updateTag("admin-projects");
  updateTag("projects");
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/admin/projects");
  revalidatePath(`/admin/projects/${id}/edit`);
  revalidatePath(`/admin/projects/${id}/preview`);
  if (slug) revalidatePath(`/projects/${slug}`);
  revalidatePath("/sitemap.xml");
}
