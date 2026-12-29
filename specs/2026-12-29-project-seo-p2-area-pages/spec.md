# SPEC: Nâng cấp SEO P2 — Trang Đích Khu Vực (/areas/[areaSlug]) với Cổng Chống Thin Content

> **Trạng thái:** `DONE` *(VERIFIED 2026-12-30 — đã hoàn tất 15/15 file `OWNS`, `261/261` tests, `build`, `seo:release-check` & `66/66` `pnpm layout:check` pass; xem `report.md`)*
> **Ngày tạo:** `2026-12-29`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark, mở rộng 11 routes = 66 tổ hợp)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Area Domain → Related Articles → Sitemap & Revalidation → Public Route/UI → Release/Layout Gates & Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** 5 hạng mục P2 có phụ thuộc tuần tự rõ ràng từ tầng Pure Area Domain & Thin-Content Gate (`area-pages.ts`) → Related Articles by Area (`insights/related.ts`, `articles.service.ts`, `content.server.ts`) → Sitemap/Revalidation/Internal Linking (`sitemap.ts`, `actions.ts`, `ProjectRelatedResourcesSection.tsx`, `ProjectDetailView.tsx`) → Public Route & View (`AreaLandingView.tsx`, `areas/[areaSlug]/page.tsx`) → Release/Layout Gates & Tests (5 file `scripts/`). Chạy 1 luồng **Orchestrator (Neon + Helium)** đảm bảo đồng nhất type/contract và tránh đụng độ artifact.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Xây dựng hệ thống **Trang Đích Khu Vực** (`/areas/[areaSlug]`) cho đủ **18 khu vực chuẩn Hà Nội** trong `HANOI_AREAS` (`web/src/features/projects/areas.ts`), kết hợp dữ liệu tổng hợp hạng nhất (first-party market metrics từ D1) và nội dung kiểm tra đặc thù từng khu vực, đồng thời áp dụng **cổng chống Thin Content tự động (`>= 3` dự án `PUBLISHED` đạt `isProjectComplete`)**: khu vực `< 3` dự án vẫn phục vụ người dùng bình thường nhưng tự động `noindex, follow` và đứng ngoài `sitemap.xml` cho tới khi đủ dữ liệu.

#### P2-1. Pure SSOT Area Domain, Thin-Content Gate & Market Aggregator
1. **`web/src/features/projects/area-pages.ts` *(tạo mới — pure module, không `server-only`, không `zod`)*:**
   - Export `AREA_INDEXABLE_MIN_PROJECTS = 3`.
   - Chuẩn hóa URL slug song ánh 1-1 bằng dấu gạch nối (`-`) cho đủ 18 `HanoiAreaKey`:
     - `getAreaSlugFromKey(areaKey: HanoiAreaKey): string` (`areaKey.replace(/_/g, "-")`, ví dụ `tay_ho → tay-ho`, `ngoai_giao_doan → ngoai-giao-doan`).
     - `getAreaPath(areaKey: HanoiAreaKey): string` (`/areas/${getAreaSlugFromKey(areaKey)}`).
     - `findHanoiAreaByRouteSlug(rawSlug: string): { area: HanoiAreaDefinition; canonicalSlug: string; needsRedirect: boolean } | null`:
       - Tách `trimmed = rawSlug.trim()` và `normalized = trimmed.toLowerCase()` trước khi đối chiếu.
       - Nếu `normalized` khớp đúng canonical slug gạch nối: trả `needsRedirect: trimmed !== canonicalSlug` (khớp đúng chữ thường trả `false`; URL có chữ hoa như `Starlake` trả `true` để `308` về dạng chữ thường chuẩn, tránh trùng lặp URL phân biệt hoa/thường).
       - Nếu `normalized` khớp đúng underscore `HanoiAreaKey` có dấu `_` (ví dụ `tay_ho` hoặc `TAY_HO`) → `{ area, canonicalSlug, needsRedirect: true }` để route chuyển hướng vĩnh viễn `308` (`permanentRedirect`) về `/areas/tay-ho`.
       - Mọi chuỗi khác (kể cả alias phụ hoặc slug lạ) → trả `null` để route gọi `notFound()`, chặn doorway/crawl trap.
   - Export `getSiblingAreasInGroup(areaKey: HanoiAreaKey): readonly HanoiAreaDefinition[]` trả danh sách các khu vực cùng `HanoiAreaGroup` (loại trừ chính nó).
   - Export `isAreaIndexable(completePublishedCount: number): boolean` (`completePublishedCount >= AREA_INDEXABLE_MIN_PROJECTS`).
   - Export `collectIndexableAreas(projects: readonly ProjectSummary[])`:
     - Chỉ tính các dự án `publicationStatus === "PUBLISHED" && isProjectComplete(project)`.
     - Với từng khu vực trong `HANOI_AREAS`, khớp dự án qua SSOT `matchesProjectArea(project, area.label)` (từ `@/features/projects/filters`).
     - Chỉ trả những khu vực có `>= AREA_INDEXABLE_MIN_PROJECTS` dự án kèm `{ area, canonicalSlug, path, projectCount, lastModified }` (`lastModified: string | null`, lấy `updatedAt` mới nhất của dự án trong khu vực nếu có), sắp xếp giảm dần theo `projectCount` rồi theo thứ tự `HANOI_AREAS`.
   - Export `summarizeAreaMarketData(projects: readonly ProjectSummary[])`:
     - Nhận danh sách `projects` đầu vào và tự lọc `completeProjects = projects.filter((p) => p.publicationStatus === "PUBLISHED" && isProjectComplete(p))` bên trong để tổng hợp số liệu thực 100% từ `completeProjects`:
       - `totalProjects: projects.length`, `completeProjectCount: completeProjects.length`, `indexable: isAreaIndexable(completeProjects.length)`
       - `apartmentCount`, `lowRiseCount`
       - `minPriceBillion`, `maxPriceBillion` (lấy min/max thực khác `null` và `> 0`)
       - `verifiedLegalMajorityCount` (số dự án có `p.legalDossier && p.legalDossier.milestones.length > 0` và `summarizeLegalDossier(p.legalDossier).verifiedCount >= 4`)
       - `avgVerifiedMilestones` (chỉ tính trung bình `verifiedCount` trên các dự án có `p.legalDossier && p.legalDossier.milestones.length > 0`, làm tròn 1 chữ số thập phân; trả `null` nếu mẫu rỗng — tuyệt đối không tính dự án `legalDossier: null` là `0` làm tụt trung bình)
       - `latestPriceAsOf` (ISO string mới nhất hoặc `null`)
       - `topTags` (tối đa 4 thẻ phổ biến nhất)
       - `compareSlugs` (tối đa 3 slug dự án đầu tiên để tạo link so sánh song song qua `buildCompareProjectsHref`)
   - Export `AREA_EDITORIAL_PROFILES: Readonly<Record<HanoiAreaKey, { summary: string; dueDiligenceFocus: string }>>` phủ kín đủ **18 khu vực**:
     - Mỗi khu vực có `summary` (≤ 160 ký tự, mô tả trung lập đặc điểm nhà ở/hạ tầng thực) và `dueDiligenceFocus` (≤ 160 ký tự, điểm kiểm tra pháp lý/quy hoạch/chi phí riêng của khu vực đó).
     - Cấm văn brochure / Anti-Hype (`đẳng cấp`, `cơ hội vàng`, `biểu tượng sống`, `kết nối đa chiều`).
   - Export 3 helper SEO & tiêu đề (tất cả đảm bảo chuẩn độ dài cứng trên đủ 18 khu vực):
     - `buildAreaPageHeading(area: HanoiAreaDefinition): string` → `Dự án ${area.shortLabel ?? area.label}` (mọi `<h1>` **≤ 28 ký tự** theo `AGENTS.md`).
     - `buildAreaSeoTitle(area: HanoiAreaDefinition): string` → `Thẩm định chung cư ${area.shortLabel ?? area.label}` (mọi `seoTitle` **≤ 42 ký tự** để sau hậu tố ` | Hồ Sơ Chung Cư` tổng **≤ 60 ký tự**).
     - `buildAreaSeoDescription(area: HanoiAreaDefinition, market: AreaMarketSummary): string` tạo mô tả định lượng thực tế (khoảng giá tỷ, số dự án kiểm chứng, số dự án đạt `>= 4/6` mốc pháp lý hoặc trọng tâm kiểm tra nếu chưa đủ dữ liệu), **không** dùng cùng 1 câu thay biến rập khuôn.

#### P2-2. Xếp hạng bài phân tích theo khu vực (`insights/related.ts`, `articles.service.ts`, `content.server.ts`)
1. **`web/src/features/insights/related.ts`:**
   - Export `RankRelatedArticlesForAreaInput` (`{ areaKey: string; projectSlugs?: readonly string[]; limit?: number }`) và pure helper `rankRelatedArticlesForArea(candidates, input)`:
     - Lọc hậu kiểm `isPostIndexable(candidate.summary)`.
     - Giải mã khu vực chuẩn qua `findHanoiAreaByKeyOrLabel(input.areaKey)` và tái sử dụng SSOT **`matchesHanoiAreaText`** từ `@/features/projects/areas` (đã xử lý word-boundary + `excludeKeywords`, chặn hoàn toàn dương tính giả kiểu bài *"Starlake Tây Hồ Tây"* lọt sang `/areas/tay-ho`).
     - Chấm điểm:
       - `+100` nếu `content` có link `/projects/<slug>` trỏ vào bất kỳ slug nào thuộc `projectSlugs` của khu vực (dùng ranh giới kết thúc slug giống `rankRelatedArticlesForProject`).
       - `+30` nếu `matchesHanoiAreaText(area, { textFields: [summary.title, summary.excerpt, summary.slug.replace(/-+/g, " ")], includeLabel: true })` là `true`.
       - `+10` nếu `content` khác rỗng và `matchesHanoiAreaText(area, { textFields: [content], includeLabel: true })` là `true`.
     - Loại bài điểm `<= 0`, giữ thứ tự mới nhất khi đồng điểm, trả tối đa `limit` (mặc định 4) `PostSummary[]` (không trả `content`).
2. **`web/src/server/articles/articles.service.ts`:**
   - Export `findRelatedPublishedArticlesForArea(input: RankRelatedArticlesForAreaInput): Promise<PostSummary[]>`: truy vấn `PUBLISHED + indexable: true`, `take: 80`, `orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }]`, ủy quyền chấm điểm cho `rankRelatedArticlesForArea`.
3. **`web/src/features/insights/content.server.ts`:**
   - Export `getRelatedPostsForArea(input: RankRelatedArticlesForAreaInput): Promise<PostSummary[]>`: bọc `withMockFallback`, hỗ trợ đầy đủ mock fallback khi `isApiMockFallbackEnabled() && !(await hasPersistedArticles())` (dùng chung `rankRelatedArticlesForArea`).

#### P2-3. Sitemap Quality Gate, Cache Revalidation & Contextual Internal Linking
1. **`web/src/app/sitemap.ts`:**
   - Tách helper nội bộ `getPublishedCompleteProjects()` gọi `getPublishedSitemapProjects()` **đúng 1 lần** rồi lọc `publicationStatus === "PUBLISHED" && isProjectComplete(project)` (tuyệt đối không nhân đôi truy vấn D1 cho sitemap).
   - Dùng kết quả này sinh cả `projectEntries` lẫn `areaEntries = collectIndexableAreas(completeProjects).map((item) => ({ url: absoluteUrl(item.path), ...(item.lastModified ? { lastModified: item.lastModified } : {}), changeFrequency: "weekly" as const, priority: 0.8 }))` (chỉ gắn `lastModified` khi khác `null`).
   - Khi `isApiMockFallbackEnabled()` là `true`: cả `projectEntries` lẫn `areaEntries` đều trả `[]`.
2. **`web/src/features/projects/actions.ts`:**
   - Mở rộng `invalidateProjectPaths(id: string, slug?: string, areaKey?: HanoiAreaKey | null)`: bổ sung **`revalidatePath("/areas/[areaSlug]", "page")`** (khớp cơ chế tag route segment của `vinext/shims/cache` vì không có `areas/layout.tsx`) và khi có `areaKey` hợp lệ thì gọi thêm `revalidatePath(getAreaPath(areaKey))`.
   - Truyền `project.areaKey` tại lời gọi sau `updateAdminProjectEditor` trong `saveProjectPageAction`.
3. **`web/src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx` & `web/src/features/projects/components/ProjectDetailView.tsx`:**
   - Thêm prop tùy chọn `currentAreaKey?: HanoiAreaKey | null` vào `ProjectRelatedResourcesSectionProps` (truyền `currentAreaKey={project.areaKey}` từ `ProjectDetailView`).
   - Cập nhật guard early-return thành `if (relatedArticles.length === 0 && relatedProjects.length === 0 && !currentArea) return null;` để khi `findHanoiAreaByKeyOrLabel(currentAreaKey)` tồn tại vẫn hiển thị gọn 1 liên kết ngữ cảnh `"Xem toàn bộ hồ sơ ${currentArea.shortLabel ?? currentArea.label} →"` dẫn tới `getAreaPath(currentArea.key)` (tránh tạo trang khu vực mồ côi), đồng thời bảo toàn tuyệt đối 5 token cấm (`rounded-full`, `text-white`, `bg-white`, `@/server/`, `metric-value`) đã khóa trong `test-layout-contracts.mjs`.

#### P2-4. Route `/areas/[areaSlug]` & Public UI Editorial v4
1. **`web/src/features/projects/components/AreaLandingView.tsx` *(tạo mới — pure Server Component, không import `@/server/`)*:**
   - Props: `{ area, profile, market, projects, relatedArticles, siblingAreas, isIndexable, showMockData }`.
   - Bố cục chuẩn Editorial v4 & Layout v5 (`Gallery Pine & Bronze · Dual-Theme`):
     - Breadcrumb `<nav aria-label="Breadcrumb">` (`Trang chủ / Dự án / ${area.label}`).
     - Tiêu đề dùng **`<SectionHeading as="h1" size="compact" ... />`** (hoặc `<h1>` độc lập 1 dòng dùng fluid `--text-fluid-hero-compact`, `buildAreaPageHeading(area)` `<= 28` ký tự — đảm bảo vượt rule **strict 1-line `<h1>`** ở `393px` cho cả tên dài nhất như *"Dự án Ngoại Giao Đoàn"*), kèm `<MockDataBadge />` khi `showMockData` và dòng tóm tắt `profile.summary`.
     - Hộp lưu ý kiểm tra trọng tâm khu vực (`profile.dueDiligenceFocus`, `rounded-[4px] border border-tlc-border bg-tlc-surface/70`, Copy Minimalism ngắn gọn).
     - Lưới 3–4 ô KPI tổng hợp thực từ `market` (số dự án đã kiểm chứng, khoảng giá tỷ `tabular-nums break-words`, số dự án đạt `>= 4/6` mốc pháp lý, ngày cập nhật giá mới nhất). Chỉ gắn `.metric-value` cho số/ngày ngắn cố định (`N`, `X/6`, `dd/mm/yyyy`, `"—"`), tuyệt đối **không** gắn `.metric-value` lên chuỗi khoảng giá tự do hay chuỗi fallback dài như `"Chưa cập nhật"`.
     - **`<ActionBar mobileLayout="stack">`** (tránh gãy `no-button-text-overflow` hay co nửa nút khi chỉ có 1 nút trên `393px`) với nhãn ngắn (`"Xem trên bản đồ"` dẫn tới `/projects?area=${encodeURIComponent(area.label)}&view=map` và khi `market.compareSlugs.length >= 2` hiện `"So sánh ${market.compareSlugs.length} dự án"` dùng `buildCompareProjectsHref(market.compareSlugs)`).
     - Lưới dự án `<ProjectCard />` (`grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3`, `min-w-0`) ánh xạ đầy đủ props bắt buộc: `projectId={project.id}`, `title={project.name}`, `location={project.location || area.label}`, `price={project.priceRange || "Đang cập nhật giá thực tế"}`, `image={project.thumbnailUrl || "/images/project-fallback.svg"}`, `images={project.previewImages}`, `tags={project.tags}`, `slug={project.slug}`, `productType={project.productType}`, `photoTakenAt={project.photoTakenAt}`, `salesStatus={project.salesStatus}`, `handoverTime={project.handoverTime}`, `legalSummaryLabel={formatLegalDossierProgressLabel(project.legalDossier)}`, `legalDossier={project.legalDossier}`, `notSuitableFor={project.analysis?.notSuitableFor[0] ?? project.analysis?.cons[0] ?? null}`, `enableCompare`. Nếu `projects.length === 0` hiển thị empty state lịch sự kèm link `/projects` và `/contact`.
     - Khi `!isIndexable && projects.length > 0`: hiển thị ghi chú trung thực nhỏ gọn (1 dòng `text-xs text-tlc-muted`) rằng khu vực đang tiếp tục bổ sung thêm hồ sơ kiểm chứng.
     - Khối *Phân tích chuyên sâu về khu vực* (ẩn nếu `relatedArticles.length === 0`).
     - Khối *Khu vực lân cận cùng nhóm* dẫn sang các `siblingAreas` (`getAreaPath(sibling.key)`).
     - `<RelatedLinksGrid>` cuối trang (tái sử dụng từ `@/components/ui/layout-compositions`).
   - Tuân thủ tuyệt đối: chỉ token `--tlc-*`, `rounded-[4px]` (`0px`/`4px`), cấm `rounded-full`, cấm `bg-white`, cấm `text-white` cứng (dùng `text-tlc-pine-on` trên `bg-tlc-pine`), cấm `@/server/`.
2. **`web/src/app/(public)/areas/[areaSlug]/page.tsx` *(tạo mới)*:**
   - `export const revalidate = 300;`
   - `params: Promise<{ areaSlug: string }>` (Next.js 16 `await params`).
   - Khai báo helper bọc **`React.cache`**: `const loadAreaProjects = cache(async (areaLabel: string) => getProjects({ areas: [areaLabel], page: 1, limit: 48 }))` để chống nhân đôi truy vấn D1 nặng (`page.blocks`) giữa `generateMetadata` và `AreaPage`.
   - Giải mã bằng `findHanoiAreaByRouteSlug(areaSlug)`:
     - Trong `generateMetadata`:
       - Nếu `null` → trả `{ title: "Khu vực không tồn tại", robots: { index: false, follow: false } }` (không query D1).
       - Nếu `resolved.needsRedirect === true` → trả `{ title: buildAreaSeoTitle(resolved.area), robots: { index: false, follow: true } }` (không query D1).
       - Ngược lại gọi `loadAreaProjects(resolved.area.label)`, lọc `completeProjects = response.data.filter((p) => p.publicationStatus === "PUBLISHED" && isProjectComplete(p))`, tính `market = summarizeAreaMarketData(response.data)` và `isIndexable = !isApiMockFallbackEnabled() && isAreaIndexable(completeProjects.length)`, trả `createPageMetadata({ title: buildAreaSeoTitle(area), description: buildAreaSeoDescription(area, market), path: getAreaPath(area.key), noIndex: !isIndexable, follow: true })` (giữ self-canonical `/areas/${canonicalSlug}`).
     - Trong component page:
       - `null` → `notFound()`.
       - `resolved.needsRedirect === true` → `permanentRedirect(getAreaPath(resolved.area.key))`.
       - Gọi `loadAreaProjects(resolved.area.label)` (tái sử dụng kết quả `React.cache`), tính `completeProjects`, `market`, `isIndexable`, và gọi `getRelatedPostsForArea({ areaKey: area.key, projectSlugs: completeProjects.map((p) => p.slug), limit: 4 }).catch(() => [])`.
       - Truyền **`projects={completeProjects}`** vào `<AreaLandingView />` để lưới thẻ, KPI, `CollectionPage` JSON-LD và `sitemap.ts` nhất quán 100%.
       - Luôn xuất `BreadcrumbList` JSON-LD (`Trang chủ → Dự án → ${area.label}`).
       - **Chỉ xuất `CollectionPage` JSON-LD** (`createCollectionPageSchema`) khi `isIndexable && completeProjects.length > 0`.

#### P2-5. Release Checks, Layout Gate & Unit/Contract Tests
1. **`web/scripts/verify-seo-release.mjs`:**
   - Bổ sung kiểm tra `src/app/(public)/areas/[areaSlug]/page.tsx` (`isAreaIndexable`, `createCollectionPageSchema`, `createBreadcrumbSchema`, `noIndex: !isIndexable`) và `src/app/sitemap.ts` (`collectIndexableAreas`).
2. **`web/scripts/verify-layout-invariants.mjs`:**
   - Bổ sung `"/areas/starlake"` vào `DEFAULT_ROUTES` (nâng từ 10 → **11 routes × 3 viewports × 2 themes = 66 tổ hợp**).
3. **`web/scripts/test-domain-services.ts`:**
   - Unit tests cho `area-pages.ts`:
     - Song ánh `getAreaSlugFromKey` / `findHanoiAreaByRouteSlug` trên đủ 18 khu vực; underscore `tay_ho` và uppercase `Starlake` đều trả `needsRedirect: true`; slug lạ / alias phụ trả `null`.
     - Cổng Thin Content: `isAreaIndexable(2) === false`, `isAreaIndexable(3) === true`.
     - `collectIndexableAreas`: loại bỏ dự án `DRAFT` hoặc chưa đạt `isProjectComplete`, chỉ trả khu vực đạt `>= 3` dự án hoàn chỉnh kèm `lastModified` mới nhất (hoặc `null` nếu thiếu `updatedAt`).
     - `summarizeAreaMarketData`: tính chính xác min/max giá, đếm `apartmentCount`/`lowRiseCount`, `verifiedLegalMajorityCount`, `compareSlugs`; trả `avgVerifiedMilestones === null` khi tất cả dự án đều `legalDossier: null`, và tính đúng trung bình khi xen kẽ dự án có/không có `legalDossier`.
     - Kiểm tra độ dài cứng trên đủ **18 khu vực**: `buildAreaPageHeading(area).length <= 28`, `buildAreaSeoTitle(area).length <= 42`, `AREA_EDITORIAL_PROFILES[key]` không rỗng và không chứa cụm Anti-Hype.
     - `rankRelatedArticlesForArea`: ưu tiên bài có link `/projects/<slug>` trong khu vực (`+100`) trước bài chỉ khớp tên khu vực, **xác nhận `tay_ho` không khớp bài chỉ nhắc *"Starlake Tây Hồ Tây"* (`excludeKeywords`)**, loại bài không `isPostIndexable`, không trả `content`.
4. **`web/scripts/test-layout-contracts.mjs`:**
   - Static contracts Editorial v4 cho `AreaLandingView.tsx` (cấm `rounded-full`, `bg-white`, `text-white`, `@/server/`; tái sử dụng `<ProjectCard`, `<ActionBar`, `<RelatedLinksGrid`, `mobileLayout="stack"`), `areas/[areaSlug]/page.tsx` (`cache(`, `permanentRedirect`, `isAreaIndexable`, `createCollectionPageSchema`, `noIndex: !isIndexable`), và `ProjectRelatedResourcesSection.tsx` (`getAreaPath`, `currentAreaKey`, giữ đủ 5 token cấm).
5. **`web/scripts/test-geo-contracts.ts`:**
   - Contract test cho `collectIndexableAreas` (khu vực `2` dự án bị loại, khu vực `3` dự án được chọn kèm `/areas/<slug>`) và static check tích hợp `sitemap.ts` chỉ gọi `getPublishedSitemapProjects()` đúng 1 lần kèm `collectIndexableAreas`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không tạo route index tổng `/areas` (đã có `/projects` làm Hub toàn Hà Nội).
- Không sửa `web/prisma/schema.prisma`, không thêm SQL migration, không cài package mới vào `web/package.json`.
- Không chỉnh global Header/Footer navigation.
- Không đưa `AREA_EDITORIAL_PROFILES` vào Admin CMS / D1 ở lượt này.
- Không sửa `web/src/app/robots.ts` (`/areas/` đã crawlable theo `allow: "/"`).
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `params` Next.js 16 luôn `await`; `revalidatePath("/areas/[areaSlug]", "page")` theo đúng cơ chế tag route segment của `vinext`.
- [x] **D1 & Prisma 7:** Không sửa `schema.prisma` hay thêm migration; `areas/[areaSlug]/page.tsx` bọc `loadAreaProjects` bằng `React.cache` (không nhân đôi truy vấn D1 giữa `generateMetadata` và `AreaPage`, không query D1 khi `null`/`needsRedirect`); `sitemap.ts` tái sử dụng **1 lượt gọi `getPublishedSitemapProjects()` duy nhất**; truy vấn bài viết khu vực có cận trên `take: 80`.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng auth, RBAC, Turnstile hay upload media.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; cấm `text-white` cứng (dùng `text-tlc-pine-on` trên `bg-tlc-pine`), cấm `bg-white`; bo góc `rounded-[4px]` (cấm `rounded-full` trên nút/tem chữ); `Copy Minimalism`; `<h1>` đứng riêng 1 dòng toàn chiều rộng và **≤ 28 ký tự** trên cả 18 khu vực (fluid `--text-fluid-hero-compact`); `<ActionBar mobileLayout="stack">` tránh tràn/co nút ở `393px`; không gắn `.metric-value` vào khoảng giá tự do hoặc chuỗi fallback dài.
- [x] **SEO & Editorial Gate (Chống Thin Content):** Cổng tự động `AREA_INDEXABLE_MIN_PROJECTS = 3` (`PUBLISHED && isProjectComplete`); `< 3` dự án luôn `noindex, follow`, không vào `sitemap.xml`, không xuất `CollectionPage` JSON-LD; redirect `308` cho underscore slug & slug chữ hoa; `404` cho slug lạ/alias phụ; tắt toàn bộ index & sitemap khi `isApiMockFallbackEnabled()`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 luồng qua **Orchestrator (Neon + Helium)**. Chỉ được sửa/tạo đúng **15 file** liệt kê dưới đây.

### Lane 1 — `@orchestrator` (Planner Neon + Executor Helium)
- **OWNS (chỉ được sửa/tạo đúng 15 file sau):**
  1. `web/src/features/projects/area-pages.ts` *(tạo mới — pure domain & thin-content gate)*
  2. `web/src/features/insights/related.ts`
  3. `web/src/server/articles/articles.service.ts`
  4. `web/src/features/insights/content.server.ts`
  5. `web/src/app/sitemap.ts`
  6. `web/src/features/projects/actions.ts`
  7. `web/src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx`
  8. `web/src/features/projects/components/ProjectDetailView.tsx`
  9. `web/src/features/projects/components/AreaLandingView.tsx` *(tạo mới — pure Server Component)*
  10. `web/src/app/(public)/areas/[areaSlug]/page.tsx` *(tạo mới — dynamic App Router page)*
  11. `web/scripts/verify-seo-release.mjs`
  12. `web/scripts/verify-layout-invariants.mjs`
  13. `web/scripts/test-domain-services.ts`
  14. `web/scripts/test-layout-contracts.mjs`
  15. `web/scripts/test-geo-contracts.ts`
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách 15 file `OWNS`.
  - `web/prisma/schema.prisma`, `web/package.json`, `web/pnpm-lock.yaml`, `web/src/app/robots.ts`, `.agents/skills/**`.
  - Các assertion test hiện có *(chỉ được thêm test mới, không sửa yếu hoặc xóa test cũ)*.
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Hoàn tất đầy đủ P2-1 đến P2-5 bám sát contract ở Mục 2.1.
  - Chạy xanh trọn bộ lệnh nghiệm thu ở Mục 5 (kể cả `pnpm layout:check` **66/66** tổ hợp gồm `/areas/starlake`).
  - Ghi báo cáo kết quả đầy đủ (kèm `repo-relative paths`, `1-based line numbers`, đầu ra lệnh thật) vào `specs/2026-12-29-project-seo-p2-area-pages/report.md`.

### Verifier Gate (Bước kiểm chứng cuối trước khi ký `VERIFIED`)
- Kiểm chéo 100% file path và số dòng trong `report.md` với `git diff` thực tế.
- Đối chiếu trọn vẹn Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`** vì `ripgrep` chưa được cài sẵn trên `PATH` WSL2 hiện tại.
- [ ] **Prisma schema đổi:** Không áp dụng (zero-migration).
- [x] **UI Public đổi (`pnpm layout:check`):** Chạy `cd web && pnpm layout:check` (Playwright headless, 0 token LLM; truyền `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome` nếu thiếu `msedge`) đo các bất biến vật lý + 0 lỗi runtime/hydration trên cả **66 tổ hợp** (`11 routes × 3 viewports × 2 themes`, bao gồm `/areas/starlake`).
- [x] **Test mới cho tính năng này:**
  - `web/scripts/test-domain-services.ts`: toàn bộ hàm trong `area-pages.ts` (song ánh 18 khu vực, redirect `308` cho underscore & chữ hoa, `404`, cổng `2 → false / 3 → true`, `summarizeAreaMarketData` kèm trường hợp `legalDossier: null` & hỗn hợp, độ dài `<h1> <= 28` & `seoTitle <= 42` trên đủ 18 khu vực, chống Anti-Hype) và `rankRelatedArticlesForArea` (gồm chặn dương tính giả `excludeKeywords` `tay_ho` vs. *"Tây Hồ Tây"*).
  - `web/scripts/test-layout-contracts.mjs`: Editorial v4 & wiring của `AreaLandingView.tsx` (`mobileLayout="stack"`), `areas/[areaSlug]/page.tsx` (`cache(`, `permanentRedirect`, `isAreaIndexable`, `createCollectionPageSchema`, `noIndex: !isIndexable`), và link khu vực trong `ProjectRelatedResourcesSection.tsx` (giữ đủ 5 token cấm).
  - `web/scripts/test-geo-contracts.ts`: `collectIndexableAreas` và kiểm tra tích hợp `sitemap.ts` (1 lượt gọi `getPublishedSitemapProjects()`).
  - `web/scripts/verify-seo-release.mjs`: gate kiểm tra route `/areas/[areaSlug]` và `sitemap.ts`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` do tác vụ này tạo/sửa đều thuộc 15 file `OWNS` (hoặc `specs/2026-12-29-project-seo-p2-area-pages/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật (không có kết luận định tính không kèm bằng chứng).

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-29-project-seo-p2-area-pages/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC (Orchestrator Neon + Helium). Tuân thủ tuyệt đối 15 file OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (bao gồm pnpm layout:check 66 tổ hợp) và ghi đầy đủ kết quả vào specs/2026-12-29-project-seo-p2-area-pages/report.md.
```
