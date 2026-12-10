"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ActionResult } from "@/lib/api/schemas";
import { getApiErrorMessage, isApiError } from "@/lib/api/errors";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";
import { createPublicLead } from "@/server/leads/leads.service";
import { verifyTurnstileToken } from "@/server/security/turnstile";

import {
  addAdminLeadNote,
  anonymizeAdminLead,
  reopenAdminLead,
  updateAdminLeadFollowUp,
  updateAdminLeadStatus,
} from "./api.server";
import {
  addLeadNoteInputSchema,
  createLeadInputSchema,
  leadStatusSchema,
  reopenLeadInputSchema,
  updateLeadFollowUpInputSchema,
  type AddLeadNoteInput,
  type CreateLeadInput,
  type LeadCreated,
  type LeadStatus,
  type ReopenLeadInput,
  type UpdateLeadFollowUpInput,
} from "./schemas";

async function createLead(input: CreateLeadInput): Promise<LeadCreated> {
  const validatedInput = createLeadInputSchema.parse(input);
  return createPublicLead(validatedInput);
}

const leadInterestDataSchema = z.record(
  z.string().min(1).max(64),
  z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null()]),
);

export async function submitContact(formData: FormData): Promise<ActionResult> {
  const readString = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value.trim() : "";
  };

  const name = readString("name");
  const rawPhone = readString("phone_number");
  const message = readString("message");
  const email = readString("email");
  const projectId = readString("projectId");
  const sourcePath = readString("sourcePath");
  const clientRequestId = readString("clientRequestId");
  const rawInterestData = readString("interestData");
  const turnstileToken = readString("cf-turnstile-response");
  const requestedMockResult = readString("mockLead");

  let parsedInterestData: Record<string, unknown> | undefined;
  if (rawInterestData) {
    if (rawInterestData.length > 8_192) {
      return {
        success: false,
        error: "Dữ liệu kịch bản đính kèm vượt quá dung lượng cho phép.",
      };
    }
    try {
      const json: unknown = JSON.parse(rawInterestData);
      const checked = leadInterestDataSchema.safeParse(json);
      if (!checked.success) {
        return {
          success: false,
          error: "Dữ liệu kịch bản đính kèm không hợp lệ.",
        };
      }
      parsedInterestData = checked.data;
    } catch {
      return {
        success: false,
        error: "Dữ liệu kịch bản đính kèm không đúng định dạng JSON.",
      };
    }
  }

  if (!name || !rawPhone) {
    return {
      success: false,
      error:
        "Quý khách vui lòng cung cấp đầy đủ Danh xưng và Số điện thoại.",
    };
  }

  if (name.length < 2) {
    return {
      success: false,
      error: "Danh xưng quá ngắn, vui lòng kiểm tra lại.",
    };
  }

  const cleanPhone = rawPhone.replace(/[^\d+]/g, "");

  if (!/^\+?\d{8,15}$/.test(cleanPhone)) {
    return {
      success: false,
      error: "Số điện thoại chưa đúng định dạng, vui lòng kiểm tra lại.",
    };
  }

  if (
    !clientRequestId ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      clientRequestId,
    )
  ) {
    return {
      success: false,
      error: "Phiên gửi biểu mẫu không hợp lệ, vui lòng tải lại trang.",
    };
  }

  if (isApiMockFallbackEnabled()) {
    const { leadActionResultFixtures } = await import("@/lib/mocks/leads");

    return leadActionResultFixtures[
      getMockLeadResult(requestedMockResult)
    ];
  }

  const reqHeaders = await headers();
  const turnstileCheck = await verifyTurnstileToken({
    token: turnstileToken,
    remoteIp:
      reqHeaders.get("cf-connecting-ip") ??
      reqHeaders.get("x-forwarded-for") ??
      undefined,
    expectedAction: "contact",
  });
  if (!turnstileCheck.ok) {
    return {
      success: false,
      error: turnstileCheck.error,
    };
  }

  try {
    await createLead({
      fullName: name,
      phone: cleanPhone,
      email: email || undefined,
      message: message || "Khách hàng quan tâm dự án",
      projectId: projectId || undefined,
      interestData: parsedInterestData,
      sourcePath: sourcePath || undefined,
      clientRequestId,
    });

    return { success: true };
  } catch (error: unknown) {
    if (isApiError(error) && error.status === 409) {
      return {
        success: false,
        error: "Thông tin này đã tồn tại trong hệ thống ưu tiên.",
      };
    }

    return {
      success: false,
      error: getApiErrorMessage(
        error,
        "Hệ thống đang bận, Quý khách vui lòng thử lại sau ít phút.",
      ),
    };
  }
}

export async function updateLeadStatusAction(
  id: string,
  status: LeadStatus,
  options?: { expectedStatus?: LeadStatus; note?: string },
): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return {
      success: false,
      error: "Thiếu mã khách hàng cần cập nhật trạng thái.",
    };
  }

  const parsedStatus = leadStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return {
      success: false,
      error: "Trạng thái cập nhật không hợp lệ.",
    };
  }

  try {
    await updateAdminLeadStatus(cleanId, {
      status: parsedStatus.data,
      expectedStatus: options?.expectedStatus,
      note: options?.note,
    });
    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${cleanId}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(
        error,
        "Không thể cập nhật trạng thái khách hàng lúc này.",
      ),
    };
  }
}

export async function reopenLeadAction(
  id: string,
  input: ReopenLeadInput,
): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) return { success: false, error: "Thiếu mã khách hàng." };

  const parsed = reopenLeadInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Vui lòng nhập lý do mở lại tối thiểu 5 ký tự và chọn trạng thái hợp lệ.",
    };
  }

  try {
    await reopenAdminLead(cleanId, parsed.data);
    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${cleanId}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể mở lại lead lúc này."),
    };
  }
}

export async function addLeadNoteAction(
  id: string,
  input: AddLeadNoteInput,
): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) return { success: false, error: "Thiếu mã khách hàng." };

  const parsed = addLeadNoteInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Ghi chú nội bộ cần ít nhất 2 ký tự.",
    };
  }

  try {
    await addAdminLeadNote(cleanId, parsed.data);
    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${cleanId}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể lưu ghi chú lúc này."),
    };
  }
}

export async function updateLeadFollowUpAction(
  id: string,
  input: UpdateLeadFollowUpInput,
): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) return { success: false, error: "Thiếu mã khách hàng." };

  const parsed = updateLeadFollowUpInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Dữ liệu lịch hẹn hoặc phân công không hợp lệ.",
    };
  }

  try {
    await updateAdminLeadFollowUp(cleanId, parsed.data);
    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${cleanId}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể cập nhật lịch chăm sóc."),
    };
  }
}

export async function anonymizeLeadAction(id: string): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) return { success: false, error: "Thiếu mã khách hàng." };

  try {
    await anonymizeAdminLead(cleanId);
    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${cleanId}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, "Không thể ẩn danh dữ liệu lead lúc này."),
    };
  }
}

