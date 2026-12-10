import "server-only";

import type { AdminUserItem } from "@/features/users/schemas";
import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile, AdminRole } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { hashPassword } from "@/server/auth/password";
import { getPrisma } from "@/server/db/prisma";

const safeUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

function serializeAdminUser(user: {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): AdminUserItem {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export async function listAdminUsers(): Promise<AdminUserItem[]> {
  const prisma = getPrisma();
  const rows = await prisma.adminUser.findMany({
    select: safeUserSelect,
    orderBy: [{ createdAt: "desc" }],
  });
  return rows.map(serializeAdminUser);
}

export async function createAdminUser(
  input: { email: string; name: string; role: AdminRole; password: string },
  actor?: AdminActorProfile,
): Promise<AdminUserItem> {
  const prisma = getPrisma();
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.adminUser.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    throw new ApiError("Email này đã được đăng ký cho tài khoản quản trị khác.", {
      status: 409,
      code: "ADMIN_USER_EMAIL_CONFLICT",
    });
  }

  const created = await prisma.adminUser.create({
    data: {
      email,
      name: input.name.trim(),
      role: input.role,
      passwordHash: hashPassword(input.password),
      isActive: true,
    },
    select: safeUserSelect,
  });

  await recordAudit({
    actor,
    action: "ADMIN_USER_CREATED",
    entityType: "admin_user",
    entityId: created.id,
    afterState: { role: created.role, isActive: created.isActive },
  });

  return serializeAdminUser(created);
}

export async function updateAdminUser(
  id: string,
  input: { name?: string; role?: AdminRole; isActive?: boolean; password?: string },
  actor?: AdminActorProfile,
): Promise<AdminUserItem> {
  const prisma = getPrisma();
  const current = await prisma.adminUser.findUnique({
    where: { id },
    select: safeUserSelect,
  });
  if (!current) {
    throw new ApiError("Không tìm thấy tài khoản quản trị.", {
      status: 404,
      code: "ADMIN_USER_NOT_FOUND",
    });
  }

  const updated = await prisma.adminUser.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.role !== undefined ? { role: input.role } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.password !== undefined
        ? { passwordHash: hashPassword(input.password) }
        : {}),
    },
    select: safeUserSelect,
  });

  if (
    input.isActive === false ||
    (input.role !== undefined && input.role !== current.role) ||
    input.password !== undefined
  ) {
    await prisma.adminSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  await recordAudit({
    actor,
    action: "ADMIN_USER_UPDATED",
    entityType: "admin_user",
    entityId: id,
    beforeState: {
      name: current.name,
      role: current.role,
      isActive: current.isActive,
    },
    afterState: {
      name: updated.name,
      role: updated.role,
      isActive: updated.isActive,
    },
  });

  return serializeAdminUser(updated);
}

export async function revokeAdminUserSessions(
  id: string,
  actor?: AdminActorProfile,
) {
  const prisma = getPrisma();
  const current = await prisma.adminUser.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!current) {
    throw new ApiError("Không tìm thấy tài khoản quản trị.", {
      status: 404,
      code: "ADMIN_USER_NOT_FOUND",
    });
  }

  const result = await prisma.adminSession.updateMany({
    where: { userId: id, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  await recordAudit({
    actor,
    action: "ADMIN_USER_SESSIONS_REVOKED",
    entityType: "admin_user",
    entityId: id,
    afterState: { revokedCount: result.count },
  });

  return { revokedCount: result.count };
}
