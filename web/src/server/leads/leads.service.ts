import "server-only";

import {
  adminLeadSchema,
  leadCreatedSchema,
  type AddLeadNoteInput,
  type AdminLead,
  type AdminLeadListQuery,
  type AdminLeadListResponse,
  type CreateLeadInput,
  type LeadCreated,
  type ReopenLeadInput,
  type UpdateLeadFollowUpInput,
  type UpdateLeadStatusInput,
} from "@/features/leads/schemas";
import {
  LeadIntent,
  LeadPriority,
  LeadStatus,
  Prisma,
  PublicationStatus,
} from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import { buildPaginationMeta, paginateItems } from "@/lib/api/pagination";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
import {
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";
import {
  resolveLeadReopen,
  resolveLeadStatusTransition,
} from "@/server/leads/lead-lifecycle.policy";

const publicLeadSelect = {
  id: true,
  status: true,
  createdAt: true,
} satisfies Prisma.LeadSelect;

const adminLeadInclude = {
  project: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.LeadInclude;

const adminLeadDetailInclude = {
  project: { select: { id: true, name: true, slug: true } },
  activities: {
    orderBy: { createdAt: "desc" as const },
    take: 100,
  },
} satisfies Prisma.LeadInclude;

type AdminLeadListRow = Prisma.LeadGetPayload<{
  include: typeof adminLeadInclude;
}>;

type AdminLeadRow = AdminLeadListRow & {
  activities?: Array<{
    id: string;
    leadId: string;
    actorId: string | null;
    actorName: string | null;
    action: string;
    fromStatus: LeadStatus | null;
    toStatus: LeadStatus | null;
    note: string | null;
    createdAt: Date;
  }>;
};

function serializeLeadCreated(row: {
  id: string;
  status: LeadStatus;
  createdAt: Date;
}): LeadCreated {
  return leadCreatedSchema.parse({
    ...row,
    createdAt: row.createdAt.toISOString(),
  });
}

function serializeAdminLead(row: AdminLeadRow): AdminLead {
  return adminLeadSchema.parse({
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    email: row.email,
    message: row.message,
    projectId: row.projectId,
    project: row.project ?? null,
    intent: row.intent,
    watchlistTopics: Array.isArray(row.watchlistTopics)
      ? row.watchlistTopics
      : null,
    interestData: row.interestData ?? null,
    sourcePath: row.sourcePath,
    status: row.status,
    priority: row.priority,
    assignedTo: row.assignedTo,
    followUpAt: row.followUpAt ? row.followUpAt.toISOString() : null,
    anonymizedAt: row.anonymizedAt ? row.anonymizedAt.toISOString() : null,
    activities: row.activities?.map((act) => ({
      ...act,
      createdAt: act.createdAt.toISOString(),
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function buildFollowUpDateFilter(
  followUp?: AdminLeadListQuery["followUp"],
): Prisma.LeadWhereInput {
  if (!followUp) return {};

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0,
  );
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );

  const filterMap: Record<
    NonNullable<AdminLeadListQuery["followUp"]>,
    Prisma.LeadWhereInput
  > = {
    overdue: { followUpAt: { lt: startOfToday } },
    today: { followUpAt: { gte: startOfToday, lte: endOfToday } },
    upcoming: { followUpAt: { gt: endOfToday } },
  };

  return filterMap[followUp] ?? {};
}

function matchesLeadSearchFilter(
  lead: AdminLeadListRow,
  assignedToFilter?: string,
  searchFilter?: string,
): boolean {
  if (
    assignedToFilter &&
    !lead.assignedTo?.toLocaleLowerCase("vi").includes(assignedToFilter)
  ) {
    return false;
  }

  if (searchFilter) {
    const matched = [
      lead.fullName,
      lead.phone,
      lead.email,
      lead.message,
      lead.project?.name,
    ]
      .filter((v): v is string => typeof v === "string")
      .some((v) => v.toLocaleLowerCase("vi").includes(searchFilter));
    if (!matched) return false;
  }

  return true;
}

export async function hasPersistedLeads(): Promise<boolean> {
  const prisma = getPrisma();
  return (await prisma.lead.count()) > 0;
}

export async function createPublicLead(
  input: CreateLeadInput,
): Promise<LeadCreated> {
  const prisma = getPrisma();

  if (input.clientRequestId) {
    const existing = await prisma.lead.findUnique({
      where: { clientRequestId: input.clientRequestId },
      select: publicLeadSelect,
    });
    if (existing) return serializeLeadCreated(existing);
  }

  if (input.projectId) {
    const projectExists = await prisma.project.count({
      where: {
        id: input.projectId,
        publicationStatus: PublicationStatus.PUBLISHED,
      },
    });
    if (projectExists === 0) {
      throw new ApiError("Dự án không hợp lệ hoặc chưa được xuất bản.", {
        status: 400,
        code: "LEAD_PROJECT_UNAVAILABLE",
      });
    }
  }

  try {
    const created = await prisma.lead.create({
      data: {
        fullName: input.fullName.trim(),
        phone: input.phone ?? "",
        email: input.email?.trim().toLowerCase(),
        message: input.message?.trim(),
        projectId: input.projectId,
        intent: (input.intent ?? "CONSULTATION") as LeadIntent,
        watchlistTopics: input.watchlistTopics
          ? (input.watchlistTopics as unknown as Prisma.InputJsonValue)
          : undefined,
        interestData: input.interestData as Prisma.InputJsonValue | undefined,
        sourcePath: input.sourcePath,
        clientRequestId: input.clientRequestId,
      },
      select: publicLeadSelect,
    });

    return serializeLeadCreated(created);
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    if (input.clientRequestId && isPrismaUniqueConstraintError(error)) {
      const existing = await prisma.lead.findUniqueOrThrow({
        where: { clientRequestId: input.clientRequestId },
        select: publicLeadSelect,
      });
      return serializeLeadCreated(existing);
    }
    throw error;
  }
}

export async function listAdminLeads(
  query: AdminLeadListQuery = {},
): Promise<AdminLeadListResponse> {
  const prisma = getPrisma();
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;

  const where: Prisma.LeadWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.intent ? { intent: query.intent as LeadIntent } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...buildFollowUpDateFilter(query.followUp),
  };

  const assignedToFilter = query.assignedTo?.trim().toLocaleLowerCase("vi");
  const searchFilter = query.search?.trim().toLocaleLowerCase("vi");

  if (assignedToFilter || searchFilter) {
    const candidates = await prisma.lead.findMany({
      where,
      include: adminLeadInclude,
      orderBy: [{ createdAt: "desc" }],
    });

    const filtered = candidates.filter((lead) =>
      matchesLeadSearchFilter(lead, assignedToFilter, searchFilter),
    );
    const paged = paginateItems(filtered, page, limit);
    return {
      data: paged.data.map(serializeAdminLead),
      meta: paged.meta,
    };
  }

  const skip = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: adminLeadInclude,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: limit,
    }),
    prisma.lead.count({ where }),
  ]);

  return {
    data: rows.map(serializeAdminLead),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function findAdminLeadById(id: string): Promise<AdminLead> {
  const prisma = getPrisma();
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: adminLeadDetailInclude,
  });

  if (!lead) {
    throw new ApiError("Không tìm thấy thông tin khách hàng.", {
      status: 404,
      code: "LEAD_NOT_FOUND",
    });
  }

  return serializeAdminLead(lead);
}

async function requireLeadById(id: string) {
  const prisma = getPrisma();
  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) {
    throw new ApiError("Không tìm thấy khách hàng.", {
      status: 404,
      code: "LEAD_NOT_FOUND",
    });
  }
  return lead;
}

async function recordLeadActivity(input: {
  leadId: string;
  actor?: AdminActorProfile;
  action: Prisma.LeadActivityCreateInput["action"];
  fromStatus: LeadStatus;
  toStatus: LeadStatus;
  note: string | null;
}): Promise<void> {
  const prisma = getPrisma();
  await prisma.leadActivity.create({
    data: {
      leadId: input.leadId,
      actorId: input.actor?.id ?? null,
      actorName: input.actor?.name ?? "Admin",
      action: input.action,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      note: input.note,
    },
  });
}

async function updateLeadStatusWithOptimisticLock(input: {
  id: string;
  currentStatus: LeadStatus;
  nextStatus: LeadStatus;
}): Promise<void> {
  const prisma = getPrisma();
  const updateRes = await prisma.lead.updateMany({
    where: { id: input.id, status: input.currentStatus },
    data: { status: input.nextStatus },
  });
  if (updateRes.count !== 1) {
    throw new ApiError(
      "Trạng thái lead vừa bị thay đổi ở phiên khác; hãy tải lại trang.",
      { status: 409, code: "LEAD_STATUS_CONFLICT" },
    );
  }
}

async function finalizeLeadMutation(input: {
  leadId: string;
  actor?: AdminActorProfile;
  activity: {
    action: Prisma.LeadActivityCreateInput["action"];
    fromStatus: LeadStatus;
    toStatus: LeadStatus;
    note: string | null;
  };
  audit?: {
    action: string;
    reason?: string;
    beforeState?: unknown;
    afterState?: (lead: AdminLead) => unknown;
  };
}): Promise<AdminLead> {
  await recordLeadActivity({
    leadId: input.leadId,
    actor: input.actor,
    ...input.activity,
  });

  const lead = await findAdminLeadById(input.leadId);

  if (input.audit) {
    await recordAudit({
      actor: input.actor,
      action: input.audit.action,
      entityType: "lead",
      entityId: input.leadId,
      reason: input.audit.reason,
      beforeState: input.audit.beforeState,
      afterState: input.audit.afterState?.(lead),
    });
  }

  return lead;
}

function buildFollowUpUpdate(input: UpdateLeadFollowUpInput): {
  data: Prisma.LeadUpdateInput;
  activityNote: string;
} {
  const data: Prisma.LeadUpdateInput = {};
  const summaryParts: string[] = [];

  if (input.assignedTo !== undefined) {
    data.assignedTo = input.assignedTo;
    summaryParts.push(`Phụ trách: ${input.assignedTo || "Chưa phân công"}`);
  }
  if (input.followUpAt !== undefined) {
    data.followUpAt = input.followUpAt ? new Date(input.followUpAt) : null;
    summaryParts.push(
      `Lịch hẹn: ${input.followUpAt ? input.followUpAt.slice(0, 16) : "Đã xóa lịch"}`,
    );
  }
  if (input.priority !== undefined) {
    data.priority = input.priority as LeadPriority;
    summaryParts.push(`Mức ưu tiên: ${input.priority}`);
  }
  if (input.note?.trim()) {
    summaryParts.push(input.note.trim());
  }

  return {
    data,
    activityNote: summaryParts.join(" · ") || "Cập nhật lịch chăm sóc",
  };
}

export async function updateLeadStatus(
  id: string,
  input: UpdateLeadStatusInput,
  actor?: AdminActorProfile,
): Promise<AdminLead> {
  const current = await requireLeadById(id);
  const nextStatus = resolveLeadStatusTransition({
    currentStatus: current.status,
    nextStatus: input.status,
    expectedStatus: input.expectedStatus,
  });

  await updateLeadStatusWithOptimisticLock({
    id,
    currentStatus: current.status,
    nextStatus,
  });

  return finalizeLeadMutation({
    leadId: id,
    actor,
    activity: {
      action: "STATUS_CHANGED",
      fromStatus: current.status,
      toStatus: nextStatus,
      note: input.note?.trim() || null,
    },
    audit: {
      action: "LEAD_STATUS_CHANGED",
      beforeState: { status: current.status },
      afterState: (lead) => ({ status: lead.status }),
    },
  });
}

export async function reopenLead(
  id: string,
  input: ReopenLeadInput,
  actor?: AdminActorProfile,
): Promise<AdminLead> {
  const current = await requireLeadById(id);
  const { nextStatus, reason } = resolveLeadReopen({
    currentStatus: current.status,
    targetStatus: input.targetStatus,
    reason: input.reason,
    expectedStatus: input.expectedStatus,
  });

  await updateLeadStatusWithOptimisticLock({
    id,
    currentStatus: current.status,
    nextStatus,
  });

  return finalizeLeadMutation({
    leadId: id,
    actor,
    activity: {
      action: "REOPENED",
      fromStatus: current.status,
      toStatus: nextStatus,
      note: reason,
    },
    audit: {
      action: "LEAD_REOPENED",
      reason,
      beforeState: { status: current.status },
      afterState: (lead) => ({ status: lead.status }),
    },
  });
}

export async function addLeadNote(
  id: string,
  input: AddLeadNoteInput,
  actor?: AdminActorProfile,
): Promise<AdminLead> {
  const current = await requireLeadById(id);
  return finalizeLeadMutation({
    leadId: id,
    actor,
    activity: {
      action: "NOTE_ADDED",
      fromStatus: current.status,
      toStatus: current.status,
      note: input.note.trim(),
    },
  });
}

export async function updateLeadFollowUp(
  id: string,
  input: UpdateLeadFollowUpInput,
  actor?: AdminActorProfile,
): Promise<AdminLead> {
  const prisma = getPrisma();
  const current = await requireLeadById(id);
  const { data, activityNote } = buildFollowUpUpdate(input);

  await prisma.lead.update({ where: { id }, data });

  return finalizeLeadMutation({
    leadId: id,
    actor,
    activity: {
      action: "FOLLOW_UP_UPDATED",
      fromStatus: current.status,
      toStatus: current.status,
      note: activityNote,
    },
    audit: {
      action: "LEAD_FOLLOW_UP_UPDATED",
      afterState: (lead) => ({
        priority: lead.priority,
        assignedTo: lead.assignedTo,
        followUpAt: lead.followUpAt,
      }),
    },
  });
}

export async function anonymizeLead(
  id: string,
  actor?: AdminActorProfile,
): Promise<AdminLead> {
  const prisma = getPrisma();
  const current = await requireLeadById(id);

  await prisma.lead.update({
    where: { id },
    data: {
      fullName: "Khách hàng đã ẩn danh",
      phone: "REDACTED",
      email: null,
      message: null,
      interestData: Prisma.DbNull,
      anonymizedAt: new Date(),
    },
  });

  return finalizeLeadMutation({
    leadId: id,
    actor,
    activity: {
      action: "ANONYMIZED",
      fromStatus: current.status,
      toStatus: current.status,
      note: "Đã ẩn danh dữ liệu cá nhân theo chính sách lưu trữ.",
    },
    audit: {
      action: "LEAD_ANONYMIZED",
      afterState: (lead) => ({ anonymizedAt: lead.anonymizedAt }),
    },
  });
}
