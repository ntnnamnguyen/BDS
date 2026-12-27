import "server-only";

import { ApiError } from "@/lib/api/errors";
import {
  buildOAuthActorFromToken,
  createPreRegisteredClientInputSchema,
  dcrRegisterRequestSchema,
  generateOpaqueToken,
  MAX_ACTIVE_DCR_CLIENTS,
  MAX_ADMIN_OAUTH_LIST_ITEMS,
  MCP_OAUTH_ACCESS_TOKEN_PREFIX,
  MCP_OAUTH_ACCESS_TOKEN_TTL_SECONDS,
  MCP_OAUTH_CLIENT_ID_PREFIX,
  MCP_OAUTH_CLIENT_SECRET_PREFIX,
  MCP_OAUTH_CODE_PREFIX,
  MCP_OAUTH_CODE_TTL_SECONDS,
  MCP_OAUTH_LAST_USED_UPDATE_INTERVAL_MS,
  MCP_OAUTH_REFRESH_TOKEN_PREFIX,
  MCP_OAUTH_REFRESH_TOKEN_TTL_SECONDS,
  MCP_OAUTH_SCOPE,
  normalizeOAuthResource,
  oauthAuthorizeQuerySchema,
  parseAllowedRedirectHosts,
  sha256Hex,
  timingSafeEqualHex,
  validateRedirectUri,
  verifyPkceS256,
  type McpOAuthAuthMethod,
} from "@/lib/mcp/oauth";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getWorkerEnvString } from "@/server/cloudflare-env";
import { getPrisma } from "@/server/db/prisma";

export class OAuthProtocolError extends Error {
  readonly status: number;
  readonly error: string;
  readonly errorDescription: string;

  constructor(
    status: number,
    error: string,
    errorDescription: string,
  ) {
    super(errorDescription);
    this.name = "OAuthProtocolError";
    this.status = status;
    this.error = error;
    this.errorDescription = errorDescription;
  }
}

export interface ValidatedAuthorizationRequest {
  clientId: string;
  clientName: string;
  redirectUri: string;
  scope: string;
  resource: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
  state?: string;
}

export interface ClientAuthResolutionInput {
  basicAuth: { clientId: string; clientSecret: string } | null;
  bodyClientId?: string;
  bodyClientSecret?: string;
}

function readStringArrayJson(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string");
}

function getAllowedRedirectHosts(): string[] {
  return parseAllowedRedirectHosts(
    getWorkerEnvString("MCP_OAUTH_ALLOWED_REDIRECT_HOSTS"),
  );
}

function validateRedirectUriList(uris: readonly string[]): string[] {
  const allowedHosts = getAllowedRedirectHosts();
  const seen = new Set<string>();
  const validated: string[] = [];

  for (const raw of uris) {
    const check = validateRedirectUri(raw, allowedHosts);
    if (!check.ok) {
      throw new OAuthProtocolError(400, "invalid_redirect_uri", check.reason);
    }
    if (!seen.has(check.uri)) {
      seen.add(check.uri);
      validated.push(check.uri);
    }
  }
  return validated;
}

export function resolveClientCredentialsFromRequest(
  input: ClientAuthResolutionInput,
): { clientId: string; providedSecret: string | null } {
  const { basicAuth, bodyClientId, bodyClientSecret } = input;

  if (basicAuth && bodyClientSecret) {
    throw new OAuthProtocolError(
      400,
      "invalid_request",
      "Không gửi đồng thời xác thực Basic Auth và client_secret trong body.",
    );
  }
  if (basicAuth && bodyClientId && basicAuth.clientId !== bodyClientId) {
    throw new OAuthProtocolError(
      400,
      "invalid_request",
      "client_id trong Authorization Basic và body không khớp.",
    );
  }

  const clientId = basicAuth?.clientId ?? bodyClientId?.trim() ?? "";
  if (!clientId) {
    throw new OAuthProtocolError(
      400,
      "invalid_request",
      "Thiếu client_id.",
    );
  }

  return {
    clientId,
    providedSecret: basicAuth?.clientSecret ?? bodyClientSecret ?? null,
  };
}

async function verifyConfidentialClientCredentials(
  client: {
    clientId: string;
    clientSecretHash: string | null;
    revokedAt: Date | null;
  },
  providedSecret: string | null,
): Promise<void> {
  if (client.revokedAt !== null) {
    throw new OAuthProtocolError(
      401,
      "invalid_client",
      "Ứng dụng OAuth đã bị thu hồi.",
    );
  }

  if (client.clientSecretHash !== null) {
    if (!providedSecret) {
      throw new OAuthProtocolError(
        401,
        "invalid_client",
        "Thiếu client_secret cho ứng dụng confidential.",
      );
    }
    const incomingHash = await sha256Hex(providedSecret);
    if (!timingSafeEqualHex(incomingHash, client.clientSecretHash)) {
      throw new OAuthProtocolError(
        401,
        "invalid_client",
        "Thông tin xác thực client không hợp lệ.",
      );
    }
  }
}

async function cascadeRevokeTokenFamily(
  clientId: string,
  userId: string,
  reason: string,
): Promise<void> {
  const prisma = getPrisma();
  const now = new Date();
  await prisma.mcpOAuthToken.updateMany({
    where: {
      clientId,
      userId,
      revokedAt: null,
    },
    data: { revokedAt: now },
  });
  console.warn(
    "[mcp:oauth:family-revoked]",
    JSON.stringify({ clientId, userId, reason }),
  );
}

export async function registerDynamicOAuthClient(rawInput: unknown) {
  const parsed = dcrRegisterRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    const rawRecord =
      rawInput && typeof rawInput === "object"
        ? (rawInput as Record<string, unknown>)
        : null;
    const redirectUrisCount = Array.isArray(rawRecord?.redirect_uris)
      ? rawRecord.redirect_uris.length
      : null;
    console.warn(
      "[mcp:oauth:register:invalid]",
      JSON.stringify({
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join(".") || "body",
          code: issue.code,
        })),
        redirectUrisCount,
      }),
    );
    throw new OAuthProtocolError(
      400,
      "invalid_client_metadata",
      "Metadata đăng ký client không hợp lệ.",
    );
  }

  const prisma = getPrisma();
  const activeDynamicCount = await prisma.mcpOAuthClient.count({
    where: { isDynamic: true, revokedAt: null },
  });
  if (activeDynamicCount >= MAX_ACTIVE_DCR_CLIENTS) {
    throw new OAuthProtocolError(
      429,
      "too_many_clients",
      "Đã đạt giới hạn client DCR đang hoạt động. Vui lòng thu hồi bớt tại /admin/oauth.",
    );
  }

  const redirectUris = validateRedirectUriList(parsed.data.redirect_uris);
  const authMethod: McpOAuthAuthMethod =
    parsed.data.token_endpoint_auth_method ?? "none";
  const isConfidential = authMethod !== "none";

  const clientId = generateOpaqueToken(MCP_OAUTH_CLIENT_ID_PREFIX, 18);
  const plainSecret = isConfidential
    ? generateOpaqueToken(MCP_OAUTH_CLIENT_SECRET_PREFIX, 32)
    : null;
  const clientSecretHash = plainSecret ? await sha256Hex(plainSecret) : null;

  const created = await prisma.mcpOAuthClient.create({
    data: {
      clientId,
      clientSecretHash,
      clientName: parsed.data.client_name,
      authMethod,
      redirectUris,
      isDynamic: true,
    },
  });

  await recordAudit({
    action: "MCP_OAUTH_CLIENT_REGISTERED",
    entityType: "mcp_oauth_client",
    entityId: created.id,
    afterState: {
      clientId: created.clientId,
      clientName: created.clientName,
      isDynamic: true,
      authMethod: created.authMethod,
    },
  });

  const issuedAt = Math.floor(created.createdAt.getTime() / 1000);
  return {
    client_id: created.clientId,
    ...(plainSecret
      ? { client_secret: plainSecret, client_secret_expires_at: 0 }
      : {}),
    client_id_issued_at: issuedAt,
    client_name: created.clientName,
    redirect_uris: redirectUris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: authMethod,
  };
}

export async function createPreRegisteredOAuthClient(
  rawInput: unknown,
  actor: AdminActorProfile,
) {
  const parsed = createPreRegisteredClientInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ApiError("Tên ứng dụng hoặc danh sách redirect URI không hợp lệ.", {
      status: 400,
      code: "INVALID_OAUTH_CLIENT_INPUT",
    });
  }

  let redirectUris: string[];
  try {
    redirectUris = validateRedirectUriList(parsed.data.redirectUris);
  } catch (error) {
    if (error instanceof OAuthProtocolError) {
      throw new ApiError(error.errorDescription, {
        status: 400,
        code: "INVALID_REDIRECT_URI",
      });
    }
    throw error;
  }

  const prisma = getPrisma();
  const clientId = generateOpaqueToken(MCP_OAUTH_CLIENT_ID_PREFIX, 18);
  const clientSecret = generateOpaqueToken(MCP_OAUTH_CLIENT_SECRET_PREFIX, 32);
  const clientSecretHash = await sha256Hex(clientSecret);

  const created = await prisma.mcpOAuthClient.create({
    data: {
      clientId,
      clientSecretHash,
      clientName: parsed.data.clientName,
      authMethod: "client_secret_post",
      redirectUris,
      isDynamic: false,
      createdById: actor.id,
    },
  });

  await recordAudit({
    actor,
    action: "MCP_OAUTH_CLIENT_CREATED",
    entityType: "mcp_oauth_client",
    entityId: created.id,
    afterState: {
      clientId: created.clientId,
      clientName: created.clientName,
      isDynamic: false,
      authMethod: created.authMethod,
    },
  });

  return {
    id: created.id,
    clientId: created.clientId,
    clientSecret,
    clientName: created.clientName,
    redirectUris,
    authMethod: created.authMethod,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function getActiveOAuthClientByClientId(clientId: string) {
  const prisma = getPrisma();
  const client = await prisma.mcpOAuthClient.findUnique({
    where: { clientId },
  });
  if (!client || client.revokedAt !== null) {
    return null;
  }
  return client;
}

export async function assertActiveD1AdminUser(userId: string) {
  if (!userId || userId.startsWith("mock-") || userId === "dev-admin" || userId === "basic-auth-admin") {
    throw new ApiError(
      "Vui lòng đăng nhập bằng tài khoản quản trị D1 thực để cấp quyền OAuth MCP.",
      { status: 403, code: "OAUTH_REQUIRES_D1_USER" },
    );
  }
  const prisma = getPrisma();
  const user = await prisma.adminUser.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, isActive: true },
  });
  if (!user || !user.isActive) {
    throw new ApiError(
      "Tài khoản quản trị không tồn tại hoặc đã bị vô hiệu hóa.",
      { status: 403, code: "OAUTH_USER_INACTIVE" },
    );
  }
  return user;
}

export async function validateAuthorizationRequest(
  rawQuery: Record<string, string | string[] | undefined>,
  canonicalOrigin: string,
): Promise<
  | { ok: true; request: ValidatedAuthorizationRequest }
  | { ok: false; error: string; message: string }
> {
  const pick = (key: string): string | undefined => {
    const v = rawQuery[key];
    return Array.isArray(v) ? v[0] : v;
  };

  const parsed = oauthAuthorizeQuerySchema.safeParse({
    response_type: pick("response_type"),
    client_id: pick("client_id"),
    redirect_uri: pick("redirect_uri"),
    code_challenge: pick("code_challenge"),
    code_challenge_method: pick("code_challenge_method"),
    scope: pick("scope"),
    state: pick("state"),
    resource: pick("resource"),
  });

  if (!parsed.success) {
    const invalidFields = Array.from(
      new Set(
        parsed.error.issues.map((issue) => issue.path.join(".") || "query"),
      ),
    );
    console.warn(
      "[mcp:oauth:authorize:invalid]",
      JSON.stringify({
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join(".") || "query",
          code: issue.code,
        })),
        stateLength: pick("state")?.length ?? 0,
        redirectUriLength: pick("redirect_uri")?.length ?? 0,
      }),
    );
    return {
      ok: false,
      error: "invalid_request",
      message: `Tham số ủy quyền OAuth 2.1 không hợp lệ (bắt buộc response_type=code, client_id, redirect_uri và PKCE S256). (${invalidFields.join(", ")})`,
    };
  }

  if (parsed.data.scope !== MCP_OAUTH_SCOPE) {
    return {
      ok: false,
      error: "invalid_scope",
      message: `Phạm vi '${parsed.data.scope}' không được hỗ trợ. Chỉ chấp nhận '${MCP_OAUTH_SCOPE}'.`,
    };
  }

  const normalizedResource = normalizeOAuthResource(
    parsed.data.resource,
    canonicalOrigin,
  );
  if (!normalizedResource) {
    return {
      ok: false,
      error: "invalid_target",
      message: "Tham số resource không khớp endpoint Internal MCP Server.",
    };
  }

  const client = await getActiveOAuthClientByClientId(parsed.data.client_id);
  if (!client) {
    return {
      ok: false,
      error: "invalid_client",
      message: "Ứng dụng OAuth không tồn tại hoặc đã bị thu hồi.",
    };
  }

  const registeredRedirects = readStringArrayJson(client.redirectUris);
  if (!registeredRedirects.includes(parsed.data.redirect_uri)) {
    return {
      ok: false,
      error: "invalid_redirect_uri",
      message:
        "redirect_uri không khớp chính xác với danh sách callback đã đăng ký của ứng dụng.",
    };
  }

  return {
    ok: true,
    request: {
      clientId: client.clientId,
      clientName: client.clientName,
      redirectUri: parsed.data.redirect_uri,
      scope: MCP_OAUTH_SCOPE,
      resource: normalizedResource,
      codeChallenge: parsed.data.code_challenge,
      codeChallengeMethod: "S256",
      ...(parsed.data.state !== undefined ? { state: parsed.data.state } : {}),
    },
  };
}

export function buildAuthorizeRedirectUrl(
  redirectUri: string,
  params: Record<string, string | undefined>,
): string {
  const target = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      target.searchParams.set(key, value);
    }
  }
  return target.toString();
}

export async function issueAuthorizationCode(
  validated: ValidatedAuthorizationRequest,
  actor: AdminActorProfile,
): Promise<{ redirectUrl: string }> {
  const user = await assertActiveD1AdminUser(actor.id);
  const plainCode = generateOpaqueToken(MCP_OAUTH_CODE_PREFIX, 32);
  const codeHash = await sha256Hex(plainCode);
  const expiresAt = new Date(Date.now() + MCP_OAUTH_CODE_TTL_SECONDS * 1000);

  const prisma = getPrisma();
  await prisma.mcpOAuthCode.create({
    data: {
      codeHash,
      clientId: validated.clientId,
      userId: user.id,
      redirectUri: validated.redirectUri,
      scope: MCP_OAUTH_SCOPE,
      resource: validated.resource,
      codeChallenge: validated.codeChallenge,
      codeChallengeMethod: "S256",
      expiresAt,
    },
  });

  await recordAudit({
    actor,
    action: "MCP_OAUTH_CONSENT_APPROVED",
    entityType: "mcp_oauth_client",
    entityId: validated.clientId,
    afterState: {
      clientId: validated.clientId,
      clientName: validated.clientName,
      scope: MCP_OAUTH_SCOPE,
      userId: user.id,
    },
  });

  return {
    redirectUrl: buildAuthorizeRedirectUrl(validated.redirectUri, {
      code: plainCode,
      state: validated.state,
    }),
  };
}

async function mintTokenPair(params: {
  clientId: string;
  userId: string;
  resource: string;
  scope: string;
}) {
  const accessToken = generateOpaqueToken(MCP_OAUTH_ACCESS_TOKEN_PREFIX, 32);
  const refreshToken = generateOpaqueToken(MCP_OAUTH_REFRESH_TOKEN_PREFIX, 32);
  const [accessTokenHash, refreshTokenHash] = await Promise.all([
    sha256Hex(accessToken),
    sha256Hex(refreshToken),
  ]);
  const now = Date.now();
  const expiresAt = new Date(now + MCP_OAUTH_ACCESS_TOKEN_TTL_SECONDS * 1000);
  const refreshExpiresAt = new Date(
    now + MCP_OAUTH_REFRESH_TOKEN_TTL_SECONDS * 1000,
  );

  const prisma = getPrisma();
  await prisma.mcpOAuthToken.create({
    data: {
      clientId: params.clientId,
      userId: params.userId,
      accessTokenHash,
      refreshTokenHash,
      scope: params.scope,
      resource: params.resource,
      expiresAt,
      refreshExpiresAt,
    },
  });

  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: MCP_OAUTH_ACCESS_TOKEN_TTL_SECONDS,
    refresh_token: refreshToken,
    scope: params.scope,
  };
}

export async function exchangeAuthorizationCodeForTokens(
  input: {
    basicAuth: { clientId: string; clientSecret: string } | null;
    bodyClientId?: string;
    bodyClientSecret?: string;
    code?: string;
    redirectUri?: string;
    codeVerifier?: string;
    resource?: string;
  },
  canonicalOrigin: string,
) {
  const { clientId, providedSecret } = resolveClientCredentialsFromRequest(input);
  const prisma = getPrisma();
  const client = await prisma.mcpOAuthClient.findUnique({
    where: { clientId },
  });
  if (!client) {
    throw new OAuthProtocolError(401, "invalid_client", "Client không tồn tại.");
  }
  await verifyConfidentialClientCredentials(client, providedSecret);

  if (!input.code || !input.redirectUri || !input.codeVerifier) {
    throw new OAuthProtocolError(
      400,
      "invalid_request",
      "Thiếu code, redirect_uri hoặc code_verifier.",
    );
  }

  const normalizedResource = normalizeOAuthResource(
    input.resource,
    canonicalOrigin,
  );
  if (!normalizedResource) {
    throw new OAuthProtocolError(
      400,
      "invalid_target",
      "Tham số resource không hợp lệ.",
    );
  }

  const codeHash = await sha256Hex(input.code);
  const codeRow = await prisma.mcpOAuthCode.findUnique({
    where: { codeHash },
    include: { user: { select: { id: true, isActive: true } } },
  });
  if (!codeRow) {
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Authorization code không hợp lệ.",
    );
  }

  if (codeRow.usedAt !== null) {
    await cascadeRevokeTokenFamily(
      codeRow.clientId,
      codeRow.userId,
      "authorization_code_replay",
    );
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Authorization code đã được sử dụng.",
    );
  }

  const now = new Date();
  if (
    codeRow.clientId !== client.clientId ||
    codeRow.redirectUri !== input.redirectUri ||
    codeRow.resource !== normalizedResource ||
    codeRow.expiresAt <= now ||
    !codeRow.user.isActive
  ) {
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Authorization code đã hết hạn hoặc không khớp yêu cầu.",
    );
  }

  const pkceOk = await verifyPkceS256(
    input.codeVerifier,
    codeRow.codeChallenge,
  );
  if (!pkceOk) {
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Xác minh PKCE S256 thất bại.",
    );
  }

  const consumed = await prisma.mcpOAuthCode.updateMany({
    where: { id: codeRow.id, usedAt: null },
    data: { usedAt: now },
  });
  if (consumed.count === 0) {
    await cascadeRevokeTokenFamily(
      codeRow.clientId,
      codeRow.userId,
      "authorization_code_replay_race",
    );
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Authorization code đã được sử dụng.",
    );
  }

  return mintTokenPair({
    clientId: client.clientId,
    userId: codeRow.userId,
    resource: codeRow.resource,
    scope: MCP_OAUTH_SCOPE,
  });
}

export async function rotateRefreshToken(
  input: {
    basicAuth: { clientId: string; clientSecret: string } | null;
    bodyClientId?: string;
    bodyClientSecret?: string;
    refreshToken?: string;
    resource?: string;
  },
  canonicalOrigin: string,
) {
  const { clientId, providedSecret } = resolveClientCredentialsFromRequest(input);
  const prisma = getPrisma();
  const client = await prisma.mcpOAuthClient.findUnique({
    where: { clientId },
  });
  if (!client) {
    throw new OAuthProtocolError(401, "invalid_client", "Client không tồn tại.");
  }
  await verifyConfidentialClientCredentials(client, providedSecret);

  if (!input.refreshToken) {
    throw new OAuthProtocolError(
      400,
      "invalid_request",
      "Thiếu refresh_token.",
    );
  }

  const normalizedResource = normalizeOAuthResource(
    input.resource,
    canonicalOrigin,
  );
  if (!normalizedResource) {
    throw new OAuthProtocolError(
      400,
      "invalid_target",
      "Tham số resource không hợp lệ.",
    );
  }

  const refreshTokenHash = await sha256Hex(input.refreshToken);
  const tokenRow = await prisma.mcpOAuthToken.findUnique({
    where: { refreshTokenHash },
    include: { user: { select: { id: true, isActive: true } } },
  });
  if (!tokenRow) {
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Refresh token không hợp lệ.",
    );
  }

  if (tokenRow.rotatedAt !== null || tokenRow.revokedAt !== null) {
    await cascadeRevokeTokenFamily(
      tokenRow.clientId,
      tokenRow.userId,
      "refresh_token_reuse",
    );
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Refresh token đã được xoay vòng hoặc thu hồi.",
    );
  }

  const now = new Date();
  if (
    tokenRow.clientId !== client.clientId ||
    tokenRow.resource !== normalizedResource ||
    !tokenRow.refreshExpiresAt ||
    tokenRow.refreshExpiresAt <= now ||
    !tokenRow.user.isActive
  ) {
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Refresh token đã hết hạn hoặc không hợp lệ.",
    );
  }

  const rotated = await prisma.mcpOAuthToken.updateMany({
    where: { id: tokenRow.id, rotatedAt: null, revokedAt: null },
    data: { rotatedAt: now },
  });
  if (rotated.count === 0) {
    await cascadeRevokeTokenFamily(
      tokenRow.clientId,
      tokenRow.userId,
      "refresh_token_reuse_race",
    );
    throw new OAuthProtocolError(
      400,
      "invalid_grant",
      "Refresh token đã được xoay vòng hoặc thu hồi.",
    );
  }

  return mintTokenPair({
    clientId: client.clientId,
    userId: tokenRow.userId,
    resource: tokenRow.resource,
    scope: MCP_OAUTH_SCOPE,
  });
}

export async function revokeOAuthToken(input: {
  basicAuth: { clientId: string; clientSecret: string } | null;
  bodyClientId?: string;
  bodyClientSecret?: string;
  token: string;
}): Promise<void> {
  const prisma = getPrisma();
  let authenticatedClientId: string | null = null;

  if (input.basicAuth || input.bodyClientId || input.bodyClientSecret) {
    const resolved = resolveClientCredentialsFromRequest(input);
    const client = await prisma.mcpOAuthClient.findUnique({
      where: { clientId: resolved.clientId },
    });
    if (!client) {
      throw new OAuthProtocolError(401, "invalid_client", "Client không tồn tại.");
    }
    await verifyConfidentialClientCredentials(client, resolved.providedSecret);
    authenticatedClientId = client.clientId;
  }

  const tokenHash = await sha256Hex(input.token);
  const tokenRow = await prisma.mcpOAuthToken.findFirst({
    where: {
      OR: [{ accessTokenHash: tokenHash }, { refreshTokenHash: tokenHash }],
    },
  });

  if (!tokenRow) return;
  if (authenticatedClientId && tokenRow.clientId !== authenticatedClientId) {
    return;
  }

  if (tokenRow.revokedAt === null) {
    await prisma.mcpOAuthToken.update({
      where: { id: tokenRow.id },
      data: { revokedAt: new Date() },
    });
  }
}

export type VerifyOAuthTokenResult =
  | { ok: true; actor: AdminActorProfile }
  | { ok: false; kind: "invalid_token" | "unavailable" };

export async function verifyMcpOAuthAccessToken(
  rawToken: string,
  expectedResource: string,
): Promise<VerifyOAuthTokenResult> {
  if (!rawToken.startsWith(MCP_OAUTH_ACCESS_TOKEN_PREFIX)) {
    return { ok: false, kind: "invalid_token" };
  }

  try {
    const prisma = getPrisma();
    const accessTokenHash = await sha256Hex(rawToken);
    const tokenRow = await prisma.mcpOAuthToken.findUnique({
      where: { accessTokenHash },
      include: {
        client: {
          select: {
            id: true,
            clientName: true,
            revokedAt: true,
            lastUsedAt: true,
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            isActive: true,
          },
        },
      },
    });

    const now = new Date();
    if (
      !tokenRow ||
      tokenRow.revokedAt !== null ||
      tokenRow.expiresAt <= now ||
      tokenRow.client.revokedAt !== null ||
      !tokenRow.user.isActive ||
      tokenRow.resource !== expectedResource ||
      tokenRow.scope !== MCP_OAUTH_SCOPE
    ) {
      return { ok: false, kind: "invalid_token" };
    }

    const shouldTouchLastUsed =
      tokenRow.lastUsedAt === null ||
      now.getTime() - tokenRow.lastUsedAt.getTime() >=
        MCP_OAUTH_LAST_USED_UPDATE_INTERVAL_MS;

    if (shouldTouchLastUsed) {
      try {
        await Promise.all([
          prisma.mcpOAuthToken.update({
            where: { id: tokenRow.id },
            data: { lastUsedAt: now },
          }),
          prisma.mcpOAuthClient.update({
            where: { id: tokenRow.client.id },
            data: { lastUsedAt: now },
          }),
        ]);
      } catch (touchError) {
        console.warn(
          "[mcp:oauth:last-used]",
          touchError instanceof Error ? touchError.message : String(touchError),
        );
      }
    }

    return {
      ok: true,
      actor: buildOAuthActorFromToken({
        userId: tokenRow.user.id,
        userEmail: tokenRow.user.email,
        userName: tokenRow.user.name,
        clientName: tokenRow.client.clientName,
      }),
    };
  } catch (error: unknown) {
    console.error(
      "[mcp:oauth:verify]",
      JSON.stringify({
        errorName: error instanceof Error ? error.name : typeof error,
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    return { ok: false, kind: "unavailable" };
  }
}

export async function listMcpOAuthClientsAndTokens() {
  const prisma = getPrisma();
  const now = new Date();
  const [clients, tokens] = await Promise.all([
    prisma.mcpOAuthClient.findMany({
      orderBy: { createdAt: "desc" },
      take: MAX_ADMIN_OAUTH_LIST_ITEMS,
      select: {
        id: true,
        clientId: true,
        clientName: true,
        authMethod: true,
        redirectUris: true,
        isDynamic: true,
        revokedAt: true,
        lastUsedAt: true,
        createdAt: true,
      },
    }),
    prisma.mcpOAuthToken.findMany({
      where: {
        revokedAt: null,
        rotatedAt: null,
        OR: [{ expiresAt: { gt: now } }, { refreshExpiresAt: { gt: now } }],
      },
      orderBy: { createdAt: "desc" },
      take: MAX_ADMIN_OAUTH_LIST_ITEMS,
      select: {
        id: true,
        clientId: true,
        scope: true,
        expiresAt: true,
        refreshExpiresAt: true,
        lastUsedAt: true,
        createdAt: true,
        client: { select: { clientName: true } },
        user: { select: { email: true, name: true } },
      },
    }),
  ]);

  return {
    clients: clients.map((client) => ({
      id: client.id,
      clientId: client.clientId,
      clientName: client.clientName,
      authMethod: client.authMethod,
      redirectUris: readStringArrayJson(client.redirectUris),
      isDynamic: client.isDynamic,
      revokedAt: client.revokedAt ? client.revokedAt.toISOString() : null,
      lastUsedAt: client.lastUsedAt ? client.lastUsedAt.toISOString() : null,
      createdAt: client.createdAt.toISOString(),
    })),
    tokens: tokens.map((token) => ({
      id: token.id,
      clientId: token.clientId,
      clientName: token.client.clientName,
      userEmail: token.user.email,
      userName: token.user.name,
      scope: token.scope,
      expiresAt: token.expiresAt.toISOString(),
      refreshExpiresAt: token.refreshExpiresAt
        ? token.refreshExpiresAt.toISOString()
        : null,
      lastUsedAt: token.lastUsedAt ? token.lastUsedAt.toISOString() : null,
      createdAt: token.createdAt.toISOString(),
    })),
  };
}

export async function revokeOAuthClient(
  id: string,
  actor: AdminActorProfile,
): Promise<void> {
  const prisma = getPrisma();
  const client = await prisma.mcpOAuthClient.findUnique({
    where: { id },
    select: { id: true, clientId: true, clientName: true, isDynamic: true },
  });
  if (!client) {
    throw new ApiError("Không tìm thấy ứng dụng OAuth.", {
      status: 404,
      code: "OAUTH_CLIENT_NOT_FOUND",
    });
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.mcpOAuthClient.update({
      where: { id: client.id },
      data: { revokedAt: now },
    }),
    prisma.mcpOAuthToken.updateMany({
      where: { clientId: client.clientId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);

  await recordAudit({
    actor,
    action: "MCP_OAUTH_CLIENT_REVOKED",
    entityType: "mcp_oauth_client",
    entityId: client.id,
    afterState: {
      clientId: client.clientId,
      clientName: client.clientName,
      isDynamic: client.isDynamic,
    },
  });
}

export async function revokeOAuthTokenById(
  id: string,
  actor: AdminActorProfile,
): Promise<void> {
  const prisma = getPrisma();
  const token = await prisma.mcpOAuthToken.findUnique({
    where: { id },
    select: { id: true, clientId: true, userId: true, scope: true },
  });
  if (!token) {
    throw new ApiError("Không tìm thấy token OAuth.", {
      status: 404,
      code: "OAUTH_TOKEN_NOT_FOUND",
    });
  }

  await prisma.mcpOAuthToken.update({
    where: { id: token.id },
    data: { revokedAt: new Date() },
  });

  await recordAudit({
    actor,
    action: "MCP_OAUTH_TOKEN_REVOKED",
    entityType: "mcp_oauth_token",
    entityId: token.id,
    afterState: {
      tokenId: token.id,
      clientId: token.clientId,
      userId: token.userId,
      scope: token.scope,
    },
  });
}
