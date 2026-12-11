import "server-only";

import { randomUUID } from "node:crypto";

import {
  addLeadNoteInputSchema,
  ALLOWED_LEAD_TRANSITIONS,
  parseAdminLeadListQuery,
  parseUpdateLeadStatusInput,
  REOPEN_TARGET_STATUSES,
  reopenLeadInputSchema,
  updateLeadFollowUpInputSchema,
  type AddLeadNoteInput,
  type AdminLead,
  type AdminLeadListQuery,
  type AdminLeadListResponse,
  type LeadActivity,
  type ReopenLeadInput,
  type UpdateLeadFollowUpInput,
  type UpdateLeadStatusInput,
} from "@/features/leads/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { MOCK_ADMIN_LEADS } from "@/lib/mocks/leads";
import {
  addLeadNote,
  anonymizeLead,
  findAdminLeadById,
  hasPersistedLeads,
  listAdminLeads,
  reopenLead,
  updateLeadFollowUp,
  updateLeadStatus,
} from "@/server/leads/leads.service";

async function shouldServeMockLeads(): Promise<boolean> {
  if (!isApiMockFallbackEnabled()) return false;
  try {
    return !(await hasPersistedLeads());
  } catch {
    return true;
  }
}

const mockLeadOverrides = new Map<string, AdminLead>();

function getMockLead(id: string): AdminLead {
  const override = mockLeadOverrides.get(id);
  if (override) return override;
  const base = MOCK_ADMIN_LEADS.find((lead) => lead.id === id);
  if (!base) {
    throw new ApiError("Không tìm thấy lead mock.", {
      status: 404,
      code: "LEAD_NOT_FOUND",
    });
  }
  return { ...base, activities: base.activities ?? [] };
}

function appendMockActivity(
  lead: AdminLead,
  activity: Omit<LeadActivity, "id" | "leadId" | "createdAt">,
): AdminLead {
  const nextActivity: LeadActivity = {
    id: randomUUID(),
    leadId: lead.id,
    createdAt: new Date().toISOString(),
    ...activity,
  };
  return {
    ...lead,
    activities: [nextActivity, ...(lead.activities ?? [])],
    updatedAt: new Date().toISOString(),
  };
}

function getMockAdminLeads(
  source: readonly AdminLead[],
  query: AdminLeadListQuery,
): AdminLeadListResponse {
  let leads = source.map((lead) => mockLeadOverrides.get(lead.id) ?? lead);

  if (query.status) {
    leads = leads.filter((lead) => lead.status === query.status);
  }
  if (query.intent) {
    leads = leads.filter(
      (lead) => (lead.intent ?? "CONSULTATION") === query.intent,
    );
  }
  if (query.priority) {
    leads = leads.filter((lead) => (lead.priority ?? "NORMAL") === query.priority);
  }
  if (query.projectId) {
    leads = leads.filter((lead) => lead.projectId === query.projectId);
  }
  if (query.assignedTo) {
    const filter = query.assignedTo.toLocaleLowerCase("vi");
    leads = leads.filter((lead) =>
      lead.assignedTo?.toLocaleLowerCase("vi").includes(filter),
    );
  }
  if (query.followUp) {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0,
    ).getTime();
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    ).getTime();

    leads = leads.filter((lead) => {
      if (!lead.followUpAt) return false;
      const ts = new Date(lead.followUpAt).getTime();
      if (query.followUp === "overdue") return ts < startOfToday;
      if (query.followUp === "today") return ts >= startOfToday && ts <= endOfToday;
      return ts > endOfToday;
    });
  }

  if (query.search) {
    const search = query.search.toLocaleLowerCase("vi");
    leads = leads.filter((lead) =>
      [lead.fullName, lead.phone, lead.email, lead.project?.name, lead.message]
        .filter((value): value is string => typeof value === "string")
        .some((value) => value.toLocaleLowerCase("vi").includes(search)),
    );
  }

  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const start = (page - 1) * limit;
  const data = leads.slice(start, start + limit);

  return {
    data,
    meta: {
      page,
      limit,
      total: leads.length,
      totalPages: Math.max(1, Math.ceil(leads.length / limit)),
    },
  };
}

export async function getAdminLeads(
  query: AdminLeadListQuery = {},
): Promise<AdminLeadListResponse> {
  await requireAdminPermission("leads:read");
  const parsedQuery = parseAdminLeadListQuery(query);

  if (await shouldServeMockLeads()) {
    return getMockAdminLeads(MOCK_ADMIN_LEADS, parsedQuery);
  }

  return listAdminLeads(parsedQuery);
}

export async function getAdminLead(id: string): Promise<AdminLead> {
  await requireAdminPermission("leads:read");

  if (await shouldServeMockLeads()) {
    return getMockLead(id);
  }

  return findAdminLeadById(id);
}

export async function updateAdminLeadStatus(
  id: string,
  input: UpdateLeadStatusInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validatedInput = parseUpdateLeadStatusInput(input);

  if (isApiMockFallbackEnabled()) {
    try {
      return await updateLeadStatus(id, validatedInput, actor);
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) throw error;
      const existing = getMockLead(id);
      if (
        validatedInput.expectedStatus &&
        validatedInput.expectedStatus !== existing.status
      ) {
        throw new ApiError("Trạng thái lead đã thay đổi, vui lòng tải lại.", {
          status: 409,
          code: "LEAD_STATUS_CONFLICT",
        });
      }
      if (existing.status !== validatedInput.status) {
        const allowed = ALLOWED_LEAD_TRANSITIONS[existing.status] ?? [];
        if (!allowed.includes(validatedInput.status)) {
          throw new ApiError(
            `Không thể chuyển trạng thái từ ${existing.status} sang ${validatedInput.status}.`,
            { status: 400, code: "LEAD_TRANSITION_INVALID" },
          );
        }
      }

      const updated = appendMockActivity(
        { ...existing, status: validatedInput.status },
        {
          actorName: actor.name,
          action: "STATUS_CHANGED",
          fromStatus: existing.status,
          toStatus: validatedInput.status,
          note: validatedInput.note ?? null,
        },
      );
      mockLeadOverrides.set(id, updated);
      return updated;
    }
  }

  return updateLeadStatus(id, validatedInput, actor);
}

export async function reopenAdminLead(
  id: string,
  input: ReopenLeadInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validated = reopenLeadInputSchema.parse(input);

  if (isApiMockFallbackEnabled()) {
    try {
      return await reopenLead(id, validated, actor);
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) throw error;
      const existing = getMockLead(id);
      if (existing.status !== "CLOSED" && existing.status !== "CANCELLED") {
        throw new ApiError("Chỉ lead đã chốt hoặc đã hủy mới có thể mở lại.", {
          status: 400,
          code: "LEAD_TRANSITION_INVALID",
        });
      }
      if (!REOPEN_TARGET_STATUSES.includes(validated.targetStatus)) {
        throw new ApiError("Trạng thái mở lại không hợp lệ.", {
          status: 400,
          code: "LEAD_TRANSITION_INVALID",
        });
      }

      const updated = appendMockActivity(
        { ...existing, status: validated.targetStatus },
        {
          actorName: actor.name,
          action: "REOPENED",
          fromStatus: existing.status,
          toStatus: validated.targetStatus,
          note: validated.reason,
        },
      );
      mockLeadOverrides.set(id, updated);
      return updated;
    }
  }

  return reopenLead(id, validated, actor);
}

export async function addAdminLeadNote(
  id: string,
  input: AddLeadNoteInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validated = addLeadNoteInputSchema.parse(input);

  if (isApiMockFallbackEnabled()) {
    try {
      return await addLeadNote(id, validated, actor);
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) throw error;
      const existing = getMockLead(id);
      const updated = appendMockActivity(existing, {
        actorName: actor.name,
        action: "NOTE_ADDED",
        fromStatus: existing.status,
        toStatus: existing.status,
        note: validated.note,
      });
      mockLeadOverrides.set(id, updated);
      return updated;
    }
  }

  return addLeadNote(id, validated, actor);
}

export async function updateAdminLeadFollowUp(
  id: string,
  input: UpdateLeadFollowUpInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validated = updateLeadFollowUpInputSchema.parse(input);

  if (isApiMockFallbackEnabled()) {
    try {
      return await updateLeadFollowUp(id, validated, actor);
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) throw error;
      const existing = getMockLead(id);
      const nextLead: AdminLead = {
        ...existing,
        ...(validated.assignedTo !== undefined
          ? { assignedTo: validated.assignedTo }
          : {}),
        ...(validated.followUpAt !== undefined
          ? { followUpAt: validated.followUpAt }
          : {}),
        ...(validated.priority !== undefined
          ? { priority: validated.priority }
          : {}),
      };
      const updated = appendMockActivity(nextLead, {
        actorName: actor.name,
        action: "FOLLOW_UP_UPDATED",
        fromStatus: existing.status,
        toStatus: existing.status,
        note: validated.note ?? "Cập nhật lịch chăm sóc",
      });
      mockLeadOverrides.set(id, updated);
      return updated;
    }
  }

  return updateLeadFollowUp(id, validated, actor);
}

export async function anonymizeAdminLead(id: string): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:anonymize");

  if (isApiMockFallbackEnabled()) {
    try {
      return await anonymizeLead(id, actor);
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) throw error;
      const existing = getMockLead(id);
      const updated = appendMockActivity(
        {
          ...existing,
          fullName: "Khách hàng đã ẩn danh",
          phone: "REDACTED",
          email: null,
          message: null,
          anonymizedAt: new Date().toISOString(),
        },
        {
          actorName: actor.name,
          action: "ANONYMIZED",
          fromStatus: existing.status,
          toStatus: existing.status,
          note: "Đã ẩn danh dữ liệu cá nhân theo chính sách lưu trữ.",
        },
      );
      mockLeadOverrides.set(id, updated);
      return updated;
    }
  }

  return anonymizeLead(id, actor);
}
