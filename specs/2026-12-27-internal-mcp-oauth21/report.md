# EXECUTION REPORT: OAuth 2.1 + PKCE (`S256`) cho Internal Admin MCP Server (`/api/mcp/internal`)

> **SPEC nguồn:** `specs/2026-12-27-internal-mcp-oauth21/spec.md` *(đã vá 1 P1 + 3 P2 từ kiểm tra chéo trước khi chạy)*
> **Ngày hoàn tất:** `2026-12-27 16:43`
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon planner + Helium executor)`
> - Verifier (`@verifier`): `N/A (chờ Gemini Web audit độc lập trên git diff)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Số dòng lấy trực tiếp từ `wc -l` cho 14 file mới và `git diff -U0` cho 11 file sửa)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/prisma/migrations/0015_mcp_oauth21.sql` | `@internal-mcp-oauth21` | `L1-L87` *(NEW)* | Tạo 3 bảng `mcp_oauth_clients`, `mcp_oauth_codes`, `mcp_oauth_tokens` (`IF NOT EXISTS`, `UNIQUE` inline trên `client_id`, `DEFAULT '[]'`, chỉ lưu SHA-256 hash) | `Có` |
| `web/src/lib/mcp/oauth.ts` | `@internal-mcp-oauth21` | `L1-L503` *(NEW)* | Helper thuần Web Crypto (`sha256Hex`, `generateOpaqueToken`, `computePkceS256Challenge`, `verifyPkceS256`, `parseOAuthBasicAuthHeader`, `validateRedirectUri`, `normalizeOAuthResource`, metadata RFC 9728/8414, `buildWwwAuthenticateHeader`, `buildOAuthActorFromToken` khóa `EDITOR`, Zod v4 schemas với `client_id` optional) | `Có` |
| `web/src/server/mcp/oauth.service.ts` | `@internal-mcp-oauth21` | `L1-L1043` *(NEW)* | Service OAuth 2.1 (DCR public/confidential + trần `50`, pre-registered client, `assertActiveD1AdminUser`, `validateAuthorizationRequest`, `issueAuthorizationCode`, atomic `updateMany` replay/rotation + cascade revoke, RFC 7009 revoke, `verifyMcpOAuthAccessToken` + throttle `lastUsedAt` 5p, whitelist audit) | `Có` |
| `web/src/features/mcp-oauth/actions.ts` | `@internal-mcp-oauth21` | `L1-L187` *(NEW)* | 5 Server Actions: `approveOAuthAuthorizeAction`, `denyOAuthAuthorizeAction`, `createOAuthClientAction`, `revokeOAuthClientAction`, `revokeOAuthTokenAction` | `Có` |
| `web/src/app/api/oauth/metadata/protected-resource/route.ts` | `@internal-mcp-oauth21` | `L1-L50` *(NEW)* | RFC 9728 Protected Resource Metadata (`GET`, `OPTIONS`, CORS `*`, `noindex`, `no-store`, kill-switch `503`) | `Có` |
| `web/src/app/api/oauth/metadata/authorization-server/route.ts` | `@internal-mcp-oauth21` | `L1-L57` *(NEW)* | RFC 8414 Authorization Server Metadata (`GET`, `OPTIONS`, ẩn `registration_endpoint` khi `allowDcr: false`) | `Có` |
| `web/src/app/api/oauth/register/route.ts` | `@internal-mcp-oauth21` | `L1-L97` *(NEW)* | RFC 7591 DCR (`POST`, `OPTIONS`, bucket `oauth-register` `delta: 10`, body `<= 16 KB`, `201`) | `Có` |
| `web/src/app/api/oauth/token/route.ts` | `@internal-mcp-oauth21` | `L1-L139` *(NEW)* | Token Exchange & Refresh Rotation (`POST`, `OPTIONS`, bucket `oauth-token`, hỗ trợ form/JSON & Basic/Post, `no-store`, `Pragma: no-cache`) | `Có` |
| `web/src/app/api/oauth/revoke/route.ts` | `@internal-mcp-oauth21` | `L1-L116` *(NEW)* | RFC 7009 Revocation (`POST`, `OPTIONS`, bucket `oauth-revoke`, idempotent `200`) | `Có` |
| `web/src/app/(admin-auth)/admin/oauth/authorize/page.tsx` | `@internal-mcp-oauth21` | `L1-L142` *(NEW)* | Consent page (`force-dynamic`, `robots: { index: false }`, kiểm phiên + `assertActiveD1AdminUser`, không redirect khi tham số sai) | `Có` |
| `web/src/app/(admin-auth)/admin/oauth/authorize/AuthorizeConsentForm.tsx` | `@internal-mcp-oauth21` | `L1-L167` *(NEW)* | Form duyệt/từ chối hiển thị rõ khóa `EDITOR`, `<AdminErrorAlert/>` inline, `window.location.assign(result.redirectTo)` | `Có` |
| `web/src/app/(admin)/admin/oauth/page.tsx` | `@internal-mcp-oauth21` | `L1-L65` *(NEW)* | Trang quản trị `/admin/oauth` (`requireAdminPermission("users:manage")`, `robots: { index: false }`) | `Có` |
| `web/src/app/(admin)/admin/oauth/_components/McpOAuthAdminClient.tsx` | `@internal-mcp-oauth21` | `L1-L354` *(NEW)* | UI danh sách client/token, tạo pre-registered client (copy `client_secret` 1 lần), thu hồi 1 bấm | `Có` |
| `web/scripts/test-mcp-oauth-contracts.ts` | `@internal-mcp-oauth21` | `L1-L403` *(NEW)* | Bộ 10 nhóm test case theo SPEC Mục 2.1.7 (gồm SQLite in-memory `PRAGMA foreign_keys = ON`) | `Có` |
| `web/prisma/schema.prisma` | `@internal-mcp-oauth21` | `L296-L370` | Thêm quan hệ ngược trên `AdminUser` + 3 model `McpOAuthClient`, `McpOAuthCode`, `McpOAuthToken` | `Có` |
| `web/next.config.ts` | `@internal-mcp-oauth21` | `L89-L100` *(+12)* | Thêm 3 `beforeFiles` rewrites `/.well-known/oauth-*` | `Có` |
| `web/src/proxy.ts` | `@internal-mcp-oauth21` | `L114` *(+1/-1)* | Giữ `${pathname}${request.nextUrl.search}` khi redirect về `/admin/login` | `Có` |
| `web/src/server/audit/audit-redaction.ts` | `@internal-mcp-oauth21` | `L2` *(+1/-1)* | Mở rộng `SENSITIVE_KEY_PATTERN` che các key bí mật/hash OAuth | `Có` |
| `web/src/server/mcp/rate-limit.ts` | `@internal-mcp-oauth21` | `L5`, `L10`, `L107-L154` *(+50)* | Thêm `enforceMcpOAuthRateLimit` cô lập bucket `oauth-{register,token,revoke}:{cleanIp}`, trả `429 temporarily_unavailable` | `Có` |
| `web/src/server/mcp/internal-auth.ts` | `@internal-mcp-oauth21` | `L12-L187` | Dual-mode xác thực `hscc_at_*` (OAuth 2.1) + static `MCP_INTERNAL_TOKEN`, tách `503 MCP_OAUTH_UNAVAILABLE` và `401 WWW-Authenticate` | `Có` |
| `web/src/app/api/mcp/internal/route.ts` | `@internal-mcp-oauth21` | `L49-L51`, `L97-L99`, `L108-L130` | Gắn `WWW-Authenticate` trên `401` cho `POST`/`DELETE`/`GET`; `GET` đã auth vẫn trả `405` | `Có` |
| `web/src/components/admin/AdminShell.tsx` | `@internal-mcp-oauth21` | `L12`, `L50` *(+2)* | Thêm link `/admin/oauth` (`KeyRound`, `permission: "users:manage"`, không dùng `indigo-`) | `Có` |
| `web/.env.example` | `@internal-mcp-oauth21` | `L70-L76` *(+7)* | Tài liệu `# MCP_OAUTH_ENABLED`, `# MCP_OAUTH_ALLOW_DCR`, `# MCP_OAUTH_ALLOWED_REDIRECT_HOSTS` | `Có` |
| `web/scripts/verify-seo-release.mjs` | `@internal-mcp-oauth21` | `L150-L165` *(+16)* | Bổ sung 4 check cho `next.config.ts`, `prisma/schema.prisma`, `/api/oauth/token/route.ts`, `/admin/oauth/authorize/page.tsx` | `Có` |
| `web/package.json` | `@internal-mcp-oauth21` | `L14` *(+1/-1)* | Nối `&& tsx --test scripts/test-mcp-oauth-contracts.ts` vào cuối `scripts.test` | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(ngoài việc vá 4 điểm review nhỏ trong chính `specs/2026-12-27-internal-mcp-oauth21/spec.md` theo yêu cầu người dùng).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — exit code `0` toàn chuỗi)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm prisma:validate` | `PASS` | `The schema at prisma/schema.prisma is valid` |
| `pnpm prisma:generate` | `PASS` | `Generated Prisma Client (7.10.1) to ./src/generated/prisma in 127ms` |
| `pnpm typecheck` | `PASS` | Exit code `0`, `cf workers types` + `tsc --noEmit` — `0 errors` *(lần đầu báo thiếu type `node:sqlite` trong test file do `@types/node@20`, đã sửa qua `createRequire` với interface cục bộ; 24 file ứng dụng sạch 0 lỗi ngay lần đầu)* |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` không có error/warning |
| `pnpm test` | `PASS` | Exit code `0`, `16` suites, `202/202` passed, `0` fail, `0` skipped, `0` todo *(per-suite: `[24, 61, 16, 9, 5, 6, 8, 5, 7, 5, 9, 6, 14, 11, 6, 10]`; riêng `test-mcp-oauth-contracts.ts`: `10/10` pass, `1531.11ms`)* |
| `pnpm build` | `PASS` | Exit code `0`, `vite build` `Build complete.` (`2.82s` / `2.65s` / `3.45s` / `1.76s`); đủ route `ƒ /admin/oauth`, `ƒ /admin/oauth/authorize`, `λ /api/oauth/metadata/{protected-resource,authorization-server}`, `λ /api/oauth/{register,token,revoke}`, `λ /api/mcp/internal`, `λ /api/mcp` |
| `pnpm seo:release-check` | `PASS` | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `N/A` | Không thay đổi UI Public |

### Smoke test thực tế trên `vite preview` (`http://127.0.0.1:3098`)

| Kiểm tra | Kết quả thực tế |
| :--- | :--- |
| `GET /.well-known/oauth-protected-resource/api/mcp/internal` | `200`, `ACAO=*`, `X-Robots-Tag: noindex, nofollow`, JSON RFC 9728 khớp `https://hosochungcu-web.mcp-account.workers.dev/api/mcp/internal`, `scopes_supported: ["mcp:draft"]` |
| `GET /.well-known/oauth-protected-resource` | `200`, JSON RFC 9728 hợp lệ |
| `GET /.well-known/oauth-authorization-server` | `200`, `ACAO=*`, `X-Robots-Tag: noindex, nofollow`, JSON RFC 8414 (`response_types_supported: ["code"]`, `code_challenge_methods_supported: ["S256"]`, `registration_endpoint`, `authorization_endpoint`, `token_endpoint`, `revocation_endpoint`) |
| `POST /api/mcp/internal` (không gửi `Authorization`) | `401`, `WWW-Authenticate: Bearer realm="hosochungcu-internal-mcp", resource_metadata="https://hosochungcu-web.mcp-account.workers.dev/.well-known/oauth-protected-resource/api/mcp/internal", scope="mcp:draft"` |
| `GET /api/mcp/internal` (không gửi `Authorization`) | `401`, cùng `WWW-Authenticate` header |
| `OPTIONS /api/oauth/register` · `OPTIONS /api/oauth/token` | `204`, `ACAO=*` |
| Dọn dẹp tiến trình | `PORT_3098_CLEAR` |

---

## 3. Kiểm tra UI `/browser`

- **Trạng thái:** `N/A` (không sửa UI Public; `/admin/oauth` và `/admin/oauth/authorize` là trang nội bộ sau đăng nhập, không có lỗi build/lint/typecheck).

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (toàn bộ 15 file test cũ pass 100%, không bị chạm).
- [x] Không thêm `.skip` / `.todo` / tắt check (quét suppression trả `ZERO_SUPPRESSIONS`).
- [x] Không mock giả logic nghiệp vụ lõi (`verifyPkceS256`, `validateRedirectUri`, `parseOAuthBasicAuthHeader`, `redactAuditPayload`, migration SQLite đều kiểm thử thật).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`ZERO_SUPPRESSIONS`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git status --short`, `wc -l` và `git diff -U0`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **4 điểm đã vá trước khi thực thi (`spec.md`):**
  1. `client_id` trong `oauthTokenRequestSchema` và `oauthRevokeRequestSchema` đặt `.optional()` để tương thích RFC 6749 §2.3.1 `client_secret_basic`.
  2. `enforceMcpOAuthRateLimit` cô lập bucket `oauth-{register,token,revoke}:{cleanIp}` khỏi `/api/mcp/internal`.
  3. `registerDynamicOAuthClient` cấp `client_secret` (`client_secret_expires_at: 0`) nếu client DCR yêu cầu tường minh `"client_secret_post"` / `"client_secret_basic"`.
  4. Chuẩn hóa canonical `resource` khi lưu D1 & sửa typo `pnpm deploy` → `pnpm run deploy`.
- **Sai lệch thực thi so với SPEC:** `Không có`.
- **Việc cần làm khi deploy lên Cloudflare Workers:**
  1. Chạy `cd web && pnpm run deploy` (đảm bảo `NEXT_PUBLIC_SITE_URL` khớp đúng origin HTTPS nhập vào Gemini/ChatGPT/Claude).
  2. Chạy `cd web && pnpm d1:migrate:remote` để áp dụng migration `0015_mcp_oauth21.sql` lên D1 remote `hosochungcu-db`.
