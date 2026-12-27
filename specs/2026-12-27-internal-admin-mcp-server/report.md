# EXECUTION REPORT: SPEC 2 — Internal Admin MCP Server (`/api/mcp/internal`)

> **SPEC nguồn:** `specs/2026-12-27-internal-admin-mcp-server/spec.md`
> **Ngày hoàn tất:** `2026-12-27 09:26 UTC` *(đã vá 3 lỗi P1 + 2 điểm P2 từ audit SPEC 2)*
> **Chế độ đã chạy:** `Orchestrator` (tuần tự 1 làn `@internal-admin-mcp-server`)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator` (Planner + Executor trong phiên `/run-spec`)
> - Verifier (`@verifier`): `N/A — chờ Gemini Web (Neon) audit độc lập trước khi commit`
> **Kết luận tổng thể:** `PASS` *(Toàn bộ 5 cổng kiểm tra xanh 100%, 175/175 test pass, `tools/list` = 13.941 bytes < 16.000, đã vá đủ 3 lỗi P1 + 2 điểm P2 từ audit, không sai lệch so với SPEC; đã ghi nhận trung thực giới hạn smoke test có token trên `workerd` preview ở Mục 5)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Số dòng lấy trực tiếp từ `wc -l` cho 10 file mới và `git diff -U0` cho 4 file chỉnh sửa.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/lib/mcp/protocol.ts` | `@internal-admin-mcp-server` | `L1-L542` *(NEW, 542 dòng)* | Dispatcher JSON-RPC 2.0 thuần (`initialize`, notifications `202`, `id: 0`, `ping`, `tools/*`, `resources/*`, `prompts/*`), `zodToMcpInputSchema`, `isMcpToolResult` pass-through (P2 #4), `try/catch` cho `resources/read` ánh xạ `404 -> -32002` và lỗi khác `-> -32603` (P1 #1) | `Có` |
| `web/src/lib/mcp/internal-guards.ts` | `@internal-admin-mcp-server` | `L1-L474` *(NEW, 474 dòng)* | Guards thuần: `verifyBearerTokenConstantTime` (SHA-256 + XOR), `isAllowedMcpOrigin`, `isJsonContentType`, `buildInternalMcpActor` (khóa `EDITOR`), `assertDraftOnlyStatus`, `assertNoForbiddenProjectBlocksOrSvg`, `lintArticleMarkdownForGuidelines` | `Có` |
| `web/src/lib/mcp/internal-tool-schemas.ts` | `@internal-admin-mcp-server` | `L1-L405` *(NEW, 405 dòng)* | 16 Zod v4 wire schemas gọn (`MCP_CREATABLE_BLOCK_TYPES` 9 block hợp lệ, `INTERNAL_MCP_TOOL_SPECS`, không lộ `HERO`/`RICH_TEXT`/`RELATED_PROJECTS`/`LOCATION_MAP`/`requestedPublicationAction`/`requestedAction`/`indexable`) | `Có` |
| `web/src/lib/mcp/internal-resources.ts` | `@internal-admin-mcp-server` | `L1-L466` *(NEW, 466 dòng)* | 5 static contract resources từ SSOT thật, 2 resource template factories (`readProject`/`readArticle` trả `null -> { matched: false }`, P1 #1), 3 workflow prompts | `Có` |
| `web/src/server/mcp/internal-auth.ts` | `@internal-admin-mcp-server` | `L1-L139` *(NEW, 139 dòng)* | `authenticateInternalMcpRequest` (fail-closed `503`, Origin `403`, Bearer `401` chỉ ghi `console.warn` chống flood D1) và `readBoundedJsonBody` (`415`, `413`, `512 KB`) | `Có` |
| `web/src/server/mcp/internal-tools-projects.ts` | `@internal-admin-mcp-server` | `L1-L394` *(NEW, 394 dòng)* | 9 tool handlers Dự án & CSBH kèm kiểm tra quyền sở hữu `sourcePolicy.projectId !== input.projectId -> 400 SALES_POLICY_PROJECT_MISMATCH` trước khi clone (P1 #2) | `Có` |
| `web/src/server/mcp/internal-tools-content.ts` | `@internal-admin-mcp-server` | `L1-L396` *(NEW, 396 dòng)* | 7 tool handlers Bài viết, POI & Media; `check_article_editorial_gate` tính readiness qua `{ ...metadata, indexable: true }` kèm `awaitingAdminApproval` (P1 #3); kiểm trùng slug `409 ARTICLE_SLUG_CONFLICT` trước `createArticle` (P2 #5) | `Có` |
| `web/src/server/mcp/internal-server.ts` | `@internal-admin-mcp-server` | `L1-L166` *(NEW, 166 dòng)* | Ghép 16 tools + 5 static resources + 2 templates (bắt `isApiError 404 -> null`, lỗi khác throw về `-32603`, P1 #1) + 3 prompts; bọc `ApiError`/`ZodError` và ghi `recordAudit` (`mcp.internal.tool_rejected`) | `Có` |
| `web/src/app/api/mcp/internal/route.ts` | `@internal-admin-mcp-server` | `L1-L104` *(NEW, 104 dòng)* | Route `force-dynamic`: `POST` (JSON-RPC / `202`), `DELETE` (`204`), `GET` (`405 Allow: POST, DELETE`) kèm `private, no-store`, `X-Robots-Tag: noindex, nofollow`, `nosniff`, `DENY` | `Có` |
| `web/scripts/test-internal-mcp-contracts.ts` | `@internal-admin-mcp-server` | `L1-L840` *(NEW, 840 dòng)* | 14 test case hợp đồng (10 ban đầu + 4 test `11–14` kiểm 3 P1 & 2 P2 từ audit) | `Có` |
| `web/src/app/robots.ts` | `@internal-admin-mcp-server` | `L10-L11` | Bổ sung `"/api/mcp/internal"` và `"/api/mcp/internal/"` vào `DISALLOWED_PATHS` (giữ nguyên 4 nhóm RFC-9309, `/api/mcp` mở cho SPEC 3, `/q/` crawlable) | `Có` |
| `web/.env.example` | `@internal-admin-mcp-server` | `L61-L64` | Tài liệu hóa `# MCP_INTERNAL_TOKEN=` (giá trị trống/comment) | `Có` |
| `web/scripts/verify-seo-release.mjs` | `@internal-admin-mcp-server` | `L28`, `L52`, `L121-L128` | Thêm kiểm tra `"/api/mcp/internal/"` trong `robots.ts`, `MCP_INTERNAL_TOKEN=` trong `.env.example`, route `/api/mcp/internal` và `internal-auth.ts` | `Có` |
| `web/package.json` | `@internal-admin-mcp-server` | `L14` | Nối thêm `&& tsx --test scripts/test-internal-mcp-contracts.ts` vào cuối `scripts.test` (0 dependency mới) | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(chỉ gồm 14 file `OWNS` + file `spec.md` đã có thay đổi từ trước khi chạy `/run-spec` + `report.md` này).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy nối chuỗi tại `cwd: web/`: `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check` — exit code `0`, tổng thời gian `45s`.)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0`, Prisma Client generated (`7.10.1`, 124ms), `.cloudflare/types/index.d.ts` updated, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` không có error hay warning |
| `pnpm test` | `PASS` | `175/175 tests passed, 0 fail, 0 cancelled, 0 skipped, 0 todo` (`24 + 61 + 16 + 9 + 5 + 6 + 8 + 5 + 7 + 5 + 9 + 6 + 14 = 175`, gồm `test-internal-mcp-contracts.ts`: `14/14`) |
| `pnpm build` | `PASS` | Exit code `0`, `Build complete.` (5 Vite/Rolldown environments: `1.96s`, `2.93s`, `2.53s`, `3.80s`, `1.86s`). Route table có `λ /api/mcp/internal` |
| `pnpm seo:release-check` | `PASS` | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| Đo kích thước `tools/list` | `PASS` | `tools_list_bytes: 13941` (< trần `16_000` ký tự, 0 `$ref`/`$defs`/`$schema`/`propertyNames`) |
| Smoke test `vite preview` (port `3099`, fail-closed) | `PASS` (một phần) | `GET /api/mcp/internal` → `405 Allow: POST, DELETE`, `xcto: nosniff`, `xfo: DENY` (không bị nhân đôi header); `POST` khi chưa có `MCP_INTERNAL_TOKEN` → `503 MCP_INTERNAL_NOT_CONFIGURED`, `xrobots: noindex, nofollow`, `cc: private, no-store` *(cổng `3099` đã giải phóng sạch: `PORT_3099_CLEAR`)* |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi Prisma schema hay migration |
| `pnpm layout:check` | `N/A` | SPEC không thay đổi layout hay JSX hiển thị trên Public UI |

---

## 3. Kiểm tra UI `/browser`

- **Trạng thái:** `N/A` — SPEC 2 chỉ thêm API nội bộ `/api/mcp/internal` và cập nhật `robots.ts`; không thay đổi UI Public hay Admin.

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (toàn bộ 12 bộ test trước đây đều giữ nguyên và pass).
- [x] Không thêm `.skip` / `.todo` / tắt check (`NO_SUPPRESSIONS_IN_DIFF`, `NO_SUPPRESSIONS_IN_NEW_FILES`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (`validate_sales_policy_math` kiểm chạy `evaluatePaymentScheme` & `comparePolicySchemes` thật; guards/linter test logic thật).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong Mục 1 với `git status --short`, `wc -l`, và `git diff -U0`.

**Ghi chú các lỗi phát hiện & sửa trong quá trình thực thi:**
- Phát hiện trong `internal-guards.ts` hàm `scanUrlFieldsForSvg` ban đầu chỉ kiểm `key === "images"` khi value là string; đã sửa để quét cả mảng chuỗi `images: ["https://.../raw.svg"]` và thêm unit test xác nhận.
- Lần chạy 1 `pnpm typecheck`: khớp sai tên field trên `PolicyPricingBreakdown` (`effectivePriceBeforeVat`/`effectivePriceWithVat`/`totalDiscountWithVat`) và `PolicyLoanBreakdown` (`totalLoanAmount`/`promoMonthlyPayment`/`postGraceBase.monthlyPayment`), và `error.code` kiểu `string | undefined` trong `internal-server.ts`; đã sửa sạch theo đúng interface thật.
- **Vòng vá 3 lỗi P1 + 2 điểm P2 từ audit SPEC 2:**
  1. *(P1 #1)* `protocol.ts` + `internal-resources.ts` + `internal-server.ts`: bọc `try/catch` cho `resources/read` (`ApiError 404` → `null` / `{ matched: false }` → JSON-RPC `-32002`; lỗi khác → JSON-RPC `-32603` sạch).
  2. *(P1 #2)* `internal-tools-projects.ts`: trước `cloneProjectSalesPolicy`, xác minh `sourcePolicy.projectId === input.projectId` (không tồn tại → `404 SALES_POLICY_NOT_FOUND`, lệch dự án → `400 SALES_POLICY_PROJECT_MISMATCH`).
  3. *(P1 #3)* `internal-tools-content.ts`: `check_article_editorial_gate` tính readiness qua `getPostIndexabilityIssues({ ...metadata, indexable: true })` và trả thêm `awaitingAdminApproval: !metadata.indexable`.
  4. *(P2 #4)* `protocol.ts`: thêm `isMcpToolResult` để handler trả sẵn `McpToolResult` được pass-through thẳng thay vì `JSON.stringify` lại (giữ tương thích SPEC 3).
  5. *(P2 #5)* `internal-tools-content.ts`: nhánh tạo mới có truyền `slug` tường minh kiểm trùng `article.findUnique` (`409 ARTICLE_SLUG_CONFLICT`) trước khi gọi `createArticle`.
  - Đã bổ sung test `11–14` vào `web/scripts/test-internal-mcp-contracts.ts` (tăng từ `10/10` lên `14/14`; tổng toàn suite `175/175`).

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Giới hạn kiểm chứng runtime (trung thực):**
  - Khi chạy `vite preview` trong `workerd` (`@cloudflare/vite-plugin`), việc truyền `MCP_INTERNAL_TOKEN` qua shell `process.env` không tự nạp vào `cloudflare:workers` runtime env (cần `.dev.vars` khi test local hoặc Cloudflare Workers Secret khi deploy), do đó các bước smoke test HTTP **không token** (`405`, `503`, kiểm không nhân đôi header) đã **PASS** trực tiếp, còn các bước smoke test HTTP **có token** (`401`, `200 initialize id:0`, `202 notification`, `200 tools/list`, `204 DELETE`) chưa được kích hoạt qua HTTP `vite preview` (logic tương ứng đã pass 100% ở `test-internal-mcp-contracts.ts`).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. Kiểm tra lại luồng `upsert_article_draft` (nhánh tạo mới validate `updateArticleInputSchema` trước khi gọi `createArticle`) và `create_sales_policy_draft` (chặn dự án `ARCHIVED`).
  2. Kiểm tra chính sách header & cấu hình `MCP_INTERNAL_TOKEN` (`.dev.vars` cho local `vite dev`/`preview` và Cloudflare Workers Secret + WAF Rate Limit cho production).
  3. Rà soát `web/src/lib/mcp/internal-tool-schemas.ts` (`tools_list_bytes: 13941`) khi kết nối thật với Antigravity / Claude Code / Cursor xem Agent gọi đúng 2 tầng schema + resource `hosochungcu://specs/*`.
