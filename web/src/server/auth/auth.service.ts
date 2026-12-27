import "server-only";

import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";

import { AdminRole } from "@/generated/prisma/client";
import { getConfiguredAdminBootstrapSecret } from "@/lib/admin-auth-config";
import { ApiError } from "@/lib/api/errors";
import { isPlainRecord } from "@/lib/format";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import {
  hashPassword,
  needsPasswordRehash,
  verifyPassword,
} from "@/server/auth/password";
import { getPrisma } from "@/server/db/prisma";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGINS_PER_EMAIL = 8;
const MAX_FAILED_LOGINS_PER_IP = 20;
// Precomputed constant dummy PBKDF2 hash used when an email does not exist so
// unknown-email logins still equalize timing without spending cold-start CPU.
const DUMMY_PASSWORD_HASH =
  "pbkdf2-sha256$100000$00112233445566778899aabbccddeeff$0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

function hashRateLimitKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 24);
}

function getDummyPasswordHash(): string {
  return DUMMY_PASSWORD_HASH;
}

function verifyBootstrapSecret(providedSecret?: string): void {
  const configured = getConfiguredAdminBootstrapSecret();
  if (process.env.NODE_ENV === "production" && !configured) {
    throw new ApiError(
      "Khởi tạo quản trị viên qua web đang tắt trên production. Hãy cấu hình ADMIN_BOOTSTRAP_SECRET hoặc seed trực tiếp vào D1.",
      { status: 403, code: "ADMIN_BOOTSTRAP_DISABLED" },
    );
  }

  if (!configured) return;

  const provided = providedSecret?.trim() ?? "";
  const configuredBuf = Buffer.from(configured);
  const providedBuf = Buffer.from(provided);
  if (
    configuredBuf.length !== providedBuf.length ||
    !timingSafeEqual(configuredBuf, providedBuf)
  ) {
    throw new ApiError("Mã bí mật khởi tạo quản trị viên không chính xác.", {
      status: 403,
      code: "INVALID_BOOTSTRAP_SECRET",
    });
  }
}

async function assertLoginNotRateLimited(
  prisma: PrismaClientInstance,
  emailHash: string,
  ipHash: string | null,
): Promise<void> {
  const windowStart = new Date(Date.now() - LOGIN_RATE_LIMIT_WINDOW_MS);
  const recentFailures = await prisma.auditLog.findMany({
    where: {
      action: "AUTH_LOGIN_FAILED",
      createdAt: { gte: windowStart },
    },
    select: { afterState: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  let emailFailures = 0;
  let ipFailures = 0;
  for (const row of recentFailures) {
    if (!isPlainRecord(row.afterState)) continue;
    if (row.afterState.emailHash === emailHash) emailFailures += 1;
    if (ipHash && row.afterState.ipHash === ipHash) ipFailures += 1;
  }

  if (
    emailFailures >= MAX_FAILED_LOGINS_PER_EMAIL ||
    ipFailures >= MAX_FAILED_LOGINS_PER_IP
  ) {
    throw new ApiError(
      "Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.",
      { status: 429, code: "TOO_MANY_LOGIN_ATTEMPTS" },
    );
  }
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
  rateLimitKeys: { emailHash: string; ipHash: string | null },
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
    afterState: rateLimitKeys,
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
  const emailHash = hashRateLimitKey(`email:${email}`);
  const ipHash = meta?.ipAddress
    ? hashRateLimitKey(`ip:${meta.ipAddress}`)
    : null;

  await assertLoginNotRateLimited(prisma, emailHash, ipHash);

  const user = await prisma.adminUser.findUnique({ where: { email } });
  const hashToVerify = user?.passwordHash || getDummyPasswordHash();
  const passwordValid = await verifyPassword(input.password, hashToVerify);

  if (!user || !user.isActive || !passwordValid) {
    await recordFailedLoginAudit(user, { emailHash, ipHash });
    throw new ApiError("Email hoặc mật khẩu không chính xác.", {
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
  }

  if (needsPasswordRehash(user.passwordHash)) {
    const upgradedHash = await hashPassword(input.password);
    await prisma.adminUser
      .update({
        where: { id: user.id },
        data: { passwordHash: upgradedHash },
      })
      .catch(() => {
        // Non-blocking best-effort upgrade on legacy accounts
      });
  }

  return issueAdminSession(prisma, user, meta);
}

export async function bootstrapFirstAdmin(input: {
  name: string;
  email: string;
  password: string;
  bootstrapSecret?: string;
}) {
  verifyBootstrapSecret(input.bootstrapSecret);

  const prisma = getPrisma();
  const email = input.email.trim().toLowerCase();
  const cleanName = input.name.trim();
  const newId = randomUUID();
  const nowIso = new Date().toISOString();
  const passwordHash = await hashPassword(input.password);

  const insertedRows = await prisma.$executeRaw`
    INSERT INTO "admin_users" (
      "id",
      "email",
      "name",
      "role",
      "password_hash",
      "is_active",
      "created_at",
      "updated_at"
    )
    SELECT
      ${newId},
      ${email},
      ${cleanName},
      'ADMIN',
      ${passwordHash},
      1,
      ${nowIso},
      ${nowIso}
    WHERE NOT EXISTS (SELECT 1 FROM "admin_users")
  `;

  if (Number(insertedRows) === 0) {
    throw new ApiError(
      "Hệ thống đã có tài khoản quản trị; không thể bootstrap thêm.",
      { status: 409, code: "ADMIN_ALREADY_BOOTSTRAPPED" },
    );
  }

  const created = await prisma.adminUser.findUniqueOrThrow({
    where: { id: newId },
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
