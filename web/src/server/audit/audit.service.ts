import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { AdminActorProfile } from "@/lib/rbac";
import { redactAuditPayload } from "@/server/audit/audit-redaction";
import { getPrisma } from "@/server/db/prisma";

export interface RecordAuditInput {
  actor?: AdminActorProfile | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  requestId?: string | null;
  success?: boolean;
  reason?: string | null;
  beforeState?: unknown;
  afterState?: unknown;
}

export async function recordAudit(input: RecordAuditInput): Promise<void> {
  try {
    const prisma = getPrisma();
    const before =
      input.beforeState !== undefined
        ? (redactAuditPayload(input.beforeState) as Prisma.InputJsonValue)
        : undefined;
    const after =
      input.afterState !== undefined
        ? (redactAuditPayload(input.afterState) as Prisma.InputJsonValue)
        : undefined;

    await prisma.auditLog.create({
      data: {
        actorId: input.actor?.id ?? null,
        actorEmail: input.actor?.email ?? null,
        actorName: input.actor?.name ?? null,
        actorRole: input.actor?.role ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        requestId: input.requestId ?? null,
        success: input.success ?? true,
        reason: input.reason ?? null,
        beforeState: before,
        afterState: after,
      },
    });
  } catch (error: unknown) {
    console.error(
      `Failed to write audit log for ${input.action}:`,
      error instanceof Error ? error.stack || error.message : String(error),
    );
  }
}

export async function listAuditLogs(query: {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  entityId?: string;
  actorId?: string;
  success?: boolean;
} = {}) {
  const prisma = getPrisma();
  const page = query.page && query.page > 0 ? query.page : 1;
  const limit = query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 30;
  const action = query.action?.trim();
  const where: Prisma.AuditLogWhereInput = {
    ...(action ? { action: { contains: action } } : {}),
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.entityId ? { entityId: query.entityId } : {}),
    ...(query.actorId ? { actorId: query.actorId } : {}),
    ...(query.success !== undefined ? { success: query.success } : {}),
  };

  const skip = (page - 1) * limit;
  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    data: data.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
