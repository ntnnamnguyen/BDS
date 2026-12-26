import "server-only";

import type { AdminUserItem } from "@/features/users/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { withMockFallback } from "@/lib/mock-fallback.server";
import {
  createAdminUser,
  listAdminUsers,
  revokeAdminUserSessions,
  updateAdminUser,
} from "@/server/auth/users.service";

const MOCK_ADMIN_USERS: AdminUserItem[] = [
  {
    id: "00000000-0000-4000-8000-000000000010",
    email: "admin@hosochungcu.com",
    name: "Quản trị viên (Mock)",
    role: "ADMIN",
    isActive: true,
    lastLoginAt: new Date().toISOString(),
    createdAt: "2026-11-30T00:00:00.000Z",
  },
];

export async function getAdminUsers(): Promise<{
  users: AdminUserItem[];
  usingMock: boolean;
}> {
  await requireAdminPermission("users:manage");

  return withMockFallback<{ users: AdminUserItem[]; usingMock: boolean }>(
    async () => ({
      users: await listAdminUsers(),
      usingMock: false,
    }),
    () => ({
      users: MOCK_ADMIN_USERS,
      usingMock: true,
    }),
  );
}

export async function createAdminUserApi(input: {
  email: string;
  name: string;
  role: AdminUserItem["role"];
  password: string;
}): Promise<AdminUserItem> {
  const actor = await requireAdminPermission("users:manage");
  return createAdminUser(input, actor);
}

export async function updateAdminUserApi(
  id: string,
  input: { role?: AdminUserItem["role"]; isActive?: boolean; name?: string },
): Promise<AdminUserItem> {
  const actor = await requireAdminPermission("users:manage");
  return updateAdminUser(id, input, actor);
}

export async function revokeAdminUserSessionsApi(id: string): Promise<void> {
  const actor = await requireAdminPermission("users:manage");
  await revokeAdminUserSessions(id, actor);
}
