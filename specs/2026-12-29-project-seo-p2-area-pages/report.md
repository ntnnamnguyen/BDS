# EXECUTION REPORT: Nâng cấp SEO P2 — Trang Đích Khu Vực (/areas/[areaSlug]) với Cổng Chống Thin Content

> **SPEC nguồn:** `specs/2026-12-29-project-seo-p2-area-pages/spec.md`
> **Ngày hoàn tất:** `2026-12-29 17:47`
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon planner + Execution executor)`
> - Verifier (`@verifier`): `VERIFIED — Gemini Hands audit độc lập trên git diff, 15/15 file OWNS, checklist Mục 6 & tái chạy pnpm typecheck/lint/test/seo:release-check (2026-12-30)`
> **Kết luận tổng thể:** `PASS (VERIFIED)`

---

## 1. Danh sách file đã thay đổi (đối chiếu với 15 file `OWNS`)

*(Mọi đường dẫn tương đối từ gốc repo `BDS`, số dòng `1-based` lấy trực tiếp từ `wc -l` và `git diff -U0`; tổng cộng `3` file tạo mới `892` dòng + `12` file sửa `+661 / -39` dòng.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/area-pages.ts` | `@orchestrator` | `L1-L433` *(file mới, 433 dòng)* | Pure domain SSOT: `AREA_INDEXABLE_MIN_PROJECTS = 3`, song ánh slug gạch nối cho 18 khu vực, `findHanoiAreaByRouteSlug` (`308` underscore/chữ hoa, `404` slug lạ), `collectIndexableAreas`, `summarizeAreaMarketData` (chỉ tính `avgVerifiedMilestones` trên mẫu có `legalDossier`), `AREA_EDITORIAL_PROFILES` (18 khu vực, không Anti-Hype), `buildAreaPageHeading` (`<= 28`), `buildAreaSeoTitle` (`<= 42`), `buildAreaSeoDescription` | `Có` |
| `web/src/features/insights/related.ts` | `@orchestrator` | `L3-L6`, `L113-L197` | Thêm `RankRelatedArticlesForAreaInput` và `rankRelatedArticlesForArea` tái sử dụng `matchesHanoiAreaText` (chặn dương tính giả `excludeKeywords`) | `Có` |
| `web/src/server/articles/articles.service.ts` | `@orchestrator` | `L8`, `L10`, `L334-L356` | Thêm `findRelatedPublishedArticlesForArea` (`PUBLISHED + indexable: true`, `take: 80`) | `Có` |
| `web/src/features/insights/content.server.ts` | `@orchestrator` | `L4`, `L6`, `L24`, `L74-L93` | Thêm `getRelatedPostsForArea` bọc `withMockFallback` (hỗ trợ cả D1 lẫn mock fallback) | `Có` |
| `web/src/app/sitemap.ts` | `@orchestrator` | `L7`, `L9`, `L54`, `L59-L107`, `L141-L148` | Tách `getPublishedCompleteProjects()` gọi `getPublishedSitemapProjects()` **đúng 1 lần**, sinh `areaEntries` qua `collectIndexableAreas` (`priority: 0.8`, chỉ gắn `lastModified` khi khác `null`) | `Có` |
| `web/src/features/projects/actions.ts` | `@orchestrator` | `L11-L15`, `L101`, `L133-L146` | Mở rộng `invalidateProjectPaths(id, slug?, areaKey?)` gọi `revalidatePath("/areas/[areaSlug]", "page")` và `revalidatePath(getAreaPath(areaKey))` | `Có` |
| `web/src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx` | `@orchestrator` | `L4-L8`, `L19`, `L24`, `L28`, `L32-L46`, `L88-L100`, `L156-L169` | Thêm prop `currentAreaKey?: HanoiAreaKey | null`, giữ link `"Xem toàn bộ hồ sơ <Khu vực> →"` chống orphan page và bảo toàn 5 token cấm | `Có` |
| `web/src/features/projects/components/ProjectDetailView.tsx` | `@orchestrator` | `L251` | Truyền `currentAreaKey={project.areaKey}` vào `<ProjectRelatedResourcesSection>` | `Có` |
| `web/src/features/projects/components/AreaLandingView.tsx` | `@orchestrator` | `L1-L311` *(file mới, 311 dòng)* | Pure Server Component Editorial v4 & Layout v5: breadcrumb, `<SectionHeading as="h1" size="compact">`, lưu ý kiểm tra khu vực, 4 ô KPI thực (không gắn `.metric-value` lên khoảng giá tự do), `<ActionBar mobileLayout="stack">`, `<ProjectCard />`, bài phân tích khu vực, khu vực lân cận, `<RelatedLinksGrid>` | `Có` |
| `web/src/app/(public)/areas/[areaSlug]/page.tsx` | `@orchestrator` | `L1-L148` *(file mới, 148 dòng)* | ISR `revalidate = 300`, `React.cache` cho `loadAreaProjects`, `notFound()`/`permanentRedirect()` trước khi query D1, cổng `noIndex: !isIndexable` (`follow: true`), `BreadcrumbList` luôn xuất, `CollectionPage` JSON-LD chỉ xuất khi `isIndexable && completeProjects.length > 0` | `Có` |
| `web/scripts/verify-seo-release.mjs` | `@orchestrator` | `L38-L44` | Kiểm tra `collectIndexableAreas` trong `sitemap.ts` và cổng indexable/JSON-LD trong `src/app/(public)/areas/[areaSlug]/page.tsx` | `Có` |
| `web/scripts/verify-layout-invariants.mjs` | `@orchestrator` | `L22` | Bổ sung `"/areas/starlake"` vào `DEFAULT_ROUTES` (11 routes × 3 viewports × 2 themes = **66 tổ hợp**) | `Có` |
| `web/scripts/test-domain-services.ts` | `@orchestrator` | `L28-L31`, `L33-L46`, `L8081-L8360` | Unit tests toàn bộ hàm `area-pages.ts` (18 khu vực, `308`, `404`, cổng `2/3`, `legalDossier: null`, SEO budgets, Anti-Hype) và `rankRelatedArticlesForArea` (kiểm chứng `excludeKeywords` `tay_ho` vs. *"Starlake Tây Hồ Tây"*) | `Có` |
| `web/scripts/test-layout-contracts.mjs` | `@orchestrator` | `L847-L917` | Static contracts Editorial v4 cho `AreaLandingView.tsx`, `areas/[areaSlug]/page.tsx` và `ProjectRelatedResourcesSection.tsx` | `Có` |
| `web/scripts/test-geo-contracts.ts` | `@orchestrator` | `L9`, `L1159-L1190` | Test #13 kiểm chứng `collectIndexableAreas` (`>= 3` dự án) và `sitemap.ts` chỉ gọi `getPublishedSitemapProjects()` đúng 1 lần | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(toàn bộ 15/15 file trong `git status --short` khớp danh sách `OWNS`, cộng thư mục báo cáo `specs/2026-12-29-project-seo-p2-area-pages/`).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0`, `Generated Prisma Client (7.10.1)`, `cf workers types`, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0`, `eslint` 0 errors |
| `pnpm test` | `PASS` | `Exit code 0`, **261/261 tests passed** trên **18 suite** (`fail: 0`, `skipped: 0`, tăng +3 test mới từ 258) |
| `pnpm build` | `PASS` | `Exit code 0`, `Build complete.` (`✓ built in 1.84s` / `2.51s` / `2.52s` / `3.51s` / `1.89s`), xuất hiện route `├ ◐ /areas/:areaSlug (300s)` |
| `pnpm seo:release-check` | `PASS` | `Exit code 0`, `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(Playwright Chromium)* | `PASS` | `Exit code 0`, `Summary: 66/66 combos passed (11 routes x 3 viewports x 2 themes)`, `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Zero-migration |

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Lệnh:** `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check`
- **Trang đã kiểm tra:** 11 routes mặc định (bao gồm **`/areas/starlake`** mới thêm), `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `?tab=financial-lab`, `?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`.
- **Console errors / hydration errors:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | 11/11 route gồm `/areas/starlake` đạt toàn bộ bất biến vật lý (`<h1>` 1 dòng, `<ActionBar mobileLayout="stack">`, không tràn ngang) |
| `480px` | `PASS` | `PASS` | 11/11 route đạt toàn bộ bất biến vật lý |
| `1440px` | `PASS` | `PASS` | 11/11 route đạt toàn bộ bất biến vật lý |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (chỉ thêm 3 test mới + check release script, 0 test bị xóa hoặc nới lỏng).
- [x] Không thêm `.skip` / `.todo` / tắt check (`git diff | grep -E "^\+.*(skip|todo|@ts-ignore|@ts-expect-error|eslint-disable|as any)"` → `ANTI_GAMING_DIFF_CLEAN`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Đã đối chiếu trực tiếp 15/15 file path + số dòng ở Mục 1 với `wc -l` và `git diff -U0`.

**Ghi chú các lỗi gặp & đã khắc phục trong quá trình thực thi:**
1. `pnpm typecheck` lượt 1 báo trùng import `HANOI_AREAS` ở `web/scripts/test-domain-services.ts:47` (đã có sẵn ở dòng 121) → đã gỡ dòng trùng ngay trước lượt 2 (toàn bộ 10 source file mới/sửa đều pass `tsc` ngay từ lần đầu).
2. `pnpm test` lượt 1 báo `collectIndexableAreas` chỉ trả `[]` cho `starlake` trong test `area-pages` vì fixture `s3` để `updatedAt: undefined` nên bị `isProjectComplete` loại đúng hợp đồng → đã bổ sung `updatedAt: "2026-12-03T00:00:00.000Z"` cho `s3` và toàn bộ 261/261 tests pass.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (thực thi đủ P2-1 đến P2-5 trên đúng 15 file `OWNS`).
- **Việc cần lưu ý sau khi deploy:**
  - Khi hiện tại mỗi khu vực (`starlake`, `ciputra`) mới có 1 dự án `PUBLISHED`, `/areas/starlake` và `/areas/ciputra` sẽ chạy đúng chế độ chống Thin Content (`noindex, follow`, không vào `sitemap.xml`, không xuất `CollectionPage` JSON-LD). Ngay khi một khu vực đạt `>= 3` dự án `PUBLISHED` hoàn chỉnh, trang tự động mở `index, follow` và xuất hiện trong `sitemap.xml` mà không cần sửa code.
  - Không chạy `git commit` hay `pnpm deploy`.
