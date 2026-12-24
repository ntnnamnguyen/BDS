# EXECUTION REPORT: Chặng 2 — Chẩn đoán lỗi D1, Log Server Actions & Schema Health Check

> **SPEC nguồn:** `specs/2026-12-24-d1-error-diagnostics-and-health/spec.md`
> **Ngày hoàn tất:** `2026-12-24 11:11`
> **Chế độ đã chạy:** `Orchestrator`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon planning + execution)`
> - Verifier (`@verifier`): `N/A (chờ Gemini Web audit)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng tính từ 1 xác minh trực tiếp từ `git diff -U0` và đếm dòng thực tế)*

| File (`repo-relative`) | Pha | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/lib/api/errors.ts` | Pha A | `L20-L60`, `L69-L94`, `L103`, `L108` | Export `D1_SCHEMA_NOT_READY_MESSAGE`, `isDatabaseSchemaNotReadyError`, `logUnexpectedActionError`; cập nhật `getApiErrorMessage` & `runActionResult(fn, fallbackMessage, context = "ServerAction")`. Giữ thuần (không import `server-only` hay `@/server/*`). | `Có` |
| `web/src/server/db/prisma-errors.ts` | Pha A | `L1-L9`, `L18-L60` | Giữ `hasPrismaCode`; thêm `isPrismaUniqueConstraintError` (bắt `P2002` + raw `UNIQUE`/`PRIMARY KEY constraint failed` cả `cause`), `isPrismaSchemaMissingError` (ủy quyền `isDatabaseSchemaNotReadyError`), `toDiagnosticDatabaseError` (`503`, `D1_SCHEMA_NOT_READY`). Không thêm `server-only`. | `Có` |
| `web/src/server/projects/projects.service.ts` | Pha B1 | `L37-L41`, `L222-L224`, `L232` | Import `isPrismaUniqueConstraintError`, `toDiagnosticDatabaseError` (giữ `hasPrismaCode` cho `P2034`/`P2025`); cập nhật `rethrowKnownProjectError`. | `Có` |
| `web/src/server/projects/sales-policy.service.ts` | Pha B1 | `L23-L26`, `L83` *(xóa hàm cục bộ)*, `L178-L180`, `L263-L265`, `L329-L331`, `L469-L470` | Xóa `isUniqueConstraintError` cục bộ; dùng helper chung tại 3 hàm CRUD và thêm `toDiagnosticDatabaseError` trước `throw error` ở `activateProjectSalesPolicy` (giữ nguyên rollback). | `Có` |
| `web/src/server/quotes/quotes.service.ts` | Pha B1 | `L39-L42`, `L75` *(xóa hàm cục bộ)*, `L304-L307` | Xóa `isUniqueConstraintError` cục bộ; dùng `toDiagnosticDatabaseError` & `isPrismaUniqueConstraintError` trong `createProjectQuoteSnapshot`. | `Có` |
| `web/src/server/pois/pois.service.ts` | Pha B1 | `L27-L31`, `L101-L103` | Import `isPrismaUniqueConstraintError`, `toDiagnosticDatabaseError` (giữ `hasPrismaCode` cho `P2025`); cập nhật `rethrowKnownPoiError`. | `Có` |
| `web/src/server/articles/articles.service.ts` | Pha B1 | `L22-L25`, `L353-L355` | Thay `hasPrismaCode` bằng `isPrismaUniqueConstraintError` + `toDiagnosticDatabaseError` trong `updateArticle`. | `Có` |
| `web/src/server/auth/users.service.ts` | Pha B1 | `L10-L13`, `L140-L142` | Thay `hasPrismaCode` bằng `isPrismaUniqueConstraintError` + `toDiagnosticDatabaseError` trong `createAdminUser`. | `Có` |
| `web/src/server/leads/leads.service.ts` | Pha B1 | `L28-L31`, `L232-L234` | Thay `hasPrismaCode` bằng `isPrismaUniqueConstraintError` + `toDiagnosticDatabaseError` trong `createPublicLead`. | `Có` |
| `web/src/features/projects/actions.ts` | Pha B2 | `L16-L20`, `L50`, `L55`, `L112` | Gọi `logUnexpectedActionError` tại `createProjectAction` & `saveProjectPageAction`; đổi fallback sai lệch thành `"Không thể tạo dự án lúc này. Vui lòng kiểm tra log máy chủ hoặc thử lại."`. | `Có` |
| `web/src/features/pois/actions.ts` | Pha B2 | `L23-L27`, `L66-L71`, `L96-L100`, `L124-L128`, `L162-L166`, `L188-L192`, `L259-L263`, `L292` | Cập nhật `toActionFailure(error, fallback, context = "poisAction")` gọi `logUnexpectedActionError(context, error)`; truyền tên action tại cả 6 nơi gọi. | `Có` |
| `web/src/features/projects/sales-policy.actions.ts` | Pha B2 | `L15-L19`, `L38-L50`, `L80-L84`, `L121-L125`, `L161-L165`, `L187-L191`, `L213-L217`, `L239-L243` | Thêm `toSalesPolicyActionFailure` và áp dụng cho cả 6 action. | `Có` |
| `web/src/features/quotes/actions.ts` | Pha B2 | `L12-L16`, `L32-L44`, `L69-L73`, `L95-L99`, `L121-L125`, `L147-L151` | Thêm `toQuoteActionFailure` và áp dụng cho cả 4 action. | `Có` |
| `web/src/features/auth/actions.ts` | Pha B2 | `L13-L16`, `L73`, `L100` | Gọi `logUnexpectedActionError` tại `loginAction` và `bootstrapAdminAction` (không truyền `formData`/mật khẩu). | `Có` |
| `web/src/features/leads/actions.ts` | Pha B2 | `L6-L10`, `L105`, `L129` | Gọi `logUnexpectedActionError` tại `persistPublicLead` và `runAdminLeadMutation` (không truyền `input`/PII). | `Có` |
| `web/src/features/media/actions.ts` | Pha B2 | `L25`, `L68`, `L125`, `L151`, `L197`, `L216` | Gọi `logUnexpectedActionError` tại `uploadMediaAction` & `deleteMediaAction`; truyền context rõ ràng cho 3 lời gọi `runActionResult`. | `Có` |
| `web/src/app/api/admin/media/upload/route.ts` | Pha B2 | `L15-L21`, `L178-L188` | Gọi `logUnexpectedActionError("POST /api/admin/media/upload", error)`; trả HTTP `503` + `code: "D1_SCHEMA_NOT_READY"` + `D1_SCHEMA_NOT_READY_MESSAGE` khi thiếu schema D1. | `Có` |
| `web/src/app/api/health/route.ts` | Pha B2 | `L3-L6`, `L9-L21`, `L23`, `L26-L47`, `L52-L54`, `L58-L59`, `L64`, `L66` | Kiểm tra 10 bảng lõi `REQUIRED_D1_TABLES` trong `sqlite_master`; trả `503` (`degraded`, `schemaReady: false`, `missingTables`) khi thiếu bảng, `200` (`ok`, `schemaReady: true`, `missingTables: []`) khi đủ; log lỗi ở `catch`. | `Có` |
| `web/scripts/test-error-diagnostics.ts` | Pha C | `L1-L192` *(file mới, 192 dòng)* | 6 unit/contract tests gọi trực tiếp helper thật từ `@/lib/api/errors` và `@/server/db/prisma-errors`. | `Có` |
| `web/package.json` | Pha C | `L14` *(các dòng `L25-L29` là từ Chặng 1)* | Chỉ nối `&& tsx --test scripts/test-error-diagnostics.ts` vào cuối script `"test"`. | `Có` |

- **File ngoài `OWNS` bị chạm trong Chặng 2:** `Không có`
- **Thay đổi tồn đọng từ Chặng 1 (chưa commit, không bị sửa trong Chặng 2):** `web/prisma/migrations/0001_init.sql`, `web/scripts/init-local-d1.mjs`, `web/scripts/test-d1-readiness.mjs`, `web/README.md`, và `web/package.json:L25-L29`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/`, trừ các lệnh `git grep` chạy tại gốc repo `BDS`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `git grep -n "server-only\|@/server" web/src/lib/api/errors.ts` | `PASS` | `EXIT:1`, `OUTPUT:` *(0 dòng khớp — `errors.ts` giữ thuần, không rò rỉ chiều phụ thuộc)* |
| `pnpm exec tsx --test scripts/test-error-diagnostics.ts` | `PASS` | `EXIT:0` — `tests 6`, `pass 6`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 419.6992` |
| `pnpm typecheck` | `PASS` | `EXIT(typecheck):0` — Prisma Client `7.10.1` generated in `200ms`, `.cloudflare\types\index.d.ts` updated, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `EXIT(lint):0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | `EXIT(test):0` — 9 suites, tổng `114/114` tests passed (`22 + 44 + 10 + 8 + 5 + 6 + 8 + 5 + 6`), `0 fail`, `0 skipped`, `0 todo` |
| `pnpm build` | `PASS` | `EXIT(build):0` — Vite RSC/SSR/client builds complete (`✓ built in 5.52s`, `5.66s`, `7.97s`, `11.54s`, `6.06s`) |
| `pnpm seo:release-check` | `PASS` | `EXIT(seo:release-check):0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |

### Chi tiết từng suite trong `pnpm test` (từ `task-120.log`)
1. `scripts/test-admin-contracts.mjs`: `22/22 pass`, `0 fail`, `0 skipped`, `136.2512ms`
2. `scripts/test-domain-services.ts`: `44/44 pass`, `0 fail`, `0 skipped`, `2204.9102ms`
3. `scripts/test-sales-policy-engine.ts`: `10/10 pass`, `0 fail`, `0 skipped`, `1574.1553ms`
4. `scripts/test-quotes.ts`: `8/8 pass`, `0 fail`, `0 skipped`, `1594.895ms`
5. `scripts/test-layout-contracts.mjs`: `5/5 pass`, `0 fail`, `0 skipped`, `177.6693ms`
6. `scripts/test-export-contracts.mjs`: `6/6 pass`, `0 fail`, `0 skipped`, `110.6209ms`
7. `scripts/test-media-pipeline.ts`: `8/8 pass`, `0 fail`, `0 skipped`, `199.009ms`
8. `scripts/test-d1-readiness.mjs`: `5/5 pass`, `0 fail`, `0 skipped`, `677.2279ms`
9. `scripts/test-error-diagnostics.ts`: `6/6 pass`, `0 fail`, `0 skipped`, `171.7443ms`

### Kết quả audit `logUnexpectedActionError` (không chứa PII/secret)
Mọi lời gọi trong `web/src/` đều chỉ truyền `(contextString, error)`:
- `web/src/app/api/admin/media/upload/route.ts:178` → `("POST /api/admin/media/upload", error)`
- `web/src/app/api/health/route.ts:59` → `("GET /api/health", error)`
- `web/src/features/auth/actions.ts:73` → `("loginAction", error)`
- `web/src/features/auth/actions.ts:100` → `("bootstrapAdminAction", error)`
- `web/src/features/leads/actions.ts:105` → `("persistPublicLead", error)`
- `web/src/features/leads/actions.ts:129` → `("runAdminLeadMutation", error)`
- `web/src/features/media/actions.ts:125` → `("uploadMediaAction", error)`
- `web/src/features/media/actions.ts:197` → `("deleteMediaAction", error)`
- `web/src/features/pois/actions.ts:71` → `(context, error)`
- `web/src/features/projects/actions.ts:50` → `("createProjectAction", error)`
- `web/src/features/projects/actions.ts:112` → `("saveProjectPageAction", error)`
- `web/src/features/projects/sales-policy.actions.ts:43` → `(context, error)`
- `web/src/features/quotes/actions.ts:37` → `(context, error)`
- `web/src/lib/api/errors.ts:108` → `(context, error)`

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

`N/A` — SPEC này không chỉnh sửa UI Public (`Mức độ ảnh hưởng UI Public: Không`).

---

## 4. Kết quả kiểm định chống gian lận test (Self-Audit đối chiếu `git diff`)

- [x] Không xóa hay làm yếu assertion/test case cũ (không sửa bất kỳ file test cũ nào).
- [x] Không thêm `.skip` / `.todo` / tắt check (`0 skipped`, `0 todo` trên cả 9 suite).
- [x] Không mock giả logic nghiệp vụ lõi (`test-error-diagnostics.ts` import và gọi trực tiếp hàm thật từ `@/lib/api/errors` và `@/server/db/prisma-errors`).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Không sửa ngoài `OWNS` (đã xác nhận bằng `git status --short`).
- [x] Đã audit toàn bộ 14 điểm gọi `logUnexpectedActionError` — không truyền `formData`, `password`, `token`, `phone`, hay `email`.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và đếm dòng thực tế.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (thực thi đúng thứ tự Pha A → Pha B1 → Pha B2 → Pha C trên đúng 20 file `OWNS`).
- **Ghi chú môi trường:** Chạy trên Windows PowerShell 5.1; `git status` hiển thị chung 4 file đã chỉnh/tạo từ Chặng 1 (chưa commit).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - `web/src/server/db/prisma-errors.ts:L18-L45` (`isPrismaUniqueConstraintError`) và `web/src/lib/api/errors.ts:L27-L60` (`isDatabaseSchemaNotReadyError`): xác nhận regex khớp đủ định dạng raw error của `@prisma/adapter-d1` trên cả local Miniflare lẫn remote Workers.
  - `web/src/app/api/health/route.ts:L9-L55`: xác nhận danh sách 10 bảng `REQUIRED_D1_TABLES` (chú ý `"Media"` viết hoa chữ `M` khớp schema D1) và mã HTTP `503` không làm ảnh hưởng uptime monitor khi DB chưa migrate.
  - `web/src/server/projects/sales-policy.service.ts:L469-L470`: xác nhận việc chuyển lỗi thiếu schema thành `ApiError 503` không cản trở khối rollback `previouslyActive`.
