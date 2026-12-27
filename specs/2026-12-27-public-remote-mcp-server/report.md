# EXECUTION REPORT: SPEC 3 — Public Read-Only Remote MCP Server (`/api/mcp`)

> **SPEC nguồn:** `specs/2026-12-27-public-remote-mcp-server/spec.md`
> **Ngày hoàn tất:** `2026-12-27 11:55` *(đã vá 1 P1 + 1 P2 từ audit SPEC 3)*
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon planner + Helium executor)`
> - Verifier (`@verifier`): `N/A (chờ Gemini Web audit độc lập trên git diff)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Số dòng lấy trực tiếp từ `wc -l` cho 8 file mới và `git diff -U0` cho 4 file sửa)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/lib/mcp/public-guards.ts` | `@public-remote-mcp-server` | `L1-L178` *(NEW + P1)* | `MAX_PUBLIC_MCP_BODY_BYTES = 65_536`, `PUBLIC_MCP_CORS_HEADERS`, `PUBLIC_DATA_UNAVAILABLE_MESSAGE`, `isPublicMcpEnabledFlag`, `isPublicJsonContentType`, `readPublicBoundedJsonBody`, `sanitizePublicMcpToolError`, `guardPublicResourceRead` | `Có` |
| `web/src/lib/mcp/public-tool-schemas.ts` | `@public-remote-mcp-server` | `L1-L205` *(NEW)* | 8 Zod v4 schemas dùng SSOT (`HANOI_AREA_KEYS`, `projectBudgetBucketSchema`, `PROJECT_PRODUCT_TYPES`, `ARTICLE_CATEGORIES`, `COMPARE_UNIT_CATEGORY_ORDER`), `PUBLIC_READONLY_ANNOTATIONS`, `PUBLIC_MCP_TOOL_SPECS` | `Có` |
| `web/src/lib/mcp/public-calculators.ts` | `@public-remote-mcp-server` | `L1-L189` *(NEW)* | 3 handler thuần (`runMortgageStressTestTool`, `runSafeBudgetTool`, `runLivingCostsTool`) gọi thẳng domain engines kèm `disclaimer` & `deepLinks.analysisUrl` | `Có` |
| `web/src/lib/mcp/public-resources.ts` | `@public-remote-mcp-server` | `L1-L320` *(NEW)* | 4 static resources (`index`, `methodology`, `areas`, `tools-guide`), 2 templates (`projects/{slug}`, `articles/{slug}`) và 3 buyer workflow prompts | `Có` |
| `web/src/server/mcp/public-tools-discovery.ts` | `@public-remote-mcp-server` | `L1-L822` *(NEW)* | 5 tool đọc D1 chỉ qua `geo.service.ts`: `search_projects`, `get_project_dossier`, `compare_projects`, `search_insights`, `simulate_project_payment_options` | `Có` |
| `web/src/server/mcp/public-server.ts` | `@public-remote-mcp-server` | `L1-L112` *(NEW + P1)* | Ghép 8 tools + 4 static resources + 2 templates + 3 prompts + `sanitizePublicMcpToolError` + bọc `guardPublicResourceRead` cho `readIndex`/`readProjectMarkdown`/`readArticleMarkdown` (không ghi D1) | `Có` |
| `web/src/app/api/mcp/route.ts` | `@public-remote-mcp-server` | `L1-L144` *(NEW + P2)* | Route Handler Streamable HTTP (`force-dynamic`): `OPTIONS` 204 CORS, `GET` 405, `DELETE` 204, `POST` kill-switch 503 / 415 / 413 / 400 / 202 / 200, bọc `try/catch` trả HTTP 500 JSON-RPC `-32603` (`PUBLIC_DATA_UNAVAILABLE`) giữ đủ CORS & `X-Robots-Tag` | `Có` |
| `web/scripts/test-public-mcp-contracts.ts` | `@public-remote-mcp-server` | `L1-L796` *(NEW + P1)* | Bộ contract test đủ 11 test (10 nhóm SPEC 3 + unit test `guardPublicResourceRead` & assertion không rò `SQLITE_ERROR`/`D1_ERROR` trên `resources/read`) | `Có` |
| `web/src/lib/seo/geo-markdown.ts` | `@public-remote-mcp-server` | `L755-L761` *(+7)* | Thêm mục `## Public MCP Server (Remote Streamable HTTP)` trong `renderLlmsIndexMarkdown` | `Có` |
| `web/.env.example` | `@public-remote-mcp-server` | `L65-L69` *(+5)* | Tài liệu hóa `# PUBLIC_MCP_ENABLED=true` và khuyến nghị Cloudflare WAF Rate Limiting `60 req/min/IP` | `Có` |
| `web/scripts/verify-seo-release.mjs` | `@public-remote-mcp-server` | `L129-L144` *(+16)* | Giữ nguyên toàn bộ check SPEC 1/2; bổ sung 4 check cho `/api/mcp/route.ts`, `public-tools-discovery.ts`, `geo-markdown.ts`, `.env.example` | `Có` |
| `web/package.json` | `@public-remote-mcp-server` | `L14` *(+1/-1)* | Nối thêm `&& tsx --test scripts/test-public-mcp-contracts.ts` vào cuối `scripts.test` | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` (đã xác minh bằng `git status --short`: đúng 4 file `M` và 8 file `??` khớp 12 file `OWNS`, cộng file báo cáo này).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — exit code `0` toàn chuỗi)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0`, `prisma generate` + `cf workers types` + `tsc --noEmit` — `0 errors` *(lần chạy đầu ở vòng 1 báo 8 lỗi tham số `new ApiError`, đã sửa đúng chữ ký; vòng vá P1+P2 pass ngay lần đầu)* |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` không có error/warning |
| `pnpm test` | `PASS` | Exit code `0`, `14` suites, `186/186` passed, `0` fail, `0` skipped, `0` todo *(per-suite: `[24, 61, 16, 9, 5, 6, 8, 5, 7, 5, 9, 6, 14, 11]`; riêng `test-public-mcp-contracts.ts`: `11/11` pass, `1575.37ms`)* |
| `pnpm build` | `PASS` | Exit code `0`, `vite build` `Build complete.` (`1.99s` / `2.96s` / `2.73s` / `3.63s` / `1.89s`), có route `λ /api/mcp` và `λ /api/mcp/internal` |
| `pnpm seo:release-check` | `PASS` | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `prisma/schema.prisma` |
| `pnpm layout:check` | `N/A` | Không thay đổi UI Public / JSX / CSS |

### Smoke test thực tế trên `vite preview` (`http://127.0.0.1:3099/api/mcp`)

| Kiểm tra | Kết quả thực tế |
| :--- | :--- |
| `OPTIONS /api/mcp` | `204`, `access-control-allow-origin: *`, `access-control-allow-methods: POST, DELETE, OPTIONS` |
| `GET /api/mcp` | `405`, `allow: POST, DELETE, OPTIONS` |
| `DELETE /api/mcp` | `204` |
| `POST /api/mcp` `initialize` (`id: 0`) | `200`, `id: 0`, `serverInfo.name: "hosochungcu-public-mcp"`, `capabilities: {"tools":{},"resources":{},"prompts":{}}` |
| Headers bảo mật trên `POST /api/mcp` | `cache-control: no-store`, `x-robots-tag: noindex, nofollow`, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `access-control-allow-origin: *` *(không bị nhân đôi header)* |
| `POST /api/mcp` `notifications/initialized` | `202`, `bodyLen: 0` |
| `POST /api/mcp` `tools/list` | `200`, `count: 8`, `chars: 6850`, `bytes: 7080` (`< 10_000`), `forbiddenKey: false` (`0` `$ref`/`$defs`/`$schema`/`propertyNames`) |
| `POST /api/mcp` `tools/call` `calculate_safe_budget` | `200`, `isError: false`, `label: "4,3 tỷ – 5,36 tỷ"`, `min: 4296039729.743026`, `max: 5363582220.876525`, `limiting: "cashflow"`, `hasDisclaimer: true`, `analysisUrl: "https://hosochungcu.com/analysis?mode=reverse&equity=2500000000&cap=35000000&rate=11&term=20"` |
| `resources/list` · `resources/templates/list` · `prompts/list` | `staticRes: 4`, `tpls: 2`, `prompts: 3` |
| Dọn dẹp tiến trình | `PORT_3099_CLEAR` |

---

## 3. Kiểm tra UI `/browser`

- **Trạng thái:** `N/A` (SPEC 3 không sửa giao diện Public/Admin; chỉ thêm API route `/api/mcp` và 1 mục text trong `/llms.txt`).

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (toàn bộ 13 file test cũ không bị chạm).
- [x] Không thêm `.skip` / `.todo` / tắt check (quét suppression trả `ZERO_SUPPRESSIONS`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (3 calculator gọi trực tiếp `calculateInvestment`, `calculateInterestStressScenarios`, `calculateReverseSafeBudget`, `calculateLivingCostBreakdown`; 5 discovery tool gọi trực tiếp `getLlmsIndexData`, `getGeoProjectDataBySlug`, `getGeoArticleDataBySlug`).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`ZERO_SUPPRESSIONS`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git status --short`, `wc -l` và `git diff -U0`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
  *(Ghi chú kỹ thuật: `ApiError` trong repo có chữ ký `new ApiError(message, { status, code })` nên 6 chỗ trong `public-tools-discovery.ts` và 1 chỗ trong `test-public-mcp-contracts.ts` dùng đúng chữ ký gốc thay vì 3 tham số rời.)*
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. `web/src/server/mcp/public-tools-discovery.ts` (`822` dòng): xác nhận toàn bộ nhánh `compare_projects`, `simulate_project_payment_options` (fallback `FINANCIAL_LAB` chỉ khi có `paymentOptions`, không tự bịa lãi suất, đủ trường `FinancialLabShareScenario`) và `get_project_dossier` (`sanitizePublicSalesPolicy`).
  2. `web/src/lib/mcp/public-guards.ts` (`L1-L147`): kiểm tra logic `readPublicBoundedJsonBody` khi stream chunked body không có `Content-Length` và `sanitizePublicMcpToolError` với lỗi D1/SQLite 5xx.
  3. Cấu hình hạ tầng khi deploy production: thiết lập rule **Cloudflare WAF Rate Limiting** (`60 req/phút/IP`) cho `/api/mcp` như đã ghi chú trong `web/.env.example`.

---

## 6. Vá lỗi audit SPEC 3 (1 P1 + 1 P2 — `2026-12-27`)

- **P1 — Làm sạch lỗi `resources/read` (`web/src/lib/mcp/public-guards.ts`, `web/src/server/mcp/public-server.ts`):** Export `PUBLIC_DATA_UNAVAILABLE_MESSAGE` và helper thuần `guardPublicResourceRead(resourceName, fn, logError?)` — giữ nguyên lỗi `ApiError` 404 (để `protocol.ts` map `-32002`), ghi `console.error("[public-mcp:resource]", ...)` cho lỗi khác (không ghi D1) và ném `Error(PUBLIC_DATA_UNAVAILABLE_MESSAGE)`. Đã bọc cả 3 callback `readIndex`, `readProjectMarkdown`, `readArticleMarkdown` trong `public-server.ts`.
- **P2 — Bảo vệ lỗi ngoài dự kiến ở `POST /api/mcp` (`web/src/app/api/mcp/route.ts`):** Bọc `handlePublicMcpRequest(parsed.body)` trong `try/catch`, ghi `console.error("[public-mcp:route]", ...)` và trả `jsonResponse` HTTP `500` chuẩn JSON-RPC `-32603` (`code: "PUBLIC_DATA_UNAVAILABLE"`), giữ nguyên `PUBLIC_MCP_CORS_HEADERS` và `X-Robots-Tag: noindex, nofollow`.
- **Kiểm thử bổ sung (`web/scripts/test-public-mcp-contracts.ts`):** Bọc `readArticleMarkdown` bằng `guardPublicResourceRead`, bổ sung assertion xác nhận `error.message` của `-32603` bằng `PUBLIC_DATA_UNAVAILABLE_MESSAGE` và không chứa `"SQLITE_ERROR"` hay `"D1_ERROR"`; thêm test riêng kiểm thử `guardPublicResourceRead` cho ca pass-through, 404 `ApiError`, và làm sạch cả `SQLITE_ERROR` lẫn `D1_ERROR`.
- **Không chạm:** `web/src/lib/mcp/protocol.ts`, các file ngoài `OWNS`, và toàn bộ test cũ.
