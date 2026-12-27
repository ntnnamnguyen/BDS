import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";

interface SqliteStatement {
  all(): Array<Record<string, unknown>>;
  run(): unknown;
}

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
  close(): void;
}

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as {
  DatabaseSync: new (path: string) => SqliteDatabase;
};

import {
  buildAuthorizationServerMetadata,
  buildOAuthActorFromToken,
  buildProtectedResourceMetadata,
  buildWwwAuthenticateHeader,
  computePkceS256Challenge,
  dcrRegisterRequestSchema,
  generateOpaqueToken,
  isMatchingOAuthResource,
  MCP_OAUTH_SCOPE,
  normalizeOAuthResource,
  oauthAuthorizeQuerySchema,
  oauthRevokeRequestSchema,
  oauthTokenRequestSchema,
  parseOAuthBasicAuthHeader,
  readOAuthRequestParams,
  sha256Hex,
  validateRedirectUri,
  verifyPkceS256,
} from "@/lib/mcp/oauth";
import { redactAuditPayload } from "@/server/audit/audit-redaction";

const WEB_ROOT = process.cwd();

function readWebFile(relativePath: string): string {
  return fs.readFileSync(path.join(WEB_ROOT, relativePath), "utf8");
}

// 1. Web Crypto hashing, opaque tokens & PKCE S256
test("1. Web Crypto sha256Hex, generateOpaqueToken, and PKCE S256 behave per RFC 7636", async () => {
  const hashA = await sha256Hex("hello-oauth");
  const hashB = await sha256Hex("hello-oauth");
  assert.equal(hashA, hashB);
  assert.match(hashA, /^[a-f0-9]{64}$/);

  const t1 = generateOpaqueToken("hscc_at_", 32);
  const t2 = generateOpaqueToken("hscc_at_", 32);
  assert.ok(t1.startsWith("hscc_at_"));
  assert.notEqual(t1, t2);

  const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
  const challenge = await computePkceS256Challenge(verifier);
  assert.equal(challenge, "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  assert.equal(await verifyPkceS256(verifier, challenge), true);
  assert.equal(await verifyPkceS256(`${verifier}x`, challenge), false);
  assert.equal(await verifyPkceS256("too-short", challenge), false);
});

// 2. redirect_uri validation & RFC 8707 resource matching
test("2. validateRedirectUri and normalizeOAuthResource enforce strict allowlist and HTTPS rules", () => {
  assert.equal(
    validateRedirectUri("https://gemini.google.com/oauth/callback").ok,
    true,
  );
  assert.equal(
    validateRedirectUri("http://localhost:3000/callback").ok,
    true,
  );
  assert.equal(
    validateRedirectUri("http://127.0.0.1:8080/callback").ok,
    true,
  );
  assert.equal(validateRedirectUri("http://evil.example/cb").ok, false);
  assert.equal(validateRedirectUri("https://evil.example/cb#frag").ok, false);
  assert.equal(validateRedirectUri("https://*.example.com/cb").ok, false);
  assert.equal(
    validateRedirectUri("https://evil.example/cb", ["gemini.google.com"]).ok,
    false,
  );
  assert.equal(
    validateRedirectUri("https://gemini.google.com/cb", ["gemini.google.com"]).ok,
    true,
  );
  assert.equal(
    validateRedirectUri("http://localhost:9000/cb", ["gemini.google.com"]).ok,
    true,
  );

  const origin = "https://hosochungcu.com";
  assert.equal(
    normalizeOAuthResource(undefined, origin),
    "https://hosochungcu.com/api/mcp/internal",
  );
  assert.equal(
    isMatchingOAuthResource("https://hosochungcu.com/api/mcp/internal/", origin),
    true,
  );
  assert.equal(
    isMatchingOAuthResource("https://hosochungcu.com/api/mcp", origin),
    false,
  );
  assert.equal(
    isMatchingOAuthResource("https://evil.example/api/mcp/internal", origin),
    false,
  );
});

// 3. RFC 9728, RFC 8414, WWW-Authenticate & Basic Auth decoding
test("3. Metadata builders, WWW-Authenticate, and RFC 6749 Basic Auth decoding follow spec", () => {
  const origin = "https://hosochungcu.com";
  const prm = buildProtectedResourceMetadata(origin);
  assert.equal(prm.resource, "https://hosochungcu.com/api/mcp/internal");
  assert.deepEqual(prm.authorization_servers, [origin]);
  assert.deepEqual(prm.scopes_supported, [MCP_OAUTH_SCOPE]);

  const asmWithDcr = buildAuthorizationServerMetadata(origin, { allowDcr: true });
  assert.deepEqual(asmWithDcr.response_types_supported, ["code"]);
  assert.deepEqual(asmWithDcr.code_challenge_methods_supported, ["S256"]);
  assert.deepEqual(asmWithDcr.scopes_supported, [MCP_OAUTH_SCOPE]);
  assert.equal(
    asmWithDcr.registration_endpoint,
    "https://hosochungcu.com/api/oauth/register",
  );

  const asmNoDcr = buildAuthorizationServerMetadata(origin, { allowDcr: false });
  assert.equal("registration_endpoint" in asmNoDcr, false);

  const challenge = buildWwwAuthenticateHeader(origin, {
    error: "invalid_token",
  });
  assert.match(
    challenge,
    /resource_metadata="https:\/\/hosochungcu\.com\/\.well-known\/oauth-protected-resource\/api\/mcp\/internal"/,
  );
  assert.match(challenge, /error="invalid_token"/);

  const encodedId = encodeURIComponent("client+id:1");
  const encodedSecret = encodeURIComponent("sec+ret/==&");
  const basic = `Basic ${btoa(`${encodedId}:${encodedSecret}`)}`;
  assert.deepEqual(parseOAuthBasicAuthHeader(basic), {
    clientId: "client+id:1",
    clientSecret: "sec+ret/==&",
  });
  // Form-urlencoded literal '+' decodes to space per RFC 6749 §2.3.1
  const formPlusBasic = `Basic ${btoa("client+one:sec+two")}`;
  assert.deepEqual(parseOAuthBasicAuthHeader(formPlusBasic), {
    clientId: "client one",
    clientSecret: "sec two",
  });
  assert.equal(parseOAuthBasicAuthHeader("Basic not_valid_base64!!"), null);
});

// 4. EDITOR hard-lock, audit redaction & Zod v4 schemas
test("4. OAuth actor locks to EDITOR, audit redaction hides secrets, and Zod schemas support RFC 6749/7591", () => {
  const actor = buildOAuthActorFromToken({
    userId: "admin-uuid-1",
    userEmail: "admin@hosochungcu.com",
    userName: "Admin User",
    clientName: "Gemini Connector",
  });
  assert.equal(actor.role, "EDITOR");
  assert.equal(actor.id, "mcp-oauth:admin-uuid-1");

  const redacted = redactAuditPayload({
    clientId: "hscc_client_keep",
    tokenId: "tok-keep",
    clientSecret: "plain-secret",
    clientSecretHash: "hash-1",
    client_secret: "plain-2",
    accessToken: "hscc_at_secret",
    accessTokenHash: "hash-2",
    access_token: "hscc_at_2",
    refreshToken: "hscc_rt_secret",
    refreshTokenHash: "hash-3",
    refresh_token: "hscc_rt_2",
    codeHash: "hash-4",
    codeVerifier: "verifier-secret",
    code_verifier: "verifier-2",
    authorizationCode: "hscc_ac_secret",
  }) as Record<string, unknown>;

  assert.equal(redacted.clientId, "hscc_client_keep");
  assert.equal(redacted.tokenId, "tok-keep");
  for (const key of [
    "clientSecret",
    "clientSecretHash",
    "client_secret",
    "accessToken",
    "accessTokenHash",
    "access_token",
    "refreshToken",
    "refreshTokenHash",
    "refresh_token",
    "codeHash",
    "codeVerifier",
    "code_verifier",
    "authorizationCode",
  ]) {
    assert.equal(redacted[key], "[REDACTED]", `${key} must be redacted`);
  }

  const dcr = dcrRegisterRequestSchema.safeParse({
    redirect_uris: ["https://gemini.google.com/callback"],
    grant_types: ["authorization_code"],
    response_types: ["code"],
    scope: "mcp:draft",
    software_id: "gemini-web",
  });
  assert.equal(dcr.success, true);
  if (dcr.success) {
    assert.equal(dcr.data.client_name, "MCP Client");
  }

  const authz = oauthAuthorizeQuerySchema.safeParse({
    response_type: "code",
    client_id: "hscc_client_abc",
    redirect_uri: "https://gemini.google.com/callback",
    code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    code_challenge_method: "S256",
  });
  assert.equal(authz.success, true);
  if (authz.success) {
    assert.equal(authz.data.scope, "mcp:draft");
  }

  assert.equal(
    oauthTokenRequestSchema.safeParse({
      grant_type: "authorization_code",
      code: "hscc_ac_123",
      redirect_uri: "https://gemini.google.com/callback",
      code_verifier: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk",
    }).success,
    true,
  );
  assert.equal(
    oauthRevokeRequestSchema.safeParse({ token: "hscc_at_123" }).success,
    true,
  );
});

// 5. next.config.ts rewrites & no src/app/.well-known directory
test("5. next.config.ts configures beforeFiles .well-known rewrites without dotted app folders", () => {
  const nextConfig = readWebFile("next.config.ts");
  assert.match(nextConfig, /beforeFiles:/);
  assert.match(nextConfig, /\/\.well-known\/oauth-protected-resource/);
  assert.match(
    nextConfig,
    /\/\.well-known\/oauth-protected-resource\/api\/mcp\/internal/,
  );
  assert.match(nextConfig, /\/\.well-known\/oauth-authorization-server/);
  assert.equal(
    fs.existsSync(path.join(WEB_ROOT, "src/app/.well-known")),
    false,
  );
});

// 6. proxy.ts preserves query string on login redirect
test("6. proxy.ts preserves query string in next param when redirecting to /admin/login", () => {
  const proxySrc = readWebFile("src/proxy.ts");
  assert.ok(
    proxySrc.includes("`${pathname}${request.nextUrl.search}`"),
    "proxy.ts must preserve query string in next redirect param",
  );
});

// 7. SQLite migration 0015_mcp_oauth21.sql with PRAGMA foreign_keys = ON
test("7. migration 0015_mcp_oauth21.sql applies cleanly on SQLite with foreign keys enabled", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys = ON;");
    const migrationsDir = path.join(WEB_ROOT, "prisma/migrations");
    const files = fs
      .readdirSync(migrationsDir)
      .filter((name) => name.endsWith(".sql"))
      .sort();
    for (const file of files) {
      db.exec(fs.readFileSync(path.join(migrationsDir, file), "utf8"));
    }

    const tables = new Set(
      db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map((row: Record<string, unknown>) => String(row.name)),
    );
    for (const required of [
      "mcp_oauth_clients",
      "mcp_oauth_codes",
      "mcp_oauth_tokens",
    ]) {
      assert.ok(tables.has(required), `Missing table ${required}`);
    }

    db.prepare(
      `INSERT INTO "admin_users" ("id", "email", "name", "role", "password_hash", "is_active", "created_at", "updated_at")
       VALUES ('u1', 'a@test.local', 'Admin', 'ADMIN', 'hash', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    ).run();
    db.prepare(
      `INSERT INTO "mcp_oauth_clients" ("id", "client_id", "client_name", "auth_method", "redirect_uris", "is_dynamic")
       VALUES ('c1', 'hscc_client_1', 'Test', 'none', '["https://gemini.google.com/cb"]', 1)`,
    ).run();
    db.prepare(
      `INSERT INTO "mcp_oauth_codes" ("id", "code_hash", "client_id", "user_id", "redirect_uri", "resource", "code_challenge", "expires_at")
       VALUES ('ac1', 'ch1', 'hscc_client_1', 'u1', 'https://gemini.google.com/cb', 'https://hosochungcu.com/api/mcp/internal', 'challenge', '2099-01-01T00:00:00.000Z')`,
    ).run();
    db.prepare(
      `INSERT INTO "mcp_oauth_tokens" ("id", "client_id", "user_id", "access_token_hash", "refresh_token_hash", "resource", "expires_at")
       VALUES ('tk1', 'hscc_client_1', 'u1', 'ath1', 'rth1', 'https://hosochungcu.com/api/mcp/internal', '2099-01-01T00:00:00.000Z')`,
    ).run();

    assert.throws(() => {
      db.prepare(
        `INSERT INTO "mcp_oauth_tokens" ("id", "client_id", "user_id", "access_token_hash", "resource", "expires_at")
         VALUES ('tk2', 'nonexistent', 'u1', 'ath2', 'https://hosochungcu.com/api/mcp/internal', '2099-01-01T00:00:00.000Z')`,
      ).run();
    });
  } finally {
    db.close();
  }
});

// 8. Static token-safety, DCR cap, D1 user guard & replay/rotation guard
test("8. oauth.service.ts enforces atomic replay/rotation, DCR cap, D1 user guard, and secret hygiene", () => {
  const serviceSrc = readWebFile("src/server/mcp/oauth.service.ts");
  assert.match(serviceSrc, /usedAt:\s*null/);
  assert.match(serviceSrc, /rotatedAt:\s*null,\s*revokedAt:\s*null/);
  assert.match(serviceSrc, /cascadeRevokeTokenFamily/);
  assert.match(serviceSrc, /MAX_ACTIVE_DCR_CLIENTS/);
  assert.match(serviceSrc, /assertActiveD1AdminUser/);
  assert.match(serviceSrc, /tokenRow\.resource\s*!==\s*expectedResource/);
  assert.match(serviceSrc, /tokenRow\.scope\s*!==\s*MCP_OAUTH_SCOPE/);
  assert.match(serviceSrc, /MCP_OAUTH_LAST_USED_UPDATE_INTERVAL_MS/);
  assert.match(serviceSrc, /verifyConfidentialClientCredentials/);
});

// 9. Static compatibility guards for SPEC 2 & SPEC 4
test("9. OAuth modules preserve workerd safety and SPEC 2 / SPEC 4 static guards", () => {
  const libOAuth = readWebFile("src/lib/mcp/oauth.ts");
  for (const token of ["server-only", "@/app/", "node:crypto", "node:fs"]) {
    assert.ok(!libOAuth.includes(token), `lib/mcp/oauth.ts must not include '${token}'`);
  }

  const serviceOAuth = readWebFile("src/server/mcp/oauth.service.ts");
  for (const token of ["node:crypto", "node:fs"]) {
    assert.ok(!serviceOAuth.includes(token), `oauth.service.ts must not include '${token}'`);
  }

  for (const file of [
    "src/server/mcp/internal-auth.ts",
    "src/app/api/mcp/internal/route.ts",
  ]) {
    const src = readWebFile(file);
    for (const token of [
      "recordAudit",
      "adminUser",
      "adminSession",
      "node:crypto",
      "node:fs",
    ]) {
      assert.ok(!src.includes(token), `${file} must not include '${token}'`);
    }
  }

  const rateLimitSrc = readWebFile("src/server/mcp/rate-limit.ts");
  for (const token of ["recordAudit", "getPrisma", "node:fs", "node:crypto"]) {
    assert.ok(!rateLimitSrc.includes(token), `rate-limit.ts must not include '${token}'`);
  }
  assert.match(rateLimitSrc, /temporarily_unavailable/);
  assert.match(rateLimitSrc, /oauth-\$\{bucket\}:\$\{cleanIp\}/);
});

// 10. Dual-mode internal-auth.ts & route.ts contract
test("10. internal-auth.ts and route.ts support dual-mode OAuth 2.1 + static bearer with WWW-Authenticate", () => {
  const authSrc = readWebFile("src/server/mcp/internal-auth.ts");
  assert.match(authSrc, /MCP_OAUTH_ACCESS_TOKEN_PREFIX/);
  assert.match(authSrc, /verifyMcpOAuthAccessToken/);
  assert.match(authSrc, /MCP_OAUTH_UNAVAILABLE/);
  assert.match(authSrc, /verifyBearerTokenConstantTime/);
  assert.match(authSrc, /buildWwwAuthenticateHeader/);
  assert.match(authSrc, /oauthEnabled/);

  const routeSrc = readWebFile("src/app/api/mcp/internal/route.ts");
  const postIdx = routeSrc.indexOf("export async function POST");
  const delIdx = routeSrc.indexOf("export async function DELETE");
  const getIdx = routeSrc.indexOf("export async function GET");
  assert.ok(postIdx >= 0 && delIdx > postIdx && getIdx > delIdx);
  assert.match(routeSrc, /"WWW-Authenticate":\s*auth\.wwwAuthenticate/);
  assert.ok(
    routeSrc.slice(getIdx).indexOf("enforceInternalMcpRateLimit(request)") <
      routeSrc.slice(getIdx).indexOf("authenticateInternalMcpRequest(request)"),
  );
});

// 11. Audit P1 guards: empty form params, consent kill-switch, and 30d refresh-token visibility
test("11. Audit P1: form body omits empty params, consent actions enforce kill-switch, and admin lists active refresh sessions", async () => {
  // P1-3: Public client sending empty client_secret= or empty client_id= in form body
  const tokenFormReq = new Request("http://localhost:3001/api/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: "hscc_client_public",
      client_secret: "",
      code: "hscc_ac_123",
      redirect_uri: "http://localhost:3000/callback",
      code_verifier: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk",
      resource: "",
    }).toString(),
  });
  const parsedTokenBody = await readOAuthRequestParams(tokenFormReq, {
    allowForm: true,
  });
  assert.equal(parsedTokenBody.ok, true);
  if (parsedTokenBody.ok) {
    assert.equal("client_secret" in parsedTokenBody.data, false);
    assert.equal("resource" in parsedTokenBody.data, false);
    assert.equal(
      oauthTokenRequestSchema.safeParse(parsedTokenBody.data).success,
      true,
    );
  }

  const revokeFormReq = new Request("http://localhost:3001/api/oauth/revoke", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "token=hscc_rt_123&client_id=&client_secret=",
  });
  const parsedRevokeBody = await readOAuthRequestParams(revokeFormReq, {
    allowForm: true,
  });
  assert.equal(parsedRevokeBody.ok, true);
  if (parsedRevokeBody.ok) {
    assert.equal("client_id" in parsedRevokeBody.data, false);
    assert.equal("client_secret" in parsedRevokeBody.data, false);
    assert.equal(
      oauthRevokeRequestSchema.safeParse(parsedRevokeBody.data).success,
      true,
    );
  }

  // P1-2: Consent Server Actions must check MCP_OAUTH_ENABLED kill-switch
  const actionsSrc = readWebFile("src/features/mcp-oauth/actions.ts");
  const approveIdx = actionsSrc.indexOf("export async function approveOAuthAuthorizeAction");
  const denyIdx = actionsSrc.indexOf("export async function denyOAuthAuthorizeAction");
  const createIdx = actionsSrc.indexOf("export async function createOAuthClientAction");
  assert.ok(approveIdx >= 0 && denyIdx > approveIdx && createIdx > denyIdx);
  assert.ok(
    actionsSrc.slice(approveIdx, denyIdx).includes('getWorkerEnvString("MCP_OAUTH_ENABLED")') &&
      actionsSrc.slice(approveIdx, denyIdx).includes("isMcpOAuthEnabledFlag"),
    "approveOAuthAuthorizeAction must enforce MCP_OAUTH_ENABLED kill-switch",
  );
  assert.ok(
    actionsSrc.slice(denyIdx, createIdx).includes('getWorkerEnvString("MCP_OAUTH_ENABLED")') &&
      actionsSrc.slice(denyIdx, createIdx).includes("isMcpOAuthEnabledFlag"),
    "denyOAuthAuthorizeAction must enforce MCP_OAUTH_ENABLED kill-switch",
  );

  // P1-1: Admin token list must include active refresh-token sessions beyond 1h access TTL
  const serviceSrc = readWebFile("src/server/mcp/oauth.service.ts");
  const listIdx = serviceSrc.indexOf("export async function listMcpOAuthClientsAndTokens");
  assert.ok(listIdx >= 0);
  const listBlock = serviceSrc.slice(listIdx, listIdx + 1800);
  assert.match(listBlock, /OR:\s*\[\s*\{\s*expiresAt:\s*\{\s*gt:\s*now\s*\}\s*\},\s*\{\s*refreshExpiresAt:\s*\{\s*gt:\s*now\s*\}\s*\}\s*\]/);
  assert.ok(listBlock.includes("refreshExpiresAt: true"));

  const adminClientSrc = readWebFile(
    "src/app/(admin)/admin/oauth/_components/McpOAuthAdminClient.tsx",
  );
  assert.ok(adminClientSrc.includes("token.refreshExpiresAt"));
});

// 12. Google Gemini OAuth 2.1 / OpenAuth DCR compatibility regression tests
test("12. Gemini compatibility: long state round-trip, 6+ OpenAuth redirect_uris, empty/null DCR fields, and 1024-char URI cap", () => {
  // 1. Long opaque Google/Gemini state (>500 chars) preserved verbatim without trimming
  const longState = ` ${"A".repeat(1498)} `;
  assert.equal(longState.length, 1500);
  const authzLongState = oauthAuthorizeQuerySchema.safeParse({
    response_type: "code",
    client_id: "hscc_client_gemini",
    redirect_uri:
      "https://oauth-redirect.googleusercontent.com/r/user_bound_custom-mcp-7f60d535922e007256ec7557",
    code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    code_challenge_method: "S256",
    scope: "mcp:draft",
    resource: "https://hosochungcu-web.mcp-account.workers.dev/api/mcp/internal",
    state: longState,
  });
  assert.equal(authzLongState.success, true);
  if (authzLongState.success) {
    assert.equal(authzLongState.data.state, longState);
  }

  const authzTooLongState = oauthAuthorizeQuerySchema.safeParse({
    response_type: "code",
    client_id: "hscc_client_gemini",
    redirect_uri: "https://oauth-redirect.googleusercontent.com/r/test",
    code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    code_challenge_method: "S256",
    state: "x".repeat(4097),
  });
  assert.equal(authzTooLongState.success, false);

  // 2. Realistic Google OpenAuth 6-URI DCR payload
  const googleUris = [
    "https://oauth-redirect.googleusercontent.com/r/user_bound_custom-mcp-abc",
    "https://oauth-redirect-sandbox.googleusercontent.com/r/user_bound_custom-mcp-abc",
    "https://oauth-redirect-test.googleusercontent.com/r/user_bound_custom-mcp-abc",
    "https://oauth-redirect.googleusercontent.com/a/user_bound_custom-mcp-abc",
    "https://oauth-redirect-sandbox.googleusercontent.com/a/user_bound_custom-mcp-abc",
    "https://oauth-redirect-test.googleusercontent.com/a/user_bound_custom-mcp-abc",
  ];
  const googleDcr = dcrRegisterRequestSchema.safeParse({
    client_name: "Google",
    redirect_uris: googleUris,
    response_types: ["code"],
    grant_types: ["authorization_code", "refresh_token"],
    token_endpoint_auth_method: "client_secret_post",
  });
  assert.equal(googleDcr.success, true);
  if (googleDcr.success) {
    assert.equal(googleDcr.data.redirect_uris.length, 6);
    assert.equal(googleDcr.data.token_endpoint_auth_method, "client_secret_post");
  }

  // Empty/null client_name defaults to "MCP Client" and empty/null auth method resolves to undefined
  const emptyNameDcr = dcrRegisterRequestSchema.safeParse({
    client_name: "   ",
    redirect_uris: [googleUris[0]],
    token_endpoint_auth_method: "",
  });
  assert.equal(emptyNameDcr.success, true);
  if (emptyNameDcr.success) {
    assert.equal(emptyNameDcr.data.client_name, "MCP Client");
    assert.equal(emptyNameDcr.data.token_endpoint_auth_method, undefined);
  }

  const nullFieldsDcr = dcrRegisterRequestSchema.safeParse({
    client_name: null,
    redirect_uris: [googleUris[0]],
    token_endpoint_auth_method: null,
  });
  assert.equal(nullFieldsDcr.success, true);
  if (nullFieldsDcr.success) {
    assert.equal(nullFieldsDcr.data.client_name, "MCP Client");
    assert.equal(nullFieldsDcr.data.token_endpoint_auth_method, undefined);
  }

  // Non-string client_name, unsupported auth method, and >20 redirect_uris are still rejected
  assert.equal(
    dcrRegisterRequestSchema.safeParse({
      client_name: 123,
      redirect_uris: [googleUris[0]],
    }).success,
    false,
  );
  assert.equal(
    dcrRegisterRequestSchema.safeParse({
      redirect_uris: [googleUris[0]],
      token_endpoint_auth_method: "private_key_jwt",
    }).success,
    false,
  );
  assert.equal(
    dcrRegisterRequestSchema.safeParse({
      redirect_uris: Array.from(
        { length: 21 },
        (_, idx) => `https://example.com/callback/${idx}`,
      ),
    }).success,
    false,
  );

  // 3. Redirect URI length cap raised to 1024 chars
  const baseUri = "https://oauth-redirect.googleusercontent.com/r/";
  const uri600 = `${baseUri}${"a".repeat(600 - baseUri.length)}`;
  const uri1025 = `${baseUri}${"a".repeat(1025 - baseUri.length)}`;
  assert.equal(uri600.length, 600);
  assert.equal(uri1025.length, 1025);
  assert.equal(validateRedirectUri(uri600).ok, true);
  assert.equal(validateRedirectUri(uri1025).ok, false);
});
