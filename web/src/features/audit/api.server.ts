import "server-only";

import {
  auditLogListSchema,
  type AuditLogItem,
  type AuditLogListResponse,
} from "@/features/audit/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import {
  paginateMockItems,
  withMockFallback,
} from "@/lib/mock-fallback.server";
import { listAuditLogs } from "@/server/audit/audit.service";

const MOCK_AUDIT_LOGS: readonly AuditLogItem[] = [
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
];

export async function getAdminAuditLogs(query: {
  page?: number;
  limit?: number;
  action?: string;
  entityType?: string;
  success?: boolean;
} = {}): Promise<{ response: AuditLogListResponse; usingMock: boolean }> {
  await requireAdminPermission("audit:read");

  return withMockFallback<{ response: AuditLogListResponse; usingMock: boolean }>(
    async () => {
      const result = await listAuditLogs(query);
      return {
        response: auditLogListSchema.parse(result),
        usingMock: false,
      };
    },
    () => ({
      response: paginateMockItems(
        MOCK_AUDIT_LOGS,
        query.page ?? 1,
        query.limit ?? 30,
      ),
      usingMock: true,
    }),
  );
}
