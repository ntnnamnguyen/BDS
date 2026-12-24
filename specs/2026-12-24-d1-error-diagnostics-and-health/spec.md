# SPEC: Chặng 2 — Chẩn đoán lỗi D1, Log Server Actions & Schema Health Check

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-24`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không`
> **Quan hệ chuỗi SPEC:** Chặng 2 / 2 của đợt chuẩn bị hạ tầng trước giai đoạn nhập liệu chính thức *(chạy sau khi `specs/2026-12-24-d1-migrations-readiness/spec.md` đã `VERIFIED`/`DONE`)*.

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Core Errors → Services/Actions/Health → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Toàn bộ 7 domain services, 8 file actions/upload và `/api/health` đều import trực tiếp các helper mới từ 2 file lõi `web/src/lib/api/errors.ts` và `web/src/server/db/prisma-errors.ts`, sau đó mới chạy bộ test `test-error-diagnostics.ts` và nối vào `web/package.json`. Đây là chuỗi phụ thuộc tuần tự điển hình (nhánh 5) — không dùng `/swarm` để tránh lỗi import chéo giữa các worker và tránh sửa trùng `errors.ts` / `package.json`.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)
- **Vấn đề thực tế đã xác minh trên repo:**
  1. Khi D1 thiếu bảng/cột (`Error: D1_ERROR: no such table: main.projects: SQLITE_ERROR` hoặc Prisma `P2021`/`P2022`), `getApiErrorMessage()` trong `web/src/lib/api/errors.ts` không nhận diện lỗi thiếu schema mà trả về câu fallback đánh lạc hướng — điển hình là `createProjectAction` trả `"Không thể tạo dự án. Tên hoặc slug có thể đã tồn tại."`.
  2. Toàn bộ Server Actions quản trị (`projects`, `pois`, `sales-policy`, `quotes`, `auth`, `leads`, `media`) và `POST /api/admin/media/upload` không ghi `console.error` trong nhánh `catch` khi gặp lỗi bất ngờ (`!isApiError(error)`), khiến mọi sự cố D1/R2/Zod trong lúc nhập liệu bị nuốt im lặng.
  3. Logic bắt trùng khóa (`P2002`) đang bị nhân bản cục bộ ở `sales-policy.service.ts` và `quotes.service.ts`, đồng thời chưa dự phòng chuỗi raw `UNIQUE constraint failed` / `PRIMARY KEY constraint failed` từ D1 driver.
  4. `GET /api/health` hiện chỉ chạy `SELECT 1`, nên vẫn trả `200 OK` ngay cả khi D1 hoàn toàn rỗng (`0` bảng).
- **Mục tiêu đạt được:**
  1. Tập trung hóa nhận diện lỗi thiếu schema D1 (`P2021`, `P2022`, `no such table:`, `no such column:`, `has no column named`) và log lỗi có cấu trúc không chứa PII vào `web/src/lib/api/errors.ts`.
  2. Chuẩn hóa helper lỗi DB dùng chung trong `web/src/server/db/prisma-errors.ts` và áp dụng đồng nhất cho cả 7 domain services.
  3. Đảm bảo mọi Server Action & upload endpoint đều log lỗi bất ngờ (bỏ qua `ApiError` dự kiến để không gây nhiễu) và `createProjectAction` không còn câu fallback sai lệch về trùng tên/slug.
  4. Nâng cấp `GET /api/health` kiểm tra thực tế 10 bảng lõi trong `sqlite_master` và trả `503` + `schemaReady: false` + `missingTables` nếu DB chưa migrate.
  5. Khóa hồi quy bằng bộ test `web/scripts/test-error-diagnostics.ts` gắn trực tiếp vào `pnpm test`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **Không sửa `web/prisma/**`**, **`web/scripts/init-local-d1.mjs`**, **`web/README.md`** (đã thuộc Chặng 1).
- **Không sửa UI Public** (`web/src/app/(public)/**`, `web/src/components/**`, CSS/layout).
- **Không thay đổi luồng nghiệp vụ, RBAC, Turnstile, hoặc cơ chế compensating rollback `$transaction`** trong `projects.service.ts` / `sales-policy.service.ts`.
- **Không sửa `web/.env.local`** và **không thêm/nâng cấp package** trong `web/package.json` / `web/pnpm-lock.yaml`.
- **Không cần sửa `web/src/features/insights/actions.ts` và `web/src/features/users/actions.ts`** vì 2 file này đã bọc toàn bộ qua `runActionResult` — sẽ tự động thừa hưởng logging từ `errors.ts`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/**`; `web/src/lib/api/errors.ts` phải là module thuần (KHÔNG import `server-only` hay bất kỳ file nào từ `src/server/*`, giữ đúng chiều phụ thuộc `server -> lib` và tránh vỡ client/test imports).
- [x] **D1 & Prisma 7:** Mọi truy vấn ở `/api/health` dùng `getPrisma()` tại `web/src/server/db/prisma.ts`; xử lý lỗi tương thích `@prisma/adapter-d1` cả khi Prisma gắn `code` (`P2002`, `P2021`, `P2022`) lẫn khi ném raw `D1_ERROR`.
- [x] **Bảo mật & RBAC:** Giữ nguyên toàn bộ kiểm tra `requireAdminPermission(...)` và `audit_logs`; hàm `logUnexpectedActionError` chỉ in `context`, `name`, `code`, `message`, `stack` — **tuyệt đối không log `formData`, mật khẩu, session token, số điện thoại hay email khách hàng**.
- [ ] **UI Editorial v4 & Layout v5:** Không áp dụng (không đụng UI Public).
- [x] **SEO & Editorial Gate:** Không ảnh hưởng `isProjectComplete`, `isPostIndexable`, JSON-LD, hay `pnpm seo:release-check`.

---

## 4. Quyền sở hữu file & Kế hoạch tuần tự 3 pha (Ownership Contract)

### Single Execution Track — `Orchestrator (Neon + Helium)`
- **OWNS (chỉ được sửa/tạo các file sau — tổng 20 file):**
  - *Pha A — Core Errors (2 file):*
    1. `web/src/lib/api/errors.ts`
    2. `web/src/server/db/prisma-errors.ts`
  - *Pha B1 — 7 Domain Services:*
    3. `web/src/server/projects/projects.service.ts`
    4. `web/src/server/projects/sales-policy.service.ts`
    5. `web/src/server/quotes/quotes.service.ts`
    6. `web/src/server/pois/pois.service.ts`
    7. `web/src/server/articles/articles.service.ts`
    8. `web/src/server/auth/users.service.ts`
    9. `web/src/server/leads/leads.service.ts`
  - *Pha B2 — 8 Action / Upload Handlers & Health Check (9 file):*
    10. `web/src/features/projects/actions.ts`
    11. `web/src/features/pois/actions.ts`
    12. `web/src/features/projects/sales-policy.actions.ts`
    13. `web/src/features/quotes/actions.ts`
    14. `web/src/features/auth/actions.ts`
    15. `web/src/features/leads/actions.ts`
    16. `web/src/features/media/actions.ts`
    17. `web/src/app/api/admin/media/upload/route.ts`
    18. `web/src/app/api/health/route.ts`
  - *Pha C — Tests & Wiring (2 file):*
    19. `web/scripts/test-error-diagnostics.ts` *(tạo mới)*
    20. `web/package.json` *(chỉ nối `&& tsx --test scripts/test-error-diagnostics.ts` vào script `"test"`)*
- **MUST NOT TOUCH:**
  - `web/prisma/**`, `web/scripts/init-local-d1.mjs`, `web/README.md`, `web/pnpm-lock.yaml`, `web/.env.local`
  - Toàn bộ UI Public (`web/src/app/(public)/**`, `web/src/components/**`)
  - Toàn bộ file test hiện có trong `web/scripts/`

#### Đặc tả chi tiết theo từng pha:

##### Pha A — Core Errors (`errors.ts` & `prisma-errors.ts`)
1. **`web/src/lib/api/errors.ts`:**
   - Export hằng:
     ```ts
     export const D1_SCHEMA_NOT_READY_MESSAGE =
       "Cơ sở dữ liệu D1 chưa được khởi tạo hoặc thiếu migration. Hãy chạy migration D1 trước khi thao tác.";
     ```
   - Export `isDatabaseSchemaNotReadyError(error: unknown): boolean`:
     - Trả `true` nếu `error` (hoặc `error.cause` lồng 1 cấp) có thuộc tính `code` là `"P2021"` hoặc `"P2022"`.
     - Hoặc `message` (từ `error.message` hoặc `error.cause.message`) khớp `/no such table:|no such column:|has no column named\s+/i`.
     - Ngược lại trả `false`.
   - Cập nhật `getApiErrorMessage(error: unknown, fallback = "Không thể kết nối tới hệ thống dữ liệu."): string`:
     1. `if (isApiError(error)) return error.message;`
     2. `if (isDatabaseSchemaNotReadyError(error)) return D1_SCHEMA_NOT_READY_MESSAGE;`
     3. `return fallback;`
   - Export `logUnexpectedActionError(context: string, error: unknown): void`:
     - `if (isApiError(error)) return;` *(không log lỗi nghiệp vụ 4xx/409 dự kiến)*.
     - Nếu `error instanceof Error`: gọi `console.error(\`[${context}] Unexpected error:\`, { name: error.name, code: (error as { code?: unknown }).code, message: error.message, stack: error.stack })`.
     - Ngược lại: gọi `console.error(\`[${context}] Unexpected non-Error throw:\`, String(error))`.
   - Cập nhật `runActionResult(fn, fallbackMessage, context = "ServerAction")`:
     - Trong `catch (error: unknown)`, gọi `logUnexpectedActionError(context, error)` trước khi trả `{ success: false, error: getApiErrorMessage(error, fallbackMessage) }`.

2. **`web/src/server/db/prisma-errors.ts`:**
   - Giữ nguyên `hasPrismaCode(error: unknown, code: string): boolean`.
   - Export `isPrismaUniqueConstraintError(error: unknown): boolean`:
     - Trả `true` nếu `hasPrismaCode(error, "P2002")` HOẶC `error instanceof Error` có `error.message` khớp `/UNIQUE constraint failed|PRIMARY KEY constraint failed/i` (hoặc trên `error.cause`).
   - Export `isPrismaSchemaMissingError(error: unknown): boolean`:
     - Ủy quyền trực tiếp sang `isDatabaseSchemaNotReadyError(error)` từ `@/lib/api/errors`.
   - Export `toDiagnosticDatabaseError(error: unknown): ApiError | null`:
     - Nếu `isPrismaSchemaMissingError(error)` → trả `new ApiError(D1_SCHEMA_NOT_READY_MESSAGE, { status: 503, code: "D1_SCHEMA_NOT_READY" })`.
     - Ngược lại trả `null`.

##### Pha B1 — 7 Domain Services
3. **`projects.service.ts` (`rethrowKnownProjectError`)** & **`pois.service.ts` (`rethrowKnownPoiError`)**:
   - Đầu hàm (sau `if (error instanceof ApiError) throw error;`):
     ```ts
     const dbError = toDiagnosticDatabaseError(error);
     if (dbError) throw dbError;
     ```
   - Thay `hasPrismaCode(error, "P2002")` bằng `isPrismaUniqueConstraintError(error)`.
4. **`sales-policy.service.ts`** & **`quotes.service.ts`**:
   - Xóa hàm cục bộ trùng lặp `isUniqueConstraintError`, import `isPrismaUniqueConstraintError` và `toDiagnosticDatabaseError` từ `@/server/db/prisma-errors`.
   - Tại các nhánh `catch`: kiểm tra `toDiagnosticDatabaseError(error)` (nếu có thì `throw`), và dùng `isPrismaUniqueConstraintError(error)` cho lỗi trùng khóa.
5. **`articles.service.ts`**, **`users.service.ts`**, **`leads.service.ts`**:
   - Import `isPrismaUniqueConstraintError`, `toDiagnosticDatabaseError` từ `@/server/db/prisma-errors`.
   - Tại nhánh `catch` có bắt `P2002`: kiểm tra `toDiagnosticDatabaseError(error)` (nếu có thì `throw`) và thay `hasPrismaCode(error, "P2002")` bằng `isPrismaUniqueConstraintError(error)`.

##### Pha B2 — 8 Action / Upload Handlers & Health Check
6. **`web/src/features/projects/actions.ts`:**
   - `createProjectAction`: gọi `logUnexpectedActionError("createProjectAction", error)` trong `catch`; đổi chuỗi fallback thành `"Không thể tạo dự án lúc này. Vui lòng kiểm tra log máy chủ hoặc thử lại."` *(xóa bỏ câu đánh lạc hướng `"Không thể tạo dự án. Tên hoặc slug có thể đã tồn tại."`)*.
   - `saveProjectPageAction`: gọi `logUnexpectedActionError("saveProjectPageAction", error)` trong `catch` (chỉ khi không phải `409` / `ApiError`, hoặc gọi thẳng `logUnexpectedActionError` vì nó tự bỏ qua `ApiError`).
7. **`web/src/features/pois/actions.ts`:**
   - Trong helper `toActionFailure(error, fallback, context?)` (dòng 62): gọi `logUnexpectedActionError(context ?? "poisAction", error)` để phủ toàn bộ 6 action trong file gọn gàng tại 1 điểm duy nhất.
8. **`web/src/features/projects/sales-policy.actions.ts`** & **`web/src/features/quotes/actions.ts`**:
   - Gọi `logUnexpectedActionError("<tênAction>", error)` trong từng khối `catch` (hoặc tạo helper nội bộ gọn trong file để tránh lặp code).
9. **`web/src/features/auth/actions.ts`:**
   - Gọi `logUnexpectedActionError("loginAction", error)` (dòng 69) và `logUnexpectedActionError("bootstrapAdminAction", error)` (dòng 95) trong `catch` — tuyệt đối không truyền `formData` hay mật khẩu vào log.
10. **`web/src/features/leads/actions.ts`:**
    - Gọi `logUnexpectedActionError("persistPublicLead", error)` (dòng 97) và `logUnexpectedActionError("runAdminLeadMutation", error)` (dòng 123) trong 2 helper tập trung — tuyệt đối không log `input` (chứa PII).
11. **`web/src/features/media/actions.ts`** & **`web/src/app/api/admin/media/upload/route.ts`**:
    - `uploadMediaAction` (dòng 123 `media/actions.ts`): gọi `logUnexpectedActionError("uploadMediaAction", error)`.
    - `POST /api/admin/media/upload` (dòng 171 `upload/route.ts`): gọi `logUnexpectedActionError("POST /api/admin/media/upload", error)`; nếu `isDatabaseSchemaNotReadyError(error)` → trả HTTP `503` kèm `code: "D1_SCHEMA_NOT_READY"` và `error: D1_SCHEMA_NOT_READY_MESSAGE`.
12. **`web/src/app/api/health/route.ts`:**
    - Khai báo `REQUIRED_D1_TABLES = ["projects", "project_pages", "project_sales_policies", "project_quote_snapshots", "articles", "Media", "leads", "admin_users", "audit_logs", "poi_landmarks"] as const`.
    - Thực thi:
      ```ts
      const rows = await prisma.$queryRaw<{ name: string }[]>`
        SELECT name FROM sqlite_master WHERE type = 'table'
      `;
      const existing = new Set(rows.map((row) => row.name));
      const missingTables = REQUIRED_D1_TABLES.filter((table) => !existing.has(table));
      ```
    - Nếu `missingTables.length > 0` → trả HTTP `503`:
      `{ status: "degraded", database: "cloudflare-d1", schemaReady: false, missingTables, message: D1_SCHEMA_NOT_READY_MESSAGE, timestamp }`.
    - Nếu đủ bảng → trả HTTP `200`:
      `{ status: "ok", database: "cloudflare-d1", schemaReady: true, missingTables: [], timestamp }`.
    - Nhánh `catch` → gọi `logUnexpectedActionError("GET /api/health", error)` và trả HTTP `503`:
      `{ status: "error", database: "unavailable", schemaReady: false, message: ..., timestamp }`.

##### Pha C — Tests & Wiring
13. **`web/scripts/test-error-diagnostics.ts` (tạo mới, chạy bằng `tsx --test`):**
    - **Test 1:** `isDatabaseSchemaNotReadyError` & `isPrismaSchemaMissingError` trả `true` cho `{ code: "P2021" }`, `{ code: "P2022" }`, `new Error("D1_ERROR: no such table: main.projects: SQLITE_ERROR")`, `new Error("D1_ERROR: table projects has no column named handover_time")`, và lỗi lồng trong `{ cause: ... }`; trả `false` cho `{ code: "P2002" }` và `new Error("Connection reset")`.
    - **Test 2:** `isPrismaUniqueConstraintError` trả `true` cho `{ code: "P2002" }`, `new Error("D1_ERROR: UNIQUE constraint failed: projects.slug")`, `new Error("PRIMARY KEY constraint failed")`; trả `false` cho lỗi khác.
    - **Test 3:** `toDiagnosticDatabaseError` trả `ApiError` có `status === 503`, `code === "D1_SCHEMA_NOT_READY"`, `message === D1_SCHEMA_NOT_READY_MESSAGE` cho lỗi thiếu schema và `null` cho lỗi khác.
    - **Test 4:** `getApiErrorMessage` ưu tiên `ApiError.message`, sau đó `D1_SCHEMA_NOT_READY_MESSAGE` cho lỗi thiếu schema (không rơi xuống fallback), và chỉ trả `fallback` cho lỗi không xác định khác.
    - **Test 5:** `runActionResult` gọi `console.error` đúng 1 lần khi ném `Error` bất ngờ (và trả `D1_SCHEMA_NOT_READY_MESSAGE` nếu là lỗi thiếu bảng), nhưng gọi `console.error` **0 lần** khi ném `ApiError` (mock `console.error` tạm và khôi phục trong `finally`).
    - **Test 6 (Contract guard):** Đọc mã nguồn kiểm chứng:
      - `web/src/features/projects/actions.ts` không còn chuỗi `"Tên hoặc slug có thể đã tồn tại."` và có gọi `logUnexpectedActionError`.
      - `web/src/app/api/health/route.ts` có truy vấn `sqlite_master` và trả `schemaReady` + `missingTables`.
      - `web/src/server/projects/sales-policy.service.ts` và `web/src/server/quotes/quotes.service.ts` không còn định nghĩa cục bộ `function isUniqueConstraintError`.
14. **`web/package.json`:**
    - Chỉ nối thêm `&& tsx --test scripts/test-error-diagnostics.ts` vào cuối script `"test"` (không thay đổi bất kỳ phần nào khác của `package.json`).

- **DONE MEANS:**
  - Toàn bộ 20 file trong `OWNS` đáp ứng đủ yêu cầu, `git status --short` không chứa file ngoài `OWNS` (trừ `specs/2026-12-24-d1-error-diagnostics-and-health/report.md`).
  - Trọn bộ lệnh nghiệm thu ở Mục 5 xanh 100% và được ghi đầy đủ log bằng chứng (kèm `repo-relative paths` và `1-based line numbers`) vào `specs/2026-12-24-d1-error-diagnostics-and-health/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n`, **không dùng `rg`**.
- [x] **Kiểm tra trực tiếp test mới:** `cd web && pnpm exec tsx --test scripts/test-error-diagnostics.ts` phải pass 6/6 test case.
- [x] **Kiểm tra không rò rỉ chiều phụ thuộc ở `errors.ts`:** `git grep -n "server-only\|@/server" web/src/lib/api/errors.ts` trả về **0 dòng**.
- [ ] **UI Public đổi (`pnpm layout:check`):** Không bắt buộc (không đụng UI Public).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer / `@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh `pnpm test`.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** `test-error-diagnostics.ts` phải import và gọi trực tiếp các hàm thật từ `src/lib/api/errors.ts` và `src/server/db/prisma-errors.ts`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc đúng 20 file `OWNS` ở Mục 4 (và `specs/2026-12-24-d1-error-diagnostics-and-health/report.md`).
- [ ] **Không log dữ liệu nhạy cảm:** Kiểm tra mọi lời gọi `logUnexpectedActionError` đảm bảo không truyền `formData`, `password`, `token`, `phone`, `email`.
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn file, số dòng và log lệnh trong `report.md` đều khớp kết quả chạy thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`) **sau khi Chặng 1 đã hoàn tất**:

```text
/run-spec specs/2026-12-24-d1-error-diagnostics-and-health/spec.md
Thực thi theo đúng chế độ Orchestrator (Neon + Helium) và đúng thứ tự 3 pha (Pha A: errors.ts + prisma-errors.ts → Pha B1: 7 domain services → Pha B2: 8 actions/upload + /api/health → Pha C: test-error-diagnostics.ts + package.json) trong Mục 4 của SPEC.
Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, không để errors.ts import server-only hay @/server, không log PII/mật khẩu, tuân thủ Checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ bằng chứng vào specs/2026-12-24-d1-error-diagnostics-and-health/report.md.
```
