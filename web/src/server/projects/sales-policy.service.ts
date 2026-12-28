import "server-only";

import {
  Prisma,
  type ProjectSalesPolicy as PrismaProjectSalesPolicy,
  type SalesPolicyStatus as PrismaSalesPolicyStatus,
} from "@/generated/prisma/client";
import {
  cloneProjectSalesPolicyInputSchema,
  createProjectSalesPolicyDraftInputSchema,
  paymentSchemeSchema,
  salesPolicyDefaultParamsSchema,
  updateProjectSalesPolicyDraftInputSchema,
  type CloneProjectSalesPolicyInput,
  type CreateProjectSalesPolicyDraftInput,
  type ProjectSalesPolicyVersion,
  type UpdateProjectSalesPolicyDraftInput,
} from "@/features/investment/policy-schema";
import { ApiError, parseOptionalApiDate } from "@/lib/api/errors";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
import {
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";
import {
  runSafeUsageSync,
  syncProjectMediaUsageLinks,
} from "@/server/media/media-links.service";

const ENTITY_TYPE = "ProjectSalesPolicy";

export interface ProjectSalesPolicyRecord extends ProjectSalesPolicyVersion {
  id: string;
  projectId: string;
  status: PrismaSalesPolicyStatus;
}

export interface ProjectSalesPolicyMutationResult {
  policy: ProjectSalesPolicyRecord;
  projectSlug: string;
}

function serializeSalesPolicy(
  row: PrismaProjectSalesPolicy,
): ProjectSalesPolicyRecord {
  const parsedSchemes = paymentSchemeSchema.array().safeParse(row.schemes);
  const parsedDefaults =
    row.defaultParams != null
      ? salesPolicyDefaultParamsSchema.safeParse(row.defaultParams)
      : null;

  return {
    id: row.id,
    projectId: row.projectId,
    versionCode: row.versionCode,
    title: row.title,
    status: row.status,
    effectiveFrom: row.effectiveFrom ? row.effectiveFrom.toISOString() : null,
    effectiveTo: row.effectiveTo ? row.effectiveTo.toISOString() : null,
    sourceDocumentUrl: row.sourceDocumentUrl,
    sourceDocumentName: row.sourceDocumentName,
    note: row.note,
    schemes: parsedSchemes.success ? parsedSchemes.data : [],
    defaultParams: parsedDefaults?.success ? parsedDefaults.data : null,
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function summarizePolicyForAudit(policy: ProjectSalesPolicyRecord) {
  return {
    id: policy.id,
    projectId: policy.projectId,
    versionCode: policy.versionCode,
    title: policy.title,
    status: policy.status,
    schemeCount: policy.schemes.length,
    effectiveFrom: policy.effectiveFrom ?? null,
    effectiveTo: policy.effectiveTo ?? null,
    publishedAt: policy.publishedAt ?? null,
    archivedAt: policy.archivedAt ?? null,
  };
}

export async function listProjectSalesPolicies(
  projectId: string,
): Promise<ProjectSalesPolicyRecord[]> {
  const prisma = getPrisma();
  const rows = await prisma.projectSalesPolicy.findMany({
    where: { projectId },
    orderBy: [{ createdAt: "desc" }],
  });
  return rows.map(serializeSalesPolicy);
}

export async function getActiveProjectSalesPolicy(
  projectId: string,
): Promise<ProjectSalesPolicyRecord | null> {
  const prisma = getPrisma();
  const row = await prisma.projectSalesPolicy.findFirst({
    where: { projectId, status: "ACTIVE" },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
  });
  return row ? serializeSalesPolicy(row) : null;
}

export async function getActiveSalesPoliciesByProjectIds(
  projectIds: readonly string[],
): Promise<Map<string, ProjectSalesPolicyRecord>> {
  const uniqueIds = Array.from(
    new Set(projectIds.map((id) => id.trim()).filter(Boolean)),
  );
  if (uniqueIds.length === 0) {
    return new Map();
  }

  const prisma = getPrisma();
  const rows = await prisma.projectSalesPolicy.findMany({
    where: { projectId: { in: uniqueIds }, status: "ACTIVE" },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
  });

  const result = new Map<string, ProjectSalesPolicyRecord>();
  for (const row of rows) {
    if (!result.has(row.projectId)) {
      result.set(row.projectId, serializeSalesPolicy(row));
    }
  }
  return result;
}

export function toPublicProjectSalesPolicy(
  policy: ProjectSalesPolicyRecord,
): ProjectSalesPolicyRecord {
  return {
    ...policy,
    note: null,
    createdBy: null,
    updatedBy: null,
  };
}

export async function getProjectSalesPolicyByVersionCode(
  projectId: string,
  versionCode: string,
): Promise<ProjectSalesPolicyRecord | null> {
  const prisma = getPrisma();
  const row = await prisma.projectSalesPolicy.findUnique({
    where: {
      projectId_versionCode: {
        projectId,
        versionCode: versionCode.trim(),
      },
    },
  });
  return row ? serializeSalesPolicy(row) : null;
}

export async function getPublicProjectSalesPolicyByVersionCode(
  projectId: string,
  versionCode: string,
): Promise<ProjectSalesPolicyRecord | null> {
  const prisma = getPrisma();
  const row = await prisma.projectSalesPolicy.findFirst({
    where: {
      projectId,
      versionCode: versionCode.trim(),
      status: { in: ["ACTIVE", "ARCHIVED"] },
    },
  });
  return row ? toPublicProjectSalesPolicy(serializeSalesPolicy(row)) : null;
}

export async function createProjectSalesPolicyDraft(
  rawInput: CreateProjectSalesPolicyDraftInput,
  actor: AdminActorProfile,
): Promise<ProjectSalesPolicyMutationResult> {
  const input = createProjectSalesPolicyDraftInputSchema.parse(rawInput);
  const prisma = getPrisma();

  const project = await prisma.project.findUnique({
    where: { id: input.projectId },
    select: { id: true, slug: true },
  });
  if (!project) {
    throw new ApiError("Không tìm thấy dự án để tạo chính sách bán hàng.", {
      status: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }

  let created: PrismaProjectSalesPolicy;
  try {
    created = await prisma.projectSalesPolicy.create({
      data: {
        projectId: project.id,
        versionCode: input.versionCode,
        title: input.title,
        status: "DRAFT",
        effectiveFrom: parseOptionalApiDate(input.effectiveFrom, {
          code: "SALES_POLICY_DATE_INVALID",
        }),
        effectiveTo: parseOptionalApiDate(input.effectiveTo, {
          code: "SALES_POLICY_DATE_INVALID",
        }),
        sourceDocumentUrl: input.sourceDocumentUrl ?? null,
        sourceDocumentName: input.sourceDocumentName ?? null,
        note: input.note ?? null,
        schemes: input.schemes as unknown as Prisma.InputJsonValue,
        defaultParams:
          input.defaultParams != null
            ? (input.defaultParams as unknown as Prisma.InputJsonValue)
            : undefined,
        createdBy: actor.id,
        updatedBy: actor.id,
      },
    });
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    if (isPrismaUniqueConstraintError(error)) {
      throw new ApiError(
        `Phiên bản CSBH '${input.versionCode}' đã tồn tại trong dự án này.`,
        { status: 409, code: "SALES_POLICY_VERSION_EXISTS" },
      );
    }
    throw error;
  }

  const serialized = serializeSalesPolicy(created);
  await runSafeUsageSync("salesPolicy.createDraft", () =>
    syncProjectMediaUsageLinks(prisma, project.id),
  );
  await recordAudit({
    actor,
    action: "sales_policy.create_draft",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    afterState: summarizePolicyForAudit(serialized),
  });

  return { policy: serialized, projectSlug: project.slug };
}

export async function updateProjectSalesPolicyDraft(
  id: string,
  rawInput: UpdateProjectSalesPolicyDraftInput,
  actor: AdminActorProfile,
): Promise<ProjectSalesPolicyMutationResult> {
  const input = updateProjectSalesPolicyDraftInputSchema.parse(rawInput);
  const prisma = getPrisma();

  const existing = await prisma.projectSalesPolicy.findUnique({
    where: { id },
    include: { project: { select: { slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Không tìm thấy phiên bản chính sách bán hàng.", {
      status: 404,
      code: "SALES_POLICY_NOT_FOUND",
    });
  }
  if (existing.status !== "DRAFT") {
    throw new ApiError(
      "Chỉ được phép chỉnh sửa phiên bản CSBH ở trạng thái DRAFT. Hãy nhân bản (clone) để tạo phiên bản mới.",
      { status: 409, code: "SALES_POLICY_NOT_DRAFT" },
    );
  }

  const beforeState = summarizePolicyForAudit(serializeSalesPolicy(existing));

  const data: Prisma.ProjectSalesPolicyUpdateInput = {
    updatedBy: actor.id,
  };
  if (input.versionCode !== undefined) data.versionCode = input.versionCode;
  if (input.title !== undefined) data.title = input.title;
  if (input.effectiveFrom !== undefined) {
    data.effectiveFrom = parseOptionalApiDate(input.effectiveFrom, {
      code: "SALES_POLICY_DATE_INVALID",
    });
  }
  if (input.effectiveTo !== undefined) {
    data.effectiveTo = parseOptionalApiDate(input.effectiveTo, {
      code: "SALES_POLICY_DATE_INVALID",
    });
  }
  if (input.sourceDocumentUrl !== undefined) {
    data.sourceDocumentUrl = input.sourceDocumentUrl;
  }
  if (input.sourceDocumentName !== undefined) {
    data.sourceDocumentName = input.sourceDocumentName;
  }
  if (input.note !== undefined) data.note = input.note;
  if (input.schemes !== undefined) {
    data.schemes = input.schemes as unknown as Prisma.InputJsonValue;
  }
  if (input.defaultParams !== undefined) {
    data.defaultParams =
      input.defaultParams != null
        ? (input.defaultParams as unknown as Prisma.InputJsonValue)
        : Prisma.JsonNull;
  }

  let updated: PrismaProjectSalesPolicy;
  try {
    updated = await prisma.projectSalesPolicy.update({
      where: { id },
      data,
    });
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    if (isPrismaUniqueConstraintError(error)) {
      throw new ApiError(
        `Phiên bản CSBH '${input.versionCode}' đã tồn tại trong dự án này.`,
        { status: 409, code: "SALES_POLICY_VERSION_EXISTS" },
      );
    }
    throw error;
  }

  const serialized = serializeSalesPolicy(updated);
  await runSafeUsageSync("salesPolicy.updateDraft", () =>
    syncProjectMediaUsageLinks(prisma, existing.projectId),
  );
  await recordAudit({
    actor,
    action: "sales_policy.update_draft",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    beforeState,
    afterState: summarizePolicyForAudit(serialized),
  });

  return { policy: serialized, projectSlug: existing.project.slug };
}

export async function cloneProjectSalesPolicy(
  sourcePolicyId: string,
  rawInput: CloneProjectSalesPolicyInput,
  actor: AdminActorProfile,
): Promise<ProjectSalesPolicyMutationResult> {
  const input = cloneProjectSalesPolicyInputSchema.parse(rawInput);
  const prisma = getPrisma();

  const source = await prisma.projectSalesPolicy.findUnique({
    where: { id: sourcePolicyId },
    include: { project: { select: { slug: true } } },
  });
  if (!source) {
    throw new ApiError("Không tìm thấy phiên bản CSBH nguồn để nhân bản.", {
      status: 404,
      code: "SALES_POLICY_NOT_FOUND",
    });
  }

  let cloned: PrismaProjectSalesPolicy;
  try {
    cloned = await prisma.projectSalesPolicy.create({
      data: {
        projectId: source.projectId,
        versionCode: input.versionCode,
        title: input.title ?? `${source.title} (Bản sao)`,
        status: "DRAFT",
        effectiveFrom: source.effectiveFrom,
        effectiveTo: source.effectiveTo,
        sourceDocumentUrl: source.sourceDocumentUrl,
        sourceDocumentName: source.sourceDocumentName,
        note: input.note !== undefined ? input.note : source.note,
        schemes: source.schemes as unknown as Prisma.InputJsonValue,
        defaultParams:
          source.defaultParams != null
            ? (source.defaultParams as unknown as Prisma.InputJsonValue)
            : undefined,
        createdBy: actor.id,
        updatedBy: actor.id,
      },
    });
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    if (isPrismaUniqueConstraintError(error)) {
      throw new ApiError(
        `Phiên bản CSBH '${input.versionCode}' đã tồn tại trong dự án này.`,
        { status: 409, code: "SALES_POLICY_VERSION_EXISTS" },
      );
    }
    throw error;
  }

  const serialized = serializeSalesPolicy(cloned);
  await runSafeUsageSync("salesPolicy.clone", () =>
    syncProjectMediaUsageLinks(prisma, source.projectId),
  );
  await recordAudit({
    actor,
    action: "sales_policy.clone",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    beforeState: { sourcePolicyId: source.id, sourceVersionCode: source.versionCode },
    afterState: summarizePolicyForAudit(serialized),
  });

  return { policy: serialized, projectSlug: source.project.slug };
}

/**
 * Atomically archives any previously ACTIVE policy for the same project and activates the target.
 * Includes compensating rollback to stay safe on Cloudflare D1 where transactions are emulated.
 */
export async function activateProjectSalesPolicy(
  id: string,
  actor: AdminActorProfile,
): Promise<ProjectSalesPolicyMutationResult> {
  const prisma = getPrisma();
  const target = await prisma.projectSalesPolicy.findUnique({
    where: { id },
    include: { project: { select: { slug: true } } },
  });
  if (!target) {
    throw new ApiError("Không tìm thấy phiên bản chính sách bán hàng.", {
      status: 404,
      code: "SALES_POLICY_NOT_FOUND",
    });
  }
  if (target.status === "ACTIVE") {
    return {
      policy: serializeSalesPolicy(target),
      projectSlug: target.project.slug,
    };
  }

  let previouslyActive: Array<{
    id: string;
    archivedAt: Date | null;
    updatedBy: string | null;
  }> = [];
  let previouslyActiveIds: string[] = [];
  const beforeState = summarizePolicyForAudit(serializeSalesPolicy(target));
  const now = new Date();

  let archivedMutated = false;
  let updated: PrismaProjectSalesPolicy;

  try {
    // Cloudflare D1 + Prisma 7 rejects interactive `$transaction(async ...)`; run sequentially
    // and rely on the compensating rollback in `catch` if activation fails.
    previouslyActive = await prisma.projectSalesPolicy.findMany({
      where: {
        projectId: target.projectId,
        status: "ACTIVE",
        id: { not: target.id },
      },
      select: { id: true, archivedAt: true, updatedBy: true },
    });
    previouslyActiveIds = previouslyActive.map((item) => item.id);

    if (previouslyActiveIds.length > 0) {
      await prisma.projectSalesPolicy.updateMany({
        where: {
          id: { in: previouslyActiveIds },
          status: "ACTIVE",
        },
        data: {
          status: "ARCHIVED",
          archivedAt: now,
          updatedBy: actor.id,
        },
      });
      archivedMutated = true;
    }

    const activation = await prisma.projectSalesPolicy.updateMany({
      where: { id: target.id },
      data: {
        status: "ACTIVE",
        publishedAt: now,
        archivedAt: null,
        updatedBy: actor.id,
      },
    });
    if (activation.count !== 1) {
      throw new ApiError("Không thể kích hoạt phiên bản CSBH lúc này.", {
        status: 409,
        code: "SALES_POLICY_ACTIVATION_CONFLICT",
      });
    }

    const refreshed = await prisma.projectSalesPolicy.findUnique({
      where: { id: target.id },
    });
    if (!refreshed) {
      throw new ApiError("Không tìm thấy phiên bản CSBH sau khi kích hoạt.", {
        status: 404,
        code: "SALES_POLICY_NOT_FOUND",
      });
    }
    updated = refreshed;
  } catch (error: unknown) {
    if (archivedMutated && previouslyActive.length > 0) {
      await Promise.all(
        previouslyActive.map((prev) =>
          prisma.projectSalesPolicy
            .updateMany({
              where: { id: prev.id, status: "ARCHIVED" },
              data: {
                status: "ACTIVE",
                archivedAt: prev.archivedAt,
                updatedBy: prev.updatedBy,
              },
            })
            .catch((rollbackError: unknown) => {
              console.error(
                `Failed to rollback archived sales policy ${prev.id}:`,
                rollbackError instanceof Error
                  ? rollbackError.stack || rollbackError.message
                  : String(rollbackError),
              );
            }),
        ),
      );
    }
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    throw error;
  }

  const serialized = serializeSalesPolicy(updated);
  await recordAudit({
    actor,
    action: "sales_policy.activate",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    beforeState: {
      ...beforeState,
      archivedPolicyIds: previouslyActiveIds,
    },
    afterState: summarizePolicyForAudit(serialized),
  });

  return { policy: serialized, projectSlug: target.project.slug };
}

export async function archiveProjectSalesPolicy(
  id: string,
  actor: AdminActorProfile,
): Promise<ProjectSalesPolicyMutationResult> {
  const prisma = getPrisma();
  const existing = await prisma.projectSalesPolicy.findUnique({
    where: { id },
    include: { project: { select: { slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Không tìm thấy phiên bản chính sách bán hàng.", {
      status: 404,
      code: "SALES_POLICY_NOT_FOUND",
    });
  }

  const beforeState = summarizePolicyForAudit(serializeSalesPolicy(existing));
  const updated = await prisma.projectSalesPolicy.update({
    where: { id },
    data: {
      status: "ARCHIVED",
      archivedAt: new Date(),
      updatedBy: actor.id,
    },
  });

  const serialized = serializeSalesPolicy(updated);
  await recordAudit({
    actor,
    action: "sales_policy.archive",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    beforeState,
    afterState: summarizePolicyForAudit(serialized),
  });

  return { policy: serialized, projectSlug: existing.project.slug };
}

export async function deleteDraftProjectSalesPolicy(
  id: string,
  actor: AdminActorProfile,
): Promise<{ id: string; projectId: string; projectSlug: string }> {
  const prisma = getPrisma();
  const existing = await prisma.projectSalesPolicy.findUnique({
    where: { id },
    include: { project: { select: { slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Không tìm thấy phiên bản chính sách bán hàng.", {
      status: 404,
      code: "SALES_POLICY_NOT_FOUND",
    });
  }
  if (existing.status !== "DRAFT") {
    throw new ApiError(
      "Chỉ được phép xóa phiên bản CSBH ở trạng thái DRAFT. Bản ACTIVE/ARCHIVED phải lưu trữ để giữ lịch sử.",
      { status: 409, code: "SALES_POLICY_DELETE_FORBIDDEN" },
    );
  }

  const beforeState = summarizePolicyForAudit(serializeSalesPolicy(existing));
  await prisma.projectSalesPolicy.delete({ where: { id } });
  await runSafeUsageSync("salesPolicy.deleteDraft", () =>
    syncProjectMediaUsageLinks(prisma, existing.projectId),
  );

  await recordAudit({
    actor,
    action: "sales_policy.delete_draft",
    entityType: ENTITY_TYPE,
    entityId: existing.id,
    beforeState,
  });

  return {
    id: existing.id,
    projectId: existing.projectId,
    projectSlug: existing.project.slug,
  };
}
