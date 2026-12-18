import "server-only";

import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";

/**
 * Permanently deletes a draft entity or throws a 404/409 error if missing or non-draft.
 */
export async function deleteDraftEntity(input: {
  id: string;
  actor?: AdminActorProfile;
  entityType: "project" | "article";
  auditAction: string;
  notFoundError: { message: string; code: string };
  requiresDraftError: { message: string; code: string };
  deleteDraft: () => Promise<{ count: number }>;
  findExists: () => Promise<{ id: string } | null>;
}): Promise<void> {
  const result = await input.deleteDraft();
  if (result.count === 1) {
    await recordAudit({
      actor: input.actor,
      action: input.auditAction,
      entityType: input.entityType,
      entityId: input.id,
    });
    return;
  }

  const existing = await input.findExists();
  if (!existing) {
    throw new ApiError(input.notFoundError.message, {
      status: 404,
      code: input.notFoundError.code,
    });
  }

  throw new ApiError(input.requiresDraftError.message, {
    status: 409,
    code: input.requiresDraftError.code,
  });
}
