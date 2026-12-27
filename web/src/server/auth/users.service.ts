import "server-only";

import type { AdminUserItem } from "@/features/users/schemas";
import { AdminRole as PrismaAdminRole, type Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile, AdminRole } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { hashPassword } from "@/server/auth/password";
import { getPrisma } from "@/server/db/prisma";
import {
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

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

type AdminUserRow = Prisma.AdminUserGetPayload<{ select: typeof safeUserSelect }>;

interface UpdateAdminUserInput {
  name?: string;
  role?: AdminRole;
  isActive?: boolean;
  password?: string;
}

function serializeAdminUser(user: AdminUserRow): AdminUserItem {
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

async function requireAdminUserById(
  prisma: PrismaClientInstance,
  id: string,
): Promise<AdminUserRow> {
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
  return current;
}

async function revokeActiveUserSessions(
  prisma: PrismaClientInstance,
  userId: string,
): Promise<number> {
  const result = await prisma.adminSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

async function buildUserUpdateData(
  input: UpdateAdminUserInput,
): Promise<Prisma.AdminUserUpdateInput> {
  return {
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.role !== undefined ? { role: input.role } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    ...(input.password !== undefined
      ? { passwordHash: await hashPassword(input.password) }
      : {}),
  };
}

function shouldRevokeUserSessions(
  input: UpdateAdminUserInput,
  currentRole: AdminRole,
): boolean {
  return (
    input.isActive === false ||
    (input.role !== undefined && input.role !== currentRole) ||
    input.password !== undefined
  );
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

  try {
    const created = await prisma.adminUser.create({
      data: {
        email,
        name: input.name.trim(),
        role: input.role,
        passwordHash: await hashPassword(input.password),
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
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    if (isPrismaUniqueConstraintError(error)) {
      throw new ApiError(
        "Email này đã được đăng ký cho tài khoản quản trị khác.",
        { status: 409, code: "ADMIN_USER_EMAIL_CONFLICT" },
      );
    }
    throw error;
  }
}

export async function updateAdminUser(
  id: string,
  input: UpdateAdminUserInput,
  actor?: AdminActorProfile,
): Promise<AdminUserItem> {
  const prisma = getPrisma();
  const current = await requireAdminUserById(prisma, id);

  if (
    actor?.id === id &&
    (input.isActive === false ||
      (input.role !== undefined && input.role !== "ADMIN"))
  ) {
    throw new ApiError(
      "Không thể tự vô hiệu hóa hoặc tự hạ quyền tài khoản của chính mình.",
      { status: 400, code: "ADMIN_SELF_LOCKOUT_FORBIDDEN" },
    );
  }

  const nextRole = input.role ?? current.role;
  const nextIsActive = input.isActive ?? current.isActive;
  const demotingOrDeactivatingAdmin =
    current.role === "ADMIN" &&
    current.isActive &&
    (nextRole !== "ADMIN" || !nextIsActive);

  if (demotingOrDeactivatingAdmin) {
    const remainingAdmins = await prisma.adminUser.count({
      where: {
        role: PrismaAdminRole.ADMIN,
        isActive: true,
        NOT: { id },
      },
    });
    if (remainingAdmins === 0) {
      throw new ApiError(
        "Hệ thống phải duy trì ít nhất một tài khoản ADMIN đang hoạt động.",
        { status: 400, code: "LAST_ADMIN_PROTECTED" },
      );
    }
  }

  const updated = await prisma.adminUser.update({
    where: { id },
    data: await buildUserUpdateData(input),
    select: safeUserSelect,
  });

  if (shouldRevokeUserSessions(input, current.role)) {
    await revokeActiveUserSessions(prisma, id);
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
  await requireAdminUserById(prisma, id);
  const revokedCount = await revokeActiveUserSessions(prisma, id);

  await recordAudit({
    actor,
    action: "ADMIN_USER_SESSIONS_REVOKED",
    entityType: "admin_user",
    entityId: id,
    afterState: { revokedCount },
  });

  return { revokedCount };
}
