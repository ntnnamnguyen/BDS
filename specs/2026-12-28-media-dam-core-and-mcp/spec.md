# SPEC (Pha 1/2): Media DAM Core (D1 `MediaLink` · R2 Phẳng · Services · Usage Sync · Internal MCP Vision Triage)

> **Trạng thái:** `DONE` *(Audit PASS 2026-12-28 — đã vá 1 P1 + 2 P2, 214/214 tests pass)*
> **Ngày tạo:** `2026-12-28`
> **Chuỗi triển khai:** `Pha 1/2` *(Pha tiếp theo: `specs/2026-12-28-media-dam-admin-ui-and-scope-context/spec.md` — chỉ chạy sau khi Pha 1 đạt `PASS`)*
> **Người lập SPEC (Architect):** Gemini + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không`
> **Mức độ ảnh hưởng Admin UI:** `Không (giữ 100% tương thích ngược cho toàn bộ trang /admin/media, /admin/projects, /admin/content hiện tại; UI DAM nâng cấp ở Pha 2)`
> **Ảnh hưởng Prisma/D1:** `Có — mở rộng bảng Media + thêm bảng media_links qua migration 0016_media_dam_and_links.sql (chưa có dữ liệu production cũ nên không cần script backfill)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator** · Workers: **Helium** · `@verifier`: **Model khác** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Prisma schema + migration `0016` + `prisma:generate` → Pure DAM schemas → R2 phẳng + Web Crypto SHA-256 + `media-links.service.ts` + `media.service.ts` + hooks Project/Article/SalesPolicy + Upload API/Actions → Internal MCP multimodal `ImageContent` & tools → Contract tests & full verification gate)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho Pha 1:** Toàn bộ 24 file đi theo chuỗi phụ thuộc chặt từ Prisma 7 / D1 migration `0016` → `prisma:generate` → tầng server Media & Usage Hooks → Internal MCP. Chạy 1 luồng **Orchestrator** đảm bảo không xung đột artifact sinh tự động (`web/src/generated/prisma/`, `.vinext/`, `dist/`) và khóa chặt kiểu Zod v4 + Prisma 7 trước khi bước sang Pha 2 (Admin UI).

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope — Pha 1: Tầng Dữ liệu, Lưu trữ Cloudflare & Internal MCP)

Tối ưu triệt để cách tổ chức lưu trữ tài sản Media trên **Cloudflare R2 + Cloudflare D1 + Cloudflare Workers (`workerd`)** theo mô hình **DAM 3 lớp**, triệt tiêu full-table scan `loadMediaUsageTargets` trên D1, chống rác object trên R2 và mở cổng **AI Vision Triage** an toàn qua Internal MCP.

#### 1. Kiến trúc DAM 3 lớp (Tách R2 Blob Store khỏi Phân loại & Quan hệ D1)
- **R2 là immutable blob store phẳng theo ngày:**
  - File chính: `ho-so-chung-cu/YYYY/MM/<uuid>-<safeFileName>`.
  - Bản preview nhỏ (cho AI/UI): `ho-so-chung-cu/previews/YYYY/MM/<uuid>-preview.webp`.
  - **Không** nhúng `projectSlug` hay `articleSlug` vào R2 key để đổi slug không bao giờ gãy URL, không phải copy/xóa object trên R2 và giữ nguyên cache CDN `public, max-age=31536000, immutable`.
  - **Lưu ý vận hành bucket công khai:** Mọi key `ho-so-chung-cu/*` được phục vụ công khai tại `/api/media/[...key]` (`public, max-age=31536000, immutable`). Do đó `LEGAL_DOC` và `SALES_DOC` chỉ lưu tài liệu dự kiến công bố cho khách mua — tuyệt đối không lưu tài liệu nội bộ mật.
- **Tách 2 trục độc lập:**
  - **Trục 1 — Bản chất tài sản (`MediaAssetKind`, 8 giá trị):**
    1. `RENDER` — Phối cảnh thiết kế
    2. `ACTUAL_PHOTO` — Ảnh thực tế / tiến độ / hiện trạng
    3. `FLOOR_PLAN` — Mặt bằng tổng thể / tầng / căn hộ *(chế độ nét cao 3600px ở Pha 2)*
    4. `FACILITY` — Tiện ích nội khu
    5. `CHART_MAP` — Biểu đồ, bảng số liệu, bản đồ quy hoạch/hạ tầng *(chế độ nét cao 3600px ở Pha 2)*
    6. `LEGAL_DOC` — Hồ sơ pháp lý (GPXD, 1/500, công văn công khai)
    7. `SALES_DOC` — Tài liệu bán hàng, CSBH, bảng giá công khai
    8. `EDITORIAL` — Ảnh bìa / minh họa bài viết chung
  - **Trục 2 — Quan hệ Nhiều–Nhiều qua `MediaLink` (`media_links`):**
    - Hỗ trợ 3 phạm vi `MediaEntityType`: `PROJECT` (`Project.id`), `ARTICLE` (`Article.id`), `AREA` (`HanoiAreaKey` trong `web/src/features/projects/areas.ts`).
    - Ảnh chưa có link `SCOPE` nào thuộc nhóm **Hộp thư đến / Chưa gán (`unscoped`)**.
- **Tách `MediaLinkRole` (`SCOPE` vs `USAGE`):**
  - `SCOPE`: Ngăn kéo tổ chức — **không** chặn xóa nếu upload nhầm.
  - `USAGE`: Tự động đồng bộ khi lưu `Project`, `ProjectSalesPolicy`, `Article` — chặn xóa ảnh đang hiển thị và **loại bỏ hoàn toàn full-table scan `loadMediaUsageTargets`** trên D1.

#### 2. Database D1 & Prisma 7 (`web/prisma/schema.prisma` + `web/prisma/migrations/0016_media_dam_and_links.sql`)
- Thêm 4 enum Prisma:
  - `MediaAssetKind`: `RENDER`, `ACTUAL_PHOTO`, `FLOOR_PLAN`, `FACILITY`, `CHART_MAP`, `LEGAL_DOC`, `SALES_DOC`, `EDITORIAL`
  - `MediaAiStatus`: `PENDING`, `ANALYZED`, `VERIFIED`, `SKIPPED`
  - `MediaEntityType`: `PROJECT`, `ARTICLE`, `AREA`
  - `MediaLinkRole`: `SCOPE`, `USAGE`
- Mở rộng `model Media` *(giữ nguyên toàn bộ cột cũ và tên bảng `"Media"` để tương thích ngược)*:
  - `assetKind MediaAssetKind @default(EDITORIAL) @map("asset_kind")`
  - `title String?`
  - `altText String? @map("alt_text")`
  - `caption String?`
  - `aiSummary String? @map("ai_summary")`
  - `aiTags Json @default("[]") @map("ai_tags")` *(SQL migration bắt buộc viết `DEFAULT '[]'` có nháy đơn — cấm unquoted `DEFAULT []` theo `web/scripts/test-d1-readiness.mjs`)*
  - `searchText String? @map("search_text")` *(cột text chuẩn hóa ghép từ `fileName`, `publicId`, `folder`, `title`, `altText`, `caption`, `aiSummary`, `aiTags` — dùng cho SQL `contains` trên 1 cột duy nhất, tránh lỗi `JsonFilter` của Prisma 7 trên SQLite/D1 và giảm chi phí scan D1)*
  - `aiStatus MediaAiStatus @default(PENDING) @map("ai_status")`
  - `capturedAt String? @map("captured_at")`
  - `sourceCredit String? @map("source_credit")`
  - `sha256 String?`
  - `previewPublicId String? @map("preview_public_id")`
  - `updatedAt DateTime @default(now()) @updatedAt @map("updated_at")` *(SQL migration: `DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`)*
  - `links MediaLink[]`
  - Indexes: `@@index([assetKind, createdAt])`, `@@index([aiStatus, createdAt])`, `@@index([sha256])`, `@@index([status, createdAt])`
- Tạo `model MediaLink` (`@@map("media_links")`):
  - `id String @id @default(uuid())`
  - `mediaId String @map("media_id")` (`Media` relation, `onDelete: Cascade`)
  - `entityType MediaEntityType @map("entity_type")`
  - `entityId String @map("entity_id")`
  - `linkRole MediaLinkRole @map("link_role")`
  - `slot String @default("")` *(bắt buộc non-null `""` thay vì `String?` vì SQLite coi nhiều `NULL` là khác nhau trong ràng buộc `UNIQUE`)*
  - `createdAt DateTime @default(now()) @map("created_at")`
  - `@@unique([mediaId, entityType, entityId, linkRole, slot])`
  - `@@index([entityType, entityId, linkRole])`
  - `@@index([mediaId, linkRole])`
- **Ràng buộc D1/Prisma 7:** Tuyệt đối **không** dùng interactive `prisma.$transaction(async ...)`; dùng thao tác tuần tự hoặc array batch đơn giản an toàn trên Cloudflare D1.

#### 3. Pure Schemas, R2 Storage Phẳng & Validation Web Crypto
- **`web/src/features/media/schemas.ts`:**
  - Export các hằng & label SSOT: `MEDIA_ASSET_KINDS`, `MEDIA_ASSET_KIND_LABELS`, `MEDIA_AI_STATUSES`, `MEDIA_AI_STATUS_LABELS`, `MEDIA_ENTITY_TYPES`, `MEDIA_ENTITY_TYPE_LABELS`, `MEDIA_LINK_ROLES`.
  - Export helper mapping 2 chiều: `resolveAssetKindFromFolder(folder)` và `resolveLegacyFolderFromAssetKind(assetKind)`.
  - Export pure helper `buildMediaSearchText(fields)`: chuẩn hóa (lowercase + trim + gộp khoảng trắng, giới hạn hợp lý) ghép `fileName`, `publicId`, `folder`, `title`, `altText`, `caption`, `aiSummary`, `aiTags` thành chuỗi lưu vào cột `searchText`.
  - **Giữ nguyên** `MEDIA_FOLDERS` và `MEDIA_FOLDER_LABELS` để 100% tương thích ngược.
  - Mở rộng `mediaItemSchema` *(giữ tương thích ngược cho `MOCK_MEDIA_ITEMS` & `test-domain-services.ts`)*: thêm `assetKind` (default `"EDITORIAL"`), `title`, `altText`, `caption`, `aiSummary`, `aiTags` (default `[]`), `aiStatus` (default `"PENDING"`), `capturedAt`, `sourceCredit`, `sha256`, `previewPublicId`, `aspectRatio` (computed nullable number), `scopes` (`mediaScopeLinkSchema[]`, default `[]`), `updatedAt` (optional).
  - Mở rộng `mediaUsageReferenceSchema`: thêm optional `entityType: z.enum(["PROJECT", "ARTICLE"]).optional()` *(giữ nguyên `projectId`, `projectName`, `projectSlug`, `publicationStatus`, `locations` để 100% tương thích test & UI cũ)*.
  - Mở rộng `mediaListQuerySchema`: thêm `entityType`, `entityId`, `unscoped`, `assetKind`, `aiStatus`, và mở rộng `usage` thành `z.enum(["all", "unused", "used"])`.
  - Thêm `mediaScopeInputSchema` và `updateMediaMetadataInputSchema`.
- **`web/src/server/media/r2-storage.ts`:**
  - **Bỏ `import { randomUUID } from "node:crypto"`** → dùng `crypto.randomUUID()` chuẩn Web API (`workerd`-native).
  - Đổi key file mới sang phẳng theo ngày: `ho-so-chung-cu/YYYY/MM/<uuid>-<fileName>` *(vẫn giữ trường `folder` trong giá trị trả về để tương thích)*.
  - Thêm `uploadPreviewToR2({ buffer, mimeType })` lưu tại `ho-so-chung-cu/previews/YYYY/MM/<uuid>-preview.webp`.
- **`web/src/server/media/media-validation.ts`:**
  - Thêm `computeSha256Hex(buffer: Uint8Array): Promise<string>` dùng Web Crypto (`crypto.subtle.digest("SHA-256", ...)` — **tuyệt đối không dùng `node:crypto`**).
  - Thêm `validateMediaPreviewUpload(file)`: chỉ cho phép ảnh raster (`image/jpeg`, `image/png`, `image/webp`, `image/avif`) xác thực bằng magic bytes, chặn tuyệt đối SVG và PDF, tối đa `512 KB` (`524_288` bytes).

#### 4. MediaLink Service, Usage Sync Chuẩn `publicId` & Chống Rò Rỉ R2
- **`web/src/server/media/media-usage.ts`:**
  - Giữ nguyên chữ ký `findMediaReferencesInContent(media, projects, articles = [])` để tương thích 100% `web/scripts/test-domain-services.ts` *(mở rộng optional `salesPolicies` và `legalSourceUrl` trên project candidate)*.
  - Thêm pure helper `extractNormalizedMediaPublicIds(text)` trích xuất mọi `publicId` dạng `ho-so-chung-cu/...` *(bóc query/hash và loại domain prefix dù là `/api/media/...` hay custom domain R2)* làm **khóa đối chiếu chính** để đổi custom domain R2 không bao giờ làm mất dấu `USAGE`.
  - Thêm pure extractors:
    - `extractProjectMediaSlots(project)` — quét đủ `thumbnailUrl`, `legalSourceUrl`, `legalDossier`, `page.blocks`, `salesPolicies[].sourceDocumentUrl`.
    - `extractArticleMediaSlots(article)` — quét đủ `coverUrl`, `content`.
    - Trả danh sách `{ slot, publicIds, urls }` dùng cho đồng bộ `MediaLink(USAGE)`.
- **`web/src/server/media/media-links.service.ts` *(NEW)*:**
  - `validateMediaScopes(prisma, scopes)`: kiểm tra tồn tại `Project` / `Article` theo `id`, hoặc `AREA` thuộc `HANOI_AREA_KEYS`.
  - `addMediaScopeLinks` / `removeMediaScopeLinks` / `replaceMediaScopeLinks` *(tuần tự chuẩn D1, chống trùng lặp an toàn trên SQLite)*.
  - `syncProjectMediaUsageLinks(prisma, projectId)` & `syncArticleMediaUsageLinks(prisma, articleId)`: ưu tiên đối chiếu bằng `publicId` (fallback `url`) với `Media` `ACTIVE`, cập nhật chính xác các dòng `linkRole: "USAGE"` mà **tuyệt đối không chạm vào `linkRole: "SCOPE"`**.
  - `reconcileAllMediaUsageLinks(prisma)` *(NEW — cơ chế tự phục hồi)*: quét lại toàn bộ `Project` + `Article` theo lô và gọi sync `USAGE` để khôi phục 100% tính nhất quán nếu hook fail-safe từng bị lỗi mạng/D1 trước đó. Trả thống kê `{ projectsSynced, articlesSynced, errors }`.
  - `cleanupEntityMediaLinks(prisma, entityType, entityId)`: dọn toàn bộ `MediaLink` khi xóa draft `Project` / `Article`.
  - `resolveEntityLabelsMap(prisma, links)`: batch lookup tên + slug + status của `PROJECT` / `ARTICLE` / `AREA` *(không N+1)*.
- **Hooks đồng bộ `MediaLink(USAGE)` tự động** *(bọc fail-safe logging có structured warning để lỗi phụ không làm hỏng giao dịch chính; luôn có đường hồi phục qua `reconcileAllMediaUsageLinks`)*:
  - `web/src/server/projects/projects.mutations.ts`: `updateProjectEditor`, `updateProjectMetadata`, `updateProjectPage`, `removeDraftProject`.
  - `web/src/server/projects/sales-policy.service.ts`: `createProjectSalesPolicyDraft`, `updateProjectSalesPolicyDraft`, `cloneProjectSalesPolicy`, `deleteDraftProjectSalesPolicy`.
  - `web/src/server/articles/articles.service.ts`: `createArticle`, `updateArticle`, `deleteDraftArticle`.
- **`web/src/server/media/media.service.ts`:**
  - `uploadMediaFile`: hỗ trợ options mới (`assetKind`, `scopes`, `title`, `altText`, `caption`, `capturedAt`, `sourceCredit`, `previewFile`) nhưng vẫn tương thích chữ ký cũ (`folder?: string`).
    - **Dedupe `sha256` thông minh:** Nếu tìm thấy `Media` `ACTIVE` cùng `sha256` và `mimeType`, **không upload trùng file chính lên R2**; gọi `addMediaScopeLinks` cho các scope mới (nếu có); **nếu bản ghi hiện có đang `previewPublicId === null` và lần upload này có `previewFile` hợp lệ thì upload preview và cập nhật bổ sung `previewPublicId`**; ghi audit `MEDIA_UPLOAD_DEDUPLICATED`; trả về `{ media, deduplicated: true }` *(hoặc helper wrapper giữ tương thích caller cũ)*. *(Ghi chú: cùng 1 ảnh gốc nén ở 2 độ phân giải khác nhau phía client — 3600px vs 2400px — có `sha256` khác nhau và được lưu riêng là hành vi đúng kỳ vọng.)*
    - **Chống rò rỉ object R2 (Two-object Compensation):** Nếu upload file chính xong rồi upload `preview` lỗi, hoặc ghi D1 lỗi sau khi đã upload cả `publicId` và `previewPublicId`, bắt buộc dọn **cả 2 key** trên R2; bất kỳ key nào xóa thất bại đều ghi dòng riêng vào `media_reconciliations` (`action: "DELETE"`, `status: "PENDING"`).
    - Tự tính và lưu `searchText = buildMediaSearchText(...)`.
    - PDF tự đặt `aiStatus: "SKIPPED"`; ảnh đặt `aiStatus: "PENDING"` *(hoặc `"VERIFIED"` nếu người upload đã nhập cả `title` & `altText`)*.
  - `listMediaItems`:
    - Lọc SQL trực tiếp bằng `MediaLink` (`entityType` + `entityId`, `unscoped`, `assetKind`, `aiStatus`, `usage: "all" | "unused" | "used"`).
    - Lọc `search` trên cột `searchText` (`contains` — tương thích 100% SQLite/D1, **tuyệt đối không dùng Prisma `JsonFilter` trên `aiTags`**), fallback OR với `fileName`/`publicId`/`folder` nếu `searchText` null.
    - Giữ cơ chế lazy-loading `shouldLoadUsage` (dựa trên `includeUsage !== false`) nhưng tải count `USAGE` từ bảng `media_links` theo danh sách `mediaId` của trang hiện tại — **xóa bỏ hoàn toàn `loadMediaUsageTargets`**.
    - Giải nhãn `scopes` bằng `resolveEntityLabelsMap` (batch lookup).
  - `getMediaUsageSummary` & `deleteMediaItem`:
    - Truy vấn `MediaLink(USAGE)` (trả `entityType: "PROJECT" | "ARTICLE"` đúng thực thể); chỉ chặn xóa vì `USAGE` (**không** chặn xóa vì `SCOPE`).
    - **`executeTwoPhaseDelete` an toàn 2 object:** Xóa `publicId` chính theo cơ chế 2 pha như hiện tại; sau khi xóa `publicId` chính thành công thì xóa `previewPublicId` (nếu có) theo cơ chế best-effort — nếu xóa `previewPublicId` lỗi, ghi một bản ghi `MediaReconciliation` riêng cho `previewPublicId` rồi vẫn tiếp tục xóa bản ghi `Media` trong D1 (không để bản ghi chính kẹt ở `DELETE_FAILED` khi ảnh chính đã mất).
  - `updateMediaMetadata(id, input, actor)` *(NEW)*: cập nhật metadata + `addScopes`/`removeScopes`/`replaceScopes`, tính lại `searchText`, ghi audit `MEDIA_METADATA_UPDATED`.
  - `reconcileAllMediaUsage(actor)` *(NEW)*: bọc `reconcileAllMediaUsageLinks(prisma)` kèm ghi audit `MEDIA_USAGE_RECONCILED`.
  - `inspectMediaAssetForMcp(id)` *(NEW)*: đọc `previewPublicId` từ R2; nếu không có preview chỉ fallback `publicId` khi là ảnh raster có dung lượng **`<= 786_432` bytes (`768 KB`)** để bảo vệ giới hạn 128 MB RAM của Cloudflare Workers và giới hạn payload MCP client; encode Base64 thuần Web (`uint8ArrayToBase64`, không `node:crypto`/`node:fs`); với PDF hoặc ảnh `> 768 KB` chưa có preview thì trả metadata đầy đủ + `previewAvailable: false` kèm lý do rõ ràng.

#### 5. Upload Route, Server Adapter & Actions *(Tương thích ngược cho Admin UI hiện tại)*
- **`web/src/features/media/api.server.ts`:**
  - **Bỏ `import { randomUUID } from "node:crypto"`** → dùng `crypto.randomUUID()`.
  - Giữ tương thích chữ ký `uploadAdminMedia` (hỗ trợ cả `folder?: string` lẫn options object `{ folder?, assetKind?, scopes?, title?, altText?, caption?, capturedAt?, sourceCredit?, previewFile? }`) và trả `{ media, deduplicated }` *(hoặc cung cấp `uploadAdminMediaWithMeta` + cập nhật đồng bộ 2 caller duy nhất `upload/route.ts` và `actions.ts`)*.
  - Bổ sung `updateAdminMediaMetadata`, `batchAssignAdminMediaScope`, `reconcileAllAdminMediaUsage` (kiểm quyền `media:write` qua `requireAdminPermission`), cập nhật mock fallback trong `web/src/lib/mocks/media.ts`.
- **`web/src/features/media/actions.ts`:**
  - Đồng bộ `uploadMediaAction` với kết quả mới của `uploadAdminMedia` (trả thêm `deduplicated?: boolean` nhưng giữ nguyên `success` & `media`).
  - Mở rộng `listMediaAction` hỗ trợ bộ lọc DAM mới (`entityType`, `entityId`, `unscoped`, `assetKind`, `aiStatus`, `usage: "all" | "unused" | "used"`).
  - Thêm `updateMediaMetadataAction`, `batchAssignMediaScopeAction`, `reconcileMediaUsageLinksAction` (gọi `revalidatePath("/admin/media")`).
- **`web/src/app/api/admin/media/upload/route.ts`:**
  - Nhận thêm FormData fields: `assetKind`, `scopes` (JSON), `title`, `altText`, `caption`, `capturedAt`, `sourceCredit`, `preview` (`File`, tối đa `512 KB`, chặn `isSvgFile(preview)`).
  - Trả `{ success: true, media, deduplicated }` với status `201` (hoặc `200` khi `deduplicated: true` — ghi rõ nhất quán `201`/`200` và kiểm chứng trong test).
  - Giữ nguyên Same-Origin CSRF (`403`), Basic Auth transitional mode, `MAX_MEDIA_FILE_SIZE_BYTES`, `isSvgFile`, `Cache-Control: private, no-store`, và gọi `uploadAdminMedia(`.

#### 6. Internal MCP Server nâng cấp cho AI Vision Triage (16 → 18 tools · 5 → 6 resources · 3 → 4 prompts)
- **`web/src/lib/mcp/protocol.ts`:**
  - Mở rộng `McpToolResultContentItem` thành discriminated union:
    - `{ type: "text"; text: string }`
    - `{ type: "image"; data: string; mimeType: string }`
  - **Siết chặt `isMcpToolResult`:**
    - Chấp nhận `item.type === "text"` khi `typeof item.text === "string"`.
    - Chấp nhận `item.type === "image"` khi `typeof item.data === "string" && item.data.length > 0 && typeof item.mimeType === "string" && item.mimeType.startsWith("image/")`.
    - **Trả `false` cho mọi `item.type` khác** (bỏ nhánh fallback `return true` lỏng lẻo cũ).
    - Kiểm tra `value.structuredContent === undefined || isPlainObject(value.structuredContent)`.
- **`web/src/lib/mcp/internal-tool-schemas.ts`:**
  - Mở rộng `listMediaAssetsInputSchema`: thêm optional `entityType`, `entityId`, `unscoped`, `assetKind`, `aiStatus`, `usage: z.enum(["all", "unused", "used"])`, default `limit: 20` (tối đa `30` để tránh làm phình context window khi trả nhiều metadata).
    - Thêm `.refine(...)` chặn tham số mâu thuẫn: truyền `entityId` bắt buộc phải có `entityType`; truyền `unscoped: true` không được kèm `entityType` hoặc `entityId`. **Vẫn đảm bảo `safeParse({}).success === true` và `required.length === 0`.**
  - Thêm tool #17 `inspect_media_asset` (`READ_ONLY_ANNOTATIONS`, input `{ mediaId: z.string().uuid() }`).
  - Thêm tool #18 `update_media_metadata` (`WRITE_UPDATE_ANNOTATIONS`, input `{ mediaId, assetKind?, title?, altText?, caption?, aiSummary?, aiTags?, aiStatus?: "PENDING" | "ANALYZED" | "SKIPPED", capturedAt?, sourceCredit?, addScopes?, removeScopes? }` — **tuyệt đối KHÔNG cho AI set `"VERIFIED"`**, không tạo tool upload/delete media qua MCP).
  - **Kiểm soát ngân sách `tools/list` (`reused: "inline"`):** Trọn bộ **18 tools** giữ chặt **`< 18_500` ký tự** *(mục tiêu `< 17_800` ký tự)*, `0 $ref`, `0 $defs`, `0 $schema`, `0 propertyNames`. Giữ `.describe()` siêu ngắn trên các schema media (đẩy hướng dẫn chi tiết vào resource #6) và hạn chế `.nullable()` không cần thiết để tránh phình `anyOf` trong JSON Schema `draft-07`.
- **`web/src/lib/mcp/internal-resources.ts`:**
  - Thêm static resource #6: `hosochungcu://specs/media-dam-taxonomy` (sinh từ SSOT `MEDIA_ASSET_KINDS`, `MEDIA_ENTITY_TYPES`, `HANOI_AREA_KEYS`, kèm cảnh báo bucket công khai cho `LEGAL_DOC`/`SALES_DOC`, quy trình triage 3 bước và quy tắc chia lô).
  - Thêm prompt #4: `triage_and_tag_media_batch` *(args: `entityType?`, `entityId?`, `contextNote?`)* — **bắt buộc ghi rõ quy tắc tương thích `INTERNAL_MCP_LIMITER` (`60 req / 60s` trên `web/cloudflare.config.ts`)**:
    1. Mỗi lượt chỉ lấy và xử lý **5–10 ảnh** (`list_media_assets` với `aiStatus: "PENDING"`, `limit: 10`).
    2. Không bắn song song hơn 10 `inspect_media_asset` cùng lúc; hoàn tất `inspect_media_asset` → `update_media_metadata` hết lô hiện tại rồi mới sang lô tiếp theo.
    3. Nếu gặp HTTP `429` / `MCP_RATE_LIMITED` (`-32029`), dừng ngay lô hiện tại, báo cáo các ảnh đã gắn nhãn thành công và chờ đủ `Retry-After` (60 giây) trước khi gọi lại.
  - Cập nhật prompt `draft_project_dossier_from_brief` và `draft_expert_insight_article` nhắc Agent lọc `list_media_assets` theo phạm vi + `assetKind`.
- **`web/src/server/mcp/internal-tools-content.ts`:**
  - Cập nhật `list_media_assets`: chuyển tiếp đủ 6 bộ lọc DAM mới; **giữ nguyên biến `query` và biểu thức `includeUsage: query.includeUsage ?? false`** (khớp static guard dòng 551 trong `test-internal-mcp-contracts.ts`).
  - Thêm `inspect_media_asset`: gọi `inspectMediaAssetForMcp`, trả trực tiếp `McpToolResult` gồm `[text, image]` *(hoặc chỉ `[text]` khi `previewAvailable: false`)*.
  - Thêm `update_media_metadata`: gọi `updateMediaMetadata` với `context.actor` (`role: "EDITOR"`, ghi `audit_logs`).

### 2.2. Ngoài phạm vi Pha 1 (Out-of-Scope)
- Toàn bộ giao diện Admin UI (`/admin/media`, `MediaScopeContext`, `MediaPickerInput`, `MediaLibraryModal`, `client-compress.ts`, và các trình soạn thảo Dự án/Bài viết) — **thuộc Pha 2 (`specs/2026-12-28-media-dam-admin-ui-and-scope-context/spec.md`)**.
- Toàn bộ Public UI (`(public)`, CSS, `DESIGN_SYSTEM.md`, `pnpm layout:check`).
- Không thay đổi `web/cloudflare.config.ts` (giữ nguyên `INTERNAL_MCP_LIMITER` 60/60s), `web/src/proxy.ts`, `web/src/lib/rbac.ts`, `web/pnpm-lock.yaml`.
- Không tích hợp AI nền bên thứ 3, không tạo tool upload/delete media qua MCP, không viết script backfill dữ liệu cũ.

---

## 3. Ràng buộc dự án BDS áp dụng cho Pha 1

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime; bỏ `node:crypto` ở `r2-storage.ts` và `api.server.ts`, dùng Web Crypto (`crypto.randomUUID()`, `crypto.subtle.digest`) và thuần Web Base64; `params`/`searchParams` Next.js 16 luôn `await`.
- [x] **D1 & Prisma 7:** Truy cập DB qua `getPrisma()`; tạo migration `web/prisma/migrations/0016_media_dam_and_links.sql` (có nháy đơn `DEFAULT '[]'`, không dùng unquoted `DEFAULT []`/`DEFAULT {}`, không dùng interactive `prisma.$transaction(async ...)`, không dùng `JsonFilter` trên `aiTags`), chạy `pnpm prisma:validate && pnpm prisma:generate`.
- [x] **Bảo mật & RBAC:** Kiểm tra session + quyền `ADMIN`/`EDITOR` trong `web/src/lib/rbac.ts`; ghi `audit_logs` (`MEDIA_UPLOAD_DEDUPLICATED`, `MEDIA_METADATA_UPDATED`, `MEDIA_USAGE_RECONCILED`); chặn `image/svg+xml` cho cả file chính lẫn `preview`; AI qua Internal MCP khóa cứng `role: "EDITOR"`, cấm upload/delete media và cấm set `aiStatus: "VERIFIED"`.
- [ ] **UI Editorial v4 & Layout v5:** *(Không áp dụng — Pha 1 không đụng bất kỳ file UI nào).*
- [x] **SEO & Editorial Gate:** Không ảnh hưởng `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, `robots.ts` hay `/api/mcp` Public MCP.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Chế độ **Orchestrator 1 luồng** — `Lane 1` sở hữu toàn bộ thay đổi code tuần tự cho Pha 1, sau đó `@verifier` đối chiếu `git diff` và chạy toàn bộ gate nghiệm thu tại Mục 5 & Mục 6.

### Lane 1 — `@orchestrator-executor`
- **OWNS (chỉ được sửa/tạo 24 file sau):**
  - **DB & Migration (2):**
    - `web/prisma/schema.prisma`
    - `web/prisma/migrations/0016_media_dam_and_links.sql` *(NEW)*
  - **Media Schemas, Server Adapter, Actions, Mock & Upload Route (5):**
    - `web/src/features/media/schemas.ts`
    - `web/src/features/media/api.server.ts`
    - `web/src/features/media/actions.ts`
    - `web/src/lib/mocks/media.ts`
    - `web/src/app/api/admin/media/upload/route.ts`
  - **Server Media & Usage Sync Hooks (8):**
    - `web/src/server/media/r2-storage.ts`
    - `web/src/server/media/media-validation.ts`
    - `web/src/server/media/media-usage.ts`
    - `web/src/server/media/media-links.service.ts` *(NEW)*
    - `web/src/server/media/media.service.ts`
    - `web/src/server/projects/projects.mutations.ts`
    - `web/src/server/projects/sales-policy.service.ts`
    - `web/src/server/articles/articles.service.ts`
  - **Internal MCP (4):**
    - `web/src/lib/mcp/protocol.ts`
    - `web/src/lib/mcp/internal-tool-schemas.ts`
    - `web/src/lib/mcp/internal-resources.ts`
    - `web/src/server/mcp/internal-tools-content.ts`
  - **Tests & Package Script (5):**
    - `web/scripts/test-media-dam.ts` *(NEW)*
    - `web/scripts/test-d1-readiness.mjs`
    - `web/scripts/test-media-pipeline.ts`
    - `web/scripts/test-internal-mcp-contracts.ts`
    - `web/package.json` *(chỉ nối `&& tsx --test scripts/test-media-dam.ts` vào `scripts.test`, không thêm dependency)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách 24 file `OWNS` (bao gồm toàn bộ file Admin UI và `client-compress.ts` thuộc Pha 2)
  - `web/pnpm-lock.yaml`, `web/cloudflare.config.ts`, `web/src/proxy.ts`, `web/src/lib/rbac.ts`, toàn bộ route `(public)`
  - Không xóa hoặc làm yếu bất kỳ assertion test cũ nào — **chỉ có đúng 2 ngoại lệ cập nhật hợp đồng đã được SPEC phê duyệt rõ**:
    1. Trong `web/scripts/test-internal-mcp-contracts.ts`: cập nhật count `16 → 18` tools, trần `16_000 → 18_500` chars, `5 → 6` static resources, `3 → 4` prompts; đồng thời **siết chặt thêm** `forbiddenFunctions` trong `test 7` bằng `"uploadMediaFile"`, `"uploadToR2"`, `"deleteFromR2"`, `"reconcileMediaItem"`.
    2. Trong `web/scripts/test-media-pipeline.ts` *(chỉ đúng đoạn dòng 296–312 kiểm tra `media.service.ts`)*: thay assertion regex cũ `loadMediaUsageTargets(prisma)` thành assertion tương đương xác nhận `media.service.ts` không còn `loadMediaUsageTargets`, vẫn bảo vệ việc tải `USAGE` qua `mediaLink` sau `shouldLoadUsage` và lọc `query.usage === "unused"` / `"used"` ở tầng SQL.
- **DONE MEANS:**
  - Hoàn tất đầy đủ 6 hạng mục In-Scope Pha 1 bám sát Mục 3.
  - Báo cáo `[done]` kèm `repo-relative paths`, `1-based line numbers`, dung lượng thực tế (chars) của `tools/list` 18 tools, và log đầu ra thực tế của toàn bộ lệnh Mục 5.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-28-media-dam-core-and-mcp/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng với `git diff` thực tế.
  - Chạy trọn bộ lệnh Mục 5 và đối chiếu Checklist chống gian lận test ở Mục 6.
  - Chỉ ký `PASS` khi mọi gate xanh hoàn toàn (bao gồm cả `test-public-mcp-contracts.ts` để xác nhận sửa `protocol.ts` không ảnh hưởng Public MCP).

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm prisma:validate && pnpm prisma:generate
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm trong shell:** Dùng `grep -rn` hoặc `git grep -n` (không dùng `rg`).
- [x] **Prisma schema & D1 readiness:** `0016_media_dam_and_links.sql` apply sạch trên SQLite in-memory sau `0001–0015` trong `test-d1-readiness.mjs`.
- [ ] **UI Public (`pnpm layout:check`):** Không áp dụng (Pha 1 không sửa UI).
- [x] **Test mới bắt buộc (`web/scripts/test-media-dam.ts`, nối vào `scripts.test`):** Phủ đủ **9 nhóm test case**:
  1. **Taxonomy, Mapping & `buildMediaSearchText`:** 8 `MEDIA_ASSET_KINDS`, 4 `MEDIA_AI_STATUSES`, 3 `MEDIA_ENTITY_TYPES`, 2 `MEDIA_LINK_ROLES`, ánh xạ 2 chiều `resolveAssetKindFromFolder` ↔ `resolveLegacyFolderFromAssetKind`, và `buildMediaSearchText` gộp chuẩn hóa tiếng Việt + `aiTags`.
  2. **Web Crypto SHA-256 & Preview Validation:** `computeSha256Hex` chuẩn xác (static guard xác nhận không có `node:crypto` trong `media-validation.ts`, `r2-storage.ts`, `api.server.ts`); `validateMediaPreviewUpload` chấp nhận raster `<= 512 KB`, chặn SVG, PDF và file vượt `512 KB`.
  3. **Pure Slot Extractors chuẩn `publicId`:** `extractNormalizedMediaPublicIds` bóc đúng `ho-so-chung-cu/...` từ cả `/api/media/...` lẫn custom R2 domain; `extractProjectMediaSlots` bắt đủ `thumbnailUrl`, `legalSourceUrl`, `legalDossier`, `page.blocks`, `salesPolicies[].sourceDocumentUrl`; `extractArticleMediaSlots` bắt đủ `coverUrl` và `content`.
  4. **MCP Multimodal `ImageContent` & Strict `isMcpToolResult`:** Chấp nhận `{ type: "text", text }` và `{ type: "image", data, mimeType: "image/webp" }`; từ chối `image` thiếu `data`/rỗng/`mimeType` không phải `image/*`, từ chối `type` lạ (`audio`, `foo`), từ chối `structuredContent` không phải plain object; `dispatchMcpJsonRpc` giữ nguyên `[text, image]` không double-stringify.
  5. **Rào chắn AI `update_media_metadata`, `list_media_assets` & Rate-Limit Prompt:** Schema chặn `aiStatus: "VERIFIED"`, chấp nhận `"PENDING" | "ANALYZED" | "SKIPPED"`; `list_media_assets` pass `{}` (`required` rỗng) nhưng reject `entityId` thiếu `entityType` và reject `unscoped: true` kèm `entityId`; prompt `triage_and_tag_media_batch` chứa quy tắc lô 5–10 ảnh và dừng khi gặp `429` / `Retry-After`.
  6. **Migration `0016_media_dam_and_links.sql` trên SQLite:** Apply sạch sau `0001–0015`, tồn tại đủ cột mới trên `"Media"` (kể cả `search_text`, `preview_public_id`, `sha256`), tồn tại bảng `media_links`, từ chối unquoted `DEFAULT []`, và **kiểm chứng `UNIQUE(media_id, entity_type, entity_id, link_role, slot)` với `slot = ""` chặn trùng dòng đúng thực tế**.
  7. **Tương thích ngược `folder`, `mediaItemSchema` & `findMediaReferencesInContent`:** `mediaItemSchema.parse` vẫn parse được mock item cũ thiếu các trường DAM mới; `mediaListQuerySchema` parse được `folder`, `usage: "unused"`, `usage: "used"`; `findMediaReferencesInContent` giữ nguyên chữ ký cũ và bắt được thêm `salesPolicies`/`legalSourceUrl`.
  8. **R2 Key phẳng & Bảo vệ RAM MCP (`<= 768 KB`):** Static/unit check xác nhận `r2-storage.ts` sinh key `ho-so-chung-cu/YYYY/MM/...` và preview `ho-so-chung-cu/previews/YYYY/MM/...` không chứa slug; `media.service.ts` giữ trần fallback `<= 786_432` bytes khi thiếu preview và không còn `loadMediaUsageTargets`.
  9. **Contract chống rò rỉ R2 & phục hồi `USAGE`:** Static/unit check xác nhận `media.service.ts` dọn & reconcile cả `publicId` lẫn `previewPublicId` khi upload/delete lỗi, backfill `previewPublicId` khi dedupe trùng `sha256` nếu bản cũ đang `null`, và export `reconcileAllMediaUsage` / `reconcileAllMediaUsageLinks`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass *(trừ đúng 2 ngoại lệ đã phê duyệt rõ tại Mục 4 cho `test-internal-mcp-contracts.ts` và dòng 296–312 của `test-media-pipeline.ts`)*.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách 24 file `OWNS` (hoặc `specs/2026-12-28-media-dam-core-and-mcp/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu (đặc biệt số ký tự thực tế `tools/list` < 18,500), đường dẫn file và số dòng trong `report.md` đều khớp file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App (Pha 1)

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-28-media-dam-core-and-mcp/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC (Pha 1/2). Tuân thủ tuyệt đối danh sách 24 file OWNS / MUST NOT TOUCH (chưa đụng Admin UI và client-compress.ts ở Pha 2), checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/2026-12-28-media-dam-core-and-mcp/report.md.
```
