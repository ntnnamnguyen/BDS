# SPEC: OAuth 2.1 + PKCE (`S256`) cho Internal Admin MCP Server (`/api/mcp/internal`)

> **Trạng thái:** `READY` *(Điều kiện tiên quyết: SPEC 2 `/api/mcp/internal`, SPEC 3 `/api/mcp`, và SPEC Workers Rate Limiting đã hoàn tất)*
> **Ngày tạo:** `2026-12-27`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ thêm màn hình consent trong /admin/oauth/authorize và quản trị trong /admin/oauth; không sửa giao diện Public)`
> **Ảnh hưởng Prisma/D1:** `Có (bổ sung 3 bảng mới mcp_oauth_clients, mcp_oauth_codes, mcp_oauth_tokens qua migration 0015_mcp_oauth21.sql)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Prisma Schema + Migration `0015` → Pure Web Crypto OAuth Helpers → Server OAuth Service + Dual-Mode `internal-auth.ts` → Discovery/Register/Token/Revoke Routes + `next.config.ts` Rewrites + `proxy.ts` → Consent & Admin UI → Release Check & Contract Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Gồm 25 file (14 mới + 11 sửa) có chuỗi phụ thuộc chặt chẽ từ Prisma schema (`0015_mcp_oauth21.sql`) → helper thuần Web Crypto & `audit-redaction.ts` → service OAuth & xác thực dual-mode trong `internal-auth.ts` → các Route Handler OAuth + rewrites + `proxy.ts` → màn hình consent & quản trị `/admin/oauth` → kiểm thử hợp đồng. Dùng **Orchestrator (Neon + Helium)** đảm bảo đồng bộ kiểu TypeScript/Prisma/Zod v4 và không đụng artifact build trên cùng workspace.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Bổ sung lớp **OAuth 2.1 + PKCE (`S256`)** chuẩn **MCP Authorization (`2025-06-18`)** cho **`/api/mcp/internal`** (tự vận hành hoàn toàn trên Cloudflare D1 + tài khoản `/admin/login` hiện có, **0 dependency mới**, **0 external IdP**), giúp hộp thoại **Kết nối với máy chủ MCP** của **Gemini**, **ChatGPT Connectors**, **Claude.ai Custom Connectors**, **Antigravity** và **MCP Inspector** *(qua proxy mode trên production hoặc kết nối trực tiếp ở local dev; giữ nguyên chính sách không mở CORS `*` lên `/api/mcp/internal` ở production)* kết nối an toàn mà không bao giờ phải truyền token trên query string URL.

#### 1. Tương thích trọn vẹn chuẩn MCP OAuth 2.1 & Giữ nguyên SPEC 2
- **Chuẩn áp dụng:** MCP Authorization `2025-06-18` · **RFC 9728** (Protected Resource Metadata) · **RFC 8414** (Authorization Server Metadata) · **RFC 7591** (Dynamic Client Registration) · **RFC 8707** (Resource Indicators) · **RFC 7009** (Token Revocation) · **PKCE `S256` bắt buộc**.
- **2 chế độ đăng ký Client (đáp ứng cả 2 cách dùng trên Gemini):**
  - **Dynamic Client Registration (`POST /api/oauth/register`):** để trống 2 ô OAuth trong hộp thoại Gemini, AI client tự đăng ký `public` client (`token_endpoint_auth_method: "none"`).
  - **Pre-registered Confidential Client (tạo tại `/admin/oauth`):** dán `client_id` + `client_secret` vào 2 ô *Mã ứng dụng khách OAuth* và *Khoá bí mật của ứng dụng khách OAuth* trên hộp thoại Gemini/ChatGPT/Claude.
- **Tương thích ngược 100% với `MCP_INTERNAL_TOKEN` (SPEC 2 — Dual-Mode Auth):**
  - `authenticateInternalMcpRequest` chấp nhận **cả 2**:
    1. OAuth 2.1 access token (`Authorization: Bearer hscc_at_...`) đã xác minh qua D1.
    2. Static `MCP_INTERNAL_TOKEN` (hằng thời gian SHA-256 như SPEC 2, giữ cho CLI/CI/Antigravity).
  - Chỉ trả **`503 MCP_INTERNAL_NOT_CONFIGURED`** khi `MCP_INTERNAL_TOKEN` chưa cấu hình (`length < 32`) **VÀ** `MCP_OAUTH_ENABLED === "false"`.
- **Khóa cứng phân quyền `EDITOR` draft-only (Zero Privilege Escalation):**
  - Mọi OAuth access token — **kể cả khi người duyệt consent là `ADMIN`** — đều bị khóa cứng `role: "EDITOR"`, scope duy nhất **`mcp:draft`**.
  - Tuyệt đối không mở thêm quyền `*:publish`, `projects:delete_draft`, `media:force_delete`, `leads:anonymize`, `audit:read`, `users:manage`.
  - Mỗi request dùng OAuth access token đều kiểm tra thời gian thực: `token.revokedAt === null`, `token.expiresAt > now`, `client.revokedAt === null`, và `user.isActive === true`.

#### 2. Prisma Schema & Migration — `web/prisma/schema.prisma` + `web/prisma/migrations/0015_mcp_oauth21.sql` *(NEW)*
Bổ sung **3 model mới** (và quan hệ ngược trên `AdminUser`: `mcpOAuthCodes McpOAuthCode[]`, `mcpOAuthTokens McpOAuthToken[]`), **tuyệt đối không lưu plaintext secret/code/token trong D1** (chỉ lưu SHA-256 hex hash). Migration SQL bắt buộc dùng `CREATE TABLE IF NOT EXISTS` và `CREATE UNIQUE INDEX IF NOT EXISTS` (đặc biệt cột `mcp_oauth_clients("client_id")` phải có ràng buộc `UNIQUE` để SQLite chấp nhận khóa ngoại `FOREIGN KEY ("client_id") REFERENCES "mcp_oauth_clients"("client_id")` từ 2 bảng còn lại):

1. **`McpOAuthClient` (`@@map("mcp_oauth_clients")`):**
   - `id String @id @default(uuid())`
   - `clientId String @unique @map("client_id")` *(ví dụ: `hscc_client_<random>`)*
   - `clientSecretHash String? @map("client_secret_hash")` *(null cho DCR public client; SHA-256 hex cho confidential client)*
   - `clientName String @map("client_name")`
   - `authMethod String @default("none") @map("auth_method")` *(`"none"` cho DCR public client; `"client_secret_post"` / `"client_secret_basic"` cho confidential client — mọi confidential client có `clientSecretHash !== null` chấp nhận linh hoạt một trong hai phương thức Basic hoặc Post ở `/token` và `/revoke`)*
   - `redirectUris Json @default("[]") @map("redirect_uris")` *(migration SQL dùng `DEFAULT '[]'` có nháy đơn để pass `test-d1-readiness.mjs`)*
   - `isDynamic Boolean @default(true) @map("is_dynamic")`
   - `createdById String? @map("created_by_id")`
   - `revokedAt DateTime? @map("revoked_at")`
   - `lastUsedAt DateTime? @map("last_used_at")`
   - `createdAt DateTime @default(now()) @map("created_at")`
   - `updatedAt DateTime @updatedAt @map("updated_at")`
   - Relations: `codes McpOAuthCode[]`, `tokens McpOAuthToken[]`
   - Index: `@@index([revokedAt])`
2. **`McpOAuthCode` (`@@map("mcp_oauth_codes")`):**
   - `id String @id @default(uuid())`
   - `codeHash String @unique @map("code_hash")` *(SHA-256 hex của authorization code 1 lần)*
   - `clientId String @map("client_id")` *(tham chiếu `McpOAuthClient.clientId`, `onDelete: Cascade`)*
   - `userId String @map("user_id")` *(tham chiếu `AdminUser.id`, `onDelete: Cascade`)*
   - `redirectUri String @map("redirect_uri")`
   - `scope String @default("mcp:draft")`
   - `resource String` *(URL tài nguyên `/api/mcp/internal` theo RFC 8707)*
   - `codeChallenge String @map("code_challenge")`
   - `codeChallengeMethod String @default("S256") @map("code_challenge_method")`
   - `expiresAt DateTime @map("expires_at")` *(TTL **60 giây**)*
   - `usedAt DateTime? @map("used_at")`
   - `createdAt DateTime @default(now()) @map("created_at")`
   - Index: `@@index([clientId, userId])`, `@@index([expiresAt])`
3. **`McpOAuthToken` (`@@map("mcp_oauth_tokens")`):**
   - `id String @id @default(uuid())`
   - `clientId String @map("client_id")` *(tham chiếu `McpOAuthClient.clientId`, `onDelete: Cascade`)*
   - `userId String @map("user_id")` *(tham chiếu `AdminUser.id`, `onDelete: Cascade`)*
   - `accessTokenHash String @unique @map("access_token_hash")` *(SHA-256 hex của `hscc_at_*`)*
   - `refreshTokenHash String? @unique @map("refresh_token_hash")` *(SHA-256 hex của `hscc_rt_*`)*
   - `scope String @default("mcp:draft")`
   - `resource String`
   - `expiresAt DateTime @map("expires_at")` *(TTL access token **1 giờ** = `3600`s)*
   - `refreshExpiresAt DateTime? @map("refresh_expires_at")` *(TTL refresh token **30 ngày**)*
   - `rotatedAt DateTime? @map("rotated_at")`
   - `revokedAt DateTime? @map("revoked_at")`
   - `lastUsedAt DateTime? @map("last_used_at")`
   - `createdAt DateTime @default(now()) @map("created_at")`
   - Index: `@@index([clientId, userId, revokedAt])`, `@@index([expiresAt])`

#### 3. Pure Web Crypto OAuth Helpers — `web/src/lib/mcp/oauth.ts` *(NEW, KHÔNG `"server-only"`, KHÔNG `node:crypto`/`node:fs`, KHÔNG `@/app/`)*
- Hằng số SSOT:
  - `MCP_OAUTH_SCOPE = "mcp:draft"`
  - `MCP_OAUTH_INTERNAL_PATH = "/api/mcp/internal"`
  - `MCP_OAUTH_ACCESS_TOKEN_PREFIX = "hscc_at_"`
  - `MCP_OAUTH_REFRESH_TOKEN_PREFIX = "hscc_rt_"`
  - `MCP_OAUTH_CLIENT_ID_PREFIX = "hscc_client_"`
  - `MCP_OAUTH_CLIENT_SECRET_PREFIX = "hscc_cs_"`
  - `MCP_OAUTH_CODE_PREFIX = "hscc_ac_"`
  - `MCP_OAUTH_CODE_TTL_SECONDS = 60`
  - `MCP_OAUTH_ACCESS_TOKEN_TTL_SECONDS = 3600`
  - `MCP_OAUTH_REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60`
  - `MAX_OAUTH_REQUEST_BODY_BYTES = 16 * 1024`
  - `MAX_OAUTH_REDIRECT_URIS = 5`
  - `MAX_ACTIVE_DCR_CLIENTS = 50` *(chống spam DCR phình bảng D1)*
  - `MCP_OAUTH_DCR_RATE_LIMIT_DELTA = 10` *(siết DCR xuống ~6 lần/phút/IP trên `INTERNAL_MCP_LIMITER` 60/60s)*
  - `MCP_OAUTH_LAST_USED_UPDATE_INTERVAL_MS = 5 * 60 * 1000` *(throttle ghi `lastUsedAt` tối đa 1 lần / 5 phút)*
  - `MAX_ADMIN_OAUTH_LIST_ITEMS = 100`
  - `MCP_OAUTH_CORS_HEADERS` *(cho `/api/oauth/*`: `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Authorization`, `Access-Control-Max-Age: 86400`; riêng 2 metadata route dùng `GET, OPTIONS`)*
- Helper thuần (dùng **Web Crypto** `crypto.subtle` & `crypto.getRandomValues` + tái sử dụng `timingSafeEqualBytes` từ `@/lib/mcp/internal-guards`):
  - `sha256Hex(value: string): Promise<string>`
  - `generateOpaqueToken(prefix: string, byteLength?: number): string` *(base64url từ `crypto.getRandomValues`)*
  - `computePkceS256Challenge(codeVerifier: string): Promise<string>`
  - `verifyPkceS256(codeVerifier: string, expectedChallenge: string): Promise<boolean>` *(kiểm độ dài verifier `43..128` theo RFC 7636, so sánh constant-time)*
  - `validateRedirectUri(rawUri: string, allowedHosts?: readonly string[]): { ok: true; uri: string } | { ok: false; reason: string }` *(bắt buộc `https://`, riêng `http://` chỉ cho `localhost` / `127.0.0.1`; cấm `#` fragment, cấm `*` wildcard, max `500` ký tự; nếu `allowedHosts` không rỗng thì `hostname` phải nằm trong allowlist hoặc là `localhost`/`127.0.0.1`)*
  - `isMatchingOAuthResource(rawResource: string | null | undefined, canonicalOrigin: string): boolean` *(rỗng → chuẩn hóa mặc định về `${canonicalOrigin}/api/mcp/internal`; nếu truyền → chuẩn hóa bằng `new URL(...)`, cấm search/hash, bỏ dấu `/` cuối rồi so khớp chính xác `${canonicalOrigin}/api/mcp/internal`)*
  - `normalizeOAuthResource(rawResource: string | null | undefined, canonicalOrigin: string): string | null` *(trả canonical `${origin}/api/mcp/internal` để lưu thống nhất vào `McpOAuthCode.resource` & `McpOAuthToken.resource`, khớp chặt `token.resource === expectedResource`)*
  - `isMcpOAuthEnabledFlag(rawValue: string | null | undefined): boolean` *(mặc định `true`, chỉ tắt khi `"false"`)*
  - `isMcpOAuthDcrEnabledFlag(rawValue: string | null | undefined): boolean` *(mặc định `true`, chỉ tắt khi `"false"`)*
  - `buildWwwAuthenticateHeader(canonicalOrigin: string, options?: { error?: "invalid_token" | "insufficient_scope"; description?: string }): string`
  - `buildProtectedResourceMetadata(canonicalOrigin: string)` *(RFC 9728)*
  - `buildAuthorizationServerMetadata(canonicalOrigin: string, options?: { allowDcr?: boolean })` *(RFC 8414: bắt buộc có `response_types_supported: ["code"]`, `token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"]`, `revocation_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"]`, `code_challenge_methods_supported: ["S256"]`, `grant_types_supported: ["authorization_code", "refresh_token"]`, `scopes_supported: ["mcp:draft"]`; chỉ kèm `registration_endpoint` khi `options?.allowDcr !== false`)*
  - `parseOAuthBasicAuthHeader(authHeader: string | null | undefined): { clientId: string; clientSecret: string } | null` *(sau khi decode base64, tách theo dấu `:` đầu tiên và giải mã `application/x-www-form-urlencoded` theo RFC 6749 §2.3.1, xử lý `+` → khoảng trắng và `decodeURIComponent` an toàn)*
  - `buildOAuthActorFromToken(input: { userId: string; userEmail: string; userName: string; clientName: string }): AdminActorProfile` *(luôn khóa cứng `role: "EDITOR"`, giữ `id: "mcp-oauth:<userId>"` để audit phân biệt rõ với admin thao tác web và với static bearer)*
  - Zod v4 schemas: `dcrRegisterRequestSchema` *(**không** dùng `.strict()` để bỏ qua an toàn các trường mở rộng như `grant_types`, `response_types`, `scope`, `client_uri`, `software_id`; `client_name` tùy chọn mặc định `"MCP Client"`; `token_endpoint_auth_method` tùy chọn `"none" | "client_secret_post" | "client_secret_basic"`)*, `createPreRegisteredClientInputSchema`, `oauthAuthorizeQuerySchema` *(`scope` tùy chọn mặc định `"mcp:draft"`)*, `oauthTokenRequestSchema` *(`client_id` là `.optional()` để tương thích RFC 6749 §2.3.1 `client_secret_basic`)*, `oauthRevokeRequestSchema` *(`client_id` là `.optional()`).*

#### 4. Audit Redaction, Server OAuth Service, Rate Limit Helper & Dual-Mode `internal-auth.ts`
- **`web/src/server/audit/audit-redaction.ts`** *(MODIFIED)*:
  - Mở rộng `SENSITIVE_KEY_PATTERN` để che toàn bộ khóa bí mật/hash OAuth (`clientSecret`, `clientSecretHash`, `client_secret`, `accessToken`, `accessTokenHash`, `access_token`, `refreshToken`, `refreshTokenHash`, `refresh_token`, `codeHash`, `codeVerifier`, `code_verifier`, `authorizationCode`) nhằm bảo vệ nhiều lớp cho `audit_logs`.
- **`web/src/server/mcp/oauth.service.ts`** *(NEW, `import "server-only"`, truy cập D1 qua `getPrisma()`, ghi `audit_logs` qua `recordAudit` — **chỉ truyền whitelist metadata sạch** `clientId`, `clientName`, `isDynamic`, `authMethod`, `scope`, `tokenId`, `userId`, tuyệt đối không dump bản ghi Prisma hay raw input; không dùng `node:crypto`/`node:fs`)*:
  - `registerDynamicOAuthClient(input)` — kiểm trần `count({ where: { isDynamic: true, revokedAt: null } }) < MAX_ACTIVE_DCR_CLIENTS` (vượt trần trả lỗi `429`/`403` `too_many_clients` kèm hướng dẫn Admin thu hồi bớt tại `/admin/oauth`), validate `redirect_uris`; nếu `token_endpoint_auth_method` rỗng hoặc `"none"` thì tạo public PKCE client (`authMethod: "none"`, `clientSecretHash: null`), nếu caller yêu cầu tường minh `"client_secret_post"` hoặc `"client_secret_basic"` thì cấp `client_secret` (`client_secret_expires_at: 0`, chỉ lưu `clientSecretHash`), lưu `McpOAuthClient`, ghi `audit_logs` (`MCP_OAUTH_CLIENT_REGISTERED`).
  - `createPreRegisteredOAuthClient(input, actor)` — yêu cầu `users:manage`, sinh `clientId` + `clientSecret` (chỉ trả plaintext **1 lần duy nhất**, chỉ lưu `clientSecretHash`), `isDynamic: false`, `authMethod: "client_secret_post"`, ghi `audit_logs` (`MCP_OAUTH_CLIENT_CREATED`).
  - `getActiveOAuthClientByClientId(clientId)` — trả `null` nếu không thấy hoặc `revokedAt !== null`.
  - `assertActiveD1AdminUser(userId: string)` — xác minh tồn tại dòng `AdminUser` thực với `id: userId, isActive: true` trong D1 (chặn actor giả từ Dev Mock / Dev Bypass / Basic Auth trước khi ghi FK `user_id` gây lỗi 500 SQLite).
  - `validateAuthorizationRequest(params)` — kiểm tra `response_type === "code"`, `clientId` tồn tại & chưa revoked, `redirectUri` khớp **chính xác 100%** (strict string match) với `client.redirectUris` (nếu sai trả lỗi hiển thị tại chỗ, **tuyệt đối không redirect**), `codeChallengeMethod === "S256"`, `codeChallenge` hợp lệ, `scope` rỗng → chuẩn hóa `"mcp:draft"` và từ chối mọi scope khác, `resource` khớp `/api/mcp/internal`.
  - `issueAuthorizationCode(input, actor)` — gọi `assertActiveD1AdminUser(actor.id)`, lưu `codeHash` (TTL 60s), ghi `audit_logs` (`MCP_OAUTH_CONSENT_APPROVED`), trả `{ redirectUrl }` kèm `code` và `state`.
  - `verifyConfidentialClientCredentials(client, providedSecret, authSources)` — chuẩn hóa xác thực client cho cả `/token` và `/revoke`: nếu gửi đồng thời cả Basic Auth lẫn body `client_secret` → từ chối `invalid_request` (RFC 6749 §2.3); nếu `client.clientSecretHash !== null` (confidential client) → chấp nhận **một trong hai** `client_secret_basic` hoặc `client_secret_post` và so sánh SHA-256 hex constant-time; nếu public client (`clientSecretHash === null`) → không yêu cầu secret.
  - `exchangeAuthorizationCodeForTokens(input)` — xác thực confidential client qua `verifyConfidentialClientCredentials`, đánh dấu `usedAt` **nguyên tử** (`updateMany` where `id: row.id, usedAt: null`); nếu `count === 0` (phát hiện **code replay**) → thu hồi toàn bộ `McpOAuthToken` của `(clientId, userId)` và trả lỗi `invalid_grant` + log `console.warn`; xác thực `verifyPkceS256`, `redirectUri`, `resource`, `expiresAt > now`, `user.isActive`; cấp cặp `access_token` (`1h`) + `refresh_token` (`30d`) (chỉ lưu hash).
  - `rotateRefreshToken(input)` — xác thực confidential client qua `verifyConfidentialClientCredentials`, đánh dấu `rotatedAt` **nguyên tử** (`updateMany` where `id: row.id, rotatedAt: null, revokedAt: null`); nếu `count === 0` (phát hiện **refresh token reuse**) → thu hồi toàn bộ `McpOAuthToken` family của `(clientId, userId)` và trả lỗi `invalid_grant` + log `console.warn`; cấp cặp token mới (chỉ lưu hash).
  - `revokeOAuthToken(input)` — RFC 7009 idempotent: nếu client confidential gửi kèm thông tin xác thực thì xác minh qua `verifyConfidentialClientCredentials`; tìm theo `accessTokenHash` hoặc `refreshTokenHash`, nếu có `clientId` xác thực thì chỉ thu hồi khi `tokenRow.clientId === clientId` (không rò rỉ trạng thái tồn tại), gán `revokedAt = now`.
  - `verifyMcpOAuthAccessToken(rawToken: string, expectedResource: string)` — trả phân biệt `{ ok: true; actor } | { ok: false; kind: "invalid_token" | "unavailable" }`: chỉ chạy khi `rawToken.startsWith("hscc_at_")`; bọc truy vấn D1 trong `try/catch` để lỗi D1 tạm thời trả `{ ok: false, kind: "unavailable" }` (fail-closed `503`, không khiến client xóa phiên OAuth); hash SHA-256, lookup kèm `client` và `user`; kiểm `revokedAt === null`, `expiresAt > now`, `client.revokedAt === null`, `user.isActive === true`, `token.resource === expectedResource`, và `token.scope === MCP_OAUTH_SCOPE`; chỉ `await` cập nhật `lastUsedAt` (bọc `try/catch` best-effort) khi `token.lastUsedAt === null` hoặc đã cũ hơn `MCP_OAUTH_LAST_USED_UPDATE_INTERVAL_MS` (5 phút) để không gây write amplification và không để unawaited promise bị `workerd` cắt ngang; trả `AdminActorProfile` **khóa cứng `role: "EDITOR"`**.
  - `listMcpOAuthClientsAndTokens()` *(giới hạn `take: MAX_ADMIN_OAUTH_LIST_ITEMS`, `orderBy: { createdAt: "desc" }` cho cả clients và active tokens)* / `revokeOAuthClient(id, actor)` (cascade revoke toàn bộ token của client + ghi `audit_logs` `MCP_OAUTH_CLIENT_REVOKED`) / `revokeOAuthTokenById(id, actor)` (ghi `audit_logs` `MCP_OAUTH_TOKEN_REVOKED`).
- **`web/src/server/mcp/rate-limit.ts`** *(MODIFIED — giữ nguyên xanh 100% SPEC 4 Tests 5 & 6: không chứa `recordAudit`, `getPrisma`, `node:fs`, `node:crypto`)*:
  - Bổ sung helper tái sử dụng `enforceMcpOAuthRateLimit(request: Request, options?: { bucket?: "register" | "token" | "revoke"; delta?: number }): Promise<Response | null>` dùng chung `INTERNAL_MCP_LIMITER` (không tạo thêm namespace mới, không sửa `lib/mcp/rate-limit.ts`) nhưng cô lập bucket khỏi `/api/mcp/internal` bằng cách chuẩn hóa IP qua `normalizeClientIpForRateLimit` rồi truyền `rawIp: \`oauth-${bucket}:${cleanIp}\`` cho các endpoint `/api/oauth/register` (`bucket: "register"`, `delta: MCP_OAUTH_DCR_RATE_LIMIT_DELTA`), `/api/oauth/token` (`bucket: "token"`), `/api/oauth/revoke` (`bucket: "revoke"`).
  - Khi bị giới hạn, trả `429` theo đúng định dạng lỗi OAuth `{ error: "temporarily_unavailable", error_description: "..." }` (không dùng payload JSON-RPC `-32029`), kèm `Retry-After`, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` và `MCP_OAUTH_CORS_HEADERS`.
- **`web/src/server/mcp/internal-auth.ts`** *(MODIFIED — giữ nguyên xanh 100% SPEC 2 Tests 7 & 8: **tuyệt đối không import/chứa** `recordAudit`, `adminUser`, `adminSession`, `node:crypto`, `node:fs`)*:
  - Bổ sung `wwwAuthenticate?: string` trên nhánh trả về `401`.
  - Thứ tự xác thực dual-mode:
    1. Nếu cả `!oauthEnabled` lẫn `configuredToken.length < MIN_MCP_TOKEN_LENGTH` → trả `503 MCP_INTERNAL_NOT_CONFIGURED`.
    2. Kiểm `isAllowedMcpOrigin` (như SPEC 2).
    3. Tách Bearer token từ `Authorization` (helper gắn `wwwAuthenticate` chỉ trả header khi `oauthEnabled === true`; khi `MCP_OAUTH_ENABLED=false` tuyệt đối **không** gắn `resource_metadata` vào `401`):
       - Thiếu hoặc sai format → `401` (kèm `buildWwwAuthenticateHeader(siteConfig.url)` nếu `oauthEnabled`).
       - Nếu `oauthEnabled` và token bắt đầu bằng `hscc_at_` → gọi `verifyMcpOAuthAccessToken(bearer, siteConfig.url + MCP_OAUTH_INTERNAL_PATH)`. Hợp lệ → trả `{ ok: true, actor }`; nếu `kind === "unavailable"` → trả `503 MCP_OAUTH_UNAVAILABLE` (fail-closed, không gắn `invalid_token`); nếu `kind === "invalid_token"` → trả `401` kèm `buildWwwAuthenticateHeader(siteConfig.url, { error: "invalid_token" })`.
       - Ngược lại, nếu `configuredToken.length >= MIN_MCP_TOKEN_LENGTH` → kiểm bằng `verifyBearerTokenConstantTime` (giữ nguyên hành vi SPEC 2). Sai → `401` (kèm `error: "invalid_token"` trong `WWW-Authenticate` nếu `oauthEnabled`).
       - Nhánh `else` bắt buộc (khi `oauthEnabled === true`, `MCP_INTERNAL_TOKEN` chưa cấu hình và client gửi token không có prefix `hscc_at_`) → trả `401` kèm `buildWwwAuthenticateHeader(siteConfig.url, { error: "invalid_token" })` (không bao giờ rơi sang `503`).
- **`web/src/app/api/mcp/internal/route.ts`** *(MODIFIED — giữ nguyên thứ tự khai báo `export async function POST` → `DELETE` → `GET` và gọi `enforceInternalMcpRateLimit(request)` trước `authenticateInternalMcpRequest(request)` để pass `test-mcp-rate-limit.ts:151-169`)*:
  - Truyền `WWW-Authenticate` header vào response `401` ở `POST`, `DELETE` và `GET` (chỉ khi `auth.wwwAuthenticate` có mặt).
  - Cập nhật `GET(request: Request)`: gọi `enforceInternalMcpRateLimit(request)` → `authenticateInternalMcpRequest(request)`. Nếu `!auth.ok`, trả đúng `auth.status` (`401`/`403`/`503`) kèm `WWW-Authenticate` (khi có mặt) để các AI client dò bằng `GET` phát hiện OAuth metadata ngay; nếu đã xác thực, giữ nguyên `405 Allow: POST, DELETE`.

#### 5. Discovery Rewrites & 5 API Routes OAuth (`web/next.config.ts`, `web/src/app/api/oauth/**`)
- **Bắt buộc dùng `beforeFiles` rewrites trong `web/next.config.ts`** *(không tạo thư mục `src/app/.well-known/` vì `vinext` xử lý riêng segment bắt đầu bằng `.`)*:
  - `/.well-known/oauth-protected-resource` → `/api/oauth/metadata/protected-resource`
  - `/.well-known/oauth-protected-resource/api/mcp/internal` → `/api/oauth/metadata/protected-resource`
  - `/.well-known/oauth-authorization-server` → `/api/oauth/metadata/authorization-server`
- **5 Route Handler mới (`export const dynamic = "force-dynamic"`, gắn `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` + CORS headers tương ứng `MCP_OAUTH_CORS_HEADERS`):**
  1. `web/src/app/api/oauth/metadata/protected-resource/route.ts` (`GET`, `OPTIONS` — `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, OPTIONS`; nếu `MCP_OAUTH_ENABLED === "false"` trả `503` `no-store`; ngược lại trả RFC 9728).
  2. `web/src/app/api/oauth/metadata/authorization-server/route.ts` (`GET`, `OPTIONS` — `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, OPTIONS`; nếu `MCP_OAUTH_ENABLED === "false"` trả `503` `no-store`; ngược lại trả RFC 8414 kèm `allowDcr: isMcpOAuthDcrEnabledFlag(...)`).
  3. `web/src/app/api/oauth/register/route.ts` (`POST`, `OPTIONS` — `MCP_OAUTH_CORS_HEADERS`, `enforceMcpOAuthRateLimit(request, { delta: MCP_OAUTH_DCR_RATE_LIMIT_DELTA })`, kiểm `MCP_OAUTH_ENABLED` → `503` & `MCP_OAUTH_ALLOW_DCR` → `403`, body `<= 16 KB`, gọi `registerDynamicOAuthClient`, trả `201` đầy đủ các trường RFC 7591: `client_id`, `client_id_issued_at`, `client_name`, `redirect_uris`, `grant_types`, `response_types`, `token_endpoint_auth_method: "none"`).
  4. `web/src/app/api/oauth/token/route.ts` (`POST`, `OPTIONS` — `MCP_OAUTH_CORS_HEADERS`, `enforceMcpOAuthRateLimit(request)`, kiểm `MCP_OAUTH_ENABLED` → `503`, body `<= 16 KB`, nhận cả `application/x-www-form-urlencoded` và `application/json`, hỗ trợ `client_secret_basic` & `client_secret_post` và từ chối nếu gửi đồng thời cả 2, xử lý `authorization_code` và `refresh_token`, trả `Cache-Control: no-store` + `Pragma: no-cache`).
  5. `web/src/app/api/oauth/revoke/route.ts` (`POST`, `OPTIONS` — `MCP_OAUTH_CORS_HEADERS`, `enforceMcpOAuthRateLimit(request)`, kiểm `MCP_OAUTH_ENABLED` → `503`, body `<= 16 KB`, nhận cả `application/x-www-form-urlencoded` theo RFC 7009 §2.1 và `application/json`, hỗ trợ xác thực confidential client qua `client_secret_basic` & `client_secret_post`, gọi `revokeOAuthToken`, trả `200` idempotent).

#### 6. Sửa `proxy.ts`, Consent Screen (`/admin/oauth/authorize`) & Admin Management (`/admin/oauth`)
- **`web/src/proxy.ts`** *(MODIFIED — 1 dòng)*:
  - Đổi `loginUrl.searchParams.set("next", pathname);` thành `loginUrl.searchParams.set("next", \`${pathname}${request.nextUrl.search}\`);` để khi user chưa đăng nhập bấm kết nối từ Gemini/ChatGPT/Claude, sau khi đăng nhập `/admin/login` sẽ quay lại **đúng** `/admin/oauth/authorize?client_id=...&code_challenge=...` (`sanitizeAdminNextPath` trong `admin-auth-config.ts` đã hỗ trợ sẵn `${parsed.pathname}${parsed.search}`).
- **Server Actions (`web/src/features/mcp-oauth/actions.ts`, NEW):**
  - `approveOAuthAuthorizeAction(formData)` — yêu cầu phiên đăng nhập (`getCurrentAdminActor`, nếu chưa có trả `401`) + xác minh `assertActiveD1AdminUser(actor.id)` (chặn actor giả Dev Mock/Basic Auth trước khi ghi FK `user_id`), kiểm tra `validateAuthorizationRequest` + `issueAuthorizationCode`, trả `{ success: true, redirectTo }` hoặc `{ success: false, error }`.
  - `denyOAuthAuthorizeAction(formData)` — yêu cầu phiên đăng nhập + `validateAuthorizationRequest`, trả `{ success: true, redirectTo }` kèm `error=access_denied` (và `state` nếu có).
  - `createOAuthClientAction(formData)` — `requireAdminPermission("users:manage")`, gọi `createPreRegisteredOAuthClient`, trả `clientId` + `clientSecret` **1 lần duy nhất**, `revalidatePath("/admin/oauth")`.
  - `revokeOAuthClientAction(id)` & `revokeOAuthTokenAction(id)` — `requireAdminPermission("users:manage")`, gọi service + `revalidatePath("/admin/oauth")`.
- **Consent Screen (`/admin/oauth/authorize` đặt trong route group `(admin-auth)` để không hiện sidebar Admin rườm rà):**
  - `web/src/app/(admin-auth)/admin/oauth/authorize/page.tsx` (`force-dynamic`, `robots: { index: false, follow: false }`, đọc `searchParams` với `await`, kiểm phiên đăng nhập — nếu chưa có thì `redirect("/admin/login?next=...")` giữ nguyên query; kiểm `assertActiveD1AdminUser(actor.id)` — nếu đang đăng nhập bằng Dev Mock/Basic Auth thì hiển thị cảnh báo yêu cầu đăng nhập tài khoản D1 thực thay vì cho bấm duyệt).
  - `web/src/app/(admin-auth)/admin/oauth/authorize/AuthorizeConsentForm.tsx` (`"use client"`): hiển thị tên ứng dụng (`clientName`), origin callback (`redirectUri`), email người duyệt, cảnh báo khóa cứng quyền **`EDITOR` (chỉ tạo/sửa bản nháp, không được xuất bản/xóa dữ liệu)**, 2 nút **Cho phép kết nối** / **Từ chối**. Vì route group `(admin-auth)` không có `<Toaster/>`, bắt buộc hiển thị lỗi inline qua `<AdminErrorAlert/>` (`showErrorToast: false` như `LoginForm.tsx`) và dùng `window.location.assign(result.redirectTo)` thay vì `router.push` cho redirect sang domain ngoài. Nếu tham số sai (`redirect_uri` không khớp, thiếu `S256`...) → hiện cảnh báo lỗi tại chỗ, **tuyệt đối không chuyển hướng**.
- **Trang quản trị Admin (`/admin/oauth`, quyền `users:manage` / `ADMIN`-only):**
  - `web/src/app/(admin)/admin/oauth/page.tsx` (`force-dynamic`, `requireAdminPermission("users:manage")`).
  - `web/src/app/(admin)/admin/oauth/_components/McpOAuthAdminClient.tsx` (`"use client"`):
    - Danh sách OAuth Clients (phân biệt `DCR` / `Pre-registered`, hiển thị tối đa `100` mới nhất) và token đang hoạt động (tối đa `100` mới nhất).
    - Form tạo Pre-registered Confidential Client (nhập tên + danh sách `redirect_uris`, hiện hộp copy `client_id` & `client_secret` 1 lần duy nhất để dán vào hộp thoại Gemini/ChatGPT/Claude nếu muốn dùng chế độ điền sẵn).
    - Nút **Thu hồi Client** (cascade revoke) và **Thu hồi Token**.
  - `web/src/components/admin/AdminShell.tsx` *(MODIFIED — tuân thủ `test-admin-contracts.mjs:418`: không dùng class `indigo-` và không thêm `/admin/settings`)*: thêm 1 mục điều hướng `/admin/oauth` (`Kết nối MCP (OAuth)`, icon `KeyRound`, `permission: "users:manage"`).

#### 7. Env Example, Release Check & Bộ kiểm thử hợp đồng
- **`web/.env.example`**: bổ sung tài liệu 3 biến tùy chọn: `# MCP_OAUTH_ENABLED=true`, `# MCP_OAUTH_ALLOW_DCR=true`, `# MCP_OAUTH_ALLOWED_REDIRECT_HOSTS=`.
- **`web/scripts/verify-seo-release.mjs`**: giữ nguyên toàn bộ kiểm tra hiện có; bổ sung kiểm tra:
  - `next.config.ts` có `oauth-protected-resource` và `oauth-authorization-server`.
  - `prisma/schema.prisma` có `McpOAuthClient`, `McpOAuthCode`, `McpOAuthToken`.
  - `src/app/api/oauth/token/route.ts` có `Cache-Control` và `no-store`.
  - `src/app/(admin-auth)/admin/oauth/authorize/page.tsx` có `index: false`.
- **`web/scripts/test-mcp-oauth-contracts.ts`** *(NEW)* + nối `&& tsx --test scripts/test-mcp-oauth-contracts.ts` vào cuối `scripts.test` trong `web/package.json`. Phủ đủ **10 nhóm test case**:
  1. `sha256Hex`, `generateOpaqueToken`, `computePkceS256Challenge`, `verifyPkceS256` (đúng/sai/verifier ngắn < 43).
  2. `validateRedirectUri` (chấp nhận `https://...`, `http://localhost`, `http://127.0.0.1`; chặn `http://evil.com`, `#fragment`, wildcard `*`, host ngoài `allowedHosts`) & `isMatchingOAuthResource`.
  3. `buildProtectedResourceMetadata` (RFC 9728) & `buildAuthorizationServerMetadata` (RFC 8414: bắt buộc có `response_types_supported: ["code"]`, `S256`, `mcp:draft`, ẩn `registration_endpoint` khi `allowDcr: false`) & `buildWwwAuthenticateHeader` & `parseOAuthBasicAuthHeader` (bao gồm giải mã URL-encoded RFC 6749 §2.3.1).
  4. `buildOAuthActorFromToken` luôn khóa cứng `role: "EDITOR"` (kể cả khi user gốc là `ADMIN`), `redactAuditPayload` che đủ toàn bộ key OAuth (`clientSecret`, `accessTokenHash`, `refresh_token`, `codeVerifier`...), & kiểm tra Zod v4 schemas (`dcrRegisterRequestSchema` chấp nhận trường mở rộng và `client_name` tùy chọn; `oauthAuthorizeQuerySchema` mặc định `scope: "mcp:draft"`; `oauthTokenRequestSchema`; `oauthRevokeRequestSchema`).
  5. `next.config.ts` rewrite contract (3 rewrites `/.well-known/*` nằm trong `beforeFiles`) & xác nhận **không** tạo thư mục `src/app/.well-known/`.
  6. `proxy.ts` query preservation contract (giữ `${pathname}${request.nextUrl.search}` khi redirect sang `/admin/login`).
  7. Prisma schema + SQL migration `0015_mcp_oauth21.sql` apply sạch trên SQLite in-memory (không `DEFAULT []` thiếu nháy đơn, đủ 3 bảng `mcp_oauth_clients`, `mcp_oauth_codes`, `mcp_oauth_tokens`, cột hash, và khóa ngoại `client_id` hoạt động khi bật `PRAGMA foreign_keys = ON`).
  8. Static token-safety, DCR cap, D1 user guard & replay/rotation guard trên `src/server/mcp/oauth.service.ts`: xác nhận dùng `updateMany` nguyên tử cho `usedAt: null` và `rotatedAt: null`, cascade revoke khi replay/reuse, chấp nhận linh hoạt `client_secret_basic` / `client_secret_post` và chặn gửi đồng thời cả 2, kiểm `MAX_ACTIVE_DCR_CLIENTS`, `assertActiveD1AdminUser`, kiểm `resource`/`scope`, throttle `lastUsedAt`, không lưu plaintext secret/token.
  9. Static compatibility guard cho SPEC 2 & SPEC 4: `src/lib/mcp/oauth.ts` không chứa `"server-only"`, `@/app/`, `node:crypto`, `node:fs`; `src/server/mcp/oauth.service.ts` không chứa `node:crypto`, `node:fs`; `internal-auth.ts` và `api/mcp/internal/route.ts` vẫn không chứa `recordAudit`, `adminUser`, `adminSession`, `node:crypto`, `node:fs`; `server/mcp/rate-limit.ts` vẫn không chứa `recordAudit`, `getPrisma`, `node:fs`, `node:crypto` và `enforceMcpOAuthRateLimit` trả OAuth `temporarily_unavailable` thay vì JSON-RPC `-32029`.
  10. Dual-mode `internal-auth.ts` & `route.ts` contract: có `hscc_at_` branch, `verifyMcpOAuthAccessToken`, tách `503 MCP_OAUTH_UNAVAILABLE` khi lỗi D1 khỏi `401 invalid_token`, không gắn `WWW-Authenticate` chứa `resource_metadata` khi `MCP_OAUTH_ENABLED=false`, có nhánh `else` trả `401` khi chỉ bật OAuth mà token không phải `hscc_at_`, giữ đúng thứ tự `POST` → `DELETE` → `GET` cùng `enforceInternalMcpRateLimit` trước `authenticateInternalMcpRequest`, và vẫn giữ `verifyBearerTokenConstantTime` cho `MCP_INTERNAL_TOKEN`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không chạm Public MCP (`/api/mcp`), `web/src/lib/mcp/protocol.ts`, `web/src/app/robots.ts`, `web/src/lib/rbac.ts` (tái sử dụng `users:manage`), UI Public, hoặc bất kỳ file test cũ nào.
- Không thêm npm dependency mới, không tích hợp external IdP (Google/Auth0/Okta).
- Không triển khai Client ID Metadata Documents (CIMD) ở vòng này (ưu tiên DCR RFC 7591 + Pre-registered Confidential Client khớp hộp thoại Gemini).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** 100% dùng **Web Crypto (`crypto.subtle`, `crypto.getRandomValues`)**, cấm `node:crypto`/`node:fs`; `/.well-known/*` đi qua `beforeFiles` rewrites trong `next.config.ts`; `params`/`searchParams` Next.js 16 luôn `await`.
- [x] **D1 & Prisma 7:** Bổ sung 3 model vào `web/prisma/schema.prisma` + SQL migration `0015_mcp_oauth21.sql` (`DEFAULT '[]'` có nháy đơn), chạy `pnpm prisma:validate && pnpm prisma:generate`.
- [x] **Bảo mật & RBAC:** Mọi OAuth access token khóa cứng `role: "EDITOR"`, chỉ lưu SHA-256 hash trong D1, PKCE `S256` bắt buộc, `redirect_uri` exact-match, atomic code consumption & refresh rotation kèm cascade revoke khi replay/reuse, quản trị `/admin/oauth` khóa `users:manage` (`ADMIN`-only), ghi `audit_logs` đầy đủ.
- [ ] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** *(Chỉ thêm màn hình nội bộ trong `/admin/oauth*`, không sửa UI Public.)*
- [x] **SEO & Editorial Gate:** Gắn `robots: { index: false, follow: false }` cho `/admin/oauth/authorize` và `/admin/oauth`, gắn `X-Robots-Tag: noindex, nofollow` cho toàn bộ `/api/oauth/*`, giữ nguyên toàn bộ kiểm tra `verify-seo-release.mjs`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 làn (`Orchestrator`: Planner **Neon** + Executor **Helium**). Không chạy nhiều `pnpm build` song song trên cùng workspace.

### Lane 1 — `@internal-mcp-oauth21`
- **OWNS (chỉ được sửa/tạo đúng 25 file sau — 14 mới + 11 sửa):**
  - *Tạo mới (14 file):*
    - `web/prisma/migrations/0015_mcp_oauth21.sql` *(NEW)*
    - `web/src/lib/mcp/oauth.ts` *(NEW)*
    - `web/src/server/mcp/oauth.service.ts` *(NEW)*
    - `web/src/features/mcp-oauth/actions.ts` *(NEW)*
    - `web/src/app/api/oauth/metadata/protected-resource/route.ts` *(NEW)*
    - `web/src/app/api/oauth/metadata/authorization-server/route.ts` *(NEW)*
    - `web/src/app/api/oauth/register/route.ts` *(NEW)*
    - `web/src/app/api/oauth/token/route.ts` *(NEW)*
    - `web/src/app/api/oauth/revoke/route.ts` *(NEW)*
    - `web/src/app/(admin-auth)/admin/oauth/authorize/page.tsx` *(NEW)*
    - `web/src/app/(admin-auth)/admin/oauth/authorize/AuthorizeConsentForm.tsx` *(NEW)*
    - `web/src/app/(admin)/admin/oauth/page.tsx` *(NEW)*
    - `web/src/app/(admin)/admin/oauth/_components/McpOAuthAdminClient.tsx` *(NEW)*
    - `web/scripts/test-mcp-oauth-contracts.ts` *(NEW)*
  - *Chỉnh sửa (11 file):*
    - `web/prisma/schema.prisma`
    - `web/next.config.ts`
    - `web/src/proxy.ts`
    - `web/src/server/audit/audit-redaction.ts`
    - `web/src/server/mcp/rate-limit.ts`
    - `web/src/server/mcp/internal-auth.ts`
    - `web/src/app/api/mcp/internal/route.ts`
    - `web/src/components/admin/AdminShell.tsx`
    - `web/.env.example`
    - `web/scripts/verify-seo-release.mjs`
    - `web/package.json` *(chỉ nối thêm `&& tsx --test scripts/test-mcp-oauth-contracts.ts` vào cuối `scripts.test`)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài 25 file `OWNS` ở trên (bao gồm `web/src/app/api/mcp/route.ts`, `web/src/lib/mcp/protocol.ts`, `web/src/lib/mcp/public-*.ts`, `web/src/server/mcp/public-*.ts`, `web/src/app/robots.ts`, `web/src/lib/rbac.ts`, `web/pnpm-lock.yaml`, mọi UI Public và mọi file test cũ).
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Đủ 14 file mới và 11 file sửa đúng hợp đồng Mục 2.1.
  - Migration `0015_mcp_oauth21.sql` apply sạch trên SQLite; `test-d1-readiness.mjs`, `test-admin-contracts.mjs`, `test-internal-mcp-contracts.ts`, `test-public-mcp-contracts.ts`, `test-mcp-rate-limit.ts` và `test-mcp-oauth-contracts.ts` (đủ 10 nhóm) đều pass 100%.
  - Smoke test `vite preview` xác nhận discovery `/.well-known/*` và `401 WWW-Authenticate` trên `/api/mcp/internal`.
  - Báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers` thực tế từ `wc -l` / `git diff -U0`.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-27-internal-mcp-oauth21/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Đối chiếu `git status --short` xác minh không có file ngoài 25 file `OWNS` bị chạm thêm.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm prisma:validate && pnpm prisma:generate && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`**.
- [x] **Prisma schema & migration:** `cd web && pnpm prisma:validate && pnpm prisma:generate` pass; `test-d1-readiness.mjs` pass.
- [x] **Test mới cho tính năng này:** `cd web && tsx --test scripts/test-mcp-oauth-contracts.ts` (đã tích hợp vào `pnpm test`) pass đủ 10 nhóm test case ở Mục 2.1.7; toàn bộ test cũ SPEC 1–4 pass 100%.
- [x] **Smoke test `vite preview`:** *(lưu ý: `vite preview` kiểm chứng cấu trúc JSON/header discovery và 401; không dùng để chạy OAuth handshake thật trên `http://localhost` khi build production vì `siteConfig.url` bắt buộc HTTPS)*
  - `GET /.well-known/oauth-protected-resource/api/mcp/internal` → `200`, JSON RFC 9728 (`resource`, `authorization_servers`, `scopes_supported: ["mcp:draft"]`).
  - `GET /.well-known/oauth-authorization-server` → `200`, JSON RFC 8414 (`response_types_supported: ["code"]`, `code_challenge_methods_supported: ["S256"]`, `registration_endpoint`, `authorization_endpoint`, `token_endpoint`, `revocation_endpoint`).
  - `POST /api/mcp/internal` (không gửi `Authorization`) → `401`, có header `WWW-Authenticate` chứa `resource_metadata=.../.well-known/oauth-protected-resource/api/mcp/internal`.
  - `GET /api/mcp/internal` (không gửi `Authorization`) → `401`, có header `WWW-Authenticate`.
- [ ] **UI Public đổi (`pnpm layout:check`):** Không áp dụng.
- **Lưu ý trước và sau khi deploy lên Cloudflare Workers:**
  - Trước khi `pnpm build && pnpm run deploy`: đảm bảo `NEXT_PUBLIC_SITE_URL` khớp **chính xác** origin HTTPS sẽ nhập vào Gemini/ChatGPT/Claude (ví dụ `https://hosochungcu.com` hoặc `https://hosochungcu-web.<subdomain>.workers.dev`) để trường `resource` trong RFC 9728 và `WWW-Authenticate` không bị lệch domain.
  - Sau khi deploy: chạy `cd web && pnpm d1:migrate:remote` để tạo 3 bảng `mcp_oauth_*` trên `hosochungcu-db` trước khi kết nối Gemini/ChatGPT/Claude.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay `verifyPkceS256`, `validateRedirectUri` hay `verifyMcpOAuthAccessToken` bằng stub trả về `true` cứng.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi mới của SPEC này đều thuộc danh sách 25 file `OWNS` (hoặc `specs/2026-12-27-internal-mcp-oauth21/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-27-internal-mcp-oauth21/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (bao gồm prisma:validate, prisma:generate và smoke test vite preview cho /.well-known/* cùng 401 WWW-Authenticate) và ghi đầy đủ kết quả vào specs/2026-12-27-internal-mcp-oauth21/report.md.
```
