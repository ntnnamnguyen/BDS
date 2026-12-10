import "server-only";

import {
  auditLogListSchema,
  type AuditLogListResponse,
} from "@/features/audit/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { listAuditLogs } from "@/server/audit/audit.service";

export async function getAdminAuditLogs(query: {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  success?: boolean;
} = {}): Promise<{ response: AuditLogListResponse; usingMock: boolean }> {
  await requireAdminPermission("audit:read");

  try {
    const result = await listAuditLogs(query);
    return {
      response: auditLogListSchema.parse(result),
      usingMock: false,
    };
  } catch (error) {
    if (isApiMockFallbackEnabled()) {
      return {
        response: {
          data: [
            {
              id: "10000000-0000-4000-8000-000000000001",
              actorName: "Mock Admin",
              actorRole: "ADMIN",
              action: "PROJECT_EDITOR_SAVED",
              entityType: "project",
              entityId: "11111111-1111-4111-8111-111111111111",
              success: true,
              afterState: { contentVersion: 2 },
              createdAt: new Date().toISOString(),
            },
          ],
          meta: { page: 1, limit: 30, total: 1, totalPages: 1 },
        },
        usingMock: true,
      };
    }
    throw error;
  }
}
