# SPEC 1: Lớp Dữ liệu GEO & Machine-Readable cho AI Search (/llms.txt, Markdown Hồ sơ Dự án/CSBH/Bài viết & Schema JSON-LD)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-27`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ bổ sung JSON-LD vô hình, robots.ts và các route text/markdown; không sửa layout hay JSX hiển thị)`
> **Ảnh hưởng Prisma/D1:** `Không (chỉ đọc dữ liệu hiện có từ D1)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Formatters & JSON-LD → Queries & Geo Service → Routes & Rewrites → Pages & `robots.ts` → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Các thành phần phụ thuộc tuần tự từ pure formatters & JSON-LD builders (`geo-markdown.ts`, `json-ld.ts`) → server loader & queries (`projects.queries.ts`, `projects.service.ts`, `articles.service.ts`, `geo.service.ts`) → Next.js/vinext route handlers & `beforeFiles` rewrites → cập nhật `projects/[slug]/page.tsx`, `analysis/page.tsx`, `robots.ts` → `verify-seo-release.mjs` & `test-geo-contracts.ts`. Dùng **Orchestrator (Neon + Helium)** đảm bảo đồng bộ kiểu dữ liệu và chống xung đột artifact build trên cùng workspace.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Xây dựng lớp dữ liệu chuẩn **GEO (Generative Engine Optimization) & Machine-Readable** cho **Hồ Sơ Chung Cư** để các AI Search (ChatGPT Search, Perplexity, Claude Search, Gemini) đọc chính xác dữ kiện dự án, bảng giá tham khảo, căn mẫu, chính sách bán hàng `ACTIVE`, bài phân tích chuyên sâu và công cụ tài chính — đồng thời trích nguồn chuẩn kèm deep-link quay lại web mà không rò rỉ dữ liệu riêng tư hay gây trùng lặp SEO với Google.

#### 1. Nguyên tắc Cổng chất lượng & Chống rò rỉ (Hard Gates & Zero-Leak Boundary)
- **Dự án (`Project`):** Bắt buộc `publicationStatus === "PUBLISHED"` **VÀ** `isProjectComplete(project) === true` (`web/src/features/projects/completeness.ts`).
- **Chính sách bán hàng (`ProjectSalesPolicy`):** Chỉ xuất bản ghi có `status === "ACTIVE"` **VÀ** luôn sanitize qua `toPublicProjectSalesPolicy()` (`web/src/server/projects/sales-policy.service.ts`) để loại bỏ `note`, `createdBy`, `updatedBy`. Formatter `renderProjectMarkdown` tự phòng thủ thêm một lớp: bỏ qua policy không có `status === "ACTIVE"` và không bao giờ render `note`, `createdBy`, `updatedBy`.
- **Bài viết (`Article`):** Bắt buộc `status === "PUBLISHED"` **VÀ** `isPostIndexable(metadata) === true` (`web/src/features/insights/editorial.ts`).
- **Mock fallback isolation (nhất quán với `web/src/app/sitemap.ts`):** Khi `isApiMockFallbackEnabled()` trả `true`, `geo.service.ts` không đổ dữ liệu mock vào `/llms.txt`, `/llms-full.txt` và trả `null` (`404`) cho `/projects/:slug.md` và `/expert-insights/:slug.md`.
- **Vùng cách ly tuyệt đối:** Cấm tuyệt đối truy cập, truy vấn hoặc xuất dữ liệu từ `ProjectQuoteSnapshot` (`/q/[code]`), `Lead`, `LeadActivity`, `AdminUser`, `AdminSession`, `AuditLog`, và mọi bản ghi `DRAFT`/`ARCHIVED`.
- **Anti-Stale-Price Guard:** Mọi output hồ sơ dự án Markdown bắt buộc kèm `priceAsOf`, `legalCheckedAt`, `legalSourceUrl`, `policyVersionCode` + `effectiveFrom`/`effectiveTo` (nếu có CSBH `ACTIVE`), `analystName`, `reviewerName`, `commercialDisclosure`, và lưu ý chuẩn rằng số liệu chỉ mang tính tham khảo tại thời điểm công bố, không thay thế phiếu tính giá chốt căn.

#### 2. Pure Formatters — `web/src/lib/seo/geo-markdown.ts` *(NEW — không phụ thuộc DB/React)*
- Helper dùng chung nội bộ:
  - `toSafeAbsoluteHttpUrl(raw: string | null | undefined): string | null`: kiểm tra `isSafeNavigationHref(raw)` (`web/src/lib/format.ts`, chặn `javascript:` và protocol-relative `//`) trước khi chuyển đổi qua `safeAbsoluteHttpUrl(raw)` (`web/src/config/site.ts`). Chuẩn hóa cả URL ngoài `http(s)://` lẫn đường dẫn tài liệu R2 tương đối `/api/media/...` thành URL tuyệt đối `https://...` (tránh làm rơi tài liệu pháp lý/CSBH lưu trên R2).
  - `escapeMarkdownTableCell(value: string | null | undefined): string`: thay `|` thành `\|`, gộp `\r?\n` thành khoảng trắng, trim gọn; bắt buộc dùng cho mọi ô bảng Markdown (pháp lý, bảng giá, căn mẫu, CSBH).
- `buildGeoMarkdownHeaders(canonicalPath: string, contentType: "text/plain" | "text/markdown", options?: { maxAgeSeconds?: number }): HeadersInit`:
  - `Content-Type: <contentType>; charset=utf-8`
  - `Cache-Control: public, max-age=300, s-maxage=3600, stale-while-revalidate=86400` *(cho phép `options.maxAgeSeconds` ghi đè `max-age` nếu cần)*
  - `X-Robots-Tag: noindex, follow`
  - `Link: <${absoluteUrl(canonicalPath)}>; rel="canonical"`
  - `X-Content-Type-Options: nosniff` *(khi runtime tích hợp với `next.config.ts`, kiểm chứng header không bị nhân đôi)*
- `renderLlmsIndexMarkdown(input)`: chuẩn `llmstxt.org`, bao gồm:
  - Tiêu đề `# Hồ Sơ Chung Cư` + blockquote mô tả lấy từ `siteConfig.description` + hướng dẫn trích dẫn ngắn gọn cho AI (ưu tiên dẫn nguồn kèm ngày cập nhật `priceAsOf`/`legalCheckedAt` và link công cụ tương tác).
  - Mục `Công cụ phân tích & So sánh`: `/analysis`, `/analysis?mode=reverse`, `/projects/compare`.
  - Mục `Chuẩn thẩm định & Minh bạch`: `/methodology`, `/about`, `/disclaimer`.
  - Mục `Hồ sơ dự án đã kiểm chứng`: từng dòng gắn cả `/projects/{slug}.md` và `/projects/{slug}`, khu vực qua `getHanoiAreaLabel(areaKey) ?? location`, loại hình qua `getProductTypeLabel`, `priceRange` + `priceAsOf`, `getSalesStatusLabel`, `formatLegalDossierProgressLabel`.
  - Mục `Bài phân tích chuyên sâu`: từng dòng gắn `/expert-insights/{slug}.md` và `/expert-insights/{slug}`, chuyên mục, ngày cập nhật, tác giả/reviewer.
  - Link `/llms-full.txt` ở mục nội dung đầy đủ.
- `renderProjectMarkdown({ project, activeSalesPolicy })`: xuất Markdown có cấu trúc sạch, gồm đầy đủ:
  1. **Metadata đầu trang:** URL HTML, URL `.md`, khu vực, địa chỉ, loại hình, trạng thái bán, bàn giao dự kiến qua `formatProjectHandoverLabel`, khoảng giá tổng + `priceAsOf`, tình trạng pháp lý + `legalCheckedAt` + `legalSourceUrl` (chuẩn hóa qua `toSafeAbsoluteHttpUrl`), danh sách `project.tags` (hệ 16-tag 4 trục & custom tags) và `project.features` (nếu có), `analystName`, `reviewerName`, `commercialDisclosure`, `updatedAt`, lưu ý chống hiểu nhầm giá cũ/giá chốt căn.
  2. **Tổng quan dự án:** `description` và block `PROJECT_OVERVIEW` (`leadParagraph`, `keyFacts`, `highlights`).
  3. **Bảng 6 mốc pháp lý gốc:** dùng `normalizeLegalDossier(project.legalDossier)` từ `web/src/features/projects/legal-dossier.ts`; chuẩn hóa `sourceUrl` qua `toSafeAbsoluteHttpUrl` để giữ đầy đủ cả link văn bản gốc ngoài lẫn tài liệu R2 `/api/media/...`; escape mọi ô bằng `escapeMarkdownTableCell`.
  4. **Bảng giá tham khảo theo loại căn (`PRICING_TABLE`):** `unitType`, `areaRange`, `minPrice`–`maxPrice` qua `formatCompactVnd`, `pricePerSqmRange`, `status`, `optimizationNote`, kèm `vatNote`, `optimizationGuide`, nhấn mạnh `priceAsOf`.
  5. **Mặt bằng & Căn mẫu đại diện (`FLOOR_PLAN`):** dùng `normalizeFloorPlanZones` từ `web/src/features/projects/floor-plan.ts` (hỗ trợ cả `zones -> towers -> plans` lẫn legacy `tabs`); xuất bảng Markdown gồm: `Tòa | Mã/Tên căn | Loại | DT thông thủy / tim tường | Hướng / View | Giá tham khảo | Đơn giá/m² | Giá thuê ước tính/th` (dùng `formatCompactVnd` và `formatMillionPerSqm`, escape ô bảng).
  6. **Chính sách bán hàng đang áp dụng (`ProjectSalesPolicy` & block `SALES_POLICY`):**
     - Nếu `activeSalesPolicy?.status === "ACTIVE"` (đã sanitize — tuyệt đối bỏ qua `note`, `createdBy`, `updatedBy`): xuất `versionCode`, `title`, `effectiveFrom`–`effectiveTo`, `sourceDocumentName` (và `sourceDocumentUrl` chuẩn hóa qua `toSafeAbsoluteHttpUrl`), bảng phương án thanh toán `schemes[]` (`code`, `name`, `category`, `discounts`, `vatRate`, `kpbtPercent`, `loanConfig` HTLS/LTV/lãi suất), và bảng đợt đóng tiền `installments[]`.
     - Nếu dự án có CMS block `SALES_POLICY`, xuất tóm tắt các điểm chính sách (`policies[].title`, `description`) và `policyFileUrl` (chuẩn hóa qua `toSafeAbsoluteHttpUrl`) để bổ sung hoặc hiển thị khi chưa có CSBH phiên bản hóa.
     - Nếu không có `ACTIVE` policy nhưng có block `FINANCIAL_LAB`, xuất tóm tắt tham số mô phỏng mặc định + `riskNotes`.
  7. **Tiến độ, Vị trí & Tiện ích:** tóm tắt gọn sạch từ `TIMELINE_PROGRESS`, `LOCATION` **và legacy `LOCATION_MAP`**, `FACILITIES_GRID`.
  8. **Ưu điểm, Rủi ro, Đối tượng phù hợp/không phù hợp & Giả định lợi suất:** `analysis.pros`, `analysis.cons`, `analysis.investmentTarget`, `analysis.notSuitableFor` (bắt buộc xuất khi có dữ liệu, giữ nguyên triết lý thẩm định độc lập của dự án), `expectedYield`, `yieldAssumptions`.
  9. **Công cụ tương tác & Liên kết gốc (Deep-Link Funnel):** link trang dự án `/projects/{slug}`, tab dòng tiền `/projects/{slug}?tab=financial-lab` (kèm `&pv={versionCode}` nếu có `activeSalesPolicy`), link `/analysis` (kèm query tham số giá tham khảo nếu có `minPriceBillion` hoặc `defaultPropertyPrice`), link so sánh `/projects/compare?slugs={slug}`.
- `normalizeArticleContentForGeo(rawContent: string): string`: chuẩn hóa nội dung bài viết sang Markdown thuần sạch cho AI Search (tái sử dụng `splitArticleSegments` từ `web/src/features/insights/components/segment-parser.ts`, không kéo React/UI):
  - `<ChartEngine ... />` → tiêu đề + đơn vị + bảng Markdown GFM từ mảng JSON `data` (có giải mã entity `&quot;`/`&#39;`).
  - `<DataTable ... />` → tiêu đề/mô tả + bảng Markdown GFM từ `columns` & `data`.
  - `<ExpertInsight ...>...</ExpertInsight>` → blockquote `> ...` (giữ tên chuyên gia nếu có).
  - `<ProjectHighlight ... />` → danh sách gạch đầu dòng `- **Nhãn:** Giá trị`.
  - `<SafeImage ... />` / `<ImageGallery ... />` → ảnh Markdown `![alt](safeUrl)` với URL chuẩn hóa qua `toSafeAbsoluteHttpUrl`.
  - `<TwoColumn>...</TwoColumn>` → Markdown phẳng (chuyển `<h3>`/`<li>` cơ bản và đệ quy chuẩn hóa thẻ lồng bên trong).
  - Bỏ các thẻ trình bày thuần UI/in ấn (`<ContactCta />`, `<div className="print:..." />`).
- `renderArticleMarkdown({ metadata, content })`: tiêu đề, URL HTML & `.md`, chuyên mục, ngày đăng, ngày cập nhật, tác giả (`author`, `authorUrl`), người thẩm định (`reviewer`, `reviewerUrl`), `summary`, `methodology`, danh sách `sources[]` có URL hợp lệ qua `toSafeAbsoluteHttpUrl`, và nội dung Markdown đã chuẩn hóa qua `normalizeArticleContentForGeo(content)`.
- `renderLlmsFullMarkdown(input)`: phần mở đầu + tóm tắt quy trình thẩm định 5 bước & thang 6 mốc pháp lý từ `LEGAL_MILESTONE_DEFINITIONS` + danh sách công cụ tài chính + toàn bộ hồ sơ dự án (`MAX_LLMS_FULL_PROJECTS = 50`) + bài viết (`MAX_LLMS_FULL_ARTICLES = 50`) kèm giới hạn kích thước phòng thủ tránh phình payload Worker:
  - `MAX_LLMS_FULL_ARTICLE_CHARS = 12_000`: nếu thân bài dài hơn ngưỡng này trong `/llms-full.txt`, cắt gọn theo ranh giới đoạn/dòng và gắn link đọc toàn văn tại `/expert-insights/{slug}.md`.
  - `MAX_LLMS_FULL_CHARS = 500_000`: nếu tổng payload chạm ngưỡng, dừng chèn thêm mục và gắn ghi chú rút gọn dẫn về `/llms.txt` cùng các đường dẫn `.md` riêng lẻ.

#### 3. Server Data Loader & Batch Queries (chống N+1 trên D1)
- `web/src/server/projects/projects.queries.ts` & `web/src/server/projects/projects.service.ts`:
  - Thêm `findPublishedCompleteProjectDetails(limit = 50): Promise<ProjectDetail[]>` sử dụng `publicProjectDetailSelect` + `serializeProjectDetail`. **Bắt buộc lọc `isProjectComplete` trước khi cắt `.slice(0, limit)`** (không đặt `take: limit` ở câu query Prisma trước bước lọc in-memory, tránh thiếu kết quả nếu đầu danh sách có dự án `PUBLISHED` chưa hoàn thiện).
- `web/src/server/articles/articles.service.ts`:
  - Thêm `findPublishedIndexableArticlesWithContent(limit = 50): Promise<Array<{ metadata: PostMetadata; content: string }>>` lọc `status: PublicationStatus.PUBLISHED`, `indexable: true`, kiểm tra từng bài qua `isPostIndexable(metadata)` **trước khi `.slice(0, limit)`** (không `take: limit` trước lọc in-memory).
- `web/src/server/geo/geo.service.ts` *(NEW — `import "server-only"`)*:
  - `getLlmsIndexData()`: trả danh sách dự án đã đạt `isProjectComplete` + bài viết đã đạt `isPostIndexable` (trả rỗng khi `isApiMockFallbackEnabled()` là `true`). **Bắt buộc dùng query nhẹ** `findPublishedSitemapProjects()` (`projectSitemapSelect`, không kéo `page.blocks`) và `findPublishedArticles()` (`articleSummarySelect`, không kéo cột `content`) để tiết kiệm D1 read và RAM Worker.
  - `getLlmsFullData()`: gọi `findPublishedCompleteProjectDetails(50)` + `getActiveSalesPoliciesByProjectIds(projectIds)` (batch đúng 1 query D1, chống N+1) + sanitize từng policy qua `toPublicProjectSalesPolicy()`, kết hợp `findPublishedIndexableArticlesWithContent(50)` (trả rỗng khi mock fallback bật).
  - `getGeoProjectDataBySlug(slug)`: validate regex `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`, trả `null` khi mock fallback bật, gọi `findPublishedProjectBySlug(slug)` (catch 404 → `null`), kiểm tra `isProjectComplete(project)`, lấy CSBH `ACTIVE` và sanitize qua `toPublicProjectSalesPolicy()`.
  - `getGeoArticleDataBySlug(slug)`: validate regex slug, trả `null` khi mock fallback bật, gọi `findPublishedArticleBySlug(slug)`, kiểm tra `isPostIndexable(article.metadata)`.

#### 4. Route Handlers & `beforeFiles` Rewrites
- **Quy tắc chung cho cả 4 Route Handlers trên Cloudflare Workers (`workersCacheCdnAdapter`):**
  - Khai báo tường minh `export const dynamic = "force-dynamic"` để luôn đọc D1 tại runtime Worker thay vì đánh giá tĩnh khi build; tầng CDN dựa trên header `Cache-Control` từ `buildGeoMarkdownHeaders`.
  - Phản hồi `404` bắt buộc gắn `Cache-Control: no-store` và `X-Robots-Tag: noindex` (tránh CDN cache cứng 404 khi dự án/bài viết mới xuất bản).
  - Khi D1 hoặc tầng service gặp lỗi ngoài ý muốn (`catch`), log lỗi server và trả `503 Service Unavailable` kèm `Cache-Control: no-store` và `X-Robots-Tag: noindex` — **tuyệt đối không trả `200` rỗng để tránh bị CDN cache bản trống 1–24 giờ**.
- `web/src/app/llms.txt/route.ts` *(NEW)*: `GET` → `text/plain; charset=utf-8` kèm `buildGeoMarkdownHeaders("/", "text/plain")`.
- `web/src/app/llms-full.txt/route.ts` *(NEW)*: `GET` → `text/plain; charset=utf-8` kèm `buildGeoMarkdownHeaders("/", "text/plain")`.
- `web/src/app/api/llms/projects/[slug]/route.ts` *(NEW)*: `GET` (`await params`) → `text/markdown; charset=utf-8` kèm canonical `/projects/${slug}`, hoặc `404` (`Cache-Control: no-store`, `X-Robots-Tag: noindex`).
- `web/src/app/api/llms/articles/[slug]/route.ts` *(NEW)*: `GET` (`await params`) → `text/markdown; charset=utf-8` kèm canonical `/expert-insights/${slug}`, hoặc `404` (`Cache-Control: no-store`, `X-Robots-Tag: noindex`).
- `web/next.config.ts`: thêm `beforeFiles` trong `async rewrites()`:
  - `{ source: "/projects/:slug.md", destination: "/api/llms/projects/:slug" }`
  - `{ source: "/expert-insights/:slug.md", destination: "/api/llms/articles/:slug" }`
  > **Pitfall kỹ thuật (bắt buộc):** Phải đặt trong `beforeFiles`, **không** đặt trong `afterFiles` (mảng mặc định). Nếu dùng `afterFiles`, dynamic route `/projects/[slug]/page.tsx` và `/expert-insights/[slug]/page.tsx` sẽ bắt URL `.md` trước và trả 404. Đã xác minh pattern `/projects/:slug.md` và `/expert-insights/:slug.md` hợp lệ với `vinext`'s `config-source.js`.

#### 5. Nâng cấp Schema JSON-LD & `robots.ts`
- `web/src/lib/seo/json-ld.ts`:
  - Thêm `createAnalysisToolSchema(mode: "forward" | "reverse")`: `@type: "WebApplication"`, `url: absoluteUrl(mode === "reverse" ? "/analysis?mode=reverse" : "/analysis")`, `applicationCategory: "FinanceApplication"`, `operatingSystem: "All"`, `inLanguage: siteConfig.language`, `isAccessibleForFree: true`, `offers: { "@type": "Offer", price: "0", priceCurrency: "VND" }`, `featureList` bám đúng công cụ trên trang, `provider: { "@id": "${absoluteUrl("/")}#organization" }`. Không thêm `FAQPage` / `HowTo` / `SearchAction` (đã ngừng rich results trên Google).
  - Thêm `createProjectListingSchema({ project, activeSalesPolicy })`: chuẩn hóa `RealEstateListing`, nâng cấp `AggregateOffer` gồm `offerCount` + mảng sub-`Offer` chỉ cho các dòng `PRICING_TABLE` có `item.minPrice > 0` (tuyệt đối không xuất `price: 0`):
    - Khi `item.maxPrice && item.maxPrice > item.minPrice`: dùng `priceSpecification: { "@type": "PriceSpecification", priceCurrency: "VND", minPrice: item.minPrice, maxPrice: item.maxPrice }`.
    - Khi chỉ có `item.minPrice`: dùng `price: item.minPrice`, `priceCurrency: "VND"`.
    - Ánh xạ `status` → `availability` (`available` → `https://schema.org/InStock`, `booking` → `https://schema.org/PreOrder`, `sold-out` → `https://schema.org/SoldOut`), gắn `validFrom: priceAsOf` khi có.
    - Bổ sung `additionalProperty` (`PropertyValue[]`) cho tiến độ pháp lý, `priceAsOf`, `legalCheckedAt`, `legalSourceUrl` (chuẩn hóa URL tuyệt đối an toàn), và phiên bản CSBH `ACTIVE` (`versionCode`, `effectiveFrom`, `effectiveTo`).
    - Gắn `mainEntityOfPage: { "@type": "WebPage", "@id": canonical, ...(reviewerName ? { reviewedBy: { "@type": resolveArticleAuthorType(reviewerName), name: reviewerName } } : {}) }` và `author` (dùng `resolveArticleAuthorType`) khi có `analystName`.
- `web/src/app/(public)/analysis/page.tsx`: chuẩn hóa `mode` bằng `resolveModeParam(resolved) === "reverse" ? "reverse" : "forward"` (không phân biệt hoa/thường, khớp `generateMetadata`); gắn `<script type="application/ld+json">` cho `createBreadcrumbSchema` + `createAnalysisToolSchema(mode)` qua `serializeJsonLd` **chỉ khi** `!hasPersonalizedAnalysisParams(resolved)` (URL gốc indexable; tuyệt đối không gắn trên URL biến thể `noIndex: true`).
- `web/src/app/(public)/projects/[slug]/page.tsx`: chuyển sang gọi `createProjectListingSchema({ project, activeSalesPolicy })` và siết điều kiện render thành `!isApiMockFallbackEnabled() && isProjectComplete(project)` (đồng nhất với `generateMetadata` và `expert-insights/[slug]/page.tsx`, không xuất `RealEstateListing` JSON-LD cho dữ liệu mock).
- `web/src/app/robots.ts` *(Áp dụng Phương án 1 — Mở AI Search + AI Training chiến lược, chặn bot cào không tạo traffic, tuân thủ RFC 9309 và hợp đồng `test-quotes.ts`)*:
  - Khai báo hằng dùng chung `DISALLOWED_PATHS = ["/admin", "/admin/", "/api/admin", "/api/admin/"]`. **Giữ `/q/` không nằm trong `disallow`** (đồng bộ với `web/scripts/test-quotes.ts:246-249`) để crawler truy cập được trang `/q/[code]` và đọc thẻ `<meta name="robots" content="noindex, nofollow, noarchive, nocache">`.
  - Theo **RFC 9309**, mọi nhóm `userAgent` khai báo tường minh có `allow: "/"` **bắt buộc lặp lại đầy đủ `DISALLOWED_PATHS`** (vì bot khớp rule riêng sẽ không kế thừa rule của `*`):
    1. Nhóm AI Search & Citation (`["OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "ChatGPT-User", "Claude-User"]`): `allow: "/"`, `disallow: DISALLOWED_PATHS`.
    2. Nhóm AI Training chiến lược & Gemini Grounding (`["GPTBot", "ClaudeBot", "Google-Extended"]`): `allow: "/"`, `disallow: DISALLOWED_PATHS` *(giữ `Google-Extended` mở để không mất trích dẫn trên Gemini Apps)*.
    3. Nhóm bot cào không mang lại referral/nhận diện (`["Bytespider", "CCBot"]`): `disallow: "/"`.
    4. Nhóm fallback `*`: `allow: "/"`, `disallow: DISALLOWED_PATHS`.
  - Giữ nguyên `sitemap: absoluteUrl("/sitemap.xml")` và `host: siteConfig.url`.

#### 6. Release Check & Automated Contract Tests
- `web/scripts/verify-seo-release.mjs`: bổ sung kiểm tra:
  - Các file GEO mới (`src/app/llms.txt/route.ts`, `src/app/llms-full.txt/route.ts`, `src/app/api/llms/projects/[slug]/route.ts`, `src/app/api/llms/articles/[slug]/route.ts`, `src/lib/seo/geo-markdown.ts`, `src/server/geo/geo.service.ts`), kèm `dynamic = "force-dynamic"` và `503` / `no-store` ở 4 route handler.
  - `next.config.ts` đặt rewrite `/projects/:slug.md` và `/expert-insights/:slug.md` trong `beforeFiles`.
  - `src/app/(public)/analysis/page.tsx` dùng `createAnalysisToolSchema`, và `src/app/(public)/projects/[slug]/page.tsx` dùng `createProjectListingSchema` kèm guard `!isApiMockFallbackEnabled()`.
  - `src/app/robots.ts` disallow `/api/admin/`, có đủ nhóm AI Search (`OAI-SearchBot`), AI Training (`GPTBot`, `ClaudeBot`, `Google-Extended`) và chặn `Bytespider`, `CCBot` (không thêm `/q/` để bảo toàn `test-quotes.ts`).
- `web/scripts/test-geo-contracts.ts` *(NEW)* + thêm `&& tsx --test scripts/test-geo-contracts.ts` vào cuối `scripts.test` trong `web/package.json` (giữ nguyên toàn bộ test cũ). Phải phủ đủ **9 nhóm test case**:
  1. `renderLlmsIndexMarkdown`: đầy đủ tiêu đề `# Hồ Sơ Chung Cư`, mục công cụ/phương pháp/dự án/bài viết, link `.md` + HTML và `/llms-full.txt`.
  2. `renderProjectMarkdown`: xuất đủ metadata (`priceAsOf`, `legalCheckedAt`, `legalSourceUrl`, `tags`, `features`, `analystName`, `reviewerName`, `commercialDisclosure`), 6 mốc pháp lý (kể cả `sourceUrl` dạng `/api/media/...` được chuẩn hóa thành URL tuyệt đối `https://...`, đồng thời chặn `//evil.com`), `PRICING_TABLE`, `FLOOR_PLAN` cả `zones -> towers -> plans` lẫn legacy `tabs`, `LOCATION_MAP` (legacy) & `SALES_POLICY` block, `analysis.notSuitableFor` & `analysis.investmentTarget`, thoát ký tự bảng Markdown (`|` và xuống dòng không phá vỡ bảng), và **anti-leak** (không chứa `note`, `createdBy`, `updatedBy` của policy, bỏ qua policy `DRAFT`/`ARCHIVED`).
  3. Deep-link funnel trong project Markdown: chứa `/projects/{slug}?tab=financial-lab`, `&pv={versionCode}` khi có CSBH `ACTIVE`, `/analysis`, `/projects/compare?slugs={slug}`.
  4. `renderArticleMarkdown` & `renderLlmsFullMarkdown`: bài viết chứa `summary`, `methodology`, `sources[]`, `author`, `reviewer`, chuẩn hóa sạch `<ChartEngine>`, `<DataTable>`, `<ExpertInsight>`, `<ProjectHighlight>`, `<SafeImage>`, `<TwoColumn>` sang Markdown thuần và loại bỏ `<ContactCta>`/`<div className="print:..." />`; `renderLlmsFullMarkdown` tôn trọng trần `MAX_LLMS_FULL_ARTICLE_CHARS` và `MAX_LLMS_FULL_CHARS` kèm link đọc tiếp `.md`.
  5. `buildGeoMarkdownHeaders`: đúng `Content-Type`, `Cache-Control`, `X-Robots-Tag: noindex, follow`, `Link: <canonical>; rel="canonical"`, `X-Content-Type-Options: nosniff`.
  6. JSON-LD: `createAnalysisToolSchema("forward" | "reverse")` (đúng `url` theo mode) và `createProjectListingSchema` (gồm `AggregateOffer` + sub-`Offer` lọc `minPrice > 0`, `priceSpecification` cho khoảng giá, `additionalProperty` với `priceAsOf`/CSBH `ACTIVE`, `mainEntityOfPage.reviewedBy`, escape `<` qua `serializeJsonLd`).
  7. `robots()`: đúng cấu trúc 4 nhóm rule theo Phương án 1 + RFC 9309 — nhóm AI Search (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `ChatGPT-User`, `Claude-User`), nhóm AI Training chiến lược (`GPTBot`, `ClaudeBot`, `Google-Extended`), nhóm bị chặn (`Bytespider`, `CCBot` có `disallow: "/"`), nhóm `*`, mọi nhóm `allow: "/"` đều disallow đủ `/admin`, `/admin/`, `/api/admin`, `/api/admin/` và giữ `/q/` không bị chặn để crawler đọc meta `noindex`.
  8. Static rewrite & route-handler guard: đọc `web/next.config.ts` xác nhận `beforeFiles` chứa `/projects/:slug.md` và `/expert-insights/:slug.md`; xác nhận 4 route handler khai báo `dynamic = "force-dynamic"` và xử lý lỗi `503` / `404` kèm `no-store`; xác nhận `geo.service.ts` không nuốt lỗi D1 bằng `.catch(() => [])` và `projects/[slug]/page.tsx` chặn JSON-LD trên mock fallback.
  9. Static anti-leak guard: quét source `web/src/server/geo/geo.service.ts` và `web/src/lib/seo/geo-markdown.ts` đảm bảo không có reference tới `projectQuoteSnapshot`, `.lead.`, `auditLog`, `adminUser`, `adminSession`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Chưa triển khai SPEC 2 (Internal Admin MCP Server) và SPEC 3 (Public Remote MCP Server).
- Không thay đổi UI hiển thị Public/Admin, không sửa `DESIGN_SYSTEM.md`, không sửa Prisma schema / D1 migrations.
- Không thêm npm dependency mới vào `web/package.json`.
- Không chỉnh sửa `web/src/proxy.ts` hoặc xóa/làm yếu bất kỳ file test cũ nào.
- Không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `params`/`searchParams` Next.js 16 luôn `await`.
- [x] **D1 & Prisma 7:** Chỉ đọc dữ liệu qua `getPrisma()` tại `web/src/server/db/prisma.ts`; không sửa `web/prisma/schema.prisma` hay tạo migration mới.
- [ ] **Bảo mật & RBAC:** *(Không thêm mutation/admin endpoint ở SPEC này; áp dụng nghiêm ngặt nguyên tắc zero-leak: cấm lộ `ProjectQuoteSnapshot`, `Lead`, `LeadActivity`, `AdminUser`, `AdminSession`, `AuditLog`, `DRAFT`/`ARCHIVED`, và sanitize `ProjectSalesPolicy` qua `toPublicProjectSalesPolicy()`.)*
- [ ] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** *(Không thay đổi JSX/CSS hiển thị trên trang công khai hoặc quản trị.)*
- [x] **SEO & Editorial Gate:** Không làm gãy `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, hay `robots: { index: false }` ở `/admin/*`, `/projects/compare` và `/q/[code]`. Mọi bản `.md` / `.txt` gắn `X-Robots-Tag: noindex, follow` và `Link: <canonical>; rel="canonical"`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 làn (`Orchestrator`: Planner **Neon** + Executor **Helium**). Không chạy nhiều `pnpm build` song song trên cùng workspace.

### Lane 1 — `@geo-machine-readable-layer`
- **OWNS (chỉ được sửa/tạo đúng 17 file sau — 7 mới + 10 sửa):**
  - *Tạo mới (7 file):*
    - `web/src/lib/seo/geo-markdown.ts` *(NEW)*
    - `web/src/server/geo/geo.service.ts` *(NEW)*
    - `web/src/app/llms.txt/route.ts` *(NEW)*
    - `web/src/app/llms-full.txt/route.ts` *(NEW)*
    - `web/src/app/api/llms/projects/[slug]/route.ts` *(NEW)*
    - `web/src/app/api/llms/articles/[slug]/route.ts` *(NEW)*
    - `web/scripts/test-geo-contracts.ts` *(NEW)*
  - *Chỉnh sửa (10 file):*
    - `web/src/lib/seo/json-ld.ts`
    - `web/src/server/projects/projects.queries.ts`
    - `web/src/server/projects/projects.service.ts`
    - `web/src/server/articles/articles.service.ts`
    - `web/next.config.ts`
    - `web/src/app/(public)/analysis/page.tsx`
    - `web/src/app/(public)/projects/[slug]/page.tsx`
    - `web/src/app/robots.ts`
    - `web/scripts/verify-seo-release.mjs`
    - `web/package.json` *(chỉ nối thêm `&& tsx --test scripts/test-geo-contracts.ts` vào `scripts.test`)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài 17 file `OWNS` ở trên (bao gồm `web/src/proxy.ts`, `web/prisma/*`, `web/pnpm-lock.yaml`, mọi component UI và mọi file test cũ).
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Đủ 7 file mới và 10 file sửa đúng hợp đồng kỹ thuật ở Mục 2.1.
  - Vượt qua toàn bộ 9 nhóm test case trong `web/scripts/test-geo-contracts.ts`, `verify-seo-release.mjs` và toàn bộ lệnh ở Mục 5.
  - Báo cáo `[done]` kèm danh sách `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-27-geo-machine-readable-layer/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo `git status --short` chỉ chứa các file trong danh sách 17 file `OWNS` + `specs/2026-12-27-geo-machine-readable-layer/report.md`.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`** vì `ripgrep` chưa được cài sẵn trên `PATH`.
- [x] **Test mới cho tính năng này:** `cd web && tsx --test scripts/test-geo-contracts.ts` (được tích hợp trực tiếp vào `pnpm test`) phải pass đủ 9 nhóm test case tại Mục 2.1.6.
- [x] **Smoke test route trên bản dev/preview (khi có DB local):**
  - **Lưu ý môi trường bắt buộc:** Trong `development`, `isApiMockFallbackEnabled()` mặc định trả `true` ngay cả khi D1 local đã có dữ liệu (`web/src/lib/mocks/config.ts`, `web/.env.example`), khiến `/llms.txt` trả rỗng và `.md` trả `404`. Khi chạy smoke-test local phải tắt mock fallback (`API_ENABLE_MOCK_FALLBACK=false pnpm dev` hoặc chạy bản production preview `pnpm build && pnpm start`) trên D1 local đã seed.
  - Kiểm tra phản hồi HTTP status & header (`Content-Type`, `Cache-Control`, `X-Robots-Tag`, `Link`, và xác nhận `X-Content-Type-Options: nosniff` không bị nhân đôi) cho `/llms.txt`, `/llms-full.txt`, `/projects/<slug>.md`, `/expert-insights/<slug>.md`, `/robots.txt`, và kiểm tra `404` (`Cache-Control: no-store`, `X-Robots-Tag: noindex`) cho slug không tồn tại hoặc không đạt gate. Ghi rõ kết quả trong `report.md` (nếu môi trường chưa có D1 seed thì ghi chú trung thực giới hạn kiểm chứng runtime).
- [ ] **Prisma schema đổi:** Không áp dụng (SPEC này không sửa schema/migration).
- [ ] **UI Public đổi (`pnpm layout:check`):** Không áp dụng (SPEC này không sửa layout hay JSX hiển thị).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc danh sách 17 file `OWNS` (hoặc `specs/2026-12-27-geo-machine-readable-layer/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật (không có kết luận định tính không kèm bằng chứng).

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-27-geo-machine-readable-layer/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/2026-12-27-geo-machine-readable-layer/report.md.
```
