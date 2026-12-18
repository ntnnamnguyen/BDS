import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { AdminRole } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { getPrisma } from "@/server/db/prisma";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

type PrismaClientInstance = ReturnType<typeof getPrisma>;

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

async function findSessionWithUserByTokenHash(
  prisma: PrismaClientInstance,
  rawToken: string,
) {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  return prisma.adminSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
}

async function recordFailedLoginAudit(
  user: { id: string; isActive: boolean } | null,
): Promise<void> {
  const reason = !user
    ? "Unknown email"
    : !user.isActive
      ? "Account disabled"
      : "Invalid password";

  await recordAudit({
    action: "AUTH_LOGIN_FAILED",
    entityType: "session",
    entityId: user?.id ?? null,
    success: false,
    reason,
  });
}

async function issueAdminSession(
  prisma: PrismaClientInstance,
  user: { id: string; email: string; name: string; role: AdminRole },
  meta?: { userAgent?: string; ipAddress?: string },
) {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const session = await prisma.adminSession.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
      userAgent: meta?.userAgent?.slice(0, 240) ?? null,
      ipAddress: meta?.ipAddress?.slice(0, 120) ?? null,
    },
  });

  await prisma.adminUser.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const actor: AdminActorProfile = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sessionId: session.id,
  };

  await recordAudit({
    actor,
    action: "AUTH_LOGIN_SUCCESS",
    entityType: "session",
    entityId: session.id,
    success: true,
  });

  return {
    sessionToken: rawToken,
    expiresAt: expiresAt.toISOString(),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  };
}

export async function loginAdmin(
  input: { email: string; password: string },
  meta?: { userAgent?: string; ipAddress?: string },
) {
  const prisma = getPrisma();
  const email = input.email.trim().toLowerCase();
  const user = await prisma.adminUser.findUnique({ where: { email } });

  if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
    await recordFailedLoginAudit(user);
    throw new ApiError("Email hoặc mật khẩu không chính xác.", {
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
  }

  return issueAdminSession(prisma, user, meta);
}

export async function bootstrapFirstAdmin(input: {
  name: string;
  email: string;
  password: string;
}) {
  const prisma = getPrisma();
  const existingCount = await prisma.adminUser.count();
  if (existingCount > 0) {
    throw new ApiError(
      "Hệ thống đã có tài khoản quản trị; không thể bootstrap thêm.",
      { status: 409, code: "ADMIN_ALREADY_BOOTSTRAPPED" },
    );
  }

  const email = input.email.trim().toLowerCase();
  const created = await prisma.adminUser.create({
    data: {
      email,
      name: input.name.trim(),
      role: AdminRole.ADMIN,
      passwordHash: hashPassword(input.password),
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  await recordAudit({
    actor: {
      id: created.id,
      email: created.email,
      name: created.name,
      role: created.role,
    },
    action: "ADMIN_USER_BOOTSTRAPPED",
    entityType: "admin_user",
    entityId: created.id,
    afterState: { role: created.role, isActive: created.isActive },
  });

  return created;
}

export async function validateAdminSessionToken(
  rawToken: string,
): Promise<AdminActorProfile | null> {
  const prisma = getPrisma();
  const session = await findSessionWithUserByTokenHash(prisma, rawToken);

  if (
    !session ||
    session.revokedAt !== null ||
    session.expiresAt.getTime() <= Date.now() ||
    !session.user.isActive
  ) {
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: session.user.role,
    sessionId: session.id,
  };
}

export async function logoutAdminSession(rawToken: string): Promise<void> {
  const prisma = getPrisma();
  const session = await findSessionWithUserByTokenHash(prisma, rawToken);

  if (!session || session.revokedAt) return;

  await prisma.adminSession.update({
    where: { id: session.id },
    data: { revokedAt: new Date() },
  });

  await recordAudit({
    actor: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      sessionId: session.id,
    },
    action: "AUTH_LOGOUT",
    entityType: "session",
    entityId: session.id,
    success: true,
  });
}
