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
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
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

function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === code
  );
}

function serializeAdminLead(row: {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  message: string | null;
  projectId: string | null;
  project?: { id: string; name: string; slug: string } | null;
  intent: LeadIntent;
  watchlistTopics: unknown;
  interestData: unknown;
  sourcePath: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  assignedTo: string | null;
  followUpAt: Date | null;
  anonymizedAt: Date | null;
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
  createdAt: Date;
  updatedAt: Date;
}): AdminLead {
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
    if (existing) {
      return leadCreatedSchema.parse({
        ...existing,
        createdAt: existing.createdAt.toISOString(),
      });
    }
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

    return leadCreatedSchema.parse({
      ...created,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (error: unknown) {
    if (input.clientRequestId && hasPrismaCode(error, "P2002")) {
      const existing = await prisma.lead.findUniqueOrThrow({
        where: { clientRequestId: input.clientRequestId },
        select: publicLeadSelect,
      });
      return leadCreatedSchema.parse({
        ...existing,
        createdAt: existing.createdAt.toISOString(),
      });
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

  const followUpFilter: Prisma.LeadWhereInput =
    query.followUp === "overdue"
      ? { followUpAt: { lt: startOfToday } }
      : query.followUp === "today"
        ? { followUpAt: { gte: startOfToday, lte: endOfToday } }
        : query.followUp === "upcoming"
          ? { followUpAt: { gt: endOfToday } }
          : {};

  const where: Prisma.LeadWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.intent ? { intent: query.intent as LeadIntent } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...followUpFilter,
  };

  const assignedToFilter = query.assignedTo?.trim().toLocaleLowerCase("vi");
  const searchFilter = query.search?.trim().toLocaleLowerCase("vi");

  if (assignedToFilter || searchFilter) {
    const candidates = await prisma.lead.findMany({
      where,
      include: adminLeadInclude,
      orderBy: [{ createdAt: "desc" }],
    });

    const filtered = candidates.filter((lead) => {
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
    });

    const start = (page - 1) * limit;
    return {
      data: filtered.slice(start, start + limit).map(serializeAdminLead),
      meta: {
        page,
        limit,
        total: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
      },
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
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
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

async function recordLeadActivity({
  leadId,
  actor,
  action,
  fromStatus,
  toStatus,
  note,
}: {
  leadId: string;
  actor?: AdminActorProfile;
  action: Prisma.LeadActivityCreateInput["action"];
  fromStatus: Prisma.LeadActivityCreateInput["fromStatus"];
  toStatus: Prisma.LeadActivityCreateInput["toStatus"];
  note: string | null;
}): Promise<void> {
  const prisma = getPrisma();
  await prisma.leadActivity.create({
    data: {
      leadId,
      actorId: actor?.id ?? null,
      actorName: actor?.name ?? "Admin",
      action,
      fromStatus,
      toStatus,
      note,
    },
  });
}

async function updateLeadStatusWithOptimisticLock({
  id,
  currentStatus,
  nextStatus,
}: {
  id: string;
  currentStatus: Prisma.LeadWhereInput["status"];
  nextStatus: Prisma.LeadUpdateManyMutationInput["status"];
}): Promise<void> {
  const prisma = getPrisma();
  const updateRes = await prisma.lead.updateMany({
    where: { id, status: currentStatus },
    data: { status: nextStatus },
  });
  if (updateRes.count !== 1) {
    throw new ApiError(
      "Trạng thái lead vừa bị thay đổi ở phiên khác; hãy tải lại trang.",
      { status: 409, code: "LEAD_STATUS_CONFLICT" },
    );
  }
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
    data.priority = input.priority;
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
  await recordLeadActivity({
    leadId: id,
    actor,
    action: "STATUS_CHANGED",
    fromStatus: current.status,
    toStatus: nextStatus,
    note: input.note?.trim() || null,
  });

  const lead = await findAdminLeadById(id);
  await recordAudit({
    actor,
    action: "LEAD_STATUS_CHANGED",
    entityType: "lead",
    entityId: id,
    beforeState: { status: current.status },
    afterState: { status: lead.status },
  });

  return lead;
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
  await recordLeadActivity({
    leadId: id,
    actor,
    action: "REOPENED",
    fromStatus: current.status,
    toStatus: nextStatus,
    note: reason,
  });

  const lead = await findAdminLeadById(id);
  await recordAudit({
    actor,
    action: "LEAD_REOPENED",
    entityType: "lead",
    entityId: id,
    reason,
    beforeState: { status: current.status },
    afterState: { status: lead.status },
  });

  return lead;
}

export async function addLeadNote(
  id: string,
  input: AddLeadNoteInput,
  actor?: AdminActorProfile,
): Promise<AdminLead> {
  const current = await requireLeadById(id);
  await recordLeadActivity({
    leadId: id,
    actor,
    action: "NOTE_ADDED",
    fromStatus: current.status,
    toStatus: current.status,
    note: input.note.trim(),
  });
  return findAdminLeadById(id);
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
  await recordLeadActivity({
    leadId: id,
    actor,
    action: "FOLLOW_UP_UPDATED",
    fromStatus: current.status,
    toStatus: current.status,
    note: activityNote,
  });

  const lead = await findAdminLeadById(id);
  await recordAudit({
    actor,
    action: "LEAD_FOLLOW_UP_UPDATED",
    entityType: "lead",
    entityId: id,
    afterState: {
      priority: lead.priority,
      assignedTo: lead.assignedTo,
      followUpAt: lead.followUpAt,
    },
  });

  return lead;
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
  await recordLeadActivity({
    leadId: id,
    actor,
    action: "ANONYMIZED",
    fromStatus: current.status,
    toStatus: current.status,
    note: "Đã ẩn danh dữ liệu cá nhân theo chính sách lưu trữ.",
  });

  const lead = await findAdminLeadById(id);
  await recordAudit({
    actor,
    action: "LEAD_ANONYMIZED",
    entityType: "lead",
    entityId: id,
    afterState: { anonymizedAt: lead.anonymizedAt },
  });

  return lead;
}
