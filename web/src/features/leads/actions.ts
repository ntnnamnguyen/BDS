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
  subscribeWatchlistInputSchema,
  updateLeadFollowUpInputSchema,
  WATCHLIST_TOPIC_LABELS,
  type AddLeadNoteInput,
  type CreateLeadInput,
  type LeadCreated,
  type LeadIntent,
  type LeadStatus,
  type ReopenLeadInput,
  type UpdateLeadFollowUpInput,
} from "./schemas";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PHONE_DIGITS_REGEX = /^\+?\d{8,15}$/;

const leadInterestDataSchema = z.record(
  z.string().min(1).max(64),
  z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null()]),
);

function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseInterestDataJson(
  rawInterestData: string,
): { ok: true; data?: Record<string, unknown> } | { ok: false; error: string } {
  if (!rawInterestData) return { ok: true };
  if (rawInterestData.length > 8_192) {
    return {
      ok: false,
      error: "Dữ liệu kịch bản đính kèm vượt quá dung lượng cho phép.",
    };
  }

  let json: unknown;
  try {
    json = JSON.parse(rawInterestData);
  } catch {
    return {
      ok: false,
      error: "Dữ liệu kịch bản đính kèm không đúng định dạng JSON.",
    };
  }

  const checked = leadInterestDataSchema.safeParse(json);
  if (!checked.success) {
    return { ok: false, error: "Dữ liệu kịch bản đính kèm không hợp lệ." };
  }
  return { ok: true, data: checked.data };
}

function validateContactFields({
  fullName,
  rawPhone,
  clientRequestId,
}: {
  fullName: string;
  rawPhone: string;
  clientRequestId: string;
}): { ok: true; cleanPhone: string } | { ok: false; error: string } {
  if (!fullName || !rawPhone) {
    return {
      ok: false,
      error: "Quý khách vui lòng cung cấp đầy đủ Danh xưng và Số điện thoại.",
    };
  }
  if (fullName.length < 2) {
    return { ok: false, error: "Danh xưng quá ngắn, vui lòng kiểm tra lại." };
  }

  const cleanPhone = rawPhone.replace(/[^\d+]/g, "");
  if (!PHONE_DIGITS_REGEX.test(cleanPhone)) {
    return {
      ok: false,
      error: "Số điện thoại chưa đúng định dạng, vui lòng kiểm tra lại.",
    };
  }

  if (!clientRequestId || !UUID_V4_REGEX.test(clientRequestId)) {
    return {
      ok: false,
      error: "Phiên gửi biểu mẫu không hợp lệ, vui lòng tải lại trang.",
    };
  }

  return { ok: true, cleanPhone };
}

function inferLeadIntent(interestData?: Record<string, unknown>): LeadIntent {
  if (
    interestData?.kind === "project_unit_financial_scenario" ||
    interestData?.kind === "investment_cashflow_scenario" ||
    interestData?.kind === "investment_reverse_safe_budget"
  ) {
    return "FINANCIAL_SCENARIO";
  }
  return interestData?.kind === "project_comparison_scenario"
    ? "PROJECT_COMPARISON"
    : "CONSULTATION";
}

async function resolveClientIp(): Promise<string | undefined> {
  const reqHeaders = await headers();
  return (
    reqHeaders.get("cf-connecting-ip") ??
    reqHeaders.get("x-forwarded-for") ??
    undefined
  );
}

async function createLead(input: CreateLeadInput): Promise<LeadCreated> {
  const validatedInput = createLeadInputSchema.parse(input);
  return createPublicLead(validatedInput);
}

async function persistPublicLead(
  input: CreateLeadInput,
  messages: { duplicate: string; fallback: string },
): Promise<ActionResult> {
  try {
    await createLead(input);
    return { success: true };
  } catch (error: unknown) {
    if (isApiError(error) && error.status === 409) {
      return { success: false, error: messages.duplicate };
    }
    return {
      success: false,
      error: getApiErrorMessage(error, messages.fallback),
    };
  }
}

async function runAdminLeadMutation(
  id: string,
  messages: { missingId: string; fallback: string },
  operation: (cleanId: string) => Promise<unknown>,
): Promise<ActionResult> {
  const cleanId = id.trim();
  if (!cleanId) {
    return { success: false, error: messages.missingId };
  }

  try {
    await operation(cleanId);
    revalidatePath("/admin/leads");
    revalidatePath(`/admin/leads/${cleanId}`);
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, messages.fallback),
    };
  }
}

export async function submitContact(formData: FormData): Promise<ActionResult> {
  const fullName =
    readFormString(formData, "fullName") || readFormString(formData, "name");
  const rawPhone =
    readFormString(formData, "phone") || readFormString(formData, "phone_number");
  const clientRequestId = readFormString(formData, "clientRequestId");

  const interestResult = parseInterestDataJson(
    readFormString(formData, "interestData"),
  );
  if (!interestResult.ok) {
    return { success: false, error: interestResult.error };
  }

  const contactResult = validateContactFields({
    fullName,
    rawPhone,
    clientRequestId,
  });
  if (!contactResult.ok) {
    return { success: false, error: contactResult.error };
  }

  if (isApiMockFallbackEnabled()) {
    const { leadActionResultFixtures } = await import("@/lib/mocks/leads");
    return leadActionResultFixtures[
      getMockLeadResult(readFormString(formData, "mockLead"))
    ];
  }

  const turnstileCheck = await verifyTurnstileToken({
    token: readFormString(formData, "cf-turnstile-response"),
    remoteIp: await resolveClientIp(),
    expectedAction: "contact",
  });
  if (!turnstileCheck.ok) {
    return { success: false, error: turnstileCheck.error };
  }

  return persistPublicLead(
    {
      fullName,
      phone: contactResult.cleanPhone,
      email: readFormString(formData, "email") || undefined,
      message:
        readFormString(formData, "message") || "Khách hàng quan tâm dự án",
      projectId: readFormString(formData, "projectId") || undefined,
      intent: inferLeadIntent(interestResult.data),
      interestData: interestResult.data,
      sourcePath: readFormString(formData, "sourcePath") || undefined,
      clientRequestId,
    },
    {
      duplicate: "Thông tin này đã tồn tại trong hệ thống ưu tiên.",
      fallback: "Hệ thống đang bận, Quý khách vui lòng thử lại sau ít phút.",
    },
  );
}

export async function subscribeProjectWatchlist(
  formData: FormData,
): Promise<ActionResult> {
  const rawPhone =
    readFormString(formData, "phone") || readFormString(formData, "phone_number");
  const rawProjectId = readFormString(formData, "projectId");
  const rawBudgetTier = readFormString(formData, "budgetTier");
  const rawEquityBillion = readFormString(formData, "equityBillion");
  const parsedEquityBillion =
    rawEquityBillion !== "" ? Number(rawEquityBillion) : undefined;
  const rawTopics = formData
    .getAll("watchlistTopics")
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);

  const parsed = subscribeWatchlistInputSchema.safeParse({
    fullName:
      readFormString(formData, "fullName") ||
      readFormString(formData, "name") ||
      undefined,
    email: readFormString(formData, "email") || undefined,
    phone: rawPhone.replace(/[^\d+]/g, ""),
    projectId: rawProjectId || undefined,
    towerName: readFormString(formData, "towerName") || undefined,
    budgetTier: rawBudgetTier || undefined,
    equityBillion: parsedEquityBillion,
    watchlistTopics:
      rawTopics.length > 0
        ? rawTopics
        : !rawProjectId
          ? undefined
          : rawTopics,
    sourcePath: readFormString(formData, "sourcePath") || undefined,
    clientRequestId: readFormString(formData, "clientRequestId"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ||
        "Vui lòng chọn ít nhất 1 mục theo dõi và nhập Email hoặc Số Zalo/SĐT hợp lệ.",
    };
  }

  if (isApiMockFallbackEnabled()) {
    const { leadActionResultFixtures } = await import("@/lib/mocks/leads");
    return leadActionResultFixtures[
      getMockLeadResult(readFormString(formData, "mockLead"))
    ];
  }

  const turnstileCheck = await verifyTurnstileToken({
    token: readFormString(formData, "cf-turnstile-response"),
    remoteIp: await resolveClientIp(),
    expectedAction: "watchlist",
  });
  if (!turnstileCheck.ok) {
    return { success: false, error: turnstileCheck.error };
  }

  const isBudgetAlert = !parsed.data.projectId;
  const tierLabel = parsed.data.budgetTier || "phù hợp ngân sách";
  const topicLabels = parsed.data.watchlistTopics
    .map((topic) => WATCHLIST_TOPIC_LABELS[topic])
    .join(", ");
  const summaryMessage = isBudgetAlert
    ? `Nhận báo cáo & quỹ căn tầm tiền ${tierLabel} qua Zalo (Không gọi điện sales)`
    : parsed.data.towerName
      ? `Theo dõi tòa ${parsed.data.towerName}: ${topicLabels}. (Không gọi điện sales)`
      : `Đăng ký nhận cập nhật: ${topicLabels}. (Không gọi điện sales)`;

  const interestData: Record<string, unknown> = isBudgetAlert
    ? {
        kind: "budget_alert_watchlist",
        ...(parsed.data.budgetTier
          ? { budgetTier: parsed.data.budgetTier }
          : {}),
        ...(parsed.data.equityBillion !== undefined
          ? { equityBillion: parsed.data.equityBillion }
          : {}),
        noSalesCallPreferred: true,
      }
    : {
        kind: "project_watchlist",
        ...(parsed.data.towerName ? { towerName: parsed.data.towerName } : {}),
        noSalesCallPreferred: true,
      };

  return persistPublicLead(
    {
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      message: summaryMessage,
      projectId: parsed.data.projectId,
      intent: "WATCHLIST",
      watchlistTopics: parsed.data.watchlistTopics,
      interestData,
      sourcePath: parsed.data.sourcePath,
      clientRequestId: parsed.data.clientRequestId,
    },
    {
      duplicate: "Yêu cầu theo dõi này đã được ghi nhận trước đó.",
      fallback: "Không thể đăng ký theo dõi lúc này. Vui lòng thử lại sau.",
    },
  );
}

export async function updateLeadStatusAction(
  id: string,
  status: LeadStatus,
  options?: { expectedStatus?: LeadStatus; note?: string },
): Promise<ActionResult> {
  const parsedStatus = leadStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { success: false, error: "Trạng thái cập nhật không hợp lệ." };
  }

  return runAdminLeadMutation(
    id,
    {
      missingId: "Thiếu mã khách hàng cần cập nhật trạng thái.",
      fallback: "Không thể cập nhật trạng thái khách hàng lúc này.",
    },
    (cleanId) =>
      updateAdminLeadStatus(cleanId, {
        status: parsedStatus.data,
        expectedStatus: options?.expectedStatus,
        note: options?.note,
      }),
  );
}

export async function reopenLeadAction(
  id: string,
  input: ReopenLeadInput,
): Promise<ActionResult> {
  const parsed = reopenLeadInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error:
        "Vui lòng nhập lý do mở lại tối thiểu 5 ký tự và chọn trạng thái hợp lệ.",
    };
  }

  return runAdminLeadMutation(
    id,
    {
      missingId: "Thiếu mã khách hàng.",
      fallback: "Không thể mở lại lead lúc này.",
    },
    (cleanId) => reopenAdminLead(cleanId, parsed.data),
  );
}

export async function addLeadNoteAction(
  id: string,
  input: AddLeadNoteInput,
): Promise<ActionResult> {
  const parsed = addLeadNoteInputSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Ghi chú nội bộ cần ít nhất 2 ký tự." };
  }

  return runAdminLeadMutation(
    id,
    {
      missingId: "Thiếu mã khách hàng.",
      fallback: "Không thể lưu ghi chú lúc này.",
    },
    (cleanId) => addAdminLeadNote(cleanId, parsed.data),
  );
}

export async function updateLeadFollowUpAction(
  id: string,
  input: UpdateLeadFollowUpInput,
): Promise<ActionResult> {
  const parsed = updateLeadFollowUpInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Dữ liệu lịch hẹn hoặc phân công không hợp lệ.",
    };
  }

  return runAdminLeadMutation(
    id,
    {
      missingId: "Thiếu mã khách hàng.",
      fallback: "Không thể cập nhật lịch chăm sóc.",
    },
    (cleanId) => updateAdminLeadFollowUp(cleanId, parsed.data),
  );
}

export async function anonymizeLeadAction(id: string): Promise<ActionResult> {
  return runAdminLeadMutation(
    id,
    {
      missingId: "Thiếu mã khách hàng.",
      fallback: "Không thể ẩn danh dữ liệu lead lúc này.",
    },
    (cleanId) => anonymizeAdminLead(cleanId),
  );
}
