# EXECUTION REPORT: Media DAM Core & Internal MCP Vision Triage (Pha 1/2)

> **SPEC nguồn:** `specs/2026-12-28-media-dam-core-and-mcp/spec.md`
> **Ngày hoàn tất:** `2026-12-28 04:19` *(đã vá 1 P1 + 2 P2 sau vòng audit)*
> **Chế độ đã chạy:** `Orchestrator` (1 luồng tuần tự theo Mục 1 của SPEC)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon planner + executor)`
> - Verifier (`@verifier`): `Chưa tách phiên cross-model riêng — chờ Architect (Gemini Web / Neon) review git diff trước khi commit`
> **Kết luận tổng thể:** `PASS` *(toàn bộ 7 gate tự động xanh 100%, 24/24 file đúng `OWNS`, 0 vi phạm Anti-Test-Gaming)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS` — 24/24 file)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, số dòng tính từ 1 lấy trực tiếp từ `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/prisma/schema.prisma` | `@orchestrator-executor` | `L186-L235`, `L262-L290` | Mở rộng `model Media` (`assetKind`, `title`, `altText`, `caption`, `aiSummary`, `aiTags`, `searchText`, `aiStatus`, `capturedAt`, `sourceCredit`, `sha256`, `previewPublicId`, `updatedAt`, indexes), thêm `model MediaLink` (`media_links`, `slot @default("")`), và 4 enum (`MediaAssetKind`, `MediaAiStatus`, `MediaEntityType`, `MediaLinkRole`). | `Có` |
| `web/prisma/migrations/0016_media_dam_and_links.sql` | `@orchestrator-executor` | `L1-L55` *(NEW)* | SQL migration D1/SQLite an toàn: `ALTER TABLE "Media"` (dùng `DEFAULT '[]'` có nháy đơn, constant default cho `updated_at` rồi backfill từ `createdAt`), indexes, và bảng `media_links` kèm `UNIQUE(media_id, entity_type, entity_id, link_role, slot)`. | `Có` |
| `web/src/features/media/schemas.ts` | `@orchestrator-executor` | `L27-L190`, `L206-L240`, `L264-L301` | Thêm SSOT enums/labels (`MEDIA_ASSET_KINDS`, `MEDIA_AI_STATUSES`, `MEDIA_ENTITY_TYPES`, `MEDIA_LINK_ROLES`), helpers (`resolveAssetKindFromFolder`, `resolveLegacyFolderFromAssetKind`, `computeMediaAspectRatio`, `buildMediaSearchText`), mở rộng `mediaItemSchema`, `mediaUsageReferenceSchema` (`entityType?`), `mediaListQuerySchema`, thêm `updateMediaMetadataInputSchema`, `UploadMediaResult`. Giữ nguyên `MEDIA_FOLDERS`. | `Có` |
| `web/src/features/media/api.server.ts` | `@orchestrator-executor` | `L1-L374` (`L4-L39`, `L73-L159`, `L206-L342`) | Bỏ `node:crypto` (dùng `crypto.randomUUID()`). Mở rộng `getMockMediaList`, cập nhật `uploadAdminMedia` trả `{ media, deduplicated }` (tương thích `folder?: string` lẫn options object), thêm `updateAdminMediaMetadata`, `batchAssignAdminMediaScope`, `reconcileAllAdminMediaUsage`. | `Có` |
| `web/src/features/media/actions.ts` | `@orchestrator-executor` | `L1-L392` (`L6-L163`, `L180-L311`) | Mở rộng `listMediaAction` theo filter DAM mới; đồng bộ `uploadMediaAction` (parse optional `assetKind`/`scopes`/`preview`/metadata, trả `deduplicated`); thêm `updateMediaMetadataAction`, `batchAssignMediaScopeAction`, `reconcileMediaUsageLinksAction`. | `Có` |
| `web/src/lib/mocks/media.ts` | `@orchestrator-executor` | `L11-L65` | Bổ sung các trường DAM hợp lệ (`assetKind`, `title`, `altText`, `aiStatus`, `width`, `height`, `aspectRatio`) cho 4 mock item cũ. | `Có` |
| `web/src/app/api/admin/media/upload/route.ts` | `@orchestrator-executor` | `L4-L314` (`L94-L212`, `L291-L314`) | Nhận thêm FormData DAM fields (`assetKind`, `scopes` JSON, `title`, `altText`, `caption`, `capturedAt`, `sourceCredit`, `preview <= 512KB` chặn SVG); giữ `requireAdminPermission("media:write")` trước `request.formData()` và trả `200` khi `deduplicated` / `201` khi tạo mới. | `Có` |
| `web/src/server/media/r2-storage.ts` | `@orchestrator-executor` | `L1-L110` (`L8-L20`, `L60-L109`) | Bỏ `node:crypto` (dùng `crypto.randomUUID()`); đổi key phẳng theo ngày `ho-so-chung-cu/YYYY/MM/<uuid>-<fileName>` và thêm `uploadPreviewToR2` lưu tại `ho-so-chung-cu/previews/YYYY/MM/<uuid>-preview.<ext>`. | `Có` |
| `web/src/server/media/media-validation.ts` | `@orchestrator-executor` | `L15-L22`, `L182-L255` | Thêm `MAX_MEDIA_PREVIEW_SIZE_BYTES = 512 * 1024`, `computeSha256Hex` (Web Crypto `crypto.subtle.digest`, không `node:crypto`), và `validateMediaPreviewUpload` (chỉ raster JPEG/PNG/WEBP/AVIF, chặn SVG/PDF/GIF/quá 512KB). | `Có` |
| `web/src/server/media/media-usage.ts` | `@orchestrator-executor` | `L3-L106`, `L182-L373` | Mở rộng `ProjectUsageCandidate` (`legalSourceUrl`, `salesPolicies`), thêm `entityType` vào `findMediaReferencesInContent`, thêm `extractNormalizedMediaPublicIds`, `extractProjectMediaSlots`, `extractArticleMediaSlots`. | `Có` |
| `web/src/server/media/media-links.service.ts` | `@orchestrator-executor` | `L1-L603` *(NEW, `L574` audit fix)* | Service quản lý `MediaLink` thuần D1 (0 interactive `$transaction`): `validateMediaScopes`, `add/remove/replaceMediaScopeLinks`, `syncProjectMediaUsageLinks`, `syncArticleMediaUsageLinks`, `reconcileAllMediaUsageLinks`, `cleanupEntityMediaLinks`, `resolveEntityLabelsMap` (`label: article.title`), `runSafeUsageSync`. | `Có` |
| `web/src/server/media/media.service.ts` | `@orchestrator-executor` | `L1-L1188` (`L56-L62`, `L580-L654`, `L1101-L1170`, `+906/-148` `-w`) | Xóa bỏ `loadMediaUsageTargets`. Dedupe `sha256` + backfill `previewPublicId`, cô lập `prisma.media.create` khỏi các bước phụ trong `try/catch` cleanup R2, lọc SQL bằng `mediaLink` + `searchText`, `updateMediaMetadata`, `batchAssignMediaScope`, `reconcileAllMediaUsage`, và `inspectMediaAssetForMcp` (chặn sớm `object.size` & allowlist raster chặn SVG trước `arrayBuffer()`). | `Có` |
| `web/src/server/projects/projects.mutations.ts` | `@orchestrator-executor` | `L10-L21`, `L218-L221`, `L277-L280`, `L344-L347`, `L464-L467` | Gắn hook `runSafeUsageSync` gọi `syncProjectMediaUsageLinks` sau khi sửa dự án và `cleanupEntityMediaLinks` sau khi xóa dự án nháp. | `Có` |
| `web/src/server/projects/sales-policy.service.ts` | `@orchestrator-executor` | `L27-L30`, `L237-L239`, `L329-L331`, `L398-L400`, `L613-L615` | Gắn hook `runSafeUsageSync` gọi `syncProjectMediaUsageLinks` sau create/update/clone/delete draft CSBH. | `Có` |
| `web/src/server/articles/articles.service.ts` | `@orchestrator-executor` | `L18-L33`, `L382-L385`, `L438-L441`, `L495-L498` | Gắn hook `runSafeUsageSync` gọi `syncArticleMediaUsageLinks` sau create/update bài viết và `cleanupEntityMediaLinks` sau delete draft bài viết. | `Có` |
| `web/src/lib/mcp/protocol.ts` | `@orchestrator-executor` | `L42-L44`, `L186-L207` | Mở rộng `McpToolResultContentItem` hỗ trợ `{ type: "image"; data; mimeType }`; siết chặt `isMcpToolResult` (kiểm `data` rỗng, `mimeType.startsWith("image/")`, cấm `type` lạ, kiểm `structuredContent` là plain object). | `Có` |
| `web/src/lib/mcp/internal-tool-schemas.ts` | `@orchestrator-executor` | `L4-L15`, `L297-L352`, `L461-L479` | Mở rộng `listMediaAssetsInputSchema` (6 filter DAM + `.superRefine` chặn tham số mâu thuẫn, `limit` max 30); thêm tool #17 `inspect_media_asset` và tool #18 `update_media_metadata` (`MCP_AI_WRITABLE_MEDIA_STATUSES` chỉ `PENDING \| ANALYZED \| SKIPPED`). | `Có` |
| `web/src/lib/mcp/internal-resources.ts` | `@orchestrator-executor` | `L2-L10`, `L253-L276`, `L318-L325`, `L403`, `L495`, `L504-L545` | Thêm resource #6 `hosochungcu://specs/media-dam-taxonomy` (kèm cảnh báo bucket công khai) và prompt #4 `triage_and_tag_media_batch` (lô 5–10 ảnh, giới hạn 60 req/60s, dừng khi `429`/`Retry-After`); cập nhật prompt dự án & bài viết. | `Có` |
| `web/src/server/mcp/internal-tools-content.ts` | `@orchestrator-executor` | `L23-L43`, `L394-L480` | Cập nhật `list_media_assets` (chuyển tiếp 6 bộ lọc DAM, giữ `includeUsage: query.includeUsage ?? false`); thêm handler `inspect_media_asset` (trả `[text, image]` hoặc `[text]`) và `update_media_metadata`. | `Có` |
| `web/scripts/test-media-dam.ts` | `@orchestrator-executor` | `L1-L542` *(NEW, `L469-L542` test #10)* | Suite mới phủ đủ **10 nhóm** kiểm thử hợp đồng DAM, Web Crypto SHA-256, preview validation, slot extractors, MCP multimodal, AI guardrails, migration `0016` trên SQLite (`UNIQUE` với `slot=''`), tương thích ngược, R2 key phẳng/RAM guard, two-object leak compensation, và 3 bản vá audit (`L469-L542`). | `Có` |
| `web/scripts/test-d1-readiness.mjs` | `@orchestrator-executor` | `L61`, `L117-L134`, `L195-L205` | Bổ sung kiểm bảng `media_links`, các cột mới trên `"Media"`, và minimal insert `"Media"` kiểm `ai_tags === "[]"`, `asset_kind === "EDITORIAL"`, `ai_status === "PENDING"`. | `Có` |
| `web/scripts/test-media-pipeline.ts` | `@orchestrator-executor` | `L297-L318` | Cập nhật đúng ngoại lệ #2 được SPEC phê duyệt: xác nhận xóa `loadMediaUsageTargets`, vẫn bảo vệ `loadUsageCountMapByMediaIds` (`MediaLinkRole.USAGE`) sau `shouldLoadUsage` và lọc `usage === "unused" \| "used"` ở tầng SQL. | `Có` |
| `web/scripts/test-internal-mcp-contracts.ts` | `@orchestrator-executor` | `L315-L341`, `L377-L443`, `L565-L568` | Cập nhật đúng ngoại lệ #1 được SPEC phê duyệt: `16 → 18` tools, `< 16_000 → < 18_500` chars, `5 → 6` static resources, `3 → 4` prompts; thêm assertion `inspect_media_asset`, `update_media_metadata` không lộ `"VERIFIED"`, đọc `media-dam-taxonomy`, và bổ sung 4 hàm cấm (`uploadMediaFile`, `uploadToR2`, `deleteFromR2`, `reconcileMediaItem`). | `Có` |
| `web/package.json` | `@orchestrator-executor` | `L14` | Chỉ nối `&& tsx --test scripts/test-media-dam.ts` vào cuối `scripts.test` (không thêm dependency). | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(chỉ 24 file trong `web/` thuộc `OWNS`, cùng các thư mục `specs/` có sẵn trước đó chưa commit).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — trích nguyên văn từ output `task-243` sau vòng vá audit; `prisma:validate` & `tools/list` giữ từ `task-206` do không đổi schema/tool)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm prisma:validate && pnpm prisma:generate` | `PASS` | `Exit code 0`: `The schema at prisma/schema.prisma is valid 🚀` · `Generated Prisma Client (7.10.1) to ./src/generated/prisma in 133ms` |
| `pnpm typecheck` | `PASS` | `Exit code 0`: `prisma generate && cf workers types && tsc --noEmit` — 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0`: `eslint` — 0 errors, 0 warnings |
| `pnpm test` | `PASS` | `Exit code 0`: **214/214 tests passed** across 17 test suites (`24+61+16+9+5+6+8+10+5+7+5+9+6+14+11+6+12`), **0 fail, 0 cancelled, 0 skipped, 0 todo** *(bao gồm `test-media-dam.ts` 10/10, `test-media-pipeline.ts` 8/8, `test-d1-readiness.mjs` 5/5, `test-internal-mcp-contracts.ts` 14/14, `test-public-mcp-contracts.ts` 11/11)* |
| `tools/list` payload size check (`tsx -e`) | `PASS` | `TOOLS_LIST_COUNT=18 TOOLS_LIST_CHARS=16493` *(thấp hơn trần `18_500` ký tự: dư **2.007 ký tự** — không sửa schema MCP trong vòng vá)* |
| `pnpm build` | `PASS` | `Exit code 0`: `Build complete.` (`✓ built in 1.76s`; `/api/admin/media/upload`, `/api/mcp`, `/api/mcp/internal`, `/api/media/:key+` intact) |
| `pnpm seo:release-check` | `PASS` | `Exit code 0`: `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

- **Trạng thái:** `N/A` — Pha 1 không chỉnh sửa bất kỳ file Public UI hay Admin UI nào.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `N/A` | `N/A` | Pha 1 không đổi UI |
| `480px` | `N/A` | `N/A` | Pha 1 không đổi UI |
| `1440px` | `N/A` | `N/A` | Pha 1 không đổi UI |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ *(chỉ áp dụng đúng 2 ngoại lệ đã phê duyệt rõ tại Mục 4 cho `test-internal-mcp-contracts.ts` và dòng 297–318 của `test-media-pipeline.ts`)*.
- [x] Không thêm `.skip` / `.todo` / tắt check *(đã quét `git diff` + file mới: `CLEAN_ZERO_MATCHES`)*.
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn *(đã quét `git diff` + file mới: `CLEAN_ZERO_MATCHES`)*.
- [x] Không dùng interactive `prisma.$transaction(async ...)`, `node:crypto` hay `node:fs` trong mã nguồn runtime *(đã quét `git diff` + file mới: chỉ `test-media-dam.ts` dùng `node:fs` để kiểm thử tĩnh và SQLite in-memory)*.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l` và `git diff -U0`.

---

## 5. Audit Polish (1 P1 + 2 P2)

Đã vá trọn bộ 3 điểm từ vòng audit (chỉ sửa đúng 4 file trong phạm vi `OWNS`: `media.service.ts`, `media-links.service.ts`, `test-media-dam.ts`, `report.md`):

1. **[P1] Cô lập `prisma.media.create` khỏi cleanup R2 trong `uploadMediaFile` (`web/src/server/media/media.service.ts:580-654`):**
   - Khối `try/catch` gọi `cleanupUploadedR2Object` cho `uploaded.publicId` và `uploadedPreview.publicId` nay chỉ bao bọc duy nhất `created = await prisma.media.create(...)`.
   - `addMediaScopeLinks`, `loadScopesMapByMediaIds`, và `recordAudit("MEDIA_UPLOADED")` chạy sau khối `try/catch` nên lỗi phụ không bao giờ xóa nhầm object R2 của dòng `Media` đang `ACTIVE`.
2. **[P2] Chặn sớm `object.size` và allowlist raster chặn SVG trong `inspectMediaAssetForMcp` (`web/src/server/media/media.service.ts:56-62`, `L1101-L1170`):**
   - Thêm `ALLOWED_MCP_RASTER_MIME_TYPES` (`image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/gif`) thay thế `.startsWith("image/")` ở cả bước chọn fallback `media.mimeType` lẫn bước kiểm `object.httpMetadata?.contentType`.
   - Kiểm tra `object.size === 0 || object.size > MAX_MCP_FALLBACK_IMAGE_BYTES` và allowlist MIME **trước** khi gọi `await object.arrayBuffer()`; khi không đạt đều gọi `await object.body?.cancel().catch(() => undefined)` và trả `previewAvailable: false`.
3. **[P2] Tiêu đề bài viết sạch trong `resolveEntityLabelsMap` (`web/src/server/media/media-links.service.ts:574`):**
   - Đổi `label: \`[Bài viết] ${article.title}\`` thành `label: article.title` (giữ nguyên `media-usage.ts` để tương thích ngược `findMediaReferencesInContent`).
4. **Kiểm chứng (`web/scripts/test-media-dam.ts:469-L542`):** Thêm test #10 xác nhận cả 3 điểm trên; lần chạy đầu test #10 tự phát hiện vị trí `indexOf("throw dbError;")` bị khớp nhầm nhánh backfill dedupe phía trên, đã sửa thành `indexOf("throw dbError;", createIdx)` và pass `214/214`.

---

## 6. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch nhỏ mang tính kỹ thuật SQLite so với mô tả nháp ở Mục 2.1 #2:**
  - Trong `web/prisma/migrations/0016_media_dam_and_links.sql`, câu lệnh `ALTER TABLE "Media" ADD COLUMN "updated_at"` dùng constant default `'1970-01-01T00:00:00.000Z'` kèm `UPDATE "Media" SET "updated_at" = "createdAt";` thay vì `DEFAULT CURRENT_TIMESTAMP`, vì SQLite/D1 từ chối non-constant default trong `ALTER TABLE ... ADD COLUMN`. Schema Prisma vẫn giữ `@default(now()) @updatedAt`.
- **Sai lệch nhỏ về kiểu Node trong test mới (`web/scripts/test-media-dam.ts`):**
  - Do `@types/node` là `20.19.39` (chưa có khai báo type cho `node:sqlite`), test #6 chạy `DatabaseSync` qua `execFileSync(process.execPath, ["--input-type=module", "-e", ...])` để kiểm chứng thật trên SQLite in-memory mà không cần `@ts-ignore` hay thêm dependency.
- **Việc cần Architect (Gemini Web / Neon) review kỹ trong `git diff`:**
  1. `web/src/server/media/media.service.ts` (`L433-L635`, `L720-L790`): kiểm tra hai nhánh compensation khi upload preview lỗi / ghi D1 lỗi sau khi upload 2 object, và nhánh best-effort xóa `previewPublicId` khi xóa media chính.
  2. `web/src/server/media/media-links.service.ts` (`L210-L360`): đối chiếu logic `applyUsageSyncForEntity` đảm bảo tuyệt đối không chạm vào `linkRole: "SCOPE"` và xử lý đúng ưu tiên `publicId` trước `url`.
  3. `web/src/lib/mcp/internal-tool-schemas.ts` & `web/src/server/mcp/internal-tools-content.ts`: xác nhận `update_media_metadata` không thể ghi `VERIFIED` và `inspect_media_asset` tuân thủ chặt trần `768 KB` RAM Worker.
