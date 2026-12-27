# SPEC 3: Public Read-Only Remote MCP Server (/api/mcp · Streamable HTTP · Public Discovery, Deterministic Financial Calculators & Deep-Link Funnel)

> **Trạng thái:** `READY`
> **Ngày tạo:** `2026-12-27`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ thêm endpoint /api/mcp công khai chỉ đọc và 1 mục giới thiệu ngắn trong /llms.txt; không sửa layout hay JSX hiển thị)`
> **Ảnh hưởng Prisma/D1:** `Không (chỉ đọc dữ liệu công khai qua geo.service.ts & domain engines thuần; không ghi D1)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Pure Guards/Schemas/Calculators/Resources → Server Discovery & Registry → Route Handler `/api/mcp` → `/llms.txt` / `.env.example` / Release Check / Contract Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Các lớp phụ thuộc tuần tự từ module thuần (`web/src/lib/mcp/public-*.ts`) → lớp server discovery & registry (`web/src/server/mcp/public-*.ts`) → Route Handler `/api/mcp` → cập nhật `geo-markdown.ts` (`/llms.txt`), `.env.example`, `verify-seo-release.mjs`, `package.json` và `test-public-mcp-contracts.ts`. Dùng **Orchestrator (Neon + Helium)** đảm bảo đồng bộ kiểu Zod v4 và không xung đột artifact build trên cùng workspace.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Mở kênh phân phối **Public Read-Only Remote MCP Server** tại **`/api/mcp`** để AI của người dùng cuối (ChatGPT, Claude, Cursor, Antigravity) trực tiếp gọi các công cụ tra cứu dự án đã kiểm chứng, đọc bài phân tích chuyên sâu, so sánh tối đa 3 dự án và **chạy động cơ tính toán tài chính xác định (deterministic)** của **Hồ Sơ Chung Cư** — mọi kết quả đều gắn nguồn, mốc `priceAsOf`/`legalCheckedAt`/`versionCode`, lưu ý miễn trừ và **deep-link kịch bản đã nạp sẵn tham số** kéo người dùng quay lại web.

#### 1. Kiến trúc Public Remote Streamable HTTP MCP (`/api/mcp`) — Tái sử dụng 100% `protocol.ts`
- Endpoint công khai **`/api/mcp`** (`export const dynamic = "force-dynamic"`).
- **Tái sử dụng trực tiếp** `dispatchMcpJsonRpc`, `zodToMcpInputSchema` và `isMcpToolResult` pass-through của `web/src/lib/mcp/protocol.ts` (**0 dependency mới**, **KHÔNG sửa `protocol.ts`**, **KHÔNG sửa `robots.ts`** vì SPEC 2 đã giữ `/api/mcp` mở sẵn).
- **Open Read-Only (không yêu cầu xác thực):** cho phép người dùng thêm trực tiếp remote connector `https://hosochungcu.com/api/mcp` trên các AI client.
- **CORS chuẩn cho Web/Remote MCP Clients:**
  - `OPTIONS /api/mcp` → `204 No Content`.
  - `Access-Control-Allow-Origin: *` *(an toàn tuyệt đối vì 100% public read-only, không dùng cookie/credentials)*.
  - `Access-Control-Allow-Methods: POST, DELETE, OPTIONS`.
  - `Access-Control-Allow-Headers: Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id`.
  - `Access-Control-Max-Age: 86400`.
- **HTTP Methods & Security Headers:**
  - `POST`: kiểm `Content-Type` là `application/json` (tách phần trước `;`, chấp nhận `application/json; charset=utf-8`; sai → `415`), giới hạn body **`<= 64 KB`** (`MAX_PUBLIC_MCP_BODY_BYTES = 64 * 1024`; vượt → `413`), JSON parse lỗi → `400` / JSON-RPC `-32700`, notification không có `id` → `202 Accepted` (body rỗng), `id: 0` hợp lệ, batch/non-object → `-32600`.
  - `DELETE`: trả `204 No Content`.
  - `GET`: trả `405 Method Not Allowed` (`Allow: POST, DELETE, OPTIONS`).
  - Mọi response luôn gắn `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` kèm các header CORS ở trên.
- **Kill-Switch & Chống lạm dụng (Abuse Protection):**
  - Biến môi trường `PUBLIC_MCP_ENABLED` đọc qua `getWorkerEnvString("PUBLIC_MCP_ENABLED")`: mặc định **bật** (`true` khi rỗng hoặc khác `"false"`); khi đặt `"false"` (không phân biệt hoa/thường) → trả **`503 PUBLIC_MCP_DISABLED`** ngay lập tức.
  - Giới hạn chặt kích thước trả về: `search_projects` tối đa `12`, `search_insights` tối đa `12`, `compare_projects` tối đa `3`.
  - **Không tự viết rate-limiter in-memory** (vô tác dụng giữa các isolate Cloudflare Workers) và **tuyệt đối không ghi D1** trên request công khai. Tài liệu hóa khuyến nghị cấu hình Cloudflare WAF Rate Limiting rule (`60 req/phút/IP` cho `/api/mcp`) trong `web/.env.example`.

#### 2. Nguyên tắc An toàn Tuyệt đối: 100% Read-Only · Quality-Gated · Zero-PII · Deep-Link Funnel
- Mọi tool đều khai báo `annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }`.
- **Chỉ đọc dữ liệu đã vượt cổng công khai** qua `web/src/server/geo/geo.service.ts` (`getLlmsIndexData`, `getGeoProjectDataBySlug`, `getGeoArticleDataBySlug`):
  - Dự án: `PUBLISHED` + `isProjectComplete`.
  - CSBH: `ACTIVE` + `toPublicProjectSalesPolicy()` (loại bỏ `note`, `createdBy`, `updatedBy`).
  - Bài viết: `PUBLISHED` + `isPostIndexable`.
  - Mock isolation: khi `isApiMockFallbackEnabled()` bật, 5 tool đọc D1 trả danh sách rỗng hoặc `404`; riêng **3 tool máy tính thuần** (`calculate_mortgage_stress_test`, `calculate_safe_budget`, `calculate_living_costs`) vẫn chạy độc lập 100%.
- **Vùng cách ly tuyệt đối:** Cấm import hoặc gọi bất kỳ mutation service, admin query, public query chưa bọc gate hay bảng nhạy cảm nào (`projects.mutations`, `findAdminProjects`, `findAdminProjectById`, `findAdminArticles`, `findAdminArticleById`, `findPublishedProjectBySlug`, `findPublishedArticles`, `findPublishedArticleBySlug`, `listProjectSalesPolicies`, `createArticle`, `updateArticle`, `recordAudit`, `leads`, `projectQuoteSnapshot`, `adminUser`, `adminSession`, `auditLog`, `siteContactSetting`, `media.service`). Toàn bộ 5 tool đọc D1 chỉ được lấy dữ liệu qua `web/src/server/geo/geo.service.ts` (`getLlmsIndexData`, `getGeoProjectDataBySlug`, `getGeoArticleDataBySlug`) — tự động đảm bảo đồng thời `isProjectComplete`, `isPostIndexable`, `toPublicProjectSalesPolicy()` và `isApiMockFallbackEnabled()`.
- **Anti-Stale-Price & Deep-Link Funnel bắt buộc:** Mọi output trả về đều đính kèm:
  - `source`: `{ name: "Hồ Sơ Chung Cư", url: <canonicalUrl> }`
  - `disclaimer`: `GEO_REFERENCE_DISCLAIMER`
  - `dataAsOf` *(cho dữ liệu dự án/CSBH)*: `{ priceAsOf, legalCheckedAt, legalSourceUrl, policyVersionCode, effectiveFrom, effectiveTo }`
  - `deepLinks`: URL đã nạp sẵn tham số kịch bản qua đúng chữ ký gốc trong repo: `buildAnalysisSharePath` & `buildFinancialLabSharePath(basePath, scenario, options?)` (`@/features/investment/share-params`) và `buildCompareProjectsHref(slugs, unitCategory?, paymentMode?)` (`@/features/projects/compare`) để dẫn người dùng về web xem biểu đồ, bản đồ Mapbox và xuất PDF A4.

#### 3. Lớp Thuần TypeScript — `web/src/lib/mcp/public-*.ts` *(4 file NEW, KHÔNG `"server-only"`, không DB/React, không import `@/app/`)*
1. **`web/src/lib/mcp/public-guards.ts`**:
   - `MAX_PUBLIC_MCP_BODY_BYTES = 64 * 1024`.
   - `PUBLIC_MCP_CORS_HEADERS` (đủ 4 header `Access-Control-*` không credentials).
   - `isPublicMcpEnabledFlag(rawValue: string | null | undefined): boolean` (trả `false` chỉ khi `rawValue?.trim().toLowerCase() === "false"`).
   - `isPublicJsonContentType(header: string | null | undefined): boolean` (tách media type trước `;`, lowercase === `"application/json"`).
2. **`web/src/lib/mcp/public-tool-schemas.ts`**:
   - Export **8 Zod v4 wire schemas gọn** + `PUBLIC_MCP_TOOL_SPECS`, dùng đúng hằng `as const` SSOT trong repo (tuyệt đối không gõ tay chuỗi lệch kiểu):
     - `area`: `z.enum(HANOI_AREA_KEYS)` (`@/features/projects/areas`, 18 canonical keys — không truyền `HANOI_AREA_NAMES` kiểu `readonly string[]` vào `z.enum`).
     - `budget`: `projectBudgetBucketSchema` / `z.enum(PROJECT_BUDGET_BUCKETS)` (`@/features/projects/schemas`).
     - `productType`: `z.enum(PROJECT_PRODUCT_TYPES)` (`@/features/projects/labels`).
     - `category` (bài viết): `z.enum(ARTICLE_CATEGORIES)` (`@/features/insights/schemas`).
     - `unitCategory`: `z.enum(["all", ...COMPARE_UNIT_CATEGORY_ORDER] as const)` khớp chính xác `CompareUnitCategory = "all" | "1pn" | "2pn" | "3pn" | "4pn_plus" | "low_rise"` (`@/features/projects/compare-unit-buckets`, **không** thêm `"studio"` hay `"duplex_penthouse"` vốn không tồn tại trong kiểu gốc).
     - `paymentMode`: `z.enum(["none", "htls_loan", "installment", "early_payment"] as const)` khớp `ComparePaymentMode` (`@/features/projects/compare-cashflow`).
   - **Ngân sách token cứng:** giữ `description` từng tool súc tích (1 câu ngắn), đảm bảo tổng `JSON.stringify(tools/list)` cho trọn bộ 8 tool **`< 10_000` ký tự**, **0 `$ref`, 0 `$defs`, 0 `$schema`, 0 `propertyNames`**; các tool `search_projects` và `search_insights` parse hợp lệ với `{}`.
3. **`web/src/lib/mcp/public-calculators.ts`** *(3 pure calculator handlers chạy thẳng domain engines — unit test trực tiếp 100%)*:
   1. `calculate_mortgage_stress_test` (`runMortgageStressTestTool`): gọi `calculateInvestment` + `calculateInterestStressScenarios` (`web/src/features/investment/amortization.ts`) + `buildAnalysisSharePath({ mode: "forward", ... })`; trả vốn tự có, khoản vay, tiền trả hàng tháng, dòng tiền ròng, lợi suất, ROE, **3 kịch bản Stress-Test (8,5% · 11,0% · 12,5%/năm)**, `source`, `disclaimer`, `deepLinks.analysisUrl`.
   2. `calculate_safe_budget` (`runSafeBudgetTool`): gọi `calculateReverseSafeBudget` + `formatBudgetRangeLabel` (`web/src/features/investment/reverse-budget.ts`) + `buildAnalysisSharePath({ mode: "reverse", ... })`; hỗ trợ `includeSafetyBuffer` (mặc định `true` → `REVERSE_SAFETY_DEFAULTS`: 12 tháng dự phòng + 2% chi phí ẩn KPBT) và `maxBankLtvPercent: 70 | 80`; trả `safeBudgetMin`, `safeBudgetMax`, `safeBudgetLabel`, `recommendedLoan`, `maxSafeLoan`, `limitingFactor`, `reserveAmount`, `source`, `disclaimer`, `deepLinks.analysisUrl`.
   3. `calculate_living_costs` (`runLivingCostsTool`): mặc định `kpbtAmountVnd = Math.round((propertyPriceVnd / 1.1) * 0.02)` nếu không truyền, gọi `calculateLivingCostBreakdown` (`web/src/features/investment/living-cost.ts`); trả `moveInOneTime`, `monthlyOngoing`, `source`, `disclaimer`, `deepLinks.analysisUrl`.
4. **`web/src/lib/mcp/public-resources.ts`**:
   - **4 Public Static Resources:**
     1. `hosochungcu://public/index` *(factory nhận `readIndex`, trả Markdown từ `renderLlmsIndexMarkdown`)*
     2. `hosochungcu://public/methodology` *(JSON quy trình thẩm định 5 bước + `LEGAL_MILESTONE_DEFINITIONS`)*
     3. `hosochungcu://public/areas` *(JSON `HANOI_AREA_GROUPS` 4 nhóm · 18 khu vực + `BUDGET_FILTER_OPTIONS`)*
     4. `hosochungcu://public/tools-guide` *(JSON hướng dẫn AI chọn công cụ, dẫn nguồn kèm mốc `priceAsOf` và deep-link)*
   - **2 Dynamic Resource Templates** *(dùng pattern `Promise<string | null>` → `{ matched: false }` → `-32002` đã chuẩn hóa ở SPEC 2)*:
     - `hosochungcu://public/projects/{slug}` (`text/markdown`)
     - `hosochungcu://public/articles/{slug}` (`text/markdown`)
   - **3 Buyer Workflow Prompts:**
     1. `recommend_apartments_by_budget` *(args: `equityVnd`, `maxMonthlyPaymentVnd`, `preferredArea?`, `purpose?`)*
     2. `evaluate_project_cashflow_and_risks` *(args: `projectSlug`, `listedPriceVnd?`, `unitType?`)*
     3. `compare_two_or_three_projects` *(args: `slugs`, `unitCategory?`, `paymentMode?`)*

#### 4. Lớp Server Public MCP — `web/src/server/mcp/public-*.ts` *(2 file NEW, `import "server-only"`)*
1. **`web/src/server/mcp/public-tools-discovery.ts`** — **5 D1-backed public-gated tools** *(chỉ đọc qua `web/src/server/geo/geo.service.ts`, tuyệt đối không gọi trực tiếp `findPublished*` hay `findAdmin*`)*:
   4. `search_projects`: lấy `getLlmsIndexData().projects` (đã qua `isProjectComplete` + mock isolation), lọc qua `matchesProjectQueryFilters` (`@/features/projects/filters`), giới hạn `limit <= 12`, trả tóm tắt (`slug`, `name`, `areaLabel`, `location`, `productType`, `salesStatus`, `handoverLabel`, `priceRange`, `priceAsOf`, `legalStatus`, `legalProgress`, `legalCheckedAt`, `tags`, `url`, `markdownUrl`, `financialLabUrl`) + `deepLinks.explorerUrl` + `disclaimer`.
   5. `get_project_dossier`: gọi `getGeoProjectDataBySlug(slug)`; không đạt gate / không thấy → `ApiError(404, "PROJECT_NOT_FOUND")`. Nếu `format === "markdown"` → trả thẳng `McpToolResult` (`{ content: [{ type: "text", text: renderProjectMarkdown(data) }] }`, tận dụng `isMcpToolResult` pass-through của `protocol.ts`). Nếu `format === "structured"` → trả JSON sạch gồm tổng quan, 6 mốc pháp lý (`normalizeLegalDossier`), `pricingTable`, `floorPlanUnits` (`normalizeFloorPlanZones`), `activeSalesPolicy` (chỉ các field công khai, KHÔNG có `note`/`createdBy`/`updatedBy`), `analysis`, `dataAsOf`, `disclaimer`, `deepLinks`.
   6. `compare_projects`: chuẩn hóa 2–3 slug qua `normalizeCompareSlugs(slugs)`, tải từng dự án qua `getGeoProjectDataBySlug`, trích thông số qua `extractProjectComparisonMetrics(project, activeSalesPolicy)` (`@/features/projects/compare`); chỉ chạy `evaluateComparisonItemCashflow` + `computeCashflowWinners` (`@/features/projects/compare-cashflow`) khi `paymentMode !== "none"` và có `unitCategory !== "all"` (khớp đúng hành vi `buildCompareProjectsHref(matchedSlugs, unitCategory, paymentMode)` tại `compare.ts:276-295`, trong đó `pay=` chỉ gắn khi `unitCategory !== "all"` — nếu truyền `paymentMode !== "none"` với `unitCategory === "all"`, ghi chú rõ trong output yêu cầu chọn `unitCategory` cụ thể để so sánh dòng tiền theo căn); trả bảng đối chiếu + `winners` + `skippedSlugs` + `deepLinks.compareUrl` (`absoluteUrl(buildCompareProjectsHref(matchedSlugs, unitCategory, paymentMode))`) + `disclaimer`.
   7. `search_insights`: nếu truyền `slug` → gọi `getGeoArticleDataBySlug(slug)` (`404 ARTICLE_NOT_FOUND` nếu không thấy/chưa đạt gate), trả metadata + `content` (chuẩn hóa & giới hạn an toàn theo `MAX_LLMS_FULL_ARTICLE_CHARS` kèm `markdownUrl` đọc toàn văn) + `sources` + `url`. Nếu không truyền `slug` → lọc `getLlmsIndexData().articles` (đã qua `isPostIndexable` + mock isolation) theo `category` + `search` (`normalizeVietnameseText`), giới hạn `limit <= 12` kèm `url` & `markdownUrl`.
   8. `simulate_project_payment_options`: gọi `getGeoProjectDataBySlug(projectSlug)` (`404 PROJECT_NOT_FOUND` nếu không đạt gate). Giải quyết CSBH theo đúng thứ tự:
      - Ưu tiên `activeSalesPolicy` (`status === "ACTIVE"` & `schemes.length > 0`, đã qua `toPublicProjectSalesPolicy()`, `policySource: "ACTIVE_POLICY"`).
      - Fallback chỉ khi có block `FINANCIAL_LAB` hợp lệ (`financialLabBlock.data.paymentOptions` đầy đủ): chuyển đổi qua `buildLegacySalesPolicyFromFinancialLab(financialLabBlock.data)` (`@/features/investment/policy-legacy`, đã validate bằng `projectSalesPolicyVersionSchema.parse`), đánh dấu rõ `policySource: "FINANCIAL_LAB"` và `policyVersionCode: "LEGACY_DEFAULT"` (ước tính sơ bộ, không phải CSBH chính thức của CĐT).
      - Nếu **không có cả hai** hoặc `schemes.length === 0` (hoặc parse fallback thất bại) → bắt buộc trả **`404 PROJECT_POLICY_UNAVAILABLE`** (tuyệt đối không tự bịa lãi suất hay đợt thanh toán).
      - Chạy `comparePolicySchemes` + trả `policySource`, `policyVersionCode`, `effectiveFrom`/`effectiveTo`, `priceAsOf`, `lowestPvSchemeCode`, `recommendedFeasibleSchemeCode`, `breakEvenRates`, tóm tắt từng phương án, `disclaimer`, và `deepLinks.financialLabUrl` gọi đúng chữ ký `absoluteUrl(buildFinancialLabSharePath(\`/projects/${project.slug}\`, scenario))` (`@/features/investment/share-params`) với đầy đủ trường bắt buộc của `FinancialLabShareScenario` (`propertyPrice`, `monthlyRent`, `ltvPercent`, `gracePeriodMonths`, `floatingInterestRate`, `loanTermYears`, `earlyDiscountPercent`, `operatingCostPercent`, `selectedOption`, kèm `policyVersion`, `schemeCode`, `opportunityRatePercent`).
2. **`web/src/server/mcp/public-server.ts`**:
   - Ghép **8 tools** (3 pure từ `public-calculators.ts` + 5 D1-backed từ `public-tools-discovery.ts`) + **4 static resources** + **2 dynamic templates** (`hosochungcu://public/projects/{slug}` → `renderProjectMarkdown`, `hosochungcu://public/articles/{slug}` → `renderArticleMarkdown`, trả `null` khi không tìm thấy/chưa đạt gate để `protocol.ts` trả `-32002`) + **3 buyer prompts**.
   - `onToolError`:
     - `ApiError` với `status < 500` → trả `{ code: error.code ?? "PUBLIC_REQUEST_ERROR", message: error.message, ...(error.details ? { details: error.details } : {}) }`.
     - `ZodError` → trả `{ code: "VALIDATION_ERROR", message: "Tham số đầu vào không hợp lệ.", details: ... }`.
     - Mọi lỗi 5xx / D1 / unexpected error khác → ghi `console.error` có cấu trúc (đẩy về Workers Observability), **tuyệt đối không gọi `recordAudit` ghi D1** và **không rò message SQLite/D1 hay stack trace**, trả `{ code: "PUBLIC_DATA_UNAVAILABLE", message: "Hệ thống dữ liệu công khai tạm thời gián đoạn, vui lòng thử lại sau." }`.

#### 5. Route Handler, Discovery trong `/llms.txt`, `.env.example`, Release Check & Contract Tests
- **`web/src/app/api/mcp/route.ts`** *(NEW)*: `export const dynamic = "force-dynamic"`, triển khai `POST`, `OPTIONS`, `DELETE`, `GET` (`405`), kiểm `PUBLIC_MCP_ENABLED` (`503 PUBLIC_MCP_DISABLED`), `Content-Type` (`415`), body `<= 64 KB` (`413`), JSON parse (`400` / `-32700`), trả `202` cho notifications và `200` cho RPC response kèm đầy đủ headers CORS + `Cache-Control: no-store` + `X-Robots-Tag: noindex, nofollow` + `nosniff` + `DENY`.
- **`web/src/lib/seo/geo-markdown.ts`**: bổ sung 1 mục ngắn `## Public MCP Server (Remote Streamable HTTP)` trong `renderLlmsIndexMarkdown` giới thiệu endpoint `${absoluteUrl("/api/mcp")}` và 8 công cụ tra cứu/tính toán (giữ nguyên toàn bộ các mục hiện có để không làm vỡ `test-geo-contracts.ts`).
- **`web/.env.example`**: bổ sung tài liệu `# PUBLIC_MCP_ENABLED=true` (kill-switch) kèm ghi chú khuyến nghị Cloudflare WAF Rate Limiting rule (`60 req/phút/IP`) cho `/api/mcp`.
- **`web/scripts/verify-seo-release.mjs`**: giữ nguyên toàn bộ kiểm tra hiện có của SPEC 1 & SPEC 2 (`robots.ts` giữ `"/api/mcp/internal/"`, `.env.example` giữ `MCP_INTERNAL_TOKEN=`); bổ sung kiểm tra:
  - `src/app/api/mcp/route.ts` có `X-Robots-Tag`, `PUBLIC_MCP_ENABLED`, `Access-Control-Allow-Origin`.
  - `src/server/mcp/public-tools-discovery.ts` có `getGeoProjectDataBySlug`, `getGeoArticleDataBySlug`, `getLlmsIndexData`.
  - `src/lib/seo/geo-markdown.ts` có `/api/mcp`.
  - `.env.example` có `PUBLIC_MCP_ENABLED`.
- **`web/scripts/test-public-mcp-contracts.ts`** *(NEW)* + nối `&& tsx --test scripts/test-public-mcp-contracts.ts` vào cuối `scripts.test` trong `web/package.json`. Phủ đủ **10 nhóm test case**:
  1. `isPublicMcpEnabledFlag` (`undefined`/`""`/`"true"` → `true`; `"false"`/`"FALSE"` → `false`), `isPublicJsonContentType`, `MAX_PUBLIC_MCP_BODY_BYTES === 65_536`.
  2. `dispatchMcpJsonRpc` + `PUBLIC_MCP_TOOL_SPECS`: `initialize` (`id: 0`), notifications (`202`), `ping`, `tools/list` đủ **8 tools**, mọi tool đều có `readOnlyHint: true` và `destructiveHint: false`, tổng `JSON.stringify(toolsListResult).length < 10_000`, **0 `$ref`/`$defs`/`$schema`/`propertyNames`**, `unitCategory` khớp chính xác `CompareUnitCategory` (không chứa `"studio"`/`"duplex_penthouse"`), các tool `search_projects`/`search_insights` parse hợp lệ `{}`.
  3. `runMortgageStressTestTool`: khớp `calculateInvestment` + `calculateInterestStressScenarios` (3 mốc 8,5% / 11% / 12,5%), có `disclaimer` và `deepLinks.analysisUrl` chứa `mode=forward&price=...&loan=...`.
  4. `runSafeBudgetTool`: khớp `calculateReverseSafeBudget` (cả `includeSafetyBuffer: true` 12T+2% và `false`), có `safeBudgetLabel`, `limitingFactor`, `disclaimer`, và `deepLinks.analysisUrl` chứa `mode=reverse&equity=...&cap=...`.
  5. `runLivingCostsTool`: khớp `calculateLivingCostBreakdown` (tự ước lượng KPBT 2% trước VAT khi không truyền, không double-count KPBT khi `equityIncludesKpbt: true`), có `disclaimer` và `deepLinks.analysisUrl`.
  6. `get_project_dossier` markdown mode (`isMcpToolResult` pass-through): handler trả sẵn `McpToolResult` được pass-through nguyên vẹn không bị `JSON.stringify` lại; và xác nhận `onToolError` làm sạch lỗi 5xx thành `PUBLIC_DATA_UNAVAILABLE` (không lộ message SQLite/D1).
  7. `resources/list` (**4 static resources**), `resources/templates/list` (**2 templates**), `resources/read` (static + template trả `null` → `-32002` + lỗi bất ngờ → `-32603`), `prompts/list` (**3 buyer prompts**), `prompts/get`.
  8. `renderLlmsIndexMarkdown`: chứa `${absoluteUrl("/api/mcp")}` và giữ nguyên mọi mục cũ của `llms.txt`.
  9. Static Read-Only / Zero-PII / Zero-Admin / `workerd` / Layer-Boundary Guard trên toàn bộ 7 file (`web/src/lib/mcp/public-*.ts`, `web/src/server/mcp/public-*.ts`, `web/src/app/api/mcp/route.ts`): 0 reference tới `projects.mutations`, `findAdminProjects`, `findAdminProjectById`, `findAdminArticles`, `findAdminArticleById`, `findPublishedProjectBySlug`, `findPublishedArticles`, `findPublishedArticleBySlug`, `listProjectSalesPolicies`, `createArticle`, `updateArticle`, `recordAudit`, `projectQuoteSnapshot`, `leadActivity`, `.lead.`, `adminUser`, `adminSession`, `auditLog`, `siteContactSetting`, `node:fs`, `node:crypto`; và 4 file `web/src/lib/mcp/public-*.ts` không chứa `"server-only"` hay `@/app/`.
  10. `robots()` & `.env.example` guard: trên mọi rule cho phép (`OAI-SearchBot`, `GPTBot`, `*`), `rule.disallow` **không chứa** `"/api/mcp"` và `"/api/mcp/"` (chống regression), đồng thời vẫn giữ `"/api/mcp/internal"` & `"/api/mcp/internal/"` bị chặn và `"/q/"` crawlable; `.env.example` chứa `PUBLIC_MCP_ENABLED`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Chưa triển khai MCP Apps UI widget (`ui://`) hay WebMCP browser API.
- Không sửa Internal Admin MCP Server (SPEC 2: `protocol.ts`, `internal-*`, `/api/mcp/internal`), `robots.ts`, `proxy.ts`, Prisma schema / D1 migrations, UI Public/Admin hay bất kỳ test cũ nào.
- Không thêm npm dependency mới.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`, `node:crypto`, `eval`/`new Function`/`next-mdx-remote`; chỉ dùng Web Standard `Request`/`Response`; đọc kill-switch qua `getWorkerEnvString`.
- [x] **D1 & Prisma 7:** Không sửa `web/prisma/schema.prisma` hay tạo migration mới; 100% chỉ đọc dữ liệu công khai thông qua `web/src/server/geo/geo.service.ts` (0 lệnh ghi D1).
- [x] **Bảo mật & RBAC:** Public Read-Only (`readOnlyHint: true`, `destructiveHint: false`), chỉ trả dự án/bài viết đạt cổng công khai và CSBH `ACTIVE` đã qua `toPublicProjectSalesPolicy()`, zero PII (`leads`, `quotes`, `users`, `audit`), giới hạn body `64 KB`, kill-switch `PUBLIC_MCP_ENABLED`, CORS `*` không dùng credentials.
- [ ] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** *(Không thay đổi JSX/CSS hiển thị.)*
- [x] **SEO & Editorial Gate:** Tôn trọng `isProjectComplete`, `isPostIndexable`, `isApiMockFallbackEnabled`, đính kèm `GEO_REFERENCE_DISCLAIMER` + mốc `priceAsOf`/`legalCheckedAt`/`versionCode` + deep-link funnel, gắn `X-Robots-Tag: noindex, nofollow` trên `/api/mcp`, và quảng bá `/api/mcp` trong `/llms.txt`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 làn (`Orchestrator`: Planner **Neon** + Executor **Helium**). Không chạy nhiều `pnpm build` song song trên cùng workspace.

### Lane 1 — `@public-remote-mcp-server`
- **OWNS (chỉ được sửa/tạo đúng 12 file sau — 8 mới + 4 sửa):**
  - *Tạo mới (8 file):*
    - `web/src/lib/mcp/public-guards.ts` *(NEW)*
    - `web/src/lib/mcp/public-tool-schemas.ts` *(NEW)*
    - `web/src/lib/mcp/public-calculators.ts` *(NEW)*
    - `web/src/lib/mcp/public-resources.ts` *(NEW)*
    - `web/src/server/mcp/public-tools-discovery.ts` *(NEW)*
    - `web/src/server/mcp/public-server.ts` *(NEW)*
    - `web/src/app/api/mcp/route.ts` *(NEW)*
    - `web/scripts/test-public-mcp-contracts.ts` *(NEW)*
  - *Chỉnh sửa (4 file):*
    - `web/src/lib/seo/geo-markdown.ts` *(chỉ bổ sung mục `## Public MCP Server (Remote Streamable HTTP)` trong `renderLlmsIndexMarkdown`)*
    - `web/.env.example` *(chỉ bổ sung `# PUBLIC_MCP_ENABLED=true` và ghi chú WAF rate limit)*
    - `web/scripts/verify-seo-release.mjs`
    - `web/package.json` *(chỉ nối thêm `&& tsx --test scripts/test-public-mcp-contracts.ts` vào cuối `scripts.test`)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài 12 file `OWNS` ở trên (bao gồm `web/src/lib/mcp/protocol.ts`, `web/src/lib/mcp/internal-*.ts`, `web/src/server/mcp/internal-*.ts`, `web/src/app/api/mcp/internal/route.ts`, `web/src/app/robots.ts`, `web/src/proxy.ts`, `web/prisma/*`, `web/pnpm-lock.yaml`, mọi UI component và mọi file test cũ).
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Đủ 8 file mới và 4 file sửa đúng hợp đồng ở Mục 2.1.
  - Đủ 8 tools (`tools/list < 10_000` ký tự), 4 static resources, 2 resource templates, 3 buyer prompts và pass trọn bộ 10 nhóm test case trong `web/scripts/test-public-mcp-contracts.ts`.
  - Pass trọn bộ lệnh kiểm tra ở Mục 5; báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers` thực tế từ `wc -l` / `git diff -U0`.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-27-public-remote-mcp-server/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Đối chiếu `git status --short` xác minh không có file ngoài 12 file `OWNS` bị chạm thêm.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`** vì `ripgrep` chưa được cài sẵn trên `PATH`.
- [x] **Test mới cho tính năng này:** `cd web && tsx --test scripts/test-public-mcp-contracts.ts` (đã tích hợp vào `pnpm test`) pass đủ 10 nhóm test case ở Mục 2.1.5.
- [x] **Smoke test `vite preview` (không cần token/DB cho 3 calculator):**
  - `OPTIONS /api/mcp` → `204` kèm `Access-Control-Allow-Origin: *`.
  - `GET /api/mcp` → `405 Allow: POST, DELETE, OPTIONS`.
  - `POST /api/mcp` `initialize` (`id: 0`) → `200` kèm `id: 0`, `serverInfo`, `capabilities`.
  - `POST /api/mcp` `notifications/initialized` → `202` body rỗng.
  - `POST /api/mcp` `tools/list` → `200`, đúng `8` tools, payload `< 10_000` bytes.
  - `POST /api/mcp` `tools/call` `calculate_safe_budget` → `200`, trả đúng khung giá an toàn + `disclaimer` + `deepLinks.analysisUrl`.
- [ ] **Prisma schema đổi:** Không áp dụng.
- [ ] **UI Public đổi (`pnpm layout:check`):** Không áp dụng.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm tính toán hay cổng `geo.service.ts` thật bằng stub trả về giá trị cứng.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi mới của SPEC 3 đều thuộc danh sách 12 file `OWNS` (hoặc `specs/2026-12-27-public-remote-mcp-server/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-27-public-remote-mcp-server/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/2026-12-27-public-remote-mcp-server/report.md.
```
