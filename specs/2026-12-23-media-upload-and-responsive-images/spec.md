# SPEC: Tối ưu Hệ thống Upload R2 & Hiển thị Ảnh Đa Thiết Bị (Cloudflare 5.000 Free + Quota Fallback)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-23`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 đợt: Đợt 1 gồm 2 worker `Helium` + Đợt 2 gồm 3 worker `Helium`, 0 file chồng lấn + 1 `@verifier` khác model `Neon`/`Carbon`)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc (`/boost`)? | Không |
| 3 | **Nhiều file/module tách biệt hoàn toàn, không sửa chung file (`/swarm`)?** | **Có (`/swarm` 2 đợt)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (`Orchestrator`)? | Không |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ cho SPEC này:** Tác vụ chạm ~30 file trải rộng qua 5 cụm tách biệt với biên phụ thuộc rõ ràng giữa **Đợt 1 (Upload Route Handler + Media Service + Core `image-url` / `ResponsiveImage` / Client Compression)** và **Đợt 2 (Migrate Admin Media UI + Migrate 13 bề mặt Public + Contract/Unit Tests)**. Chia thành 2 đợt `/swarm` (2–3 worker `Helium`/đợt, 0 file trùng lặp) tránh xung đột artifact build và dồn toàn bộ bộ kiểm chứng cuối cho duy nhất `@verifier` khác model.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Hiện trạng thực tế & Mục tiêu (In-Scope)

> **Tiền đề đã hoàn thành sẵn trong workspace (KHÔNG revert):** `web/next.config.ts` đã nâng `experimental.serverActions.bodySizeLimit: "16mb"`, `web/src/features/projects/image.ts` và `web/src/server/media/r2-storage.ts` đã ưu tiên `NEXT_PUBLIC_R2_PUBLIC_BASE_URL`, và `web/src/server/media/media.service.ts` đã đẩy lọc/phân trang xuống Prisma (`skip`/`take`).

Kiểm tra trực tiếp mã nguồn `web/` và runtime `vinext 1.4.8` cho thấy 4 điểm nghẽn cốt lõi cần giải quyết triệt để trong SPEC này:

1. **Rào cản của `vinext` với `next/image` trên Cloudflare Workers:**
   - Trong `node_modules/vinext/dist/shims/image.js` (L273–296), `next/image` khi dùng `fill` với URL từ xa (`https://...`) render thẻ `<img>` trơn **không sinh `srcSet`**; custom `loader` trong `vinext` cũng không sinh `srcSet` (và truyền `width: 0` khi `fill`).
   - URL `/api/media/...` khi đi qua `next/image` bị `vinext` đổi thành `/_next/image?url=%2Fapi%2Fmedia%2F...` và trả **HTTP 400** trên Workers vì `worker-image-optimization.js` chỉ chấp nhận file tĩnh từ `ASSETS` binding.
2. **Bảo toàn hạn mức miễn phí 5.000 unique transformations/tháng của Cloudflare & hạ cánh an toàn khi hết quota:**
   - Khóa chặt toàn bộ site chỉ dùng **tối đa 3 mốc bề rộng chuẩn** theo **4 preset**:
     - `thumb`: `[480]`, `quality = 72` (tốn tối đa **1** lượt/ảnh/tháng).
     - `card`: `[480, 960]`, `quality = 78` (tốn tối đa **2** lượt/ảnh/tháng).
     - `hero`: `[480, 960, 1600]`, `quality = 80` (tốn tối đa **3** lượt/ảnh/tháng — tái sử dụng chung `480w` & `960w` trên Edge Cache).
     - `original`: `[]` (không qua `/cdn-cgi/image`, tốn **0** lượt — dùng cho Zoom HD mặt bằng, OG/Twitter/JSON-LD, PDF).
   - Mọi URL transform bắt buộc đi qua Custom Domain R2 của cùng Cloudflare Zone (`NEXT_PUBLIC_R2_PUBLIC_BASE_URL`, không transform `*.r2.dev`, `/images/...`, `/api/media/...`, SVG, PDF, GIF, `data:`, `blob:`) với cấu trúc:
     `https://<custom-domain>/cdn-cgi/image/width=<w>,quality=<q>,format=auto,fit=scale-down,onerror=redirect<pathname>`
   - **3 tầng bảo vệ khi chạm/hết 5.000 lượt (lỗi `9422`):**
     1. **Edge (`onerror=redirect`):** Cloudflare tự redirect về file gốc đã nén trên R2.
     2. **Client (`ResponsiveImage` `onError` 2 nấc):** Nếu URL `/cdn-cgi/image/...` lỗi → hạ cấp 1 lần sang URL gốc R2 (xóa `srcSet`); nếu URL gốc vẫn lỗi → hạ cấp sang `/images/project-fallback.svg` (không lặp vô hạn).
     3. **Vận hành (Kill-Switch env):** Biến `NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED` (`"true"` / `"false"`). Khi đặt `"false"` (mặc định ở local dev hoặc khi hết quota), toàn bộ site trả thẳng file WebP gốc trên R2 (0 lượt transform, 0 vòng redirect).
3. **Tối ưu Upload File R2 & lưới bảo hiểm khi hết quota:**
   - **Nén & resize thông minh phía trình duyệt (`client-compress.ts`) trước khi tải lên** để file gốc trên R2 luôn nhẹ (~200–450 KB thay vì 5–10 MB):
     - Thư mục thường (`projects`, `facilities`, `general`, khác): cạnh dài tối đa `1920px`, xuất `image/webp` `q=0.84`, xóa EXIF/GPS, không upscale ảnh nhỏ.
     - Thư mục `floor-plans`: cạnh dài tối đa `2800px`, xuất `image/webp` `q=0.92`; riêng PNG `<= 1.5 MB` giữ nguyên PNG để không nhòe chữ số diện tích mảnh.
     - Bỏ qua nén cho PDF (`application/pdf`), GIF (`image/gif`), và tự giữ file gốc nếu file sau nén `>=` dung lượng file gốc hoặc trình duyệt không hỗ trợ Canvas WebP.
   - **Route Handler upload chuyên dụng (`POST /api/admin/media/upload`)** thay Server Action cho luồng upload tệp nhị phân:
     - **Bắt buộc tự kiểm tra Same-Origin CSRF** (`origin` khớp `x-forwarded-host`/`host`) vì `web/src/proxy.ts` chỉ khớp `/admin/:path*`, không bọc `/api/*`.
     - Bắt buộc `requireAdminPermission("media:write")`, chặn SVG, giới hạn 15 MB, gọi `uploadAdminMedia(file, folder)` (giữ toàn bộ magic-byte inspection, ghi R2 + D1 + `audit_logs` + mock fallback dev), trả `Cache-Control: private, no-store`.
   - **Multi-file upload & dọn ảnh mồ côi trên Admin Media:**
     - `MediaUploadDropzone` & `MediaLibraryClient` hỗ trợ chọn/kéo thả nhiều tệp (`multiple`), chạy nén client + upload song song tối đa 2 tệp, hiển thị tiến trình và tổng dung lượng tiết kiệm được.
     - `MediaPickerInput` dùng nén client + `POST /api/admin/media/upload` và gọi `listMediaAction` với `includeUsage: false` để không quét toàn bộ bảng `Project`/`Article` mỗi lần mở modal.
     - Trang `/admin/media` bổ sung bộ lọc `Chưa sử dụng` (`usage=unused`) giúp quản trị viên dọn ảnh mồ côi nhanh.
   - **Hoàn thiện `/api/media/[...key]/route.ts`:** Thêm `HEAD`, xử lý `If-None-Match` trả `304 Not Modified`, thêm `Cross-Origin-Resource-Policy: cross-origin` và `Access-Control-Allow-Origin` an toàn theo `NEXT_PUBLIC_SITE_URL` (`Vary: Origin`).
4. **Cắt tải thừa băng thông trên UI Public & Admin:**
   - `ProjectCard.tsx`: Bỏ `loading={safeImageIndex === 0 ? "eager" : "lazy"}`; mặc định `loading="lazy"`, chỉ bật `priority` cho 2 thẻ đầu tiên trong `ProjectsExplorerInteractive.tsx`.
   - `HomeHeroSlide.tsx`: Chỉ mount ảnh cho slide hiện tại + slide trước đó (nếu đang crossfade) + preload đúng 1 slide kế tiếp thay vì render cùng lúc toàn bộ tất cả các slide vào DOM.
   - `SafeImage.tsx`: Xóa `IntersectionObserver` tự gọi `preloadHD()` khi cuộn tới cách 200px; chỉ tải bản gốc HD (`preset="original"`) khi người dùng hover ý định hoặc bấm mở Zoom.
   - `MediaAssetCard.tsx`, `MediaLibraryModal.tsx`, `MediaPickerInput.tsx`: Dùng `ResponsiveImage` preset `thumb` (`480w`) thay vì tải ảnh gốc nhiều MB vào lưới thumbnail Admin.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG** thay đổi Prisma schema (`web/prisma/schema.prisma`) hoặc tạo D1 migration mới.
- **KHÔNG** thêm thư viện npm mới vào `web/package.json` (chỉ được cập nhật script `"test"` trong `web/package.json` để nối file test mới; nén ảnh phía client dùng Web API gốc `createImageBitmap` + `HTMLCanvasElement`/`OffscreenCanvas`).
- **KHÔNG** gắn Cloudflare `env.IMAGES` binding vào `web/cloudflare.config.ts` hay `web/vite.config.ts` (dùng trực tiếp URL `/cdn-cgi/image` trên Custom Domain R2).
- **KHÔNG** sửa `web/src/lib/seo/social-image.tsx`, các mẫu PDF (`ArticleReportPdf`, `ComparisonReportPdf`, `QuoteSheetPdf`, `InvestmentReport`), logo tĩnh trong `header.tsx` / `footer.tsx` / `RouteStatusView.tsx`, hay inline `<img>` phrasing content trong `web/src/features/insights/components/markdown-inline.tsx`.
- **KHÔNG** xóa `uploadMediaAction` trong `web/src/features/media/actions.ts` (giữ nguyên để bảo toàn tương thích ngược).
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `params`/`searchParams` Next.js 16 luôn `await`.
- [ ] **D1 & Prisma 7:** Không sửa `schema.prisma`; mọi truy cập DB trong `media.service.ts` vẫn đi qua `getPrisma()`.
- [x] **Bảo mật & RBAC:** Route `/api/admin/media/upload` bắt buộc tự kiểm tra Same-Origin CSRF + `requireAdminPermission("media:write")` (`ADMIN`/`EDITOR` trong `web/src/lib/rbac.ts`), ghi `audit_logs` qua `uploadMediaFile()`, chặn tuyệt đối `image/svg+xml` ở cả UI (`MediaLibraryClient`, `MediaUploadDropzone`, `MediaPickerInput`) lẫn server (`media-validation.ts`).
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Giữ nguyên hình học ảnh thực địa sắc góc `0px` (`rounded-none`), không dán thêm tem góc lên `ProjectCard` / `ProjectHeroGallery`, không làm lệch chiều cao/tỷ lệ khung ảnh gây CLS hoặc tràn ngang ở `393px / 480px / 1440px` (Light & Dark).
- [x] **SEO & Editorial Gate:** Không làm gãy `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, hay `robots: { index: false }` ở `/admin/*` và `/projects/compare`. Ảnh SEO/OG/JSON-LD giữ nguyên URL gốc, không đi qua `/cdn-cgi/image`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file.
> **Trình tự 2 đợt bắt buộc:**
> - **Đợt 1 (chạy song song):** `Lane 1 (@media-upload-server)` + `Lane 2 (@image-core-and-compress)`.
> - **Đợt 2 (chỉ bắt đầu sau khi Đợt 1 xong hoàn toàn, chạy song song):** `Lane 3 (@admin-media-ui)` + `Lane 4 (@public-images-migrate)` + `Lane 5 (@media-tests-and-contracts)`.
> - **Bước cuối duy nhất:** `@verifier` (model KHÁC với workers) kiểm chéo diff và chạy trọn bộ lệnh kiểm chứng ở Mục 5.
> **Tối ưu Quota & chống xung đột artifact:** Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (ví dụ `pnpm exec eslint <owned-files>`); **tuyệt đối không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace**.

### ĐỢT 1 — Core Server Upload & Image Primitives

#### Lane 1 — `@media-upload-server` (Worker Helium #1)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/app/api/admin/media/upload/route.ts` *(tạo mới)*
  - `web/src/app/api/media/[...key]/route.ts`
  - `web/src/features/media/schemas.ts`
  - `web/src/server/media/media.service.ts`
  - `web/src/features/media/api.server.ts`
  - `web/src/features/media/actions.ts`
  - `web/.env.example`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 2, Lane 3, Lane 4, Lane 5 và mọi file ngoài `OWNS`.
  - `web/next.config.ts`, `web/src/features/projects/image.ts`, `web/src/server/media/r2-storage.ts`, `web/src/server/media/media-validation.ts`, `web/package.json`.
- **DONE MEANS:**
  - `web/src/app/api/admin/media/upload/route.ts` xuất `POST(request: Request)`:
    - Kiểm tra Same-Origin CSRF (`origin` nếu có phải khớp `x-forwarded-host` hoặc `host`; từ chối `403` nếu lệch).
    - Kiểm tra `multipart/form-data`, đọc `file` và `folder`, kiểm tra `file instanceof File && file.size > 0`, `<= MAX_MEDIA_FILE_SIZE_BYTES` (`413`), `!isSvgFile(file)` (`400`).
    - Gọi `uploadAdminMedia(file, folder)` (đã tích hợp `requireAdminPermission("media:write")`, magic bytes, R2 + D1 + audit log + mock fallback).
    - Gọi `revalidatePath("/admin/media")`, trả `NextResponse.json({ success: true, media }, { status: 201, headers: { "cache-control": "private, no-store" } })`; lỗi trả `{ success: false, code, error }` với status chính xác (`ApiError.status` hoặc `500`) và `cache-control: private, no-store`.
  - `web/src/app/api/media/[...key]/route.ts`:
    - Bổ sung `HEAD` tái sử dụng logic resolve object + headers (trả body `null`).
    - Xử lý `If-None-Match` khớp `object.httpEtag` (so sánh chuẩn có bỏ `W/` và dấu `"`) trả `304 Not Modified` kèm `etag`, `cache-control`, security/CORS headers.
    - Thêm `Cross-Origin-Resource-Policy: cross-origin` và `Access-Control-Allow-Origin` khi request `Origin` khớp `NEXT_PUBLIC_SITE_URL` (kèm `Vary: Origin`).
  - `web/src/features/media/schemas.ts`, `media.service.ts`, `api.server.ts`, `actions.ts`:
    - `mediaListQuerySchema` hỗ trợ thêm `includeUsage: z.boolean().optional()` và `usage: z.enum(["all", "unused"]).optional()`.
    - Trong `listMediaItems()`: khi `query.usage === "unused"`, lọc chính xác các tệp có `refs.length === 0` rồi phân trang đúng `total`/`totalPages`; khi `query.includeUsage === false` (và `usage !== "unused"`), **bỏ qua `loadMediaUsageTargets(prisma)` hoàn toàn** và gán `usageCount = 0`.
    - `getMockMediaList()` trong `api.server.ts` hỗ trợ đồng nhất `usage === "unused"`.
    - `listMediaAction()` trong `actions.ts` truyền `includeUsage: false` mặc định (vẫn giữ `uploadMediaAction` nguyên vẹn).
  - `web/.env.example`: Bổ sung `# NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED=false` kèm chú thích rõ điều kiện bật `true` trên Custom Domain R2 cùng Cloudflare Zone.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

#### Lane 2 — `@image-core-and-compress` (Worker Helium #2)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/lib/media/image-url.ts` *(tạo mới)*
  - `web/src/components/ui/responsive-image.tsx` *(tạo mới)*
  - `web/src/features/media/client-compress.ts` *(tạo mới)*
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, Lane 3, Lane 4, Lane 5 và mọi file ngoài `OWNS`.
- **DONE MEANS:**
  - `web/src/lib/media/image-url.ts` (pure TS, 0 import React/Node/fs) xuất các hằng số & hàm:
    - `type ResponsiveImagePreset = "thumb" | "card" | "hero" | "original"`
    - `IMAGE_PRESET_WIDTHS`: `{ thumb: [480], card: [480, 960], hero: [480, 960, 1600], original: [] } as const`
    - `IMAGE_PRESET_QUALITY`: `{ thumb: 72, card: 78, hero: 80, original: 100 } as const`
    - `isCloudflareTransformEnabled()` (đọc `process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED === "true"`).
    - `isTransformableMediaUrl(src: string, options?: { r2BaseUrl?: string })`: trả `true` CHỈ KHI `src` là `https://...`, khớp origin/hostname của `r2BaseUrl || process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL || process.env.R2_PUBLIC_BASE_URL`, hostname KHÔNG kết thúc bằng `.r2.dev`, pathname KHÔNG bắt đầu bằng `/cdn-cgi/image/`, KHÔNG kết thúc bằng `.svg` / `.pdf` / `.gif`.
    - `buildCloudflareImageUrl(src: string, opts: { width: number; quality: number })`: sinh `https://<origin>/cdn-cgi/image/width=<w>,quality=<q>,format=auto,fit=scale-down,onerror=redirect<pathname>` (giữ nguyên query nếu có ở cuối).
    - `buildResponsiveImageAttrs(src: string, options?: { preset?: ResponsiveImagePreset; sizes?: string; enabled?: boolean; r2BaseUrl?: string })`: trả `{ src, srcSet, sizes, fallbackSrc, transformed }`. Khi `preset === "original"`, hoặc `!enabled`, hoặc `!isTransformableMediaUrl(...)` → trả `src` gốc, `srcSet: undefined`, `fallbackSrc: src`, `transformed: false`.
  - `web/src/components/ui/responsive-image.tsx` (`"use client"`):
    - Export `ResponsiveImage` nhận props: `src`, `alt`, `preset?: ResponsiveImagePreset` (mặc định `"card"`), `fill?: boolean`, `width?: number`, `height?: number`, `sizes?: string`, `priority?: boolean`, `loading?: "eager" | "lazy"`, `className?: string`, `style?: CSSProperties`, `fallbackSrc?: string` (mặc định `"/images/project-fallback.svg"`), `draggable?: boolean`, `onLoad`, `onError`.
    - `fill` dùng class `absolute inset-0 h-full w-full` (tương thích 100% khung `relative aspect-[...]`).
    - `priority ? { loading: "eager", fetchPriority: "high" } : { loading: loading ?? "lazy" }`, luôn `decoding="async"`.
    - Fallback 2 nấc trong `onError`:
      - Nếu `attrs.transformed` và chưa hạ cấp → chuyển `stage` sang `"original"` (render `attrs.fallbackSrc` với `srcSet={undefined}`).
      - Nếu vẫn lỗi ở `"original"` và `fallbackSrc` khác URL hiện tại → chuyển `stage` sang `"fallback"` (render `fallbackSrc` với `srcSet={undefined}`).
      - Reset `stage` về `"primary"` khi `src` thay đổi.
    - Chỉ 1 thẻ `<img>` duy nhất kèm `// eslint-disable-next-line @next/next/no-img-element`.
  - `web/src/features/media/client-compress.ts` (client utility):
    - Export `compressMediaFileForUpload(file: File, folder?: string): Promise<ClientCompressResult>` trả `{ file, originalSize, compressedSize, skipped, savedBytes }`.
    - Bỏ qua PDF, GIF, SVG; với `floor-plans` giữ nguyên PNG `<= 1.5 * 1024 * 1024`, ngược lại resize max `2800px` WebP `q=0.92`; thư mục khác resize max `1920px` WebP `q=0.84`.
    - Không upscale ảnh nhỏ; nếu kết quả `>= file.size` hoặc lỗi Canvas/API không hỗ trợ → fallback an toàn trả nguyên `file` (`skipped: true`).
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

---

### ĐỢT 2 — Admin UI, Public UI Migration & Verification Tests *(Chạy song song sau khi Đợt 1 hoàn tất)*

#### Lane 3 — `@admin-media-ui` (Worker Helium #3)
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/app/(admin)/admin/media/page.tsx`
  - `web/src/app/(admin)/admin/media/_components/MediaUploadDropzone.tsx`
  - `web/src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx`
  - `web/src/app/(admin)/admin/media/_components/MediaAssetCard.tsx`
  - `web/src/features/media/components/MediaPickerInput.tsx`
  - `web/src/features/media/components/MediaLibraryModal.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, Lane 2, Lane 4, Lane 5 và mọi file ngoài `OWNS`.
- **DONE MEANS:**
  - `web/src/app/(admin)/admin/media/page.tsx`: Đọc `usage` từ `searchParams`, truyền `usage: activeUsage` vào `getAdminMedia()`, thêm nút lọc nhanh `Tất cả` / `Chưa sử dụng` (giữ `folder`, `search`, reset về `page=1`) và giữ `usage` trong `PaginationBar`.
  - `MediaUploadDropzone.tsx` & `MediaLibraryClient.tsx`:
    - Hỗ trợ chọn/kéo thả nhiều tệp (`multiple`), hiển thị trạng thái tiến trình (`Đang tối ưu & tải lên X/Y tệp...`).
    - Trước khi gửi từng tệp: kiểm tra `isSvgFile` và `MAX_MEDIA_FILE_SIZE_BYTES`, nén qua `compressMediaFileForUpload(file, selectedFolder)`, gửi qua `fetch("/api/admin/media/upload", { method: "POST", body: formData })` với tối đa 2 yêu cầu song song.
    - Hiển thị toast kết quả rõ ràng (số tệp thành công/lỗi + dung lượng đã tiết kiệm nếu có).
    - **Bắt buộc giữ contract test (`test-admin-contracts.mjs` L51):** Không chứa chuỗi `"image/svg+xml"` trong `MediaLibraryClient.tsx` và `MediaUploadDropzone.tsx`.
  - `MediaAssetCard.tsx` & `MediaLibraryModal.tsx`: Thay thẻ `<img>` ảnh gốc bằng `<ResponsiveImage preset="thumb" ... />` (xóa chú thích `eslint-disable` thừa).
  - `MediaPickerInput.tsx`:
    - Chuyển `handleDirectUpload` sang `compressMediaFileForUpload(file, folder)` + `fetch("/api/admin/media/upload", { method: "POST", body: formData })`.
    - Thay thẻ `<img>` preview bằng `<ResponsiveImage preset="thumb" sizes="36px" ... />`.
    - **Bắt buộc giữ 2 contract test (`test-admin-contracts.mjs` L52 & L270):** Giữ `isPreviewableImageUrl(value)` và không chứa chuỗi `"image/svg+xml"`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

#### Lane 4 — `@public-images-migrate` (Worker Helium #4)
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/components/ui/safe-image.tsx`
  - `web/src/features/home/components/HomeHeroSlide.tsx`
  - `web/src/features/projects/components/ProjectCard.tsx`
  - `web/src/features/projects/components/ProjectsExplorerInteractive.tsx`
  - `web/src/features/projects/components/ProjectHeroGallery.tsx`
  - `web/src/features/projects/blocks/GalleryBlock.tsx`
  - `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx`
  - `web/src/features/projects/blocks/FacilitiesBlock.tsx`
  - `web/src/features/projects/blocks/SalesPolicyBlock.tsx`
  - `web/src/features/projects/blocks/TimelineBlock.tsx`
  - `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx`
  - `web/src/features/projects/components/map/MapPreviewCards.tsx`
  - `web/src/features/projects/components/compare/ComparisonTableGroups.tsx`
  - `web/src/features/insights/components/InsightsExplorer.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, Lane 2, Lane 3, Lane 5 và mọi file ngoài `OWNS`.
  - Không sửa `header.tsx`, `footer.tsx`, `RouteStatusView.tsx`, `markdown-inline.tsx`, `social-image.tsx`, hay bất kỳ file PDF nào.
- **DONE MEANS:**
  - Toàn bộ 13 bề mặt dùng `next/image` trên đều chuyển sang `<ResponsiveImage />` đúng preset quota:
    - `safe-image.tsx`: Khung xem thường dùng `preset="hero"` kèm `sizes="(min-width: 1024px) 960px, 100vw"`; **xóa `IntersectionObserver` preload HD tự động**; trong modal Zoom chỉ tải `hdSrc || src` với `preset="original"` + `loading="eager"` khi người dùng mở modal (hoặc hover trigger).
    - `HomeHeroSlide.tsx`: Dùng `preset="hero"`, `fill`, `priority={index === 0}`; chỉ render thẻ `<ResponsiveImage>` cho slide hiện tại, slide vừa rời (hoặc slide trước đó) và preload tối đa 1 slide kế tiếp `(currentIndex + 1) % slideCount` (không mount ảnh của toàn bộ mảng slide cùng lúc).
    - `ProjectCard.tsx` + `ProjectsExplorerInteractive.tsx`: Thêm prop `priority?: boolean` (mặc định `false`); `ProjectCard` dùng `preset="card"`, `fill`, `priority={priority && safeImageIndex === 0}`, `loading={priority && safeImageIndex === 0 ? "eager" : "lazy"}`; `ProjectsExplorerInteractive` chỉ truyền `priority={index < 2}`.
    - `ProjectHeroGallery.tsx`: Ảnh chính `preset="hero"` (`priority={index === 0}`), dải thumbnail `preset="thumb"` (`sizes="72px"`).
    - `GalleryBlock.tsx`: `preset="hero"` (giữ nguyên hành vi `masonry` vs `grid` và `<Zoom>`).
    - `FloorPlanViews.tsx`: Khung chính `preset="hero"`, dải thumbnail `preset="thumb"` (`sizes="112px"`), Lightbox `preset="original"`.
    - `FacilitiesBlock.tsx`: Lưới tiện ích `preset="card"`, Lightbox `preset="hero"`.
    - `SalesPolicyBlock.tsx`: `preset="hero"`.
    - `TimelineBlock.tsx`: Ảnh mốc `preset="card"`, Lightbox `preset="hero"`.
    - `FeaturedUnitsSection.tsx`: `preset="card"`.
    - `MapPreviewCards.tsx`: `preset="thumb"` (`sizes="80px"` và `sizes="96px"`).
    - `ComparisonTableGroups.tsx`: `preset="thumb"` (`sizes="44px"`).
    - `InsightsExplorer.tsx`: Bài nổi bật `preset="hero"` (`priority`), danh sách bài `preset="card"`.
  - Không còn `import Image from "next/image"` trong bất kỳ file nào thuộc danh sách `OWNS` trên; giữ nguyên 100% lớp khung/tỷ lệ/bo góc Editorial v4 (`0px` cho ảnh).
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

#### Lane 5 — `@media-tests-and-contracts` (Worker Helium #5)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/scripts/test-media-pipeline.ts` *(tạo mới)*
  - `web/package.json` *(CHỈ nối `&& tsx --test scripts/test-media-pipeline.ts` vào cuối script `"test"` — cấm thay đổi dependencies hay bất kỳ script nào khác)*
- **MUST NOT TOUCH:**
  - Toàn bộ file trong `web/src/`, `web/pnpm-lock.yaml`, và các file test cũ (`test-admin-contracts.mjs`, `test-domain-services.ts`, `test-sales-policy-engine.ts`, `test-quotes.ts`, `test-layout-contracts.mjs`, `test-export-contracts.mjs`).
- **DONE MEANS:**
  - `web/scripts/test-media-pipeline.ts` kiểm chứng đầy đủ ít nhất 7 test case thực chất (không stub giả):
    1. `IMAGE_PRESET_WIDTHS` & `buildResponsiveImageAttrs`: xác minh đúng tối đa `1` mốc (`480w`) cho `thumb`, `2` mốc (`480w, 960w`) cho `card`, `3` mốc (`480w, 960w, 1600w`) cho `hero`, và `0` mốc (`srcSet === undefined`) cho `original`.
    2. URL transform chuẩn: luôn chứa `/cdn-cgi/image/`, `format=auto`, `fit=scale-down`, `onerror=redirect`, đúng `quality` theo preset.
    3. Kill-switch quota (`enabled: false`): trả thẳng URL gốc R2, `srcSet === undefined`, `transformed === false`.
    4. Guard chống tốn/vỡ quota: trả `transformed === false` cho SVG, PDF, GIF, `/images/...`, `/api/media/...`, `https://pub-xxx.r2.dev/...`, `data:`, `blob:`, và domain lạ không khớp `r2BaseUrl`.
    5. Hợp đồng upload & serving server:
       - `web/src/app/api/admin/media/upload/route.ts` có kiểm tra Same-Origin CSRF, `uploadAdminMedia`, chặn SVG, giới hạn `MAX_MEDIA_FILE_SIZE_BYTES`, `private, no-store`.
       - `web/src/app/api/media/[...key]/route.ts` có `HEAD`, xử lý `If-None-Match` → `304`, `Cross-Origin-Resource-Policy`, `Access-Control-Allow-Origin`.
       - `web/src/server/media/media.service.ts` hỗ trợ `includeUsage` (bỏ qua `loadMediaUsageTargets`) và `usage === "unused"`.
    6. Hợp đồng UI Public & Admin:
       - `ResponsiveImage` có fallback 2 nấc (`onError`), `SafeImage` không còn `IntersectionObserver` preload HD và dùng `preset="original"` cho ảnh Zoom.
       - `ProjectCard` không còn ép `loading={safeImageIndex === 0 ? "eager" : "lazy"}`.
       - Toàn bộ 13 bề mặt Public và 3 bề mặt Admin Media (`MediaAssetCard`, `MediaLibraryModal`, `MediaPickerInput`) sử dụng `ResponsiveImage` và không còn `next/image` hay `<img>` ảnh gốc.
    7. Regression check SEO/Export: `social-image.tsx` và 4 mẫu PDF không chứa `/cdn-cgi/image`.
  - `web/package.json` nối `tsx --test scripts/test-media-pipeline.ts` vào script `"test"`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

---

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với worker: Neon hoặc Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy trọn bộ lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-23-media-upload-and-responsive-images/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Đối chiếu 100% file trong `git status --short` với danh sách `OWNS` / `MUST NOT TOUCH` (chú ý 4 file nền tảng đã sửa sẵn trước SPEC nếu chưa commit: `next.config.ts`, `image.ts`, `r2-storage.ts`, `.env.example`/`media.service.ts`).
  - Xác nhận `web/package.json` chỉ thay đổi duy nhất dòng `"test"`, `web/pnpm-lock.yaml` không đổi.
  - Chạy duy nhất 1 lần toàn bộ chuỗi kiểm chứng tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.
  - Nếu có bất kỳ sai lệch nào → gửi `reject` trực tiếp cho đúng lane sở hữu; chỉ ký `PASS` sau khi mọi gate xanh hoàn toàn và đã ghi `report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn` (không dùng `rg`).
- [x] **UI Public đổi (`pnpm layout:check`):** Đạt toàn bộ tổ hợp viewport/theme (`393px / 480px / 1440px` × Light & Dark), 0 overflow ngang, 0 lỗi runtime/hydration/ảnh vỡ.
- [x] **Test mới cho tính năng này (`web/scripts/test-media-pipeline.ts`):** Đã nối vào `pnpm test` và pass 100% cả 7 nhóm test case (quota 1/2/3 mốc, `onerror=redirect`, kill-switch, guard domain/SVG/PDF/GIF, bảo mật route upload CSRF+RBAC, `/api/media` `304`/`HEAD`/CORS, hợp đồng Public & Admin UI).
- [x] **Xác minh sạch `eslint`:** `pnpm lint` trả 0 errors, 0 warnings (chỉ chấp nhận duy nhất 1 `eslint-disable-next-line @next/next/no-img-element` nằm trong `web/src/components/ui/responsive-image.tsx`).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa hay sửa yếu bất kỳ test case cũ nào trong `test-admin-contracts.mjs`, `test-domain-services.ts`, `test-sales-policy-engine.ts`, `test-quotes.ts`, `test-layout-contracts.mjs`, `test-export-contracts.mjs`.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại bất kỳ file nào khỏi `pnpm test`.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không stub `buildResponsiveImageAttrs`, `isTransformableMediaUrl`, hay `compressMediaFileForUpload` trả kết quả cứng.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `as any`, hoặc `eslint-disable` vô căn cứ. **Ngoại lệ duy nhất được SPEC phê duyệt:** Đúng 1 dòng `// eslint-disable-next-line @next/next/no-img-element` đặt trực tiếp trên thẻ `<img>` lõi bên trong `web/src/components/ui/responsive-image.tsx` (có chú thích giải thích rõ vì `vinext` bỏ qua `srcSet` cho ảnh remote `fill`).
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi trong tác vụ này phải nằm trong danh sách `OWNS` (hoặc `specs/2026-12-23-media-upload-and-responsive-images/report.md`), không chỉnh sửa `web/prisma/schema.prisma`, không thêm dependency mới vào `web/package.json`.
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng và log lệnh trong `report.md` đều đối chiếu được từ file thật và lần chạy thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-23-media-upload-and-responsive-images/spec.md theo quy trình của skill run-spec.
Thực thi theo đúng 2 đợt (Đợt 1: Lane 1 @media-upload-server + Lane 2 @image-core-and-compress chạy song song; sau khi hoàn tất Đợt 1 mới chạy song song Đợt 2: Lane 3 @admin-media-ui + Lane 4 @public-images-migrate + Lane 5 @media-tests-and-contracts) với workers Helium và giữ báo cáo [done] ngắn gọn kèm repo-relative paths + 1-based line numbers.
Tuyệt đối tuân thủ OWNS / MUST NOT TOUCH (không sửa schema.prisma, không thêm npm dependency mới, không để chuỗi "image/svg+xml" xuất hiện trong MediaLibraryClient/MediaPickerInput, giữ nguyên isPreviewableImageUrl trong MediaPickerInput, không chạm social-image.tsx hay các mẫu PDF).
Pin @verifier chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, kiểm tra chống xóa/làm yếu assertion theo Mục 6, chạy duy nhất 1 lần toàn bộ chuỗi kiểm chứng trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check), và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-23-media-upload-and-responsive-images/report.md.
```
