"use server";

import { revalidatePath, updateTag } from "next/cache";

import {
  cloneProjectSalesPolicyInputSchema,
  createProjectSalesPolicyDraftInputSchema,
  salesPolicyIdInputSchema,
  updateProjectSalesPolicyDraftInputSchema,
  type CloneProjectSalesPolicyInput,
  type CreateProjectSalesPolicyDraftInput,
  type UpdateProjectSalesPolicyDraftInput,
} from "@/features/investment/policy-schema";
import { requireAdminPermission } from "@/lib/admin-access.server";
import {
  getApiErrorMessage,
  isApiError,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import {
  activateProjectSalesPolicy,
  archiveProjectSalesPolicy,
  cloneProjectSalesPolicy,
  createProjectSalesPolicyDraft,
  deleteDraftProjectSalesPolicy,
  updateProjectSalesPolicyDraft,
  type ProjectSalesPolicyRecord,
} from "@/server/projects/sales-policy.service";

type PolicyActionResult<T = ProjectSalesPolicyRecord> =
  | { success: true; policy: T }
  | { success: false; error: string; code?: string };

type DeletePolicyActionResult =
  | { success: true; id: string }
  | { success: false; error: string; code?: string };

function toSalesPolicyActionFailure(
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

function invalidateSalesPolicyPaths(projectId: string, projectSlug?: string) {
  updateTag("admin-projects");
  updateTag("projects");
  revalidatePath("/admin/projects");
  revalidatePath("/projects/compare");
  revalidatePath(`/admin/projects/${projectId}/edit`);
  revalidatePath(`/admin/projects/${projectId}/preview`);
  if (projectSlug) {
    revalidatePath(`/projects/${projectSlug}`);
  }
}

export async function createProjectSalesPolicyDraftAction(
  rawInput: CreateProjectSalesPolicyDraftInput,
): Promise<PolicyActionResult> {
  const parsed = createProjectSalesPolicyDraftInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      code: "SALES_POLICY_INPUT_INVALID",
      error: "Dữ liệu phiên bản chính sách bán hàng không hợp lệ.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const result = await createProjectSalesPolicyDraft(parsed.data, actor);
    invalidateSalesPolicyPaths(result.policy.projectId, result.projectSlug);
    return { success: true, policy: result.policy };
  } catch (error: unknown) {
    return toSalesPolicyActionFailure(
      "createProjectSalesPolicyDraftAction",
      error,
      "Không thể tạo bản nháp chính sách bán hàng lúc này.",
    );
  }
}

export async function updateProjectSalesPolicyDraftAction(
  id: string,
  rawInput: UpdateProjectSalesPolicyDraftInput,
): Promise<PolicyActionResult> {
  const parsedId = salesPolicyIdInputSchema.safeParse({ id });
  if (!parsedId.success) {
    return {
      success: false,
      code: "SALES_POLICY_ID_INVALID",
      error: "Thiếu mã phiên bản chính sách bán hàng.",
    };
  }

  const parsedInput =
    updateProjectSalesPolicyDraftInputSchema.safeParse(rawInput);
  if (!parsedInput.success) {
    return {
      success: false,
      code: "SALES_POLICY_INPUT_INVALID",
      error: "Dữ liệu cập nhật chính sách bán hàng không hợp lệ.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const result = await updateProjectSalesPolicyDraft(
      parsedId.data.id,
      parsedInput.data,
      actor,
    );
    invalidateSalesPolicyPaths(result.policy.projectId, result.projectSlug);
    return { success: true, policy: result.policy };
  } catch (error: unknown) {
    return toSalesPolicyActionFailure(
      "updateProjectSalesPolicyDraftAction",
      error,
      "Không thể cập nhật bản nháp chính sách bán hàng lúc này.",
    );
  }
}

export async function cloneProjectSalesPolicyAction(
  sourcePolicyId: string,
  rawInput: CloneProjectSalesPolicyInput,
): Promise<PolicyActionResult> {
  const parsedId = salesPolicyIdInputSchema.safeParse({ id: sourcePolicyId });
  if (!parsedId.success) {
    return {
      success: false,
      code: "SALES_POLICY_ID_INVALID",
      error: "Thiếu mã phiên bản CSBH nguồn.",
    };
  }

  const parsedInput = cloneProjectSalesPolicyInputSchema.safeParse(rawInput);
  if (!parsedInput.success) {
    return {
      success: false,
      code: "SALES_POLICY_INPUT_INVALID",
      error: "Dữ liệu nhân bản chính sách bán hàng không hợp lệ.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:write");
    const result = await cloneProjectSalesPolicy(
      parsedId.data.id,
      parsedInput.data,
      actor,
    );
    invalidateSalesPolicyPaths(result.policy.projectId, result.projectSlug);
    return { success: true, policy: result.policy };
  } catch (error: unknown) {
    return toSalesPolicyActionFailure(
      "cloneProjectSalesPolicyAction",
      error,
      "Không thể nhân bản chính sách bán hàng lúc này.",
    );
  }
}

export async function activateProjectSalesPolicyAction(
  id: string,
): Promise<PolicyActionResult> {
  const parsedId = salesPolicyIdInputSchema.safeParse({ id });
  if (!parsedId.success) {
    return {
      success: false,
      code: "SALES_POLICY_ID_INVALID",
      error: "Thiếu mã phiên bản chính sách bán hàng.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:publish");
    const result = await activateProjectSalesPolicy(parsedId.data.id, actor);
    invalidateSalesPolicyPaths(result.policy.projectId, result.projectSlug);
    return { success: true, policy: result.policy };
  } catch (error: unknown) {
    return toSalesPolicyActionFailure(
      "activateProjectSalesPolicyAction",
      error,
      "Không thể kích hoạt phiên bản chính sách bán hàng lúc này.",
    );
  }
}

export async function archiveProjectSalesPolicyAction(
  id: string,
): Promise<PolicyActionResult> {
  const parsedId = salesPolicyIdInputSchema.safeParse({ id });
  if (!parsedId.success) {
    return {
      success: false,
      code: "SALES_POLICY_ID_INVALID",
      error: "Thiếu mã phiên bản chính sách bán hàng.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:publish");
    const result = await archiveProjectSalesPolicy(parsedId.data.id, actor);
    invalidateSalesPolicyPaths(result.policy.projectId, result.projectSlug);
    return { success: true, policy: result.policy };
  } catch (error: unknown) {
    return toSalesPolicyActionFailure(
      "archiveProjectSalesPolicyAction",
      error,
      "Không thể lưu trữ phiên bản chính sách bán hàng lúc này.",
    );
  }
}

export async function deleteDraftProjectSalesPolicyAction(
  id: string,
): Promise<DeletePolicyActionResult> {
  const parsedId = salesPolicyIdInputSchema.safeParse({ id });
  if (!parsedId.success) {
    return {
      success: false,
      code: "SALES_POLICY_ID_INVALID",
      error: "Thiếu mã phiên bản chính sách bán hàng.",
    };
  }

  try {
    const actor = await requireAdminPermission("projects:delete_draft");
    const result = await deleteDraftProjectSalesPolicy(parsedId.data.id, actor);
    invalidateSalesPolicyPaths(result.projectId, result.projectSlug);
    return { success: true, id: result.id };
  } catch (error: unknown) {
    return toSalesPolicyActionFailure(
      "deleteDraftProjectSalesPolicyAction",
      error,
      "Không thể xóa bản nháp chính sách bán hàng lúc này.",
    );
  }
}
