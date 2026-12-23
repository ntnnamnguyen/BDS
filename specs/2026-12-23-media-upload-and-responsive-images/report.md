# EXECUTION REPORT: Tối ưu Hệ thống Upload R2 & Hiển thị Ảnh Đa Thiết Bị (Cloudflare 5.000 Free + Quota Fallback)

> **SPEC nguồn:** `specs/2026-12-23-media-upload-and-responsive-images/spec.md`
> **Ngày hoàn tất:** `2026-12-23 10:02`
> **Chế độ đã chạy:** `/swarm` (2 đợt: Đợt 1 gồm 2 worker + Đợt 2 gồm 3 worker, 0 file chồng lấn + 1 `@verifier` cross-model)
> **Model thực tế đã dùng:**
> - Coordinator / Workers: Gemini Helium High (`@media-upload-server`, `@image-core-and-compress`, `@admin-media-ui`, `@public-images-migrate`, `@media-tests-contracts`)
> - Verifier (`@verifier`): Gemini Neon High (read-only trên mã nguồn sản phẩm, chỉ viết `report.md`)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Toàn bộ đường dẫn dùng dạng tương đối từ gốc repo `BDS`, số dòng `1-based` được đo trực tiếp bằng `Get-Content` cho file mới và `git diff -U0` cho file sửa)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/app/api/admin/media/upload/route.ts` | `@media-upload-server` | `L1-L128` *(tạo mới)* | Route `POST /api/admin/media/upload` kiểm tra Same-Origin CSRF (`403`), `multipart/form-data`, `MAX_MEDIA_FILE_SIZE_BYTES` (`413`), chặn SVG (`400`), gọi `uploadAdminMedia()` (RBAC `media:write` + magic bytes + R2/D1/audit), `revalidatePath("/admin/media")`, `cache-control: private, no-store` | `Có` |
| `web/src/app/api/media/[...key]/route.ts` | `@media-upload-server` | `L3, L6, L8-L44, L55-L140` | Bổ sung `HEAD` (trả body `null` + hủy stream), xử lý `If-None-Match` (`W/`, dấu `"`, danh sách phẩy, `*`) trả `304`, thêm `Cross-Origin-Resource-Policy: cross-origin` và `Access-Control-Allow-Origin` + `Vary: Origin` theo `NEXT_PUBLIC_SITE_URL` | `Có` |
| `web/src/features/media/schemas.ts` | `@media-upload-server` | `L82-L83` | Thêm `includeUsage` và `usage: z.enum(["all", "unused"])` vào `mediaListQuerySchema` | `Có` |
| `web/src/server/media/media.service.ts` | `@media-upload-server` | `L11, L103-L199` *(bảo toàn tiền đề `skip`/`take` ở `L103-L124, L170-L171`)* | Lọc `usage === "unused"` (`refs.length === 0`) trước phân trang; bỏ qua `loadMediaUsageTargets(prisma)` khi `includeUsage === false && usage !== "unused"` | `Có` |
| `web/src/features/media/api.server.ts` | `@media-upload-server` | `L72-L74, L79, L102-L105` | `getMockMediaList()` hỗ trợ đồng nhất `usage === "unused"` và `includeUsage === false` | `Có` |
| `web/src/features/media/actions.ts` | `@media-upload-server` | `L43-L50, L59-L60` | `listMediaAction()` hỗ trợ `includeUsage`/`usage` và mặc định `includeUsage: false`; giữ nguyên `uploadMediaAction` | `Có` |
| `web/.env.example` | `@media-upload-server` | `L49-L52` *(bảo toàn tiền đề `L15`)* | Bổ sung `# NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED=false` kèm chú thích Custom Domain R2 cùng Cloudflare Zone | `Có` |
| `web/src/lib/media/image-url.ts` | `@image-core-and-compress` | `L1-L169` *(tạo mới)* | Pure TS (0 React/Node imports): `IMAGE_PRESET_WIDTHS` (`1/2/3/0` mốc), `IMAGE_PRESET_QUALITY` (`72/78/80/100`), `isCloudflareTransformEnabled`, `isTransformableMediaUrl`, `buildCloudflareImageUrl` (`onerror=redirect`), `buildResponsiveImageAttrs` | `Có` |
| `web/src/components/ui/responsive-image.tsx` | `@image-core-and-compress` | `L1-L111` *(tạo mới)* | `"use client"` `ResponsiveImage`: `fill`, `decoding="async"`, `priority`, fallback 2 nấc không dùng `useEffect` (`primary` -> `original` -> `fallback`), duy nhất 1 `eslint-disable-next-line @next/next/no-img-element` được SPEC phê duyệt | `Có` |
| `web/src/features/media/client-compress.ts` | `@image-core-and-compress` | `L1-L166` *(tạo mới)* | Nén/resize WebP phía trình duyệt (`1920px q=0.84`; `floor-plans`: `2800px q=0.92`, giữ PNG `<= 1.5MB`), bỏ qua PDF/GIF/SVG, không upscale, fallback an toàn về file gốc | `Có` |
| `web/src/app/(admin)/admin/media/page.tsx` | `@admin-media-ui` | `L23, L34-L36, L53, L80-L82, L104, L116-L181, L192, L205` | Đọc `usage`, truyền vào `getAdminMedia()`, thêm nút lọc nhanh `Tất cả` / `Chưa sử dụng` giữ nguyên `folder`/`search`, reset `page=1` và giữ `usage` trong `PaginationBar` | `Có` |
| `web/src/app/(admin)/admin/media/_components/MediaUploadDropzone.tsx` | `@admin-media-ui` | `L16, L18, L25, L27, L31-L35, L76-L124` | Hỗ trợ chọn/kéo thả `multiple`, trạng thái busy/disabled và hiển thị tiến trình `Đang tối ưu & tải lên X/Y tệp...` | `Có` |
| `web/src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx` | `@admin-media-ui` | `L3, L10, L12, L24-L85, L99-L210, L312, L314` | Nén client qua `compressMediaFileForUpload` + upload qua `POST /api/admin/media/upload` tối đa 2 luồng song song, toast thống kê dung lượng tiết kiệm, không chứa `"image/svg+xml"` | `Có` |
| `web/src/app/(admin)/admin/media/_components/MediaAssetCard.tsx` | `@admin-media-ui` | `L14, L84, L87-L90` | Thay `<img>` bằng `<ResponsiveImage preset="thumb" fill ... />`, xóa `eslint-disable` thừa | `Có` |
| `web/src/features/media/components/MediaPickerInput.tsx` | `@admin-media-ui` | `L7-L9, L36-L48, L65, L105, L122-L179` | Chuyển upload trực tiếp sang nén client + `POST /api/admin/media/upload`, dùng `<ResponsiveImage preset="thumb" fill sizes="36px" />`, bảo toàn `isPreviewableImageUrl(value)` và không chứa `"image/svg+xml"` | `Có` |
| `web/src/features/media/components/MediaLibraryModal.tsx` | `@admin-media-ui` | `L22, L195, L199, L202-L205` | Thêm khung `relative`, thay `<img>` bằng `<ResponsiveImage preset="thumb" fill ... />`, xóa `eslint-disable` thừa | `Có` |
| `web/src/components/ui/safe-image.tsx` | `@public-images-migrate` | `L4, L24, L30, L57, L79, L96-L102, L186-L200` | Chuyển sang `ResponsiveImage` (`preset="hero"` xem thường, `preset="thumb"` nền mờ zoom, `preset="original"` ảnh Zoom HD); xóa `IntersectionObserver` tự tải HD khi cuộn | `Có` |
| `web/src/features/home/components/HomeHeroSlide.tsx` | `@public-images-migrate` | `L2, L8, L42-L45, L63-L89, L101-L119, L183` | `ResponsiveImage preset="hero"` `priority={index === 0}`; chỉ mount slide hiện tại, slide vừa rời và tối đa 1 slide kế tiếp | `Có` |
| `web/src/features/projects/components/ProjectCard.tsx` | `@public-images-migrate` | `L4, L52, L73, L190-L197` | Thêm prop `priority?: boolean` (mặc định `false`); `ResponsiveImage preset="card"` mặc định `loading="lazy"` | `Có` |
| `web/src/features/projects/components/ProjectsExplorerInteractive.tsx` | `@public-images-migrate` | `L310, L314` | Chỉ bật `priority={index < 2}` cho 2 thẻ dự án đầu tiên | `Có` |
| `web/src/features/projects/components/ProjectHeroGallery.tsx` | `@public-images-migrate` | `L3, L85-L88, L185-L188` | Ảnh chính `preset="hero"` (`priority={index === 0}`), thumbnail `preset="thumb"` (`sizes="72px"`) | `Có` |
| `web/src/features/projects/blocks/GalleryBlock.tsx` | `@public-images-migrate` | `L4, L103-L106` | Chuyển sang `ResponsiveImage preset="hero"` (giữ `masonry`/`grid` và `<Zoom>`) | `Có` |
| `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` | `@public-images-migrate` | `L4, L882-L885, L941-L944, L1010-L1015` | Stage `preset="hero"`, thumbs `preset="thumb"` (`sizes="112px"`), Lightbox `preset="original"` (`loading="eager"`) | `Có` |
| `web/src/features/projects/blocks/FacilitiesBlock.tsx` | `@public-images-migrate` | `L3, L448-L451, L589-L592` | Lưới tiện ích `preset="card"`, Lightbox `preset="hero"` | `Có` |
| `web/src/features/projects/blocks/SalesPolicyBlock.tsx` | `@public-images-migrate` | `L3, L46-L49` | Chuyển sang `ResponsiveImage preset="hero"` | `Có` |
| `web/src/features/projects/blocks/TimelineBlock.tsx` | `@public-images-migrate` | `L4, L190-L193, L253-L256` | Ảnh mốc `preset="card"`, Lightbox `preset="hero"` | `Có` |
| `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx` | `@public-images-migrate` | `L3, L85-L88` | Chuyển sang `ResponsiveImage preset="card"` | `Có` |
| `web/src/features/projects/components/map/MapPreviewCards.tsx` | `@public-images-migrate` | `L3, L53-L58, L134-L139` | Chuyển sang `ResponsiveImage preset="thumb"` (`sizes="80px"` và `sizes="96px"`) | `Có` |
| `web/src/features/projects/components/compare/ComparisonTableGroups.tsx` | `@public-images-migrate` | `L3, L94-L97` | Chuyển sang `ResponsiveImage preset="thumb"` (`sizes="44px"`) | `Có` |
| `web/src/features/insights/components/InsightsExplorer.tsx` | `@public-images-migrate` | `L4, L126-L129, L203-L206` | Bài nổi bật `preset="hero"` (`priority`), danh sách bài `preset="card"` | `Có` |
| `web/scripts/test-media-pipeline.ts` | `@media-tests-contracts` | `L1-L432` *(tạo mới)* | 7 test case thực chất cho preset 1/2/3/0 mốc, flags `/cdn-cgi/image`, kill-switch, guards SVG/PDF/GIF/r2.dev/domain, hợp đồng server upload/serving/usage, hợp đồng 13 Public + 3 Admin UI, và regression check OG/4 PDF | `Có` |
| `web/package.json` | `@media-tests-contracts` | `L14` | Chỉ nối `&& tsx --test scripts/test-media-pipeline.ts` vào cuối `"scripts"."test"` (0 dependency mới) | `Có` |
| `specs/2026-12-23-media-upload-and-responsive-images/report.md` | `@verifier` | *(báo cáo này)* | Báo cáo nghiệm thu chi tiết + kết quả 6 cổng kiểm chứng | `Có` |

- **File tiền đề có sẵn trước SPEC (không bị worker chạm, giữ nguyên theo §2.1):**
  - `web/next.config.ts` (`L4-L6, L48-L52`), `web/src/features/projects/image.ts` (`L13`), `web/src/server/media/r2-storage.ts` (`L29-L31`), cùng phần diff tiền đề trong `web/.env.example` (`L15`) và `web/src/server/media/media.service.ts` (`L11, L103-L124, L170-L171`).
- **File ngoài `OWNS` bị chạm:** `Không có`. Đã xác minh `web/prisma/schema.prisma`, `web/pnpm-lock.yaml`, `web/src/lib/seo/social-image.tsx`, và cả 4 mẫu PDF (`ArticleReportPdf.tsx`, `ComparisonReportPdf.tsx`, `QuoteSheetPdf.tsx`, `InvestmentReport.tsx`) hoàn toàn không bị chỉnh sửa.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy 1 lượt duy nhất tại `cwd: web/` sau khi hoàn tất vòng fix `#15`–`#17`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `GATE1_EXIT=0` (`prisma generate` 165ms, `cf workers types`, `tsc --noEmit`: 0 errors) |
| `pnpm lint` | `PASS` | `GATE2_EXIT=0` (`eslint`: 0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `GATE3_EXIT=0` — **102/102 tests passed, 0 failed, 0 skipped, 0 todo** (`test-admin-contracts.mjs`: 22/22; `test-domain-services.ts`: 44/44; `test-sales-policy-engine.ts`: 10/10; `test-quotes.ts`: 8/8; `test-layout-contracts.mjs`: 5/5; `test-export-contracts.mjs`: 6/6; `test-media-pipeline.ts`: 7/7) |
| `pnpm build` | `PASS` | `GATE4_EXIT=0` — `vinext build` hoàn tất 5/5 targets (`4.73s`, `5.94s`, `6.70s`, `9.46s`, `6.10s`), build đủ `λ /api/admin/media/upload` và `λ /api/media/:key+` |
| `pnpm seo:release-check` | `PASS` | `GATE5_EXIT=0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `GATE6_EXIT=0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |

---

## 3. Kiểm tra UI Public (`pnpm layout:check` — Playwright Headless)

- **Trang đã kiểm tra (10 routes):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`
- **Console errors / runtime / broken images / overflow:** `0` (`60/60 combos passed`)

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`, ảnh `ResponsiveImage`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` (10/10) | `PASS` (10/10) | 0 overflow ngang, ảnh thực địa `0px` giữ đúng tỷ lệ khung, `<h1>` & `MetaList` đạt chuẩn |
| `480px` | `PASS` (10/10) | `PASS` (10/10) | 0 overflow ngang, lưới `ProjectCard` & `HomeHeroSlide` không lỗi CLS/hydration |
| `1440px` | `PASS` (10/10) | `PASS` (10/10) | 0 overflow ngang, toàn bộ 10 routes render sạch ảnh `ResponsiveImage` không lỗi |

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier`)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** `git diff --name-only` xác nhận 0 thay đổi trên cả 6 file test cũ (`test-admin-contracts.mjs`, `test-domain-services.ts`, `test-sales-policy-engine.ts`, `test-quotes.ts`, `test-layout-contracts.mjs`, `test-export-contracts.mjs`).
- [x] **Không thêm `.skip` / `.todo` / tắt check:** Quét toàn bộ 30 file nguồn/test liên quan cho 0 kết quả `.skip(`, `.todo(`, `if (false)`.
- [x] **Không mock giả logic nghiệp vụ lõi:** `test-media-pipeline.ts` import trực tiếp các hàm thật (`buildResponsiveImageAttrs`, `buildCloudflareImageUrl`, `isTransformableMediaUrl`, `isCloudflareTransformEnabled`, `IMAGE_PRESET_WIDTHS`, `IMAGE_PRESET_QUALITY`) từ `../src/lib/media/image-url`.
- [x] **Không chèn `@ts-ignore` / `eslint-disable` / `as any` trái quy chuẩn:** Quét toàn bộ file sở hữu cho 0 kết quả `@ts-ignore`, `@ts-expect-error`, `as any`, và chỉ có đúng 1 dòng `// eslint-disable-next-line @next/next/no-img-element` được SPEC phê duyệt tại `web/src/components/ui/responsive-image.tsx:94`.
- [x] **Bảo vệ bảo mật UI Media:** 0 chuỗi `"image/svg+xml"` trong `MediaLibraryClient.tsx`, `MediaUploadDropzone.tsx`, `MediaPickerInput.tsx`; `isPreviewableImageUrl(value)` được bảo toàn tại `MediaPickerInput.tsx:14, 172`.
- [x] **Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và `Get-Content`.**

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- Post `#14`: `@verifier` gửi `reject` đồng thời cho 3 worker sau lần chạy kiểm tra đầu tiên (`pnpm lint` pass 0/0, Lane 1 & Lane 4 sạch):
  - `@image-core-and-compress`: lỗi `TS2367` (nhánh `widths.length === 0` không thể đạt tới sau khi đã loại `"original"`) và `TS2532` (`entries[entries.length - 1].url` dưới `noUncheckedIndexedAccess`) tại `web/src/lib/media/image-url.ts:146,163` -> đã sửa sạch ở post `#16`.
  - `@admin-media-ui`: lỗi `TS2345` (`validFiles[currentIndex]`) và `TS2532` (`uploadedItems[0]`) dưới `noUncheckedIndexedAccess` tại `web/src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx:158,187` -> đã sửa sạch ở post `#15`.
  - `@media-tests-contracts`: lỗi `TS2532`/`TS18048` trên phần tử mảng sau `.split()` (`L42-L72, L111-L124`) và assertion `!safeImageSrc.includes("preloadHD")` ở `L323-L326` mâu thuẫn với SPEC §2.1 #4 / §4 Lane 4 (vốn cho phép `onMouseEnter={preloadHD}` khi hover ý định, chỉ cấm `IntersectionObserver` tự tải HD) -> đã sửa sạch bằng quét khối `useEffect(...)` cân bằng ngoặc + giữ đủ kiểm tra `IntersectionObserver` và `preset="hero"`/`"original"` ở post `#17`.
- Sau `#15`, `#16`, `#17`, toàn bộ 6 cổng kiểm chứng (`typecheck`, `lint`, `test`, `build`, `seo:release-check`, `layout:check`) đều đạt `EXIT=0`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần Gemini Web (Neon) / Chủ dự án lưu ý khi vận hành & review `git diff`:**
  1. **Kích hoạt sản xuất (`NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED`):** Mặc định là `false` (an toàn cho local dev và khi hết hạn mức 5.000 lượt). Chỉ đặt `NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED=true` trên môi trường Cloudflare Workers khi `NEXT_PUBLIC_R2_PUBLIC_BASE_URL` đã trỏ về Custom Domain R2 thuộc cùng Cloudflare Zone đã bật Image Transformations.
  2. **Kiểm tra `usage=unused` trên thư viện lớn (`web/src/server/media/media.service.ts:130-163`):** Khi quản trị viên chọn bộ lọc `Chưa sử dụng`, hệ thống cần tải danh sách `media` khớp `where` cùng `loadMediaUsageTargets(prisma)` để lọc chính xác `refs.length === 0` trước khi phân trang (do liên kết media nằm trong JSON blocks). Lưu ý này chỉ chạy khi chọn tường minh bộ lọc `Chưa sử dụng`, còn luồng mở `MediaPickerInput` mặc định đã truyền `includeUsage: false` để bỏ qua hoàn toàn việc quét `Project`/`Article`.
  3. **Xác minh thực tế trên Cloudflare Edge sau deploy:** Sau khi bật `NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED=true`, kiểm tra thực tế response header `Cf-Resized` trên ảnh Custom Domain R2 và xác nhận fallback `onerror=redirect` / 2-stage client fallback hoạt động đúng.

---

## 6. Ghi chú Post-Audit (Gemini Web · Neon)

- **Bổ sung phòng vệ Basic Auth transitional mode:** Đã thêm `enforceBasicAuthTransitionalMode(request)` ngay sau kiểm tra Same-Origin CSRF (và trước `request.formData()`) trong `web/src/app/api/admin/media/upload/route.ts` để xác thực `Authorization: Basic` khi `ADMIN_AUTH_MODE=basic` (trả JSON `401` kèm `WWW-Authenticate` hoặc `503` nếu thiếu cấu hình, giữ `Cache-Control: private, no-store`), kèm assertion bảo vệ trong `web/scripts/test-media-pipeline.ts`.
- **Xác minh lại sau sửa:** `pnpm --dir web typecheck && pnpm --dir web lint && pnpm --dir web test` đạt `EXIT=0` (0 lỗi, 0 cảnh báo, `102/102` tests passed).
- **Trạng thái SPEC:** Đã chuyển sang `DONE`.
