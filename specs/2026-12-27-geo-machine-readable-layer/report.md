# EXECUTION REPORT: Lớp Dữ liệu GEO & Machine-Readable cho AI Search

> **SPEC nguồn:** `specs/2026-12-27-geo-machine-readable-layer/spec.md`
> **Ngày hoàn tất:** `2026-12-27 07:38 UTC`
> **Chế độ đã chạy:** `Orchestrator` (tuần tự 1 làn `@geo-machine-readable-layer`)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator` (Planner + Executor trong phiên `/run-spec`)
> - Verifier (`@verifier`): `N/A — chờ Gemini Web (Neon) audit độc lập trước khi commit`
> **Kết luận tổng thể:** `PASS` *(Đã hoàn tất vòng audit độc lập và vá sạch 5 lỗi P1 + 3 điểm P2 + chuẩn hóa custom JSX bài viết sang Markdown thuần; đồng bộ `spec.md` giữ `/q/` không nằm trong `robots.ts` để khớp `test-quotes.ts`; toàn bộ 5 cổng kiểm tra kỹ thuật PASS xanh 100%)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Số dòng lấy trực tiếp từ `wc -l` cho 7 file tạo mới và `git diff -U0` cho 10 file chỉnh sửa.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/lib/seo/geo-markdown.ts` | `@geo-machine-readable-layer` | `L1-L1277` *(NEW, 1277 dòng)* | Pure formatters `buildGeoMarkdownHeaders`, `renderLlmsIndexMarkdown`, `renderProjectMarkdown` (kèm `tags`/`features`, `toSafeAbsoluteHttpUrl`), `normalizeArticleContentForGeo` (`ChartEngine`, `DataTable`, `ExpertInsight`, `ProjectHighlight`, `SafeImage`, `ImageGallery`, `TwoColumn`), `renderArticleMarkdown`, `renderLlmsFullMarkdown` (`MAX_LLMS_FULL_ARTICLE_CHARS = 12_000`, `MAX_LLMS_FULL_CHARS = 500_000`) | `Có` |
| `web/src/server/geo/geo.service.ts` | `@geo-machine-readable-layer` | `L1-L138` *(NEW, 138 dòng)* | Server loader `getLlmsIndexData`, `getLlmsFullData` (batch CSBH 1 query), `getGeoProjectDataBySlug`, `getGeoArticleDataBySlug` kèm gate `isProjectComplete`, `isPostIndexable`, `toPublicProjectSalesPolicy`, mock isolation; không nuốt lỗi D1 | `Có` |
| `web/src/app/llms.txt/route.ts` | `@geo-machine-readable-layer` | `L1-L33` *(NEW, 33 dòng)* | Route `GET /llms.txt` (`force-dynamic`, `text/plain; charset=utf-8`, `X-Robots-Tag: noindex, follow`, `Link: canonical`, trả `503` + `no-store` khi D1 lỗi) | `Có` |
| `web/src/app/llms-full.txt/route.ts` | `@geo-machine-readable-layer` | `L1-L33` *(NEW, 33 dòng)* | Route `GET /llms-full.txt` (`force-dynamic`, `text/plain; charset=utf-8`, giới hạn dung lượng, trả `503` + `no-store` khi D1 lỗi) | `Có` |
| `web/src/app/api/llms/projects/[slug]/route.ts` | `@geo-machine-readable-layer` | `L1-L47` *(NEW, 47 dòng)* | Route `GET /api/llms/projects/[slug]` (`force-dynamic`, `await context.params`, trả `text/markdown; charset=utf-8`, `404`/`503` đều kèm `Cache-Control: no-store` và `X-Robots-Tag: noindex, nofollow`) | `Có` |
| `web/src/app/api/llms/articles/[slug]/route.ts` | `@geo-machine-readable-layer` | `L1-L47` *(NEW, 47 dòng)* | Route `GET /api/llms/articles/[slug]` (`force-dynamic`, `await context.params`, trả `text/markdown; charset=utf-8`, `404`/`503` đều kèm `Cache-Control: no-store` và `X-Robots-Tag: noindex, nofollow`) | `Có` |
| `web/scripts/test-geo-contracts.ts` | `@geo-machine-readable-layer` | `L1-L878` *(NEW, 878 dòng)* | Bộ test hợp đồng GEO gồm 9 nhóm test case (index, project markdown + R2 URL + `tags`/`features` + legacy floorplan/LOCATION_MAP/SALES_POLICY + anti-leak, deep-link funnel, article JSX normalizer + full cap, HTTP headers, JSON-LD `priceSpecification`/`mainEntityOfPage.reviewedBy`, `robots()` 4 nhóm RFC 9309, static rewrite/503/404/mock JSON-LD guard, static anti-leak guard) | `Có` |
| `web/src/lib/seo/json-ld.ts` | `@geo-machine-readable-layer` | `L3`, `L7-L9`, `L124-L342` | Bổ sung `createAnalysisToolSchema` (`WebApplication`) và `createProjectListingSchema` (`RealEstateListing` kèm `AggregateOffer`, sub-`Offer`, `additionalProperty`, `author`/`reviewedBy`) | `Có` |
| `web/src/server/projects/projects.queries.ts` | `@geo-machine-readable-layer` | `L176-L190` | Thêm `findPublishedCompleteProjectDetails(limit = 50)` lọc `isProjectComplete` | `Có` |
| `web/src/server/projects/projects.service.ts` | `@geo-machine-readable-layer` | `L6` | Re-export `findPublishedCompleteProjectDetails` | `Có` |
| `web/src/server/articles/articles.service.ts` | `@geo-machine-readable-layer` | `L3-L6`, `L309-L329` | Import `isPostIndexable`; thêm `findPublishedIndexableArticlesWithContent(limit = 50)` | `Có` |
| `web/next.config.ts` | `@geo-machine-readable-layer` | `L78-L91` | Thêm `rewrites().beforeFiles` cho `/projects/:slug.md` và `/expert-insights/:slug.md` | `Có` |
| `web/src/app/(public)/analysis/page.tsx` | `@geo-machine-readable-layer` | `L22-L26`, `L215-L231`, `L233-L256` | Gắn `BreadcrumbList` và `WebApplication` JSON-LD chỉ khi `!hasPersonalizedAnalysisParams(resolved)` | `Có` |
| `web/src/app/(public)/projects/[slug]/page.tsx` | `@geo-machine-readable-layer` | `L3` (bỏ import), `L18`, `L95` (bỏ hàm inline), `L128` (bỏ biến cũ), `L134-L137` | Chuyển `listingSchema` inline sang `createProjectListingSchema({ project, activeSalesPolicy })` | `Có` |
| `web/src/app/robots.ts` | `@geo-machine-readable-layer` | `L5-L19`, `L22-L33` | Khai báo nhóm AI Search bots (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `ChatGPT-User`, `Claude-User`) và wildcard `*`, disallow `/admin`, `/admin/`, `/api/admin`, `/api/admin/` *(xem sai lệch ở Mục 5)* | `Có` |
| `web/scripts/verify-seo-release.mjs` | `@geo-machine-readable-layer` | `L25-L29`, `L68-L98` | Bổ sung kiểm tra cho các file GEO mới, `beforeFiles` rewrites, `createAnalysisToolSchema`, `/api/admin/` và `OAI-SearchBot` trong `robots.ts` | `Có` |
| `web/package.json` | `@geo-machine-readable-layer` | `L14` | Nối thêm `&& tsx --test scripts/test-geo-contracts.ts` vào cuối `scripts.test` (không sửa dependencies) | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(chỉ gồm 17 file `OWNS` ở trên + `specs/2026-12-27-geo-machine-readable-layer/spec.md` đã tạo trước đó + `report.md` này).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy nối chuỗi tại `cwd: web/`: `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check` — exit code `0`, tổng thời gian `40s`.)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0`, Prisma Client generated (`7.10.1`, 128ms), `.cloudflare/types/index.d.ts` updated, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` không có error hay warning |
| `pnpm test` | `PASS` | `155/155 tests passed, 0 fail, 0 cancelled, 0 skipped, 0 todo` (gồm `test-geo-contracts.ts`: 9/9 và `test-quotes.ts`: 9/9) |
| `pnpm build` | `PASS` | Exit code `0`, `Build complete.` (5 Vite/Rolldown environments). Route table có đầy đủ `λ /llms.txt`, `λ /llms-full.txt`, `λ /api/llms/projects/:slug`, `λ /api/llms/articles/:slug` |
| `pnpm seo:release-check` | `PASS` | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi Prisma schema hay migration |
| `pnpm layout:check` | `N/A` | SPEC không thay đổi layout hay JSX hiển thị trên Public UI |

---

## 3. Kiểm tra UI `/browser`

- **Trạng thái:** `N/A` — SPEC 1 chỉ thêm các endpoint `text/plain` / `text/markdown`, JSON-LD vô hình, `robots.ts` và `beforeFiles` rewrites; không thay đổi JSX/CSS hiển thị trên UI Public hay Admin.

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (đặc biệt giữ nguyên toàn bộ `web/scripts/test-quotes.ts`).
- [x] Không thêm `.skip` / `.todo` / tắt check (`grep` trên toàn bộ diff và 7 file mới trả `NO_SUPPRESSIONS_FOUND` / `NO_SUPPRESSIONS_IN_NEW_FILES`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (cổng `isProjectComplete`, `isPostIndexable`, `toPublicProjectSalesPolicy`, `isApiMockFallbackEnabled` đều gọi hàm thật trong `geo.service.ts`).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong Mục 1 với `git status --short`, `wc -l`, và `git diff -U0`.

**Ghi chú các vòng phát hiện & sửa lỗi trong quá trình thực thi:**
- Lần chạy 1 (`typecheck`): phát hiện 8 lỗi strict TS chỉ trong file test mới `web/scripts/test-geo-contracts.ts` (`floorPlanBlock` cần annotation `ProjectBlock`, `noUncheckedIndexedAccess` trên `headers[...]` và `offers[i]`); đã sửa sạch.
- Lần chạy 2 (`test-quotes.ts`): `Fixture 5` tại `web/scripts/test-quotes.ts:L246-L249` bác bỏ `"/q/"` trong `robots.ts` (xem Mục 5); đã khôi phục giữ hợp đồng SEO hiện có ở `robots.ts`, `verify-seo-release.mjs` và `test-geo-contracts.ts`.
- Lần chạy 3 (`test-geo-contracts.ts`): test 1 fail do regex Unicode `\b` sau `ư` (`/^# Hồ Sơ Chung Cư\b/`) và kỳ vọng nhầm `"4/5 mốc pháp lý"` trên fixture có 6 mốc áp dụng (`"4/6 mốc pháp lý"`); đã sửa và chạy lại xanh 154/154.

---

## 5. Kết quả vòng Audit độc lập & Trạng thái nghiệm thu

- **Đã đồng bộ sai lệch `robots.ts` (`/q/`):** Đã chấp nhận giữ `/q/` ngoài `DISALLOWED_PATHS` theo hợp đồng `web/scripts/test-quotes.ts:246-249` để crawler đọc thẻ `<meta name="robots" content="noindex, nofollow, noarchive, nocache">`, và cập nhật lại `spec.md` cho khớp.
- **Đã vá toàn bộ 5 lỗi P1 + 3 điểm P2 + chuẩn hóa custom JSX bài viết trong phạm vi 17 file `OWNS`:**
  - P1.1: Bỏ `.catch(() => [])` ở `geo.service.ts`; 4 route handler bắt lỗi trả `503` + `Cache-Control: no-store`; `404` ở `/api/llms/*` gắn `Cache-Control: no-store`.
  - P1.2: `robots.ts` triển khai đủ 4 nhóm rule theo Phương án 1 + RFC 9309 (AI Search, AI Training `GPTBot`/`ClaudeBot`/`Google-Extended`, chặn `Bytespider`/`CCBot`, và `*`).
  - P1.3: Chuẩn hóa URL qua `isSafeNavigationHref` + `safeAbsoluteHttpUrl` (`toSafeAbsoluteHttpUrl` ở `geo-markdown.ts` và `legalSourceUrl` ở `json-ld.ts`), giữ link R2 `/api/media/...` và chặn `//evil.example`.
  - P1.4: Xuất `project.tags` và `project.features` ở metadata đầu trang Markdown dự án.
  - P1.5: Siết guard JSON-LD ở `projects/[slug]/page.tsx` thành `!isApiMockFallbackEnabled() && isProjectComplete(project)`.
  - P2.1–P2.3: Chuyển `reviewedBy` vào `mainEntityOfPage` (`WebPage`), dùng `priceSpecification` cho khoảng giá trên sub-`Offer`, thêm `MAX_LLMS_FULL_ARTICLE_CHARS = 12_000` & `MAX_LLMS_FULL_CHARS = 500_000`, thêm `normalizeArticleContentForGeo()` chuyển `<ChartEngine>`, `<DataTable>`, `<ExpertInsight>`, `<ProjectHighlight>`, `<SafeImage>`, `<ImageGallery>`, `<TwoColumn>` sang Markdown thuần và bỏ `<ContactCta>`/`<div className="print:..."/>`, nâng bộ kiểm thử lên 9/9 nhóm trong `test-geo-contracts.ts` và siết `verify-seo-release.mjs`.
- **Smoke-test HTTP runtime (đã chạy trên `vite preview`, `API_ENABLE_MOCK_FALLBACK=false`):** Đã xác minh trực tiếp `/api/health` (`200`), `/llms.txt` (`200`), `/llms-full.txt` (`200`), `beforeFiles` rewrite cho `/projects/*.md` & `/expert-insights/*.md` (`404 text/plain`, không bị dynamic route HTML bắt nhầm, `X-Content-Type-Options: nosniff` không bị nhân đôi), và bật/tắt `WebApplication` JSON-LD trên `/analysis`. Giới hạn còn lại: D1 local hiện có 0 dự án và 3 bài seed ở trạng thái `indexable = 0`, nên nhánh `200 text/markdown` của từng dự án/bài viết trên D1 thật sẽ được xác nhận tiếp khi có dữ liệu đã công bố (hoặc qua script seed tạm đã hướng dẫn).
