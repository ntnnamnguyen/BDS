# EXECUTION REPORT: Nâng cấp SEO P0 lớp Template & Codebase cho Trang Dự án (/projects/[slug])

> **SPEC nguồn:** `specs/2026-12-29-project-seo-p0-upgrades/spec.md`
> **Ngày hoàn tất:** `2026-12-29`
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon + Execution Model)`
> - Verifier (`@verifier`): `Chờ Gemini Web audit độc lập trên git diff`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với 17 file `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`; số dòng tính từ 1, trích trực tiếp từ `wc -l`, `git diff -U0` và `grep -n`)*

| # | File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 1 | `web/src/lib/seo/json-ld.ts` | `@orchestrator` | `L8-L16`, `L39-L41`, `L297-L420` | Chặn URL scheme-relative `//...` tại `resolveSafeSchemaImageUrl`; thêm `resolveSafeProjectSchemaImages` (dùng `collectLatestFieldPhotos` + `resolveGallerySourceType`); xuất `GeoCoordinates` chính xác (`approximate !== true`, fallback `extractCoordinatesFromBlocks`) và `image` mảng nhiều ảnh sạch trong `createProjectListingSchema`. | `Có` |
| 2 | `web/src/features/insights/related.ts` *(tạo mới)* | `@orchestrator` | `L1-L109` *(109 dòng)* | Pure helper `rankRelatedArticlesForProject` (không `server-only`), lọc `isPostIndexable`, chấm điểm ưu tiên link trực tiếp `/projects/<slug>` > tên/slug > `areaKey` alias (`findHanoiAreaByKeyOrLabel`), không rò `content`. | `Có` |
| 3 | `web/src/features/projects/related.ts` *(tạo mới)* | `@orchestrator` | `L1-L76` *(76 dòng)* | Export `ProjectRelatedLinkItem` và pure helper `rankRelatedProjects` (loại trừ chính mình, lọc `PUBLISHED` + `isProjectComplete`, xếp hạng cùng `areaKey` trước rồi cùng `productType`). | `Có` |
| 4 | `web/src/server/projects/projects.queries.ts` | `@orchestrator` | `L8-L24`, `L175-L366` | Thêm `options?: { includeMediaImages?: boolean }` (mặc định `false` để `geo.service.ts` giữ 0 query thừa) cho `findPublishedSitemapProjects` với chunking 50 ID/lượt cho `mediaLink.findMany`; thêm `findRelatedPublishedProjects` có cận trên (`take: 16` / `take: 24`). | `Có` |
| 5 | `web/src/server/projects/projects.service.ts` | `@orchestrator` | `L12` | Re-export `findRelatedPublishedProjects`. | `Có` |
| 6 | `web/src/server/articles/articles.service.ts` | `@orchestrator` | `L7-L10`, `L304-L331` | Thêm `hasPersistedArticles()` và `findRelatedPublishedArticlesForProject()` (`take: 80`, ủy quyền xếp hạng cho `rankRelatedArticlesForProject`). | `Có` |
| 7 | `web/src/features/projects/api.server.ts` | `@orchestrator` | `L14-L17`, `L51`, `L264-L288` | Truyền `{ includeMediaImages: true }` từ `getPublishedSitemapProjects()` cho `sitemap.ts`; thêm `getRelatedProjectsForDetail()` hỗ trợ cả D1 và mock fallback. | `Có` |
| 8 | `web/src/features/insights/content.server.ts` | `@orchestrator` | `L3-L23`, `L51-L70` | Thêm `getRelatedPostsForProject()` bọc `withMockFallback` và fallback `mockInsightPosts` khi D1 trống ở chế độ dev/mock. | `Có` |
| 9 | `web/src/app/sitemap.ts` | `@orchestrator` | `L65-L82` | Thu thập tối đa 4 URL ảnh raster sạch từ `[thumbnailUrl, ...previewImages]` qua `resolveSocialRasterImageUrl`, khử trùng lặp. | `Có` |
| 10 | `web/src/features/projects/components/detail/LegalDossierSection.tsx` | `@orchestrator` | `L15-L52`, `L82-L113` | Thêm prop tùy chọn `projectName`, cập nhật `<h2>` kèm tên dự án (`break-words`), hiển thị danh sách tóm tắt `data-legal-verified-summary="true"` cho các mốc `VERIFIED` có `documentNumber` (dùng `shortLabel`, `tabular-nums break-words`, không gắn `.metric-value` vào `documentNumber`). | `Có` |
| 11 | `web/src/features/projects/components/detail/AdvisorAssessmentSection.tsx` | `@orchestrator` | `L21-L31` | Cập nhật `<h2>` sang `Đánh giá 2 chiều · ${project.name}` kèm `min-w-0 break-words`. | `Có` |
| 12 | `web/src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx` *(tạo mới)* | `@orchestrator` | `L1-L131` *(131 dòng)* | Component Hub ↔ Spoke Editorial v4 (token `--tlc-*`, `rounded-[4px]`, không `rounded-full`, không `text-white`/`bg-white`, không `@/server/`, không lồng `<a>` trong `<a>`, dùng `resolveProjectPriceDisplay` & `buildCompareProjectsHref`). | `Có` |
| 13 | `web/src/features/projects/components/ProjectDetailView.tsx` | `@orchestrator` | `L6`, `L19`, `L28`, `L48-L61`, `L194`, `L240-L246` | Truyền `projectName` vào `LegalDossierSection`, thêm prop tùy chọn `relatedProjects`/`relatedArticles` (mặc định `[]` cho Admin Preview), render `ProjectRelatedResourcesSection` phía trên `RelatedLinksGrid` tĩnh. | `Có` |
| 14 | `web/src/app/(public)/projects/[slug]/page.tsx` | `@orchestrator` | `L4-L8`, `L112-L133`, `L166-L167` | Gộp cả 4 truy vấn phụ (`activeSalesPolicy`, `requestedSalesPolicy`, `relatedProjects`, `relatedArticles`) vào 1 `Promise.all` với `.catch` riêng từng nhánh. | `Có` |
| 15 | `web/scripts/test-geo-contracts.ts` | `@orchestrator` | `L28`, `L880-L1037` | Bổ sung test #10 kiểm tra `GeoCoordinates` chính xác (chặn `approximate: true`, fallback block `LOCATION`, xuất `about` khi `location` rỗng) và `resolveSafeProjectSchemaImages` (chặn `.svg` và URL `//...`). | `Có` |
| 16 | `web/scripts/test-layout-contracts.mjs` | `@orchestrator` | `L730-L791` | Bổ sung static contract checks cho `LegalDossierSection`, `AdvisorAssessmentSection`, `ProjectRelatedResourcesSection` và `ProjectDetailView`. | `Có` |
| 17 | `web/scripts/test-domain-services.ts` | `@orchestrator` | `L28-L30`, `L7795-L7949` | Bổ sung 2 unit test cho `rankRelatedArticlesForProject` và `rankRelatedProjects`. *(Lưu ý: file này đã có diff sẵn từ trước trong working tree tại `L7611-L7794` thuộc tác vụ trước.)* | `Có` |

- **File ngoài `OWNS` bị chạm bởi SPEC này:** `Không có`.
  *(Ghi chú minh bạch về `git status --short`: workspace đã có sẵn các thay đổi chưa commit từ các tác vụ trước đó gồm `AGENTS.md`, `.agents/skills/ingest-project-draft/SKILL.md`, `.agents/skills/project-seo-editorial/`, `web/package.json`, `web/scripts/init-local-d1.mjs`, `web/scripts/test-d1-readiness.mjs`, `web/src/features/projects/compare-advisor.ts`, `web/src/features/projects/compare-cashflow.ts` — SPEC này tuyệt đối không chạm vào các file đó.)*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0` (`prisma generate` 7.10.1 + `cf workers types` + `tsc --noEmit`: 0 errors). |
| `pnpm lint` | `PASS` | Exit code `0` (`eslint`: 0 errors, 0 warnings). |
| `pnpm test` | `PASS` | Exit code `0` (`18` suites: `tests 251`, `pass 251`, `fail 0`, `skipped 0`, `todo 0`). |
| `pnpm build` | `PASS` | Exit code `0` (`✓ built in 2.08s`, `Build complete.`). |
| `pnpm seo:release-check` | `PASS` | Exit code `0` (`SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated`). |
| `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check` | `PASS` | Exit code `0` (`Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)`, `LAYOUT_INVARIANTS_OK`). |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi `web/prisma/schema.prisma`. |

*(Ghi chú môi trường Playwright: máy WSL không cài `msedge` mặc định nên lượt chạy đầu báo thiếu `/opt/microsoft/msedge/msedge`; đã truyền `PLAYWRIGHT_EXECUTABLE_PATH` trỏ tới Chromium `1260` có sẵn tại `~/.cache/ms-playwright/` mà không chỉnh sửa `verify-layout-invariants.mjs`.)*

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **10 routes đã kiểm tra:** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`
- **Console errors / runtime / hydration errors:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | 10/10 routes đạt toàn bộ bất biến vật lý |
| `480px` | `PASS` | `PASS` | 10/10 routes đạt toàn bộ bất biến vật lý |
| `1440px` | `PASS` | `PASS` | 10/10 routes đạt toàn bộ bất biến vật lý |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ.
- [x] Không thêm `.skip` / `.todo` / tắt check (`git diff -- web/` grep trả `CLEAN_ZERO_MATCHES`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`CLEAN_ZERO_MATCHES`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l`, `git diff -U0` và `grep -n`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Phát hiện bảo mật nhỏ ngoài phạm vi `OWNS` (đáng lưu ý khi review):**
  - Test #10 trong `web/scripts/test-geo-contracts.ts` phát hiện `safeAbsoluteHttpUrl()` trong `web/src/config/site.ts:L212-L221` chuyển URL dạng protocol-relative `//evil.example/hijack.webp` thành `https://evil.example/hijack.webp` do `new URL(path, siteConfig.metadataBase)`.
  - Đã chặn triệt để trong `resolveSafeSchemaImageUrl()` tại `web/src/lib/seo/json-ld.ts:L39-L41` (thuộc `OWNS`), không đụng `site.ts` / `metadata.ts`. Khuyến nghị Architect cân nhắc bổ sung guard `trimmed.startsWith("//")` tại `safeAbsoluteHttpUrl()` trong một SPEC bảo mật riêng nếu muốn áp dụng toàn cục cho Open Graph/canonical.
- **Sai lệch so với `spec.md`:** `Không có` — thực thi đầy đủ 17/17 file `OWNS` và các yêu cầu Graphify v2.
- **Điểm gợi ý Gemini Web (Neon) review kỹ trong `git diff`:**
  1. `attachSitemapMediaImages` trong `web/src/server/projects/projects.queries.ts:L184-L280` (chunking 50 ID và sắp xếp ưu tiên `USAGE` → `SCOPE`, `ACTUAL_PHOTO` → `RENDER`).
  2. `resolveSafeProjectSchemaImages` & `resolveExactProjectGeoCoordinates` trong `web/src/lib/seo/json-ld.ts:L297-L370`.
  3. `ProjectRelatedResourcesSection.tsx` (tách 2 link ngang hàng, không lồng `<a>` trong `<a>`, kiểm soát overflow ở `393px`).
