# SPEC: Workers Rate Limiting Binding cho MCP Endpoints (`/api/mcp/internal` & `/api/mcp` · Free Plan)

> **Trạng thái:** `READY` *(Điều kiện tiên quyết: chỉ chạy sau khi `specs/2026-12-27-public-remote-mcp-server/spec.md` — SPEC 3 — đã hoàn tất `DONE` và có đủ cả 2 route `/api/mcp/internal` và `/api/mcp`)*
> **Ngày tạo:** `2026-12-27`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ bổ sung cấu hình binding Workers và lớp chặn 429 cho 2 API route MCP)`
> **Ảnh hưởng Prisma/D1:** `Không (tuyệt đối không sửa schema/migration và không ghi D1)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (`cloudflare.config.ts` → Pure helper `lib/mcp/rate-limit.ts` → Server wrapper `server/mcp/rate-limit.ts` → gắn vào 2 route MCP → cập nhật release check & contract tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Gồm 8 file (3 mới + 5 sửa) có phụ thuộc tuần tự từ khai báo `bindings.rateLimit` trong `web/cloudflare.config.ts` (để `cf workers types` sinh kiểu `RateLimit`) → module thuần → wrapper server tái sử dụng `resolveClientIpFromHeaders` → nối vào cả 2 route MCP và kiểm chứng bằng `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check`.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Bổ sung **Lớp 2 — Cloudflare Workers Rate Limiting Binding** (0 đồng, hỗ trợ cửa sổ **60 giây**) cho 2 endpoint MCP khi vận hành trên gói **Cloudflare Free** (vốn chỉ có 1 WAF Rate Limiting rule cố định 10 giây ở Lớp 1):

- Tách riêng hoàn toàn hạn mức `60 requests / 60s / IP` giữa **`/api/mcp/internal`** (SPEC 2) và **`/api/mcp`** (SPEC 3).
- Tái sử dụng `resolveClientIpFromHeaders` tại `web/src/lib/request-ip.server.ts`, không dùng in-memory Map và **tuyệt đối không ghi D1** khi bị chặn `429`.
- Trả chuẩn HTTP `429 Too Many Requests` kèm payload **JSON-RPC 2.0** (`code: -32029`) và đầy đủ header bảo mật/CORS để AI client xử lý retry sạch sẽ.

#### 1. Khai báo 2 Rate Limit Binding — `web/cloudflare.config.ts`
Bổ sung đúng 2 binding vào `worker.env` (giữ nguyên `...cache.env`, `ASSETS`, `DB`, `MEDIA_BUCKET` và `observability`):
- `INTERNAL_MCP_LIMITER: bindings.rateLimit({ namespace: "1001", simple: { limit: 60, period: 60 } })`
- `PUBLIC_MCP_LIMITER: bindings.rateLimit({ namespace: "1002", simple: { limit: 60, period: 60 } })`

*(Đã xác minh `@cloudflare/config@1.0.0` hỗ trợ `bindings.rateLimit({ namespace: string, simple: { limit: number, period: 10 | 60 } })` và `cf workers types` tự sinh kiểu `RateLimit`.)*

#### 2. Module thuần (unit-testable, không `"server-only"`) — `web/src/lib/mcp/rate-limit.ts` *(NEW)*
- Export hằng cấu hình SSOT:
  - `MCP_RATE_LIMIT_SCOPES`:
    - `internal`: `{ bindingName: "INTERNAL_MCP_LIMITER", keyPrefix: "mcp-internal", limit: 60, periodSeconds: 60 }`
    - `public`: `{ bindingName: "PUBLIC_MCP_LIMITER", keyPrefix: "mcp-public", limit: 60, periodSeconds: 60 }`
  - `MCP_RATE_LIMITED_RPC_CODE = -32029`.
- Export `normalizeClientIpForRateLimit(rawIp: string | null | undefined): string`:
  - Nếu rỗng/null → trả `"local"`.
  - Nếu là chuỗi `x-forwarded-for` nhiều IP (`"203.0.113.10, 10.0.0.1"`) → chỉ lấy phần tử đầu tiên trước dấu `,`, `.trim()`, chỉ giữ ký tự an toàn `[a-zA-Z0-9.:_-]` (cắt tối đa 64 ký tự); nếu sau khi lọc vẫn rỗng → trả `"unknown"`.
- Export `buildMcpRateLimitKey(scope: "internal" | "public", rawIp: string | null | undefined): string`:
  - Trả `${MCP_RATE_LIMIT_SCOPES[scope].keyPrefix}:${normalizeClientIpForRateLimit(rawIp)}` (tách hoàn toàn namespace key giữa Internal và Public).
- Export `buildMcpRateLimitedBody(scope: "internal" | "public")` trả JSON-RPC 2.0 chuẩn:
  ```ts
  {
    jsonrpc: "2.0",
    id: null,
    error: {
      code: -32029,
      message: `Quá giới hạn tần suất gọi MCP (${limit} lượt/${periodSeconds} giây). Vui lòng thử lại sau.`,
      data: {
        code: "MCP_RATE_LIMITED",
        scope,
        retryAfterSeconds: periodSeconds,
      },
    },
  }
  ```
- Export interface gọn `McpRateLimiterLike = { limit(options: { key: string; delta?: number }): Promise<{ success: boolean }> }` và hàm thuần `evaluateMcpRateLimiter(input: { limiter?: McpRateLimiterLike | null; scope: "internal" | "public"; rawIp?: string | null; delta?: number }): Promise<{ allowed: true; bypassed?: boolean } | { allowed: false; key: string; retryAfterSeconds: number; body: ReturnType<typeof buildMcpRateLimitedBody> }>`:
  - Nếu `limiter` chưa có (`null`/`undefined`) → fail-open `{ allowed: true, bypassed: true }`.
  - Gọi `await limiter.limit({ key, ...(delta !== undefined ? { delta } : {}) })` trong `try/catch`:
    - Nếu `outcome.success === false` → trả `{ allowed: false, key, retryAfterSeconds, body }`.
    - Nếu `limiter.limit` ném lỗi runtime bất ngờ → ghi `console.warn` có cấu trúc (không ghi D1, không lộ secret) và fail-open `{ allowed: true, bypassed: true }` để sự cố nền tảng không đánh sập toàn bộ MCP endpoint.

#### 3. Wrapper Server (`import "server-only"`) — `web/src/server/mcp/rate-limit.ts` *(NEW)*
- Import `env as workerEnv` từ `"cloudflare:workers"`, `resolveClientIpFromHeaders` từ `"@/lib/request-ip.server"`, `PUBLIC_MCP_CORS_HEADERS` từ `"@/lib/mcp/public-guards"`, và các helper thuần từ `"@/lib/mcp/rate-limit"`.
- Helper đọc limiter theo tên binding từ `workerEnv` (kiểm tra runtime `typeof candidate?.limit === "function"`, không ép `as any`).
- Export `enforceInternalMcpRateLimit(request: Request): Promise<Response | null>`:
  - Lấy IP bằng `resolveClientIpFromHeaders(request.headers)`.
  - Chạy `evaluateMcpRateLimiter({ limiter: internalLimiter, scope: "internal", rawIp })`.
  - Nếu bị chặn → ghi `console.warn` có cấu trúc (không log IP thô dài quá mức hay token, **không ghi D1**) và trả `Response` HTTP `429` kèm headers: `Content-Type: application/json; charset=utf-8`, `Retry-After: 60`, `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.
- Export `enforcePublicMcpRateLimit(request: Request): Promise<Response | null>`:
  - Lấy IP bằng `resolveClientIpFromHeaders(request.headers)`.
  - Chạy `evaluateMcpRateLimiter({ limiter: publicLimiter, scope: "public", rawIp })`.
  - Nếu bị chặn → ghi `console.warn` có cấu trúc (**không ghi D1**) và trả `Response` HTTP `429` kèm đầy đủ `...PUBLIC_MCP_CORS_HEADERS` (để Web/Remote MCP client đọc được JSON-RPC `429` thay vì bị lỗi CORS), `Content-Type: application/json; charset=utf-8`, `Retry-After: 60`, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.

#### 4. Tích hợp vào 2 Route Handler MCP
- **`web/src/app/api/mcp/internal/route.ts`**:
  - Gọi `const rateLimited = await enforceInternalMcpRateLimit(request); if (rateLimited) return rateLimited;` ở **đầu `POST` và `DELETE`** (trước cả `authenticateInternalMcpRequest` và `readBoundedJsonBody` để cản brute-force `MCP_INTERNAL_TOKEN` trước khi chạy SHA-256 hay đọc body).
  - Giữ nguyên `GET` (`405`).
- **`web/src/app/api/mcp/route.ts`**:
  - Trong `POST` và `DELETE`: kiểm tra kill-switch `PUBLIC_MCP_ENABLED` trước (`503` nếu tắt), sau đó gọi ngay `const rateLimited = await enforcePublicMcpRateLimit(request); if (rateLimited) return rateLimited;` **trước khi đọc/parse body JSON**.
  - Tuyệt đối **KHÔNG** rate-limit `OPTIONS` (tránh làm gãy CORS preflight) và giữ nguyên `GET` (`405`).

#### 5. Release Check & Bộ kiểm thử hợp đồng — `web/scripts/verify-seo-release.mjs`, `web/scripts/test-mcp-rate-limit.ts` *(NEW)* & `web/package.json`
- **`web/scripts/verify-seo-release.mjs`**: giữ nguyên toàn bộ kiểm tra hiện có; bổ sung kiểm tra `cloudflare.config.ts` có `INTERNAL_MCP_LIMITER`, `PUBLIC_MCP_LIMITER`, `bindings.rateLimit`.
- **`web/scripts/test-mcp-rate-limit.ts`** *(NEW)* + nối `&& tsx --test scripts/test-mcp-rate-limit.ts` vào cuối `scripts.test` trong `web/package.json`. Phủ đủ **6 nhóm test case**:
  1. `normalizeClientIpForRateLimit` & `buildMcpRateLimitKey`: IPv4, IPv6, chuỗi `x-forwarded-for` nhiều IP (`"203.0.113.10, 10.0.0.1"` → lấy đúng `"203.0.113.10"`), input rỗng/undefined → `"local"`, ký tự lạ bị làm sạch, và 2 scope `internal` / `public` sinh key tách biệt.
  2. `evaluateMcpRateLimiter` cho phép khi `limit()` trả `{ success: true }` và chặn với JSON-RPC `-32029`, `code: "MCP_RATE_LIMITED"`, `retryAfterSeconds: 60` khi trả `{ success: false }`.
  3. Graceful degradation: trả `allowed: true, bypassed: true` khi không có binding (`undefined`/`null`) hoặc khi `limiter.limit()` ném lỗi bất ngờ.
  4. Static contract `web/cloudflare.config.ts`: khai báo đủ `INTERNAL_MCP_LIMITER` (`namespace: "1001"`) và `PUBLIC_MCP_LIMITER` (`namespace: "1002"`), dùng `bindings.rateLimit`, `limit: 60`, `period: 60`, và vẫn giữ `bindings.d1`, `bindings.r2`, `observability`.
  5. Static wiring contract: `web/src/server/mcp/rate-limit.ts` dùng `resolveClientIpFromHeaders` từ `@/lib/request-ip.server` và `PUBLIC_MCP_CORS_HEADERS`; `internal/route.ts` gọi `enforceInternalMcpRateLimit` trước `authenticateInternalMcpRequest`; `api/mcp/route.ts` gọi `enforcePublicMcpRateLimit` trong `POST`/`DELETE` và không gọi trong `OPTIONS`.
  6. Static zero-D1 / `workerd` / layer-boundary guard: cả `lib/mcp/rate-limit.ts` và `server/mcp/rate-limit.ts` không chứa `recordAudit`, `getPrisma`, `node:fs`, `node:crypto`; `lib/mcp/rate-limit.ts` không chứa `"server-only"` hay `@/app/`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không cấu hình Cloudflare Dashboard WAF Rules bằng code (WAF Lớp 1 + tắt `*.workers.dev` cấu hình trực tiếp trên Cloudflare Dashboard).
- Không sửa `web/src/lib/request-ip.server.ts`, `web/src/lib/mcp/protocol.ts`, `web/src/app/robots.ts`, `web/src/proxy.ts`, Prisma schema, UI Public/Admin hay bất kỳ file test cũ nào.
- Không thêm npm dependency mới.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Chỉ dùng `bindings.rateLimit` chuẩn của `cf/config` và `cloudflare:workers`; không dùng `node:fs`, `node:crypto`, không lưu bộ đếm in-memory.
- [x] **D1 & Prisma 7:** Không sửa `web/prisma/schema.prisma`, không gọi `getPrisma()` hay `recordAudit()` trên nhánh `429` (tránh flood D1).
- [x] **Bảo mật & RBAC:** Giữ nguyên toàn bộ chốt bảo mật của SPEC 2 (`MCP_INTERNAL_TOKEN`, `EDITOR`, draft-only) và SPEC 3 (`PUBLIC_MCP_ENABLED`, read-only, zero-PII, CORS `*` không credentials); `429` luôn kèm `X-Robots-Tag: noindex, nofollow` và `Retry-After: 60`.
- [ ] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** *(Không thay đổi JSX/CSS hiển thị.)*
- [x] **SEO & Editorial Gate:** Không làm gãy `verify-seo-release.mjs`, `test-admin-contracts.mjs`, `test-internal-mcp-contracts.ts` hay `test-public-mcp-contracts.ts`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 làn (`Orchestrator`: Planner **Neon** + Executor **Helium**). Chỉ chạy sau khi SPEC 3 (`specs/2026-12-27-public-remote-mcp-server/spec.md`) đã `DONE`.

### Lane 1 — `@mcp-workers-rate-limiting`
- **OWNS (chỉ được sửa/tạo đúng 8 file sau — 3 mới + 5 sửa):**
  - *Tạo mới (3 file):*
    - `web/src/lib/mcp/rate-limit.ts` *(NEW)*
    - `web/src/server/mcp/rate-limit.ts` *(NEW)*
    - `web/scripts/test-mcp-rate-limit.ts` *(NEW)*
  - *Chỉnh sửa (5 file):*
    - `web/cloudflare.config.ts`
    - `web/src/app/api/mcp/internal/route.ts`
    - `web/src/app/api/mcp/route.ts`
    - `web/scripts/verify-seo-release.mjs`
    - `web/package.json` *(chỉ nối thêm `&& tsx --test scripts/test-mcp-rate-limit.ts` vào cuối `scripts.test`)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài 8 file `OWNS` ở trên (bao gồm `web/src/lib/request-ip.server.ts`, `web/src/lib/mcp/protocol.ts`, `web/src/app/robots.ts`, `web/src/proxy.ts`, `web/prisma/*`, `web/pnpm-lock.yaml`, mọi UI component và toàn bộ file test cũ).
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Đủ 3 file mới và 5 file sửa khớp đúng Mục 2.1; `cf workers types` sinh sạch kiểu `INTERNAL_MCP_LIMITER` & `PUBLIC_MCP_LIMITER` với 0 lỗi `tsc --noEmit`.
  - Pass đủ 6 nhóm test trong `web/scripts/test-mcp-rate-limit.ts` cùng toàn bộ lệnh nghiệm thu ở Mục 5 (bao gồm toàn bộ test cũ của SPEC 1, SPEC 2, SPEC 3).
  - Báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers` thực tế từ `wc -l` / `git diff -U0`.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-27-mcp-workers-rate-limiting/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo `git status --short` xác minh không có file ngoài 8 file `OWNS` bị chạm.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`**.
- [x] **Kiểm tra type sinh ra từ `cf workers types`:** Xác nhận `pnpm typecheck` cập nhật `.cloudflare/types/index.d.ts` và không phát sinh lỗi kiểu cho `INTERNAL_MCP_LIMITER` / `PUBLIC_MCP_LIMITER`.
- [x] **Test mới cho tính năng này:** `cd web && tsx --test scripts/test-mcp-rate-limit.ts` (đã tích hợp vào `pnpm test`) pass đủ 6 nhóm test case ở Mục 2.1.5; đồng thời `test-admin-contracts.mjs`, `test-internal-mcp-contracts.ts` và `test-public-mcp-contracts.ts` đều pass 100%.
- [ ] **Prisma schema đổi:** Không áp dụng.
- [ ] **UI Public đổi (`pnpm layout:check`):** Không áp dụng.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi mới của SPEC này đều thuộc danh sách 8 file `OWNS` (hoặc `specs/2026-12-27-mcp-workers-rate-limiting/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

*(Chỉ chạy sau khi SPEC 3 đã hoàn tất `DONE` và có sẵn `web/src/app/api/mcp/route.ts`.)*

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-27-mcp-workers-rate-limiting/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/2026-12-27-mcp-workers-rate-limiting/report.md.
```
