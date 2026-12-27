# SPEC 2: Internal Admin MCP Server (/api/mcp/internal · Streamable HTTP · EDITOR Draft-Only Operations)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-27`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ thêm endpoint API nội bộ /api/mcp/internal và cập nhật robots.ts; không sửa layout hay JSX hiển thị)`
> **Ảnh hưởng Prisma/D1:** `Không (tái sử dụng toàn bộ bảng D1 & domain service hiện có; ghi audit vào bảng audit_logs hiện có)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Protocol & Pure Guards/Schemas/Resources → Server Auth & Tool Handlers → Route Handler `/api/mcp/internal` → `robots.ts` / `.env.example` / Release Check / Contract Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Các lớp phụ thuộc tuần tự từ giao thức MCP & pure guards/schemas/resources (`web/src/lib/mcp/*`) → lớp auth & tool handlers gọi domain services (`web/src/server/mcp/*`) → Route Handler `/api/mcp/internal` → cập nhật `robots.ts`, `.env.example`, `verify-seo-release.mjs`, `package.json` và test hợp đồng `test-internal-mcp-contracts.ts`. Dùng **Orchestrator (Neon + Helium)** đảm bảo đồng bộ kiểu Zod v4 và không xung đột artifact build trên cùng workspace.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Xây dựng **Internal Admin MCP Server** chạy ngay trên Cloudflare Workers (`workerd`) tại endpoint **`/api/mcp/internal`** để các AI Agent vận hành nội bộ (Antigravity, Claude Code, Cursor) có thể đọc chuẩn schema thật của hệ thống, tạo/sửa **bản nháp (`DRAFT`)** hồ sơ dự án, bóc tách & kiểm chứng toán học chính sách bán hàng (`ProjectSalesPolicy`), soạn bài viết phân tích chuẩn `CONTENT_GUIDELINES.md`, quản lý tiện ích POI và tra cứu kho media R2 — **mà không bao giờ được tự xuất bản, xóa dữ liệu hay chạm tới PII khách hàng**.

#### 1. Kiến trúc Giao thức & Vận hành trên Cloudflare Workers (`workerd`)
- **Stateless Streamable HTTP MCP Server** (JSON-RPC 2.0 theo chuẩn MCP `2025-06-18` / `2025-03-26`, hỗ trợ fallback `2024-11-05`) tại **`/api/mcp/internal`**.
  - **Cố ý KHÔNG đặt dưới `/api/admin/`** để tách hoàn toàn khỏi cơ chế cookie session + Same-Origin browser trong `web/src/proxy.ts` (không sửa `web/src/proxy.ts`).
- **0 dependency mới & Schema 2 tầng gọn (Two-Layer Validation):**
  - Tận dụng `z.toJSONSchema(schema, { target: "draft-07", io: "input", unrepresentable: "any", cycles: "throw", reused: "inline" })` có sẵn trong `zod@4.3.6` kết hợp sanitizer xóa khóa `$schema` và `propertyNames` (100% phẳng, không có `$ref`/`$defs` đệ quy, không biến trường `.default(...)` thành `required`, tương thích sạch với Antigravity/Gemini, Claude Code và Cursor).
  - Dùng Web Standard `Request` / `Response` + `crypto.subtle` (100% tương thích `workerd`, không kéo Node polyfill hay xung đột `zod` v3/v4 của MCP SDK cũ).
- **Phương thức JSON-RPC / MCP hỗ trợ đầy đủ:**
  - `initialize` (đàm phán `protocolVersion`, khai báo capabilities `tools`, `resources`, `prompts`, `serverInfo`).
  - **Mọi JSON-RPC Notification** (request object hợp lệ nhưng không có trường `"id"` hoặc `body.id === undefined`, bao gồm `notifications/initialized`, `notifications/cancelled`, `notifications/roots/list_changed`, ...): luôn trả **`202 Accepted`**, body rỗng (tuyệt đối không trả `-32601`).
  - **Hỗ trợ `id: 0` hợp lệ:** Kiểm tra sự tồn tại của ID bằng `"id" in body && body.id !== undefined` (tuyệt đối không kiểm truthy `if (body.id)`).
  - `ping` (trả `{}`).
  - `tools/list`, `tools/call`.
  - `resources/list`, `resources/templates/list`, `resources/read`.
  - `prompts/list`, `prompts/get`.
- **HTTP methods tại `/api/mcp/internal`:**
  - `POST`: xử lý JSON-RPC 2.0 request / notification (single object; từ chối mảng batch / payload không phải object bằng mã `-32600`).
  - `DELETE`: trả `204 No Content` (stateless, không có session server-side để hủy).
  - `GET`: trả `405 Method Not Allowed` kèm `Allow: POST, DELETE`.
- **Cách kết nối client:** Antigravity / Claude Code / Cursor trỏ thẳng tới HTTP URL (`http://localhost:3001/api/mcp/internal` khi dev hoặc `https://hosochungcu.com/api/mcp/internal` khi production) kèm header `Authorization: Bearer <MCP_INTERNAL_TOKEN>` (và tùy chọn `X-MCP-Client-Name: <ten-agent>` để ghi vào `audit_logs`).

#### 2. Bảo mật Zero-Trust, Phân quyền Khóa cứng `EDITOR` & Chốt Draft-Only (Human-in-the-Loop)
- **Token Fail-Closed (`MCP_INTERNAL_TOKEN`):**
  - Đọc qua `getWorkerEnvString("MCP_INTERNAL_TOKEN")` (`web/src/server/cloudflare-env.ts`).
  - Nếu thiếu hoặc độ dài `< 32` ký tự → trả **`503 MCP_INTERNAL_NOT_CONFIGURED`** (tuyệt đối không bypass ở dev và không fallback chuỗi rỗng).
- **So khớp constant-time bằng Web Crypto:**
  - Dùng `crypto.subtle.digest("SHA-256", ...)` cho cả expected token và bearer token rồi so sánh từng byte bằng vòng lặp XOR (`timingSafeEqualBytes`). **Cấm dùng `node:crypto`** và **cấm log token thô**.
- **Chống DNS Rebinding (chuẩn MCP Streamable HTTP):**
  - Nếu request gửi kèm header `Origin`, bắt buộc khớp origin của `siteConfig.url` (chỉ cho phép thêm `localhost` / `127.0.0.1` khi `process.env.NODE_ENV !== "production"`). Request CLI/Agent không có `Origin` được chấp nhận sau khi qua kiểm tra Bearer token.
- **Giới hạn & Header an toàn HTTP:**
  - `POST` yêu cầu media type là `application/json` sau khi tách tham số `;` và lowercase (ví dụ chấp nhận `application/json; charset=utf-8`, trả `415` nếu sai).
  - Giới hạn body tối đa `512 KB` (`413` nếu vượt, kiểm tra cả `Content-Length` và số byte thực đọc).
  - Mọi response luôn gắn `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` *(kiểm chứng khi smoke-test không bị nhân đôi `X-Content-Type-Options` / `X-Frame-Options` với `web/next.config.ts:58-59`)*.
- **Khóa cứng Actor `role: "EDITOR"`:**
  - `id: "mcp-internal-agent"`
  - `email: "mcp-agent@internal.hosochungcu.com"`
  - `name`: `"MCP Agent"` hoặc `"MCP Agent (${sanitizedClientName})"` nếu header `X-MCP-Client-Name` khớp `[a-zA-Z0-9._ -]{1,40}`
  - `role: "EDITOR"` *(bất biến, tuyệt đối không nâng lên `"ADMIN"` bằng bất kỳ header hay input nào)*.
- **Chốt chặn leo thang đặc quyền (Defense-in-Depth trước Domain Services):**
  - **`update_project_draft`:** Input schema **KHÔNG** chứa `requestedPublicationAction`. Trước khi gọi `updateProjectEditor`, bắt buộc gọi `findAdminProjectById` kiểm tra `current.publicationStatus === "DRAFT"` (từ chối `PUBLISHED` / `ARCHIVED` với `403 MCP_DRAFT_ONLY_VIOLATION` — đồng thời chặn Agent lưu đè dự án `ARCHIVED` vốn không bị gate `projects:publish` chặn trong domain service). Chặn legacy block (`HERO`, `RICH_TEXT`, `RELATED_PROJECTS`), chặn URL ảnh `.svg` / `data:image/svg+xml` theo mẫu URL chính xác (tránh chặn nhầm văn bản có chữ `.svg` hoặc ảnh fallback hệ thống `/images/project-fallback.svg` nếu giữ nguyên), và luôn truyền cứng `requestedPublicationAction: "NONE"`.
  - **`upsert_article_draft`:** Input schema **KHÔNG** chứa `requestedAction` hay `indexable`. Bắt buộc validate đầy đủ payload (kèm `lintArticleMarkdownForGuidelines` và kiểm URL ảnh `.svg` mới — cho phép giữ nguyên fallback hệ thống `/images/project-fallback.svg`) **TRƯỚC khi gọi `createArticle`** để tuyệt đối không sinh bản nháp rỗng mồ côi khi cập nhật lỗi. Khi truyền `id` để cập nhật, bắt buộc kiểm tra `current.status === "DRAFT"` (từ chối `PUBLISHED` / `ARCHIVED` với `403 MCP_DRAFT_ONLY_VIOLATION`). Luôn truyền cứng `requestedAction: "NONE"` và `indexable: false` vào `updateArticle`.
  - **CSBH (`ProjectSalesPolicy`):** Chỉ cung cấp `create_sales_policy_draft` (mới hoặc clone) và `update_sales_policy_draft` (domain service vốn từ chối mọi bản non-`DRAFT` bằng `409 SALES_POLICY_NOT_DRAFT`). Riêng `create_sales_policy_draft` cho phép tạo CSBH nháp trên dự án `DRAFT` hoặc `PUBLISHED`, nhưng **phải từ chối nếu dự án gốc đang `ARCHIVED`** (`403 MCP_DRAFT_ONLY_VIOLATION`).
  - **Ngoại lệ có kiểm soát cho danh mục tham chiếu POI (`upsert_poi_landmark`):** Bảng `poi_landmarks` không có cột trạng thái `DRAFT`, nên `upsert_poi_landmark` ghi trực tiếp vào kho POI dùng chung theo đúng quyền `EDITOR` (`projects:write`) và ghi đầy đủ `audit_logs` trước/sau; tuyệt đối không có tool xóa (`deletePoiLandmark`) hay bulk-import (`bulkImportPoiLandmarks`).
- **Vùng cách ly tuyệt đối (Zero-PII / Zero-Admin-Control):**
  - Tuyệt đối KHÔNG tạo tool hay resource cho: `publishProject`, `archiveProject`, `removeDraftProject`, `activateProjectSalesPolicy`, `archiveProjectSalesPolicy`, `deleteDraftProjectSalesPolicy`, `deleteDraftArticle`, `deletePoiLandmark`, `bulkImportPoiLandmarks`, `deleteMediaItem` / `force_delete`, `Lead` / `LeadActivity`, `ProjectQuoteSnapshot`, `AdminUser` / `AdminSession`, đọc `audit_logs` (`listAuditLogs`), và `site_contact_settings`.
- **Audit Log đầy đủ & Chống flood D1:**
  - Mọi lệnh ghi đi qua domain service hiện có (tự gọi `recordAudit` với `actor` của MCP).
  - Bổ sung `recordAudit` vào D1 trong `internal-server.ts` cho `mcp.internal.tool_rejected` (khi **đã xác thực token hợp lệ** nhưng Agent vi phạm `MCP_DRAFT_ONLY_VIOLATION` hoặc `MCP_CONTENT_GUIDELINE_VIOLATION`).
  - **Chống flood `audit_logs` trên D1 khi bị quét bot:** Với request chưa xác thực (`401 MCP_UNAUTHORIZED` / `403 MCP_ORIGIN_FORBIDDEN`), **KHÔNG gọi `recordAudit` ghi D1**; chỉ ghi log có cấu trúc qua `console.warn` (tự động đẩy về Cloudflare Workers Observability `traces: enabled: true`, tuyệt đối không log token thô). Khi lên production, bổ sung Cloudflare WAF Rate Limiting rule cho `/api/mcp/internal`.

#### 3. Lớp Thuần TypeScript — `web/src/lib/mcp/` *(4 file NEW, KHÔNG `"server-only"`, không DB/React, không import từ `src/app/`)*
1. **`web/src/lib/mcp/protocol.ts`**:
   - Khai báo types chuẩn MCP JSON-RPC 2.0 (thiết kế đủ tổng quát để SPEC 3 Public MCP tái sử dụng trực tiếp): `McpProtocolVersion`, `McpToolAnnotations` (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`), `McpToolDefinition`, `McpResourceDefinition`, `McpResourceTemplateDefinition`, `McpPromptDefinition`, `McpServerRegistry`.
   - Helper `zodToMcpInputSchema(schema)`: gọi `z.toJSONSchema(schema, { target: "draft-07", io: "input", unrepresentable: "any", cycles: "throw", reused: "inline" })`, sau đó duyệt đệ quy xóa `$schema` và `propertyNames`, chuyển `additionalProperties: {}` thành `true` để tương thích 100% với Antigravity/Gemini, Claude Code và Cursor.
   - Helper `formatMcpToolJsonResult(payload)` / `formatMcpToolError(error)` và dispatcher `dispatchMcpJsonRpc(body, registry, context)`:
     - Xử lý đầy đủ `initialize`, mọi notification không có `"id"` (`202 Accepted` body rỗng), `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/templates/list`, `resources/read`, `prompts/list`, `prompts/get` kèm mã lỗi chuẩn JSON-RPC (`-32700`, `-32600`, `-32601`, `-32602`, `-32603`).
     - Hỗ trợ chính xác `id: 0` (`"id" in body && body.id !== undefined`).
2. **`web/src/lib/mcp/internal-guards.ts`**:
   - Hằng số: `MIN_MCP_TOKEN_LENGTH = 32`, `MAX_MCP_BODY_BYTES = 512 * 1024`, `MCP_INTERNAL_ACTOR_ID = "mcp-internal-agent"`, `MCP_INTERNAL_ACTOR_EMAIL = "mcp-agent@internal.hosochungcu.com"`, và **`FORBIDDEN_MCP_PROJECT_BLOCK_TYPES = new Set(["HERO", "RICH_TEXT", "RELATED_PROJECTS"])`** *(tự khai báo nội bộ trong `src/lib/mcp/`, tuyệt đối không import từ `src/app/(admin)/.../block-defaults.ts` để giữ đúng phân lớp `AGENTS.md` §1)*.
   - `sanitizeMcpClientName(rawHeader)` & `buildInternalMcpActor(rawClientName)` (luôn khóa cứng `role: "EDITOR"`).
   - `timingSafeEqualBytes(a: Uint8Array, b: Uint8Array)` & `verifyBearerTokenConstantTime(authHeader, expectedToken)` (dùng `crypto.subtle.digest("SHA-256", ...)`).
   - `isAllowedMcpOrigin(originHeader, configuredSiteUrl, isProduction)` & `isJsonContentType(contentTypeHeader)` (tách phần media type trước `;`, không phân biệt hoa/thường).
   - `assertDraftOnlyStatus(status, entityLabel)` (throw lỗi có mã `MCP_DRAFT_ONLY_VIOLATION` nếu khác `"DRAFT"`).
   - `isForbiddenSvgImageUrl(value, options?: { allowSystemFallback?: boolean })`: kiểm tra `data:image/svg+xml` hoặc URL/path kết thúc bằng `\.svg(?:$|[?#])` (cho phép riêng `/images/project-fallback.svg` khi `allowSystemFallback: true`); **không** dùng `.includes(".svg")` thô để tránh chặn nhầm văn bản mô tả.
   - `assertNoForbiddenProjectBlocksOrSvg(blocks, metadata?)`: chặn `FORBIDDEN_MCP_PROJECT_BLOCK_TYPES` (`HERO`, `RICH_TEXT`, `RELATED_PROJECTS`) và quét mọi trường URL ảnh/tài liệu trong `metadata` và `blocks` qua `isForbiddenSvgImageUrl`.
   - `lintArticleMarkdownForGuidelines(content: string): { errors: string[]; warnings: string[] }` (đồng bộ 100% với `CONTENT_GUIDELINES.md`):
     - **Errors (chặn ghi nháp qua `upsert_article_draft`):**
       - Có `# H1` ở **ngoài** fenced code block.
       - Có thẻ `<DataTable`.
       - Có `.svg` (`\.svg(?:$|[?#])`) hoặc `data:image/svg+xml` trong ảnh Markdown/HTML (`![...](...)`, `<SafeImage ...>`, `<ImageGallery ...>`, `<img ...>`).
       - Có block ```` ```mermaid ````.
       - Có ký tự sơ đồ ASCII box-drawing (`┌─`, `└─`, `├──`, `└──`, `│ `) ở **toàn văn bao gồm cả bên trong fenced code block** (vì AI thường đặt sơ đồ ASCII trong ```` ```text ````).
       - Có `<ChartEngine>` sai JSON `data='[...]'` *(phải giải mã HTML entity `&quot;`, `&#39;`, `&apos;`, `&lt;`, `&gt;`, `&amp;` trước khi `JSON.parse` giống `article-markdown-normalizer.ts`)*, hoặc `type="pie"` có `> 5` lát, hoặc giá trị `yKey` không phải số hữu hạn.
     - **Warnings (không chặn lưu, trả kèm cho Agent tự tinh chỉnh):** ảnh Markdown `![alt](src)` nằm chung dòng với văn bản thay vì đứng đoạn riêng; độ dài vượt `10_000` ký tự hoặc vượt `MAX_LLMS_FULL_ARTICLE_CHARS` (`12_000`); thiếu liên kết nội bộ (`/projects/`, `/analysis`, `/methodology`, `/projects/compare`); không có `## H2`.
3. **`web/src/lib/mcp/internal-tool-schemas.ts`** *(Kiến trúc 2 tầng gọn — tối ưu token `tools/list`)*:
   - Khai báo và export `MCP_CREATABLE_BLOCK_TYPES` (chỉ đúng 9 loại block hợp lệ: `PROJECT_OVERVIEW`, `LOCATION`, `IMAGE_GALLERY`, `PRICING_TABLE`, `FACILITIES_GRID`, `FLOOR_PLAN`, `TIMELINE_PROGRESS`, `FINANCIAL_LAB`, `SALES_POLICY` — tuyệt đối không lộ `HERO`, `RICH_TEXT`, `RELATED_PROJECTS`, `LOCATION_MAP`).
   - Khai báo và export đủ **16 Zod v4 wire input schemas gọn** (thuần, dùng chung cho server handlers và `test-internal-mcp-contracts.ts`):
     - Import trực tiếp các hằng enum SSOT (`HANOI_AREA_KEYS`, `PROJECT_PRODUCT_TYPES`, `SALES_STATUSES`, `ARTICLE_CATEGORIES`, `POI_CATEGORIES`, `POI_OPERATIONAL_STATUSES`, `MEDIA_FOLDERS`) để không trôi dạt schema.
     - **Nén các nhánh sâu ở Tầng 1 (Wire):** `blocks` dùng mảng `{ id?, type: z.enum(MCP_CREATABLE_BLOCK_TYPES), data: z.record(z.string(), z.unknown()) }`; `legalDossier`, `discounts[]`, `loanConfig`, `installments[]`, `defaultParams`, `candidate` dùng object/array gọn kèm `.describe(...)` trỏ thẳng tới URI MCP Resource tương ứng (`hosochungcu://specs/...`); các trường ngày dùng chuỗi ISO gọn thay vì regex 340 ký tự của `isoDateTimeSchema`.
     - **Ngân sách token cứng:** Tổng `JSON.stringify(tools/list)` cho trọn bộ 16 tool **phải `< 16_000` ký tự** (~3.000–3.500 token) và **0 `$ref`, 0 `$defs`, 0 `$schema`, 0 `propertyNames`**.
     - **Validation sâu ở Tầng 2:** Bên trong server handlers (`internal-tools-projects.ts`, `internal-tools-content.ts`), vẫn bắt buộc parse/validate đầy đủ bằng schema SSOT gốc (`updateProjectMetadataInputSchema`, `projectBlocksSchema`, `paymentSchemeSchema`, `createProjectSalesPolicyDraftInputSchema`, `updateProjectSalesPolicyDraftInputSchema`, `updateArticleInputSchema`, `createPoiLandmarkInputSchema`, `updatePoiLandmarkInputSchema`).
     - Tuyệt đối không đặt `requestedPublicationAction`, `requestedAction`, `indexable`, hay `role` trong bất kỳ input schema ghi nào.
4. **`web/src/lib/mcp/internal-resources.ts`**:
   - **5 Static Contract Resources** sinh trực tiếp từ SSOT trong repo (không hardcode bản sao lệch nguồn):
     1. `hosochungcu://specs/project-blocks` — danh sách 9 block hợp lệ (`PROJECT_OVERVIEW`, `LOCATION`, `IMAGE_GALLERY`, `PRICING_TABLE`, `FACILITIES_GRID`, `FLOOR_PLAN`, `TIMELINE_PROGRESS`, `FINANCIAL_LAB`, `SALES_POLICY`), cảnh báo 3 legacy block cấm tạo mới và JSON Schema mẫu chi tiết (sinh từ domain schema từng block).
     2. `hosochungcu://specs/project-completeness` — tiêu chí `isProjectComplete`, `LEGAL_MILESTONE_DEFINITIONS` (6 mốc pháp lý gốc), `HANOI_AREA_GROUPS` (4 nhóm · 18 `areaKey`), `PROJECT_LIFESTYLE_TAG_GROUPS` (4 nhóm · 16 tag chuẩn).
     3. `hosochungcu://specs/sales-policy-schema` — cấu trúc `ProjectSalesPolicy`, `paymentSchemeSchema` (`EARLY_PAYMENT` / `INSTALLMENT` / `HTLS_LOAN` / `CUSTOM`), chiết khấu, lịch đợt (nhấn mạnh `buyerPercent + bankPercent = 100%`, không tính 2% KPBT), thông số vay/HTLS và ví dụ mẫu.
     4. `hosochungcu://specs/article-editorial-guidelines` — ràng buộc `isPostIndexable`, `ARTICLE_CATEGORIES`, tóm tắt quy chuẩn `CONTENT_GUIDELINES.md` (bảng GFM thay `<DataTable>`, `<ChartEngine>`, cấm Mermaid/ASCII/SVG/`# H1`, ngân sách 10.000 / 12.000 ký tự vàng, deep-link nội bộ).
     5. `hosochungcu://specs/poi-categories` — `POI_CATEGORIES` và trạng thái vận hành POI (`POI_OPERATIONAL_STATUSES`).
   - **2 Dynamic Resource Templates** (khai báo URI template tại đây, đọc thực tế ở `internal-server.ts`):
     - `hosochungcu://projects/{id}`
     - `hosochungcu://articles/{id}`
   - **3 Workflow Prompts** (hướng dẫn Agent đọc đúng resource trước khi gọi tool ghi):
     1. `draft_project_dossier_from_brief` *(args: `projectName`, `rawBrief`)*
     2. `parse_sales_policy_to_draft` *(args: `projectId`, `versionCode`, `rawPolicyText`, `samplePriceVnd?`)*
     3. `draft_expert_insight_article` *(args: `topic`, `category`, `sourceNotes?`)*

#### 4. Lớp Server MCP — `web/src/server/mcp/` *(4 file NEW, `import "server-only"`)*
1. **`web/src/server/mcp/internal-auth.ts`**:
   - `authenticateInternalMcpRequest(request: Request)`:
     1. Kiểm tra `MCP_INTERNAL_TOKEN` (`getWorkerEnvString`) → nếu thiếu / `< 32` ký tự trả `503 MCP_INTERNAL_NOT_CONFIGURED`.
     2. Kiểm tra `Origin` (nếu có) qua `isAllowedMcpOrigin` → nếu sai ghi `console.warn` có cấu trúc (không ghi D1) và trả `403 MCP_ORIGIN_FORBIDDEN`.
     3. Xác thực `Authorization: Bearer ...` qua `verifyBearerTokenConstantTime` → nếu sai ghi `console.warn` có cấu trúc (tuyệt đối không lưu token thô, **không ghi D1** để chống flood `audit_logs`) và trả `401 MCP_UNAUTHORIZED`.
     4. Trả `{ ok: true, actor: buildInternalMcpActor(request.headers.get("x-mcp-client-name")) }`.
   - Helper `readBoundedJsonBody(request, MAX_MCP_BODY_BYTES)` kiểm `isJsonContentType(request.headers.get("content-type"))` (`415`, chấp nhận kèm `; charset=utf-8`) và dung lượng `<= 512 KB` (`413`).
2. **`web/src/server/mcp/internal-tools-projects.ts`** — **9 tools** (Dự án & CSBH):
   1. `list_projects` *(readOnly)* → `findAdminProjects` (lọc `publicationStatus`, `completeness`, `search`, `area`, `productType`, `page` mặc định `1`, `limit` mặc định `20`, tối đa `50`).
   2. `get_project_dossier` *(readOnly)* → `findAdminProjectById` + `getProjectCompletenessIssues` + `listProjectSalesPolicies`.
   3. `check_project_completeness` *(readOnly)* → kiểm theo `projectId` (qua `findAdminProjectById`) hoặc theo `candidate` (parse qua `projectSummarySchema.partial()` trong Tầng 2); trả `{ complete, issues, legalProgress }`.
   4. `create_project_draft` *(write, draft-only)* → `createProject({ name }, actor)`, trả `{ project, adminEditUrl: "/admin/projects/{id}/edit" }`.
   5. `update_project_draft` *(write, draft-only)* → kiểm `current.publicationStatus === "DRAFT"`, giữ nguyên `blocks` cũ nếu không truyền, validate Tầng 2 qua `updateProjectMetadataInputSchema` & `projectBlocksSchema`, kiểm `assertNoForbiddenProjectBlocksOrSvg`, gọi `updateProjectEditor(id, { metadata, blocks, expectedProjectVersion, expectedPageVersion, requestedPublicationAction: "NONE" }, actor)`, trả `{ project, completenessIssues, adminEditUrl }`.
   6. `list_project_sales_policies` *(readOnly)* → `listProjectSalesPolicies(projectId)`.
   7. `validate_sales_policy_math` *(readOnly, deterministic)* → validate Tầng 2 mảng `schemes[]` bằng `paymentSchemeSchema.array()`, chạy `evaluatePaymentScheme` và `comparePolicySchemes` (`web/src/features/investment/policy-engine.ts`) với `listedPriceWithVat`, `unitType?`, `opportunityRatePercent?`, `referenceDate?`; trả tổng `buyerPercent + bankPercent` của từng lịch thanh toán `installments[]` (**không cộng 2% KPBT** vào tổng 100%), chiết khấu, giá ròng, KPBT, vốn tự có ban đầu, trả góp trong/sau HTLS, `pvCost`, lãi suất hòa vốn `r*`, và danh sách cảnh báo khi `Math.abs(buyerSum + bankSum - 100) > 0.01`.
   8. `create_sales_policy_draft` *(write, draft-only)* → gọi `findAdminProjectById(projectId)` xác nhận dự án **không ở trạng thái `ARCHIVED`** (từ chối `ARCHIVED` với `403 MCP_DRAFT_ONLY_VIOLATION`); validate Tầng 2 bằng `cloneProjectSalesPolicyInputSchema` (nếu có `cloneFromPolicyId`, gọi `cloneProjectSalesPolicy`) hoặc `createProjectSalesPolicyDraftInputSchema` (gọi `createProjectSalesPolicyDraft`); trả `{ policy, projectSlug, adminEditUrl }`.
   9. `update_sales_policy_draft` *(write, draft-only)* → validate Tầng 2 bằng `updateProjectSalesPolicyDraftInputSchema`, gọi `updateProjectSalesPolicyDraft` (từ chối non-`DRAFT` với `409 SALES_POLICY_NOT_DRAFT`).
3. **`web/src/server/mcp/internal-tools-content.ts`** — **7 tools** (Bài viết, POI & Media):
   10. `list_articles` *(readOnly)* → gọi `findAdminArticles()` (lọc `status`, `category`, `search`), **bắt buộc lược bỏ cột `content`** để tránh nổ context window, áp `limit` mặc định `20` (tối đa `50`), trả `{ total, returned, truncated, items }` gồm summary metadata + `editorialIssuesCount`.
   11. `get_article` *(readOnly)* → `findAdminArticleById` + `getPostIndexabilityIssues` + `lintArticleMarkdownForGuidelines`.
   12. `check_article_editorial_gate` *(readOnly)* → kiểm theo `articleId` hoặc payload `candidate` trực tiếp; trả `{ indexableReady, indexabilityIssues, guidelineLint: { errors, warnings } }`.
   13. `upsert_article_draft` *(write, draft-only)*:
       - Chạy `lintArticleMarkdownForGuidelines(content)` nếu có `content`; nếu có **hard error** (`errors.length > 0`) → trả lỗi có cấu trúc `MCP_CONTENT_GUIDELINE_VIOLATION` kèm `errors` & `warnings` (chặn lưu bẩn).
       - Kiểm tra `cover` truyền vào qua `isForbiddenSvgImageUrl(cover, { allowSystemFallback: true })` (chặn ảnh `.svg` mới, cho phép giữ nguyên `/images/project-fallback.svg`).
       - **Khi tạo mới (không truyền `id`):** Validate trước toàn bộ payload cập nhật tương ứng với `updateArticleInputSchema` (trừ trường `slug` sẽ lấy từ `created.slug` nếu Agent không truyền) **TRƯỚC khi gọi `createArticle({ title, category }, actor)`** để tránh tạo bản nháp rỗng mồ côi khi dữ liệu lỗi; sau đó nếu có trường nội dung bổ sung, gọi `updateArticle(created.id, { ..., indexable: false, requestedAction: "NONE" }, actor)`.
       - **Khi cập nhật (có truyền `id`):** Đọc `findAdminArticleById(id)`, bắt buộc `current.status === "DRAFT"` (`MCP_DRAFT_ONLY_VIOLATION` nếu khác), merge với các trường được truyền, validate Tầng 2 bằng `updateArticleInputSchema`, gọi `updateArticle(id, { ..., indexable: false, requestedAction: "NONE" }, actor)`.
       - Trả `{ article, indexabilityIssues, guidelineWarnings, adminEditUrl: "/admin/content/{id}/edit" }`.
   14. `list_pois` *(readOnly)* → gọi `listPoiLandmarks(filters)`, áp `limit` mặc định `30` (tối đa `100`), trả `{ total, returned, truncated, items }` (tránh đổ toàn bộ 177+ POI vào context Agent).
   15. `upsert_poi_landmark` *(write — kho POI tham chiếu dùng chung)* → validate Tầng 2 bằng `createPoiLandmarkInputSchema` / `updatePoiLandmarkInputSchema`; nếu không truyền `id` gọi `createPoiLandmark`, có `id` gọi `updatePoiLandmark`; nếu `verifyCoordinates !== false`, gọi `verifyPoiCoordinateQuality({ lat: saved.lat, lng: saved.lng, address: saved.address, excludeId: saved.id })` (**bắt buộc truyền `excludeId: saved.id`** để không tự so sánh với chính nó ở khoảng cách `0m`).
   16. `list_media_assets` *(readOnly)* → gọi `listMediaItems({ ...query, status: "ACTIVE", page: query.page ?? 1, limit: Math.min(query.limit ?? 20, 50), includeUsage: query.includeUsage ?? false })` (**mặc định `includeUsage: false`** để tránh full-table scan D1 bảng `projects` & `articles` mỗi lượt gọi).
4. **`web/src/server/mcp/internal-server.ts`**:
   - Ghép 16 tools + 5 static resources + 2 dynamic resource templates (`hosochungcu://projects/{id}`, `hosochungcu://articles/{id}`) + 3 prompts vào `McpServerRegistry`.
   - Bọc lỗi `ApiError` / `ZodError` / `MCP_DRAFT_ONLY_VIOLATION` / `MCP_CONTENT_GUIDELINE_VIOLATION` thành MCP tool result `{ isError: true, content: [...] }` rõ `path` + `message` tiếng Việt để Agent tự sửa ngay trong 1 lượt, đồng thời ghi `recordAudit` (`action: "mcp.internal.tool_rejected"`) cho các ca bị từ chối vì `MCP_DRAFT_ONLY_VIOLATION` hoặc `MCP_CONTENT_GUIDELINE_VIOLATION`.

#### 5. Route Handler, `robots.ts`, `.env.example`, Release Check & Contract Tests
- **`web/src/app/api/mcp/internal/route.ts`** *(NEW)*: `export const dynamic = "force-dynamic";`, xử lý `POST`, `DELETE` (`204`), `GET` (`405`, `Allow: POST, DELETE`) với đầy đủ security headers `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-Robots-Tag: noindex, nofollow`.
- **`web/src/app/robots.ts`**: thêm `"/api/mcp/internal"` và `"/api/mcp/internal/"` vào `DISALLOWED_PATHS`.
  - **Bắt buộc giữ nguyên:** 4 nhóm RFC-9309 hiện có; **KHÔNG** chặn `"/api/mcp"` (để dành cho Public MCP ở SPEC 3); **KHÔNG** thêm chuỗi `"/q"` hay `"/q/"` (để giữ nguyên hợp đồng `web/scripts/test-quotes.ts:L246-L249`).
- **`web/.env.example`**: bổ sung dòng comment hướng dẫn cấu hình `# MCP_INTERNAL_TOKEN=` (giá trị trống, tuyệt đối không commit secret thật).
- **`web/scripts/verify-seo-release.mjs`**: giữ nguyên toàn bộ kiểm tra hiện có; bổ sung kiểm tra:
  - `src/app/robots.ts` chứa `"/api/mcp/internal/"`.
  - `src/app/api/mcp/internal/route.ts` có `authenticateInternalMcpRequest` và `X-Robots-Tag`.
  - `src/server/mcp/internal-auth.ts` có `verifyBearerTokenConstantTime` và `MCP_INTERNAL_TOKEN`.
  - `.env.example` có dòng nhắc `MCP_INTERNAL_TOKEN`.
- **`web/scripts/test-internal-mcp-contracts.ts`** *(NEW)* + nối `&& tsx --test scripts/test-internal-mcp-contracts.ts` vào cuối `scripts.test` trong `web/package.json`. Phủ đủ **10 nhóm test case**:
  1. `verifyBearerTokenConstantTime` (khớp đúng, sai ký tự, sai độ dài, thiếu prefix `Bearer `, token cấu hình `< 32` ký tự), `isAllowedMcpOrigin` (không có `Origin`, đúng site URL, localhost khi dev, chặn localhost ở prod và domain lạ) & `isJsonContentType` (chấp nhận `application/json; charset=utf-8`, từ chối `text/plain`).
  2. `buildInternalMcpActor`: khóa cứng `role: "EDITOR"`, sanitize `X-MCP-Client-Name` (cắt ký tự đặc biệt/XSS/quá dài).
  3. `assertDraftOnlyStatus` (`DRAFT` pass; `PUBLISHED` / `ARCHIVED` throw `MCP_DRAFT_ONLY_VIOLATION`) & `assertNoForbiddenProjectBlocksOrSvg` (chặn `HERO`, `RICH_TEXT`, `RELATED_PROJECTS`, `.svg`, `data:image/svg+xml` ở `metadata`/`blocks`, không chặn nhầm văn bản mô tả chứa chữ `.svg` và cho phép `/images/project-fallback.svg` khi `allowSystemFallback: true`).
  4. `lintArticleMarkdownForGuidelines`: bắt đủ hard errors (`# H1` ngoài fence, `<DataTable`, `.svg`, ```` ```mermaid ````, ASCII box-drawing `┌─`/`├──` **kể cả bên trong fenced code block**, `<ChartEngine>` JSON lỗi / `pie > 5` lát / `yKey` string — đồng thời **chấp nhận** `<ChartEngine>` hợp lệ có HTML entities `&quot;`/`&#39;`) và warnings (ảnh cùng dòng text, vượt `10_000` / `12_000` ký tự, thiếu link nội bộ).
  5. `dispatchMcpJsonRpc` + `zodToMcpInputSchema`: `initialize`, mọi notification không có `id` (`notifications/initialized`, `notifications/cancelled` → `202`), request với `id: 0`, `ping`, `tools/list`:
     - Đủ **16 tools**, tổng `JSON.stringify(toolsListResult).length < 16_000`.
     - **0 chuỗi cấm** trong `tools/list`: `"$ref"`, `"$defs"`, `"$schema"`, `"propertyNames"`, `"HERO"`, `"RICH_TEXT"`, `"RELATED_PROJECTS"`, `"LOCATION_MAP"`, `"requestedPublicationAction"`, `"requestedAction"`, `"indexable"`.
     - 4 tool `list_*` (`list_projects`, `list_articles`, `list_pois`, `list_media_assets`) parse hợp lệ với `{}` (xác nhận `io: "input"` không đẩy trường `.default(...)` vào `required`).
     - `resources/list` (**5 resources**), `resources/templates/list` (**2 templates**), `resources/read`, `prompts/list` (**3 prompts**), `prompts/get`, mã lỗi `-32601` / `-32602`.
  6. `validate_sales_policy_math` (gọi `evaluatePaymentScheme` & `comparePolicySchemes` thật trong `policy-engine.ts`): kiểm tính chính xác tổng `buyerPercent + bankPercent` (không tính 2% KPBT), KPBT, chiết khấu, cảnh báo lệch `!= 100%`.
  7. Static privilege-escalation & handler invariants guard: quét `web/src/server/mcp/*.ts` và `web/src/lib/mcp/*.ts` đảm bảo không chứa `publishProject`, `archiveProject`, `removeDraftProject`, `activateProjectSalesPolicy`, `archiveProjectSalesPolicy`, `deleteDraftProjectSalesPolicy`, `deleteDraftArticle`, `deletePoiLandmark`, `bulkImportPoiLandmarks`, `deleteMediaItem`; xác nhận `internal-tools-content.ts` đặt `includeUsage: query.includeUsage ?? false` và truyền `excludeId:` cho `verifyPoiCoordinateQuality`; xác nhận `internal-auth.ts` không gọi `recordAudit` khi `401` (chống flood D1).
  8. Static zero-PII / zero-leak / `workerd` / layer-boundary guard: đảm bảo không chứa `projectQuoteSnapshot`, `leadActivity`, `.lead.`, `adminUser`, `adminSession`, `listAuditLogs`, `siteContactSetting`, `node:fs`, `node:crypto`; xác nhận `web/src/lib/mcp/*.ts` không import `"server-only"` và không import từ `@/app/` hay `src/app/`.
  9. `robots()` test: 4 nhóm RFC-9309 giữ nguyên; disallow `"/api/mcp/internal"` và `"/api/mcp/internal/"`; KHÔNG disallow `"/api/mcp"` (để dành SPEC 3) và KHÔNG disallow `"/q/"`.
  10. `.env.example` check: chứa `MCP_INTERNAL_TOKEN` nhưng không chứa secret thật (giá trị trống/comment).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Chưa làm **SPEC 3** (Public Read-Only Remote MCP Server tại `/api/mcp`).
- Không tạo trang quản lý token trong `/admin` (dùng Cloudflare Workers Secret `MCP_INTERNAL_TOKEN` + `.env.local` khi dev).
- Không hỗ trợ upload file nhị phân / media qua MCP (chỉ đọc qua `list_media_assets`; upload ảnh thực hiện qua `/admin/media`).
- Không sửa Prisma schema / D1 migrations, không sửa `web/src/proxy.ts`, không thêm npm dependency mới, không sửa UI Public/Admin hay bất kỳ file test cũ nào (`test-quotes.ts`, `test-geo-contracts.ts`, `test-article-rendering.ts`...).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`, `node:crypto`, `eval`/`new Function`/`next-mdx-remote`; chỉ dùng Web Standard `Request`/`Response` và `crypto.subtle`; đọc secret qua `getWorkerEnvString`.
- [x] **D1 & Prisma 7:** Không sửa `web/prisma/schema.prisma` hay tạo migration mới; mọi thao tác đọc/ghi tái sử dụng các domain services hiện có trên `getPrisma()`.
- [x] **Bảo mật & RBAC:** Token `MCP_INTERNAL_TOKEN` fail-closed (`>= 32` ký tự, constant-time SHA-256), khóa cứng actor `role: "EDITOR"`, chốt draft-only trên `Project`, `ProjectSalesPolicy` (từ chối tạo CSBH trên dự án `ARCHIVED`), `Article` (ngoại lệ có kiểm soát cho danh mục tham chiếu POI `upsert_poi_landmark` theo quyền `projects:write` + audit đầy đủ), chặn `image/svg+xml` và legacy blocks, ghi `audit_logs` cho mọi thao tác đã xác thực (không ghi D1 cho `401` chưa xác thực để chống flood; không lưu token thô), cách ly tuyệt đối PII (`leads`, `quotes`, `users`, `audit:read`).
- [ ] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** *(Không thay đổi JSX/CSS hiển thị.)*
- [x] **SEO & Editorial Gate:** Thực thi `isProjectComplete`, `isPostIndexable` và quy chuẩn `CONTENT_GUIDELINES.md` ngay trong MCP guards & linter; response `/api/mcp/internal` luôn gắn `X-Robots-Tag: noindex, nofollow`; `robots.ts` chặn `/api/mcp/internal` & `/api/mcp/internal/` nhưng giữ `/q/` crawlable và `/api/mcp` mở cho SPEC 3.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 làn (`Orchestrator`: Planner **Neon** + Executor **Helium**). Không chạy nhiều `pnpm build` song song trên cùng workspace.

### Lane 1 — `@internal-admin-mcp-server`
- **OWNS (chỉ được sửa/tạo đúng 14 file sau — 10 mới + 4 sửa):**
  - *Tạo mới (10 file):*
    - `web/src/lib/mcp/protocol.ts` *(NEW)*
    - `web/src/lib/mcp/internal-guards.ts` *(NEW)*
    - `web/src/lib/mcp/internal-tool-schemas.ts` *(NEW)*
    - `web/src/lib/mcp/internal-resources.ts` *(NEW)*
    - `web/src/server/mcp/internal-auth.ts` *(NEW)*
    - `web/src/server/mcp/internal-tools-projects.ts` *(NEW)*
    - `web/src/server/mcp/internal-tools-content.ts` *(NEW)*
    - `web/src/server/mcp/internal-server.ts` *(NEW)*
    - `web/src/app/api/mcp/internal/route.ts` *(NEW)*
    - `web/scripts/test-internal-mcp-contracts.ts` *(NEW)*
  - *Chỉnh sửa (4 file):*
    - `web/src/app/robots.ts`
    - `web/.env.example`
    - `web/scripts/verify-seo-release.mjs`
    - `web/package.json` *(chỉ nối thêm `&& tsx --test scripts/test-internal-mcp-contracts.ts` vào cuối `scripts.test`)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài 14 file `OWNS` ở trên (bao gồm `web/src/proxy.ts`, `web/prisma/*`, `web/pnpm-lock.yaml`, `web/src/server/projects/*`, `web/src/server/articles/*`, `web/src/server/pois/*`, `web/src/server/media/*`, mọi UI component và mọi file test cũ như `test-quotes.ts`, `test-geo-contracts.ts`, `test-article-rendering.ts`).
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Đủ 10 file mới và 4 file sửa khớp đúng hợp đồng ở Mục 2.1.
  - Đủ 16 tools, 5 static resources, 2 resource templates, 3 workflow prompts và pass toàn bộ 10 nhóm test case trong `web/scripts/test-internal-mcp-contracts.ts`.
  - Pass trọn bộ lệnh kiểm tra ở Mục 5; báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers` thực tế từ `wc -l` / `git diff -U0`.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-27-internal-admin-mcp-server/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Đối chiếu `git status --short` xác minh không có file ngoài 14 file `OWNS` bị chạm thêm.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`** vì `ripgrep` chưa được cài sẵn trên `PATH`.
- [x] **Test mới cho tính năng này:** `cd web && tsx --test scripts/test-internal-mcp-contracts.ts` (đã tích hợp vào `pnpm test`) pass đủ 10 nhóm test case ở Mục 2.1.5.
- [x] **Smoke test fail-closed & JSON-RPC (khi chạy server local):** Gửi request `curl` kiểm tra:
  - Không có `MCP_INTERNAL_TOKEN` → trả `503 MCP_INTERNAL_NOT_CONFIGURED`.
  - Bearer token sai → trả `401 MCP_UNAUTHORIZED` (không ghi dòng rác vào `audit_logs`).
  - `GET /api/mcp/internal` → trả `405 Method Not Allowed` (`Allow: POST, DELETE`).
  - `POST` với `Content-Type: application/json; charset=utf-8` + Bearer token hợp lệ + `{"jsonrpc":"2.0","id":0,"method":"initialize",...}` → trả `200` kèm `id: 0`, `serverInfo`, `capabilities`, và xác nhận không bị nhân đôi header `X-Content-Type-Options` / `X-Frame-Options` với `web/next.config.ts`.
  - Notification không có `id` (`{"jsonrpc":"2.0","method":"notifications/initialized"}`) → trả `202 Accepted` body rỗng.
  - Bearer token hợp lệ + `{"jsonrpc":"2.0","id":2,"method":"tools/list"}` → trả đúng 16 tools, tổng payload `< 16 KB` và không có `$ref`/`$defs`/`$schema`/`propertyNames`.
  *(Nếu môi trường chưa cấu hình DB local hoặc chưa chạy server, ghi chú trung thực giới hạn kiểm chứng runtime trong `report.md`.)*
- [ ] **Prisma schema đổi:** Không áp dụng.
- [ ] **UI Public đổi (`pnpm layout:check`):** Không áp dụng.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi mới của SPEC 2 đều thuộc danh sách 14 file `OWNS` (hoặc `specs/2026-12-27-internal-admin-mcp-server/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-27-internal-admin-mcp-server/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/2026-12-27-internal-admin-mcp-server/report.md.
```
