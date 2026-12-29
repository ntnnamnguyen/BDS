# SPEC: Nâng cấp SEO P0 lớp Template & Codebase cho Trang Dự án (/projects/[slug])

> **Trạng thái:** `VERIFIED` *(2026-12-29 — đã hoàn tất 17/17 file `OWNS`, `251/251` tests, `build`, `seo:release-check` & `60/60` `pnpm layout:check` pass; xem `report.md`)*
> **Ngày tạo:** `2026-12-29`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Schema/Queries → Adapters → Public UI → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** 4 hạng mục P0 có phụ thuộc tuần tự từ tầng Pure Helpers & Schema (`json-ld.ts`, `features/projects/related.ts`, `features/insights/related.ts`) → Server Queries/Services (`projects.queries.ts`, `projects.service.ts`, `articles.service.ts`) → Adapters (`api.server.ts`, `content.server.ts`, `sitemap.ts`) → Public UI (`LegalDossierSection`, `AdvisorAssessmentSection`, `ProjectRelatedResourcesSection`, `ProjectDetailView`, `projects/[slug]/page.tsx`) → bộ kiểm thử hợp đồng (`test-geo-contracts.ts`, `test-layout-contracts.mjs`, `test-domain-services.ts`). Chạy 1 luồng **Orchestrator (Neon + Helium)** đảm bảo nhất quán type/contract và tránh đụng độ file.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Nâng cấp 1 lần ở lớp template/codebase (`web/`) để **toàn bộ dự án hiện tại và tương lai** tự động hưởng lợi SEO vùng Xanh (dữ liệu pháp lý, liên kết nội bộ Hub ↔ Spoke, thực thể địa lý chính xác và ảnh thực địa sạch):

#### P0-1. Làm giàu `RealEstateListing` JSON-LD & `sitemap.ts` (`GeoCoordinates` chính xác + mảng ảnh sạch)
1. **`web/src/lib/seo/json-ld.ts`:**
   - Export helper `resolveSafeProjectSchemaImages(project: ProjectDetail, maxCount = 6): string[]`:
     - Gom `project.thumbnailUrl` trước; tiếp đến tái sử dụng SSOT `collectLatestFieldPhotos(project.page?.blocks, maxCount)` từ `@/features/projects/field-log` (đã xử lý sẵn cả `steps[].images[]` lẫn `step.image` legacy và sắp xếp ảnh thực địa mới nhất theo thứ tự `field_log` → `ongoing` → `completed`); cuối cùng gom từ `IMAGE_GALLERY` bằng cách phân loại qua `resolveGallerySourceType(item)` (ưu tiên `"actual"` trước `"render"` và ảnh chưa phân loại).
     - Lọc từng URL qua `resolveSafeSchemaImageUrl` (loại bỏ `.svg`, URL không hợp lệ, fallback SVG), khử trùng lặp và giới hạn tối đa `maxCount`.
   - Trong `createProjectListingSchema`:
     - Gán `image`: `images.length === 1 ? images[0] : images.length > 1 ? images : undefined` (giữ tương thích ngược 100% khi chỉ có 1 ảnh; xuất mảng khi có nhiều ảnh thực địa/phối cảnh).
     - Xác định tọa độ **chính xác (không ước lượng)** để xuất `GeoCoordinates`:
       - Chỉ chấp nhận `project.coordinates` khi `project.coordinates.approximate !== true`; nếu `project.coordinates` thiếu hoặc bị gắn `approximate: true`, thử trích từ block `LOCATION` / `LOCATION_MAP` qua `extractCoordinatesFromBlocks(project.page?.blocks)` từ `@/features/projects/location`.
       - Kiểm tra biên hợp lệ qua `boundedCoord` (`lat` trong `[-90, 90]`, `lng` trong `[-180, 180]`, hữu hạn). Tuyệt đối **không** xuất `about.geo` cho tọa độ fallback ước lượng tâm quận/Hà Nội (`approximate: true`).
     - Trong `about` (`ApartmentComplex` / `Residence`): khi có tọa độ chính xác hợp lệ, bổ sung `geo: { "@type": "GeoCoordinates", latitude: coords.lat, longitude: coords.lng }`. Nếu có tọa độ chính xác dù `location` rỗng vẫn xuất `about` với `@type`, `name` và `geo` (chỉ gắn `address` khi `project.location?.trim()` không rỗng).
2. **`web/src/server/projects/projects.queries.ts`:**
   - Mở rộng chữ ký `findPublishedSitemapProjects(limit = 1000, options?: { includeMediaImages?: boolean }): Promise<ProjectSummary[]>`:
     - Mặc định `includeMediaImages = false` để caller như `web/src/server/geo/geo.service.ts` (`/llms.txt`) không phát sinh thêm truy vấn D1 thừa.
     - Giữ `projectSitemapSelect` nhẹ (tuyệt đối không đọc `page.blocks` gây phình D1 read).
     - Khi `options?.includeMediaImages === true` và có dự án trả về: chia `projectIds` thành từng chunk tối đa **50 ID/lượt** (tránh vượt giới hạn bind variable của Cloudflare D1/SQLite), truy vấn batch `prisma.mediaLink.findMany` với `entityType: MediaEntityType.PROJECT`, `entityId: { in: chunk }`, `linkRole: { in: [MediaLinkRole.USAGE, MediaLinkRole.SCOPE] }`, `media: { status: MediaStatus.ACTIVE, resourceType: "image", assetKind: { in: [MediaAssetKind.ACTUAL_PHOTO, MediaAssetKind.RENDER] } }`, sắp xếp ưu tiên `MediaLinkRole.USAGE` trước `MediaLinkRole.SCOPE`, sau đó `ACTUAL_PHOTO` trước `RENDER`, mới nhất trước (`createdAt: "desc"`).
     - Nối tối đa 3 ảnh sạch (lọc bỏ `FALLBACK_PROJECT_IMAGE` `.svg` và trùng với `thumbnailUrl`) vào `previewImages` của từng `ProjectSummary` trả về.
3. **`web/src/features/projects/api.server.ts` & `web/src/app/sitemap.ts`:**
   - Trong `getPublishedSitemapProjects()` (`api.server.ts`): gọi `findPublishedSitemapProjects(1000, { includeMediaImages: true })`.
   - Trong `getProjectEntries()` (`sitemap.ts`): thu thập tối đa 4 URL ảnh sạch bằng `resolveSocialRasterImageUrl` từ `[project.thumbnailUrl, ...(project.previewImages ?? [])]`, khử trùng lặp, chỉ gán `images` khi mảng có `>= 1` phần tử hợp lệ.

#### P0-2. Tiêu đề `<h2>` gắn tên thực thể dự án & Lộ diện tóm tắt mã văn bản pháp lý
1. **`web/src/features/projects/components/detail/LegalDossierSection.tsx`:**
   - Thêm prop tùy chọn `projectName?: string` (giữ tương thích ngược với caller cũ).
   - Cập nhật `<h2 id="legal-dossier-heading">`: hiển thị `projectName?.trim() ? \`Hồ sơ pháp lý 6 mốc · \${projectName.trim()}\` : "Hồ sơ pháp lý 6 cột mốc"`, bổ sung `min-w-0 break-words` để xuống dòng sạch bên cạnh cụm ngày kiểm tra/nguồn gốc, giữ nguyên `id="legal-dossier-heading"` theo hợp đồng `test-layout-contracts.mjs`.
   - Ngay phía trên nút `#legal-milestones-toggle` (trong vùng hiển thị mặc định, **không** nằm trong `hidden peer-checked:grid`), khi `normalizedLegalDossier` có các mốc `status === "VERIFIED"` kèm `documentNumber?.trim()`: render danh sách tóm tắt gọn (`data-legal-verified-summary="true"`) dạng `<dl>` hoặc `<ul>` (`rounded-[4px] border border-tlc-border bg-tlc-surface/60`, mỗi dòng `min-w-0`) gồm:
     - Nhãn mốc ngắn lấy từ `LEGAL_MILESTONE_DEFINITIONS` (`definition?.shortLabel ?? milestone.label`, không dùng nhãn đầy đủ quá dài).
     - `documentNumber` dùng `tabular-nums break-words` (tuyệt đối **không** gắn `.metric-value` vì mã văn bản dài sẽ vi phạm rule `no-metric-value-overflow` ở `393px`).
     - `issuedAt` (nếu có) dùng `tabular-nums whitespace-nowrap shrink-0` (hoặc `.metric-value` vì là chuỗi ngày ngắn cố định).
   - Giữ nguyên toàn bộ `<ol className="mt-4 hidden gap-4 peer-checked:grid md:grid-cols-2">` bên dưới để Mobile vẫn thoáng theo Copy Minimalism nhưng Googlebot và người mua đọc ngay số hiệu văn bản (`15461/SXD-QLN`, `AA 08688648`,...) trên DOM mặc định.
2. **`web/src/features/projects/components/detail/AdvisorAssessmentSection.tsx`:**
   - Cập nhật `<h2>` từ `"Đánh giá 2 chiều dự án"` sang `project.name.trim() ? \`Đánh giá 2 chiều · \${project.name.trim()}\` : "Đánh giá 2 chiều dự án"` kèm `min-w-0 break-words` (giữ nguyên `id="advisor-assessment"` và toàn bộ cấu trúc 2 cột + khối `notSuitableFor`).

#### P0-3. Internal Linking Hub ↔ Spoke tự động cuối trang dự án
1. **`web/src/features/insights/related.ts` *(tạo mới — pure module, không `server-only`)*:**
   - Export pure helper `rankRelatedArticlesForProject(candidates, input)`:
     - Đầu vào `candidates`: mảng `{ summary: PostSummary; content?: string }`; `input`: `{ projectSlug: string; projectName: string; areaKey?: string | null; limit?: number }`.
     - Lọc hậu kiểm chỉ nhận bài đạt `isPostIndexable(candidate.summary)`.
     - Chuẩn hóa tìm kiếm không dấu qua `normalizeVietnameseText` (`@/lib/format`) và giải mã `areaKey` qua `findHanoiAreaByKeyOrLabel(areaKey)` (`@/features/projects/areas`) để lấy `label`, `shortLabel`, `aliases` (tránh lỗi so khớp `areaKey` chứa dấu gạch dưới như `ngoai_giao_doan` / `tay_ho`).
     - Chấm điểm ưu tiên: cao nhất cho bài có liên kết trực tiếp `/projects/${projectSlug}` trong `content` (bắt trọn bài Spoke so sánh/phân tích như `so-sanh-starlake-k8ct1-va-maison-privee-ciputra`), tiếp đến bài khớp tên dự án / slug, rồi khớp khu vực (label/alias) trong `title`/`excerpt`/`slug`; loại bài có điểm `<= 0` (hoặc giữ thứ tự mới nhất khi đồng điểm).
     - Trả tối đa `limit` bài (`PostSummary[]`, tuyệt đối không rò `content` ra client).
2. **`web/src/features/projects/related.ts` *(tạo mới — pure module, không `server-only`)*:**
   - Export interface `ProjectRelatedLinkItem` (`{ id: string; slug: string; name: string; location: string | null; areaKey?: ProjectAreaKey | null; productType: ProjectProductType; priceRange: string | null; handoverTime?: string | null }`).
   - Export pure helper `rankRelatedProjects(candidates, input)`:
     - Đầu vào `candidates: readonly ProjectSummary[]`; `input: { excludeProjectId: string; areaKey?: string | null; productType?: ProjectProductType | null; limit?: number }`.
     - Loại trừ `excludeProjectId`, lọc đạt `publicationStatus === "PUBLISHED"` và `isProjectComplete(item)`.
     - Xếp hạng ưu tiên cùng `areaKey` trước, tiếp đến cùng `productType`, giữ thứ tự ổn định (`featured`/`sortOrder`/`updatedAt`) khi đồng hạng, và chiếu sang `ProjectRelatedLinkItem[]` tối đa `limit` mục.
3. **`web/src/server/articles/articles.service.ts`:**
   - Export `hasPersistedArticles(): Promise<boolean>` (`(await prisma.article.count()) > 0`).
   - Export `findRelatedPublishedArticlesForProject({ projectSlug, projectName, areaKey, limit = 3 }): Promise<PostSummary[]>`:
     - Truy vấn bài `status: PublicationStatus.PUBLISHED` và `indexable: true` có cận trên an toàn (`take: 80`, `orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }]`, chỉ select `articleSummarySelect` + `content`).
     - Gọi `rankRelatedArticlesForProject` để lọc `isPostIndexable`, chấm điểm và trả tối đa `limit` mục `PostSummary` (không trả `content`).
4. **`web/src/features/insights/content.server.ts`:**
   - Export `getRelatedPostsForProject(input)`:
     - Chạy `findRelatedPublishedArticlesForProject(input)` bọc `withMockFallback`.
     - Hỗ trợ mock fallback đầy đủ cho dev/empty D1 (khi `isApiMockFallbackEnabled()` và D1 lỗi hoặc `!(await hasPersistedArticles())`): nạp ứng viên từ `mockInsightPosts` kèm `getMockInsightArticle(post.slug)?.content ?? ""` và chấm điểm qua đúng pure helper `rankRelatedArticlesForProject` (giữ hành vi đồng nhất giữa D1 và Mock để `pnpm layout:check` kiểm chứng được cả khối bài viết liên quan).
5. **`web/src/server/projects/projects.queries.ts` & `web/src/server/projects/projects.service.ts`:**
   - Export `findRelatedPublishedProjects({ excludeProjectId, areaKey, productType, limit = 3 }): Promise<ProjectRelatedLinkItem[]>` (và re-export qua `projects.service.ts`):
     - Tận dụng composite index `@@index([publicationStatus, areaKey])`: khi có `areaKey`, truy vấn trước các dự án `PUBLISHED` cùng `areaKey` (`id: { not: excludeProjectId }`, `select: projectSitemapSelect`, `take: 16`); chỉ truy vấn bổ sung các dự án `PUBLISHED` khác (`take: 24`) khi số ứng viên đạt `isProjectComplete` chưa đủ `limit`.
     - Serialize qua `serializeProjectSummary` và ủy quyền lọc/xếp hạng/chiếu type cho `rankRelatedProjects`.
6. **`web/src/features/projects/api.server.ts`:**
   - Export `getRelatedProjectsForDetail(project, limit = 3): Promise<ProjectRelatedLinkItem[]>` hỗ trợ cả D1 (`findRelatedPublishedProjects`) và `shouldServeMockProjects()` (dùng chung `rankRelatedProjects` trên `MOCK_PUBLIC_PROJECTS.map(getMockProjectWithOverride)`).
7. **`web/src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx` *(tạo mới)*:**
   - Import `ProjectRelatedLinkItem` từ `@/features/projects/related`, `buildCompareProjectsHref` từ `@/features/projects/compare`, và `resolveProjectPriceDisplay` + `formatSecondaryPriceLabel` từ `@/features/projects/price-display` (**tuyệt đối không** import từ `@/server/`).
   - Render 2 tiểu mục có điều kiện (tự ẩn hoàn toàn nếu cả 2 mảng rỗng):
     1. **Bài phân tích liên quan** (`relatedArticles.length > 0`): thẻ link `/expert-insights/${post.slug}` hiển thị `title`, `category`, `readTime`.
     2. **Dự án cùng khu vực & đối chiếu nhanh** (`relatedProjects.length > 0`): card tách biệt **2 link ngang hàng** (tuyệt đối **không lồng `<a>` trong `<a>`** để tránh lỗi HTML/React 19 hydration):
        - Link chính dẫn tới `/projects/${item.slug}` hiển thị `name`, `location`, và giá đã chuẩn hóa qua `resolveProjectPriceDisplay({ priceRange: item.priceRange, productType: item.productType })` (+ dòng phụ `formatSecondaryPriceLabel` nếu có) dùng `tabular-nums break-words` (**không** gắn `.metric-value` vào `priceRange` thô).
        - Link phụ `"So sánh với ${currentProjectName}"` dùng `buildCompareProjectsHref([currentProjectSlug, item.slug])`.
   - Tuân thủ 100% Editorial v4: chỉ dùng token `--tlc-*`, `rounded-[4px]` (cấm `rounded-full`, cấm `text-white` cứng trên `bg-tlc-pine`, cấm `bg-white`), `min-w-0` chống tràn ngang trên `393px`, Light & Dark contrast đạt chuẩn.
8. **`web/src/features/projects/components/ProjectDetailView.tsx`:**
   - Import type `ProjectRelatedLinkItem` từ `@/features/projects/related` và `PostSummary` từ `@/features/insights/schemas`.
   - Truyền `projectName={project.name}` vào `<LegalDossierSection />`.
   - Thêm 2 prop tùy chọn `relatedProjects?: readonly ProjectRelatedLinkItem[]` và `relatedArticles?: readonly PostSummary[]` (mặc định `[]` để giữ tương thích 100% với trang Admin Preview).
   - Render `<ProjectRelatedResourcesSection>` ngay phía trên `<section>` chứa `<RelatedLinksGrid>` tĩnh ở cuối trang; giữ nguyên 4 link tĩnh của `RelatedLinksGrid` để không phá contract hiện hữu.
9. **`web/src/app/(public)/projects/[slug]/page.tsx`:**
   - Gộp cả 4 truy vấn phụ (`getActiveProjectSalesPolicy`, `getPublicProjectSalesPolicyByVersionCode`, `getRelatedProjectsForDetail`, `getRelatedPostsForProject`) vào **1 `Promise.all` duy nhất**, mỗi nhánh tự `.catch(() => null)` hoặc `.catch(() => [])` để cắt 1 round-trip D1 và đảm bảo lỗi phụ không bao giờ làm vỡ trang chi tiết dự án, rồi truyền `relatedProjects` & `relatedArticles` vào `<ProjectDetailView />`.

#### P0-4. Kiểm thử hành vi & hợp đồng
1. **`web/scripts/test-geo-contracts.ts`:** bổ sung test case kiểm tra:
   - `GeoCoordinates` trong `about.geo` khi có tọa độ chính xác từ `project.coordinates` (`approximate: false`) hoặc fallback từ `LOCATION` / `LOCATION_MAP` block;
   - **Không** xuất `about.geo` khi chỉ có tọa độ ước lượng `approximate: true` và không có block tọa độ thật;
   - Xuất `about` với `name` + `geo` ngay cả khi `location` rỗng;
   - `resolveSafeProjectSchemaImages` và `image` dạng mảng nhiều ảnh sạch (ưu tiên `thumbnailUrl` → ảnh thực địa mới nhất qua `collectLatestFieldPhotos` → `IMAGE_GALLERY` `"actual"` trước `"render"`, chặn `.svg` và URL độc hại), giữ nguyên 100% assertion cũ.
2. **`web/scripts/test-layout-contracts.mjs`:** bổ sung static contract checks cho:
   - `data-legal-verified-summary`, `shortLabel`, `projectName` và không gắn `.metric-value` lên `documentNumber` ở `LegalDossierSection.tsx`;
   - `project.name` và `break-words` ở `AdvisorAssessmentSection.tsx`;
   - `ProjectRelatedResourcesSection.tsx` tuân thủ Editorial v4 (không `rounded-full`, không `text-white`, không `bg-white`, không `@/server/`), dùng `resolveProjectPriceDisplay`, dùng `buildCompareProjectsHref`, và không gắn `.metric-value` lên `priceRange` thô.
3. **`web/scripts/test-domain-services.ts`:** import trực tiếp 2 pure helper `rankRelatedArticlesForProject` (`@/features/insights/related`) và `rankRelatedProjects` (`@/features/projects/related`) — không vướng `server-only`/D1 — viết behavioral tests cho:
   - `rankRelatedArticlesForProject`: ưu tiên bài có link `/projects/<slug>` trong `content`, tiếp đến khớp tên dự án, khớp `areaKey` có dấu gạch dưới (ví dụ `ngoai_giao_doan` / `tay_ho` qua alias tiếng Việt), loại bài không đạt `isPostIndexable`, và không rò `content`;
   - `rankRelatedProjects`: loại trừ chính `excludeProjectId`, chỉ nhận dự án `PUBLISHED` đạt `isProjectComplete`, ưu tiên cùng `areaKey` trước rồi cùng `productType`, trả đúng `limit` và đầy đủ `productType`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thêm mục Q&A/FAQ (Đợt P1 — cần mở rộng schema dự án & Admin UI).
- Không tạo route khu vực `/areas/[areaKey]` (Đợt P1 — chờ đủ ≥ 3 dự án `PUBLISHED`/khu vực để tránh Thin Content).
- Không thay đổi `web/prisma/schema.prisma`, không thêm migration SQL, không cài package mới vào `web/package.json`.
- Không thay đổi nội dung dữ liệu K8CT1 hay Maison Privée trên D1/MCP.
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `params`/`searchParams` Next.js 16 luôn `await`.
- [x] **D1 & Prisma 7:** Không sửa `web/prisma/schema.prisma` hay thêm migration; chỉ đọc D1 qua `getPrisma()` sẵn có; mọi truy vấn mới phải có cận trên (`take`) và chunking `<= 50` ID/lượt cho `IN (...)` trên sitemap; không phát sinh query thừa cho `/llms.txt`.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng auth, RBAC, Turnstile hay upload media.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white` cứng, cấm `bg-white`); bo góc chỉ `0px`/`4px` (cấm `rounded-full` trên nút/tem chữ); `Copy Minimalism` & Copy Budget (`DESIGN_SYSTEM.md` §6); dùng `min-w-0` + `tabular-nums break-words` cho text tự do (`documentNumber`, `priceRange` qua `resolveProjectPriceDisplay`), không gắn `.metric-value` vào text tự do dễ tràn ở `393px`; không lồng `<a>` trong `<a>`; `<h1>` công khai đứng riêng 1 dòng `≤ 28` ký tự (không đổi `<h1>` hiện hữu).
- [x] **SEO & Editorial Gate:** Không làm gãy `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, hay `robots: { index: false }` ở `/admin/*` và `/projects/compare`; không xuất tọa độ ước lượng (`approximate: true`) lên `GeoCoordinates` JSON-LD.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 luồng qua **Orchestrator (Neon + Helium)**. Chỉ được sửa/tạo đúng **17 file** liệt kê dưới đây.

### Lane 1 — `@orchestrator` (Planner Neon + Executor Helium)
- **OWNS (chỉ được sửa/tạo đúng 17 file sau):**
  1. `web/src/lib/seo/json-ld.ts`
  2. `web/src/features/insights/related.ts` *(tạo mới — pure helper)*
  3. `web/src/features/projects/related.ts` *(tạo mới — pure helper & `ProjectRelatedLinkItem`)*
  4. `web/src/server/projects/projects.queries.ts`
  5. `web/src/server/projects/projects.service.ts`
  6. `web/src/server/articles/articles.service.ts`
  7. `web/src/features/projects/api.server.ts`
  8. `web/src/features/insights/content.server.ts`
  9. `web/src/app/sitemap.ts`
  10. `web/src/features/projects/components/detail/LegalDossierSection.tsx`
  11. `web/src/features/projects/components/detail/AdvisorAssessmentSection.tsx`
  12. `web/src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx` *(tạo mới)*
  13. `web/src/features/projects/components/ProjectDetailView.tsx`
  14. `web/src/app/(public)/projects/[slug]/page.tsx`
  15. `web/scripts/test-geo-contracts.ts`
  16. `web/scripts/test-layout-contracts.mjs`
  17. `web/scripts/test-domain-services.ts`
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách 17 file `OWNS`.
  - `web/prisma/schema.prisma`, `web/package.json`, `web/pnpm-lock.yaml`.
  - Các assertion test hiện có *(chỉ được thêm test mới, không sửa yếu hoặc xóa test cũ)*.
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Hoàn tất đầy đủ P0-1, P0-2, P0-3, P0-4 bám sát contract ở Mục 2.1.
  - Chạy xanh trọn bộ lệnh nghiệm thu ở Mục 5 (kể cả `pnpm layout:check` trên đủ 6 tổ hợp viewport/theme).
  - Ghi báo cáo kết quả đầy đủ (kèm `repo-relative paths`, `1-based line numbers`, đầu ra lệnh thật) vào `specs/2026-12-29-project-seo-p0-upgrades/report.md`.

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
- [ ] **Prisma schema đổi:** Không áp dụng (SPEC này không đổi schema).
- [x] **UI Public đổi (`pnpm layout:check`):** Chạy `cd web && pnpm layout:check` (Playwright headless, 0 token LLM) đo các bất biến vật lý + 0 lỗi runtime/hydration trên cả 6 tổ hợp viewport/theme (`393px / 480px / 1440px` × Light & Dark), đặc biệt kiểm tra `/projects/starlake-the-prime-k8ct1`.
- [x] **Test mới cho tính năng này:**
  - `web/scripts/test-geo-contracts.ts`: `GeoCoordinates` chính xác trong `about.geo` (chặn `approximate: true`, hỗ trợ fallback từ block `LOCATION`/`LOCATION_MAP`, xuất `about` cả khi `location` rỗng) và `image` mảng nhiều ảnh sạch qua `resolveSafeProjectSchemaImages` (dùng `collectLatestFieldPhotos` + `resolveGallerySourceType`, loại `.svg` / URL không hợp lệ).
  - `web/scripts/test-layout-contracts.mjs`: `data-legal-verified-summary`, `shortLabel`, `projectName`, không gắn `.metric-value` vào `documentNumber` / `priceRange` thô, và Editorial v4 + SSOT guard (`resolveProjectPriceDisplay`, `buildCompareProjectsHref`, không `@/server/`) trên `ProjectRelatedResourcesSection.tsx`.
  - `web/scripts/test-domain-services.ts`: behavioral unit tests cho pure helpers `rankRelatedArticlesForProject` và `rankRelatedProjects` (không dính `server-only`/D1).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` do tác vụ này tạo/sửa đều thuộc 17 file `OWNS` (hoặc `specs/2026-12-29-project-seo-p0-upgrades/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật (không có kết luận định tính không kèm bằng chứng).

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-29-project-seo-p0-upgrades/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC (Orchestrator Neon + Helium). Tuân thủ tuyệt đối 17 file OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (bao gồm pnpm layout:check) và ghi đầy đủ kết quả vào specs/2026-12-29-project-seo-p0-upgrades/report.md.
```
