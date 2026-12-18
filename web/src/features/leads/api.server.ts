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
  type LeadFollowUpFilter,
  type ReopenLeadInput,
  type UpdateLeadFollowUpInput,
  type UpdateLeadStatusInput,
} from "@/features/leads/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import {
  paginateMockItems,
  withMockFallback,
} from "@/lib/mock-fallback.server";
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

function updateMockLead(
  id: string,
  updater: (existing: AdminLead) => AdminLead,
): AdminLead {
  const updated = updater(getMockLead(id));
  mockLeadOverrides.set(id, updated);
  return updated;
}

function matchesFollowUpFilter(
  followUpAt: string | null | undefined,
  filter: LeadFollowUpFilter,
  now = new Date(),
): boolean {
  if (!followUpAt) return false;
  const ts = new Date(followUpAt).getTime();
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

  if (filter === "overdue") return ts < startOfToday;
  if (filter === "today") return ts >= startOfToday && ts <= endOfToday;
  return ts > endOfToday;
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
    const followUpFilter = query.followUp;
    leads = leads.filter((lead) =>
      matchesFollowUpFilter(lead.followUpAt, followUpFilter, now),
    );
  }
  if (query.search) {
    const search = query.search.toLocaleLowerCase("vi");
    leads = leads.filter((lead) =>
      [lead.fullName, lead.phone, lead.email, lead.project?.name, lead.message]
        .filter((value): value is string => typeof value === "string")
        .some((value) => value.toLocaleLowerCase("vi").includes(search)),
    );
  }

  return paginateMockItems(leads, query.page ?? 1, query.limit ?? 20);
}

export async function getAdminLeads(
  query: AdminLeadListQuery = {},
): Promise<AdminLeadListResponse> {
  await requireAdminPermission("leads:read");
  const parsedQuery = parseAdminLeadListQuery(query);

  return withMockFallback(
    async () => {
      if (await shouldServeMockLeads()) {
        return getMockAdminLeads(MOCK_ADMIN_LEADS, parsedQuery);
      }
      return listAdminLeads(parsedQuery);
    },
    () => getMockAdminLeads(MOCK_ADMIN_LEADS, parsedQuery),
  );
}

export async function getAdminLead(id: string): Promise<AdminLead> {
  await requireAdminPermission("leads:read");

  return withMockFallback(
    async () => {
      if (await shouldServeMockLeads()) {
        return getMockLead(id);
      }
      return findAdminLeadById(id);
    },
    () => getMockLead(id),
  );
}

export async function updateAdminLeadStatus(
  id: string,
  input: UpdateLeadStatusInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validatedInput = parseUpdateLeadStatusInput(input);

  return withMockFallback(
    () => updateLeadStatus(id, validatedInput, actor),
    () =>
      updateMockLead(id, (existing) => {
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

        return appendMockActivity(
          { ...existing, status: validatedInput.status },
          {
            actorName: actor.name,
            action: "STATUS_CHANGED",
            fromStatus: existing.status,
            toStatus: validatedInput.status,
            note: validatedInput.note ?? null,
          },
        );
      }),
  );
}

export async function reopenAdminLead(
  id: string,
  input: ReopenLeadInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validated = reopenLeadInputSchema.parse(input);

  return withMockFallback(
    () => reopenLead(id, validated, actor),
    () =>
      updateMockLead(id, (existing) => {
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

        return appendMockActivity(
          { ...existing, status: validated.targetStatus },
          {
            actorName: actor.name,
            action: "REOPENED",
            fromStatus: existing.status,
            toStatus: validated.targetStatus,
            note: validated.reason,
          },
        );
      }),
  );
}

export async function addAdminLeadNote(
  id: string,
  input: AddLeadNoteInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validated = addLeadNoteInputSchema.parse(input);

  return withMockFallback(
    () => addLeadNote(id, validated, actor),
    () =>
      updateMockLead(id, (existing) =>
        appendMockActivity(existing, {
          actorName: actor.name,
          action: "NOTE_ADDED",
          fromStatus: existing.status,
          toStatus: existing.status,
          note: validated.note,
        }),
      ),
  );
}

export async function updateAdminLeadFollowUp(
  id: string,
  input: UpdateLeadFollowUpInput,
): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:write");
  const validated = updateLeadFollowUpInputSchema.parse(input);

  return withMockFallback(
    () => updateLeadFollowUp(id, validated, actor),
    () =>
      updateMockLead(id, (existing) => {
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
        return appendMockActivity(nextLead, {
          actorName: actor.name,
          action: "FOLLOW_UP_UPDATED",
          fromStatus: existing.status,
          toStatus: existing.status,
          note: validated.note ?? "Cập nhật lịch chăm sóc",
        });
      }),
  );
}

export async function anonymizeAdminLead(id: string): Promise<AdminLead> {
  const actor = await requireAdminPermission("leads:anonymize");

  return withMockFallback(
    () => anonymizeLead(id, actor),
    () =>
      updateMockLead(id, (existing) =>
        appendMockActivity(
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
        ),
      ),
  );
}
