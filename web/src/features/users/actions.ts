"use server";

import { revalidatePath } from "next/cache";

import {
  createAdminUserApi,
  revokeAdminUserSessionsApi,
  updateAdminUserApi,
} from "@/features/users/api.server";
import {
  createAdminUserInputSchema,
  updateAdminUserInputSchema,
} from "@/features/users/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { ActionResult } from "@/lib/api/schemas";
import type { AdminRole } from "@/lib/rbac";

export async function createAdminUserAction(input: {
  email: string;
  name: string;
  role: AdminRole;
  password: string;
}): Promise<ActionResult> {
  try {
    await requireAdminPermission("users:manage");
    const parsed = createAdminUserInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Vui lòng nhập đầy đủ email, họ tên, vai trò và mật khẩu tối thiểu 12 ký tự.",
      };
    }

    await createAdminUserApi(parsed.data);
    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể tạo tài khoản quản trị mới."),
    };
  }
}

export async function updateAdminUserAction(
  id: string,
  input: { role?: AdminRole; isActive?: boolean; name?: string },
): Promise<ActionResult> {
  try {
    await requireAdminPermission("users:manage");
    const parsed = updateAdminUserInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Thông tin cập nhật không hợp lệ." };
    }

    await updateAdminUserApi(id, parsed.data);
    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể cập nhật tài khoản."),
    };
  }
}

export async function revokeAdminUserSessionsAction(
  id: string,
): Promise<ActionResult> {
  try {
    await requireAdminPermission("users:manage");
    await revokeAdminUserSessionsApi(id);
    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể thu hồi phiên đăng nhập."),
    };
  }
}
