# SPEC: Chuẩn hóa Tỷ lệ Khung ảnh (`16:10`), Tách Chế độ `cover`/`contain` cho Overview & SalesPolicy, Nâng cấp `SafeImage` và Gợi ý Tỷ lệ trong Admin

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-24`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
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
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Helper & Schema → Public Components → Admin Editors → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Cả tầng Public (`SafeImage`, `ProjectOverviewBlock`, `SalesPolicyBlock`) và tầng Admin (`ProjectOverviewFields`, `SalesPolicyFields`, `MediaPickerInput`) đều phụ thuộc tuần tự vào 2 file lõi (`web/src/lib/media/aspect-ratio.ts` và `web/src/features/projects/schemas.ts`), quy mô gọn 13 file. Dùng **Orchestrator (Neon + Helium)** đảm bảo nhất quán type, không xung đột import chéo và tiết kiệm quota.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)
- **Vấn đề thực tế đã xác minh trên giao diện & mã nguồn:**
  1. Ảnh phối cảnh/tài liệu BĐS chủ đầu tư phổ biến ở tỷ lệ ngang `16:9` (`1.78`, ví dụ `2400×1350`) hoặc `3:2` (`1.50`), nhưng trên web đang dùng rời rạc nhiều tỷ lệ khung:
     - `ProjectHeroGallery.tsx:83` dùng `sm:aspect-[4/3]` (`1.33`) + `object-cover` → cắt mất ~25% chiều rộng ảnh `16:9`.
     - `ProjectCard.tsx:174` dùng `aspect-[16/9]` trên mobile nhưng chuyển sang `sm:aspect-[4/3]` trên desktop → cắt mạnh 2 mép ảnh.
     - `SalesPolicyBlock.tsx:45` khóa cứng khung dọc `aspect-[4/5]` (`0.80`) + `object-cover` → cắt hơn 55% chiều rộng ảnh ngang và không cho zoom xem bảng chính sách.
  2. `SafeImage` (`web/src/components/ui/safe-image.tsx:96-107`) đang gắn cứng `width={1200} height={800}` kèm `h-auto w-full object-cover`, chưa hỗ trợ khung `aspect-*` + `fill` hay chế độ `fit="contain"` cho ảnh sơ đồ quy hoạch / bảng thông số / slide có chữ (dẫn tới bị cắt chữ ở `ProjectOverviewBlock`).
  3. Trong Admin: `ProjectOverviewFields.tsx` chưa cho chọn chế độ hiển thị ảnh (`cover` cho ảnh phối cảnh vs `contain` cho sơ đồ/slide có chữ); `SalesPolicyFields.tsx` thậm chí chưa hiển thị ô chọn `data.image` dù schema và `SalesPolicyBlock` đã hỗ trợ; `MediaPickerInput.tsx` chưa hiển thị gợi ý tỷ lệ hoặc cảnh báo khi ảnh tải lên/chọn lệch tỷ lệ quá nhiều so với khung.
- **Mục tiêu đạt được:**
  1. Thống nhất chuẩn khung ngang **`aspect-[16/10]`** (`1.60` — dung hòa tối ưu giữa `16:9` và `3:2`) xuyên suốt mobile và desktop cho `ProjectHeroGallery`, `ProjectCard`, `ProjectOverviewBlock`, `SalesPolicyBlock` (đồng bộ với `FacilitiesBlock` đã dùng `aspect-[16/10]`).
  2. Nâng cấp `SafeImage` hỗ trợ chế độ `fit?: "cover" | "contain"` và khung `aspectClassName` dùng `<ResponsiveImage fill ...>` sạch (không xung đột `h-auto`), giữ nguyên 100% tương thích ngược cho bài viết MDX / `ImageGallery` khi không truyền `aspectClassName`.
  3. Thêm trường tùy chọn tương thích ngược `imageFit?: "cover" | "contain"` vào `projectOverviewBlockDataSchema` và `salesPolicyBlockDataSchema`; mặc định `"cover"` để không làm đổi giao diện dữ liệu cũ, và hỗ trợ chuyển sang `"contain"` (hiển thị trọn ảnh trên nền trung tính `bg-tlc-elevated` / `dark:bg-tlc-canvas`, không cắt chữ, có zoom lightbox).
  4. Tạo helper thuần `web/src/lib/media/aspect-ratio.ts` đánh giá độ lệch tỷ lệ ảnh (`evaluateImageAspectMatch`) và tích hợp vào `MediaPickerInput.tsx` + 3 điểm chỉnh sửa Admin (`ProjectIdentityCard`, `ProjectOverviewFields`, `SalesPolicyFields`) để gợi ý tỷ lệ theo ngữ cảnh và cảnh báo nhẹ (không chặn lưu) nếu ảnh lệch tỷ lệ > 20% ở chế độ `cover`.
  5. Thêm bộ test tự động `web/scripts/test-image-presentation.ts` vào `pnpm test` và chạy cổng bất biến bố cục `pnpm layout:check`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **Không sửa `web/prisma/schema.prisma` hay tạo SQL migration** (`imageFit` nằm trong JSON `project_pages.blocks`, tương thích ngược hoàn toàn).
- **Không sửa `web/src/components/ui/responsive-image.tsx`, `web/src/lib/media/image-url.ts`, `web/src/features/media/client-compress.ts`, hay pipeline upload R2.**
- **Không sửa `GalleryBlock.tsx`** (đã có `aspectRatio` riêng: `square`/`video`/`portrait`), **`FloorPlanViews.tsx` / `BlueprintStageFrame.tsx`** (đã dùng `object-contain`), **`TimelineBlock.tsx`** (đã dùng `object-contain`), **`HomeHeroSlide.tsx`** (full-bleed hero banner), và **`FacilitiesBlock.tsx`** (đã dùng `aspect-[16/10]`).
- **Không thêm thư viện crop ảnh bên thứ 3** vào `web/package.json` / `web/pnpm-lock.yaml`.
- **Không đụng các file test hiện có** trong `web/scripts/` (chỉ tạo file test mới `web/scripts/test-image-presentation.ts` và nối vào `"test"` của `web/package.json`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/**`; `web/src/lib/media/aspect-ratio.ts` phải là module thuần dùng được cho cả Client Component lẫn Node/tsx test.
- [ ] **D1 & Prisma 7:** Không thay đổi DB schema.
- [x] **Bảo mật & RBAC:** Giữ nguyên cơ chế chặn `image/svg+xml` trong `MediaPickerInput.tsx` và các kiểm tra URL an toàn `getProjectImageSource` / `resolveSafeDocumentHref`.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):**
  - Ảnh thực địa/phối cảnh giữ góc vuông **`0px` (`rounded-none`)**, sạch, **không dán tem chồng góc ảnh** trên `ProjectCard` hay `ProjectHeroGallery`.
  - Dùng đúng token ngữ nghĩa `--tlc-*` (`bg-tlc-media`, `bg-tlc-elevated`, `bg-tlc-surface`, `border-tlc-border`, `dark:bg-tlc-canvas`), không hardcode màu nền tối cho PDF hay màu chữ trắng cứng trên Jade Pine.
  - Giữ `Copy Minimalism` trên Public UI (không thêm nhãn thừa hay hướng dẫn dài dòng ở giao diện khách).
  - Bắt buộc qua cổng Playwright headless `pnpm layout:check` trên đủ 6 tổ hợp (`393px / 480px / 1440px` × Light & Dark).
- [x] **SEO & Editorial Gate:** Không ảnh hưởng `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, hay `pnpm seo:release-check` và `test-media-pipeline.ts`.

---

## 4. Quyền sở hữu file & Kế hoạch tuần tự 4 pha (Ownership Contract)

### Single Execution Track — `Orchestrator (Neon + Helium)`
- **OWNS (chỉ được sửa/tạo đúng 13 file sau):**
  - *Pha A — Shared Aspect Helper & Schemas (2 file):*
    1. `web/src/lib/media/aspect-ratio.ts` *(tạo mới)*
    2. `web/src/features/projects/schemas.ts`
  - *Pha B — Public Image Components & Project Blocks (5 file):*
    3. `web/src/components/ui/safe-image.tsx`
    4. `web/src/features/projects/components/ProjectHeroGallery.tsx`
    5. `web/src/features/projects/components/ProjectCard.tsx`
    6. `web/src/features/projects/blocks/ProjectOverviewBlock.tsx`
    7. `web/src/features/projects/blocks/SalesPolicyBlock.tsx`
  - *Pha C — Admin Media Guidance & Block Editors (4 file):*
    8. `web/src/features/media/components/MediaPickerInput.tsx`
    9. `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectIdentityCard.tsx`
    10. `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/ProjectOverviewFields.tsx`
    11. `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/SalesPolicyFields.tsx`
  - *Pha D — Automated Tests & Script Wiring (2 file):*
    12. `web/scripts/test-image-presentation.ts` *(tạo mới)*
    13. `web/package.json` *(chỉ nối `&& tsx --test scripts/test-image-presentation.ts` vào cuối `"test"`)*
- **MUST NOT TOUCH:**
  - `web/src/components/ui/responsive-image.tsx`, `web/src/lib/media/image-url.ts`, `web/src/features/media/client-compress.ts`, `web/src/features/media/components/MediaLibraryModal.tsx`
  - `web/prisma/**`, `web/pnpm-lock.yaml`, `web/.env.local`
  - Toàn bộ file test hiện có trong `web/scripts/` (`test-media-pipeline.ts`, `test-admin-contracts.mjs`, `test-layout-contracts.mjs`, `verify-layout-invariants.mjs`, v.v.)

#### Đặc tả kỹ thuật chi tiết theo từng pha:

##### Pha A — Shared Aspect Helper & Schemas
1. **`web/src/lib/media/aspect-ratio.ts` (tạo mới — thuần TS, 0 phụ thuộc Node/browser):**
   - Export `type MediaAspectPresetKey = "landscape-16-10" | "landscape-16-9" | "contain-any"`.
   - Export `MEDIA_ASPECT_PRESETS`:
     - `"landscape-16-10"`: `{ label: "16:10 (hoặc 16:9 / 3:2)", targetRatio: 1.6, minSafeRatio: 1.32, maxSafeRatio: 1.92, guidance: "Khuyên dùng ảnh ngang sạch không chữ, tỷ lệ 16:10 hoặc 16:9 (tối thiểu 1600×1000)." }`
     - `"landscape-16-9"`: `{ label: "16:9", targetRatio: 16 / 9, minSafeRatio: 1.45, maxSafeRatio: 2.1, guidance: "Khuyên dùng ảnh ngang tỷ lệ 16:9 (tối thiểu 1600×900)." }`
     - `"contain-any"`: `{ label: "Nguyên tỷ lệ (không cắt mép)", targetRatio: null, minSafeRatio: null, maxSafeRatio: null, guidance: "Hiển thị trọn ảnh không cắt chữ — phù hợp sơ đồ quy hoạch, slide thông số hoặc bảng chính sách." }`
   - Export `evaluateImageAspectMatch(width: number, height: number, preset: MediaAspectPresetKey)`:
     - Nếu `width <= 0 || height <= 0 || !Number.isFinite(width) || !Number.isFinite(height)` → trả `{ status: "unknown", naturalRatio: null, estimatedCropPercent: 0, message: null }`.
     - Tính `naturalRatio = width / height`.
     - Nếu `preset === "contain-any"` (hoặc `targetRatio === null`) → trả `{ status: "ok", naturalRatio, estimatedCropPercent: 0, message: null }`.
     - Tính phần trăm diện tích/chiều bị cắt khi `object-cover`:
       `estimatedCropPercent = Math.round((1 - Math.min(naturalRatio / targetRatio, targetRatio / naturalRatio)) * 100)`.
     - Nếu `naturalRatio < minSafeRatio || naturalRatio > maxSafeRatio` (hoặc `estimatedCropPercent > 20`):
       - Trả `status: "mismatch"` kèm `message` tiếng Việt ngắn gọn, rõ hướng xử lý (ví dụ: `"Ảnh ${width}×${height} (${naturalRatio.toFixed(2)}:1) lệch tỷ lệ khung ${presetConfig.label} — có thể bị cắt ~${estimatedCropPercent}% mép ảnh. Nên dùng ảnh ngang sạch hoặc chuyển sang chế độ Hiển thị nguyên ảnh."`).
     - Ngược lại trả `{ status: "ok", naturalRatio, estimatedCropPercent, message: null }`.

2. **`web/src/features/projects/schemas.ts`:**
   - Export `export const projectImageFitSchema = z.enum(["cover", "contain"]);` và `export type ProjectImageFit = z.output<typeof projectImageFitSchema>;`.
   - Trong `projectOverviewBlockDataSchema` (dòng 358): thêm `imageFit: projectImageFitSchema.optional(),`.
   - Trong `salesPolicyBlockDataSchema` (dòng 236): thêm `imageFit: projectImageFitSchema.optional(),`.
   - **Tương thích ngược bắt buộc:** trường `imageFit` là `.optional()` (không bắt buộc có trong dữ liệu cũ đang lưu ở D1 hoặc mock).

##### Pha B — Public Image Components & Project Blocks
3. **`web/src/components/ui/safe-image.tsx`:**
   - Mở rộng `SafeImageProps` (giữ nguyên toàn bộ props cũ):
     - `fit?: "cover" | "contain"` *(mặc định `"cover"`)*
     - `aspectClassName?: string` *(tùy chọn, ví dụ `"aspect-[16/10]"`)*
     - `frameClassName?: string` *(tùy chọn, ví dụ `"rounded-none bg-tlc-elevated"`)*
     - `sizes?: string` *(mặc định `"(min-width: 1024px) 960px, 100vw"`)*
   - Khi `aspectClassName` được truyền vào:
     - Trigger `<div role="button" ...>` dùng `cn("relative cursor-zoom-in overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine", aspectClassName, fit === "contain" ? "bg-tlc-elevated dark:bg-tlc-canvas" : "bg-tlc-media", frameClassName)`.
     - Bên trong render `<ResponsiveImage src={src} alt={alt} preset="hero" fill sizes={sizes} className={cn("transition-transform duration-700", fit === "contain" ? "object-contain p-2 sm:p-3 group-hover:scale-[1.01]" : "object-cover group-hover:scale-105", imageClassName)} />`.
   - Khi `aspectClassName` **không** được truyền (MDX articles / `ImageGallery` / `custom-tag-renderer` / `markdown-blocks`):
     - Giữ nguyên hành vi hiện có (`width={1200}`, `height={800}`, `h-auto w-full`), chỉ tôn trọng `fit === "contain" ? "object-contain" : "object-cover"`.
   - **Ràng buộc chống vỡ `test-media-pipeline.ts`:** Tuyệt đối KHÔNG thêm `IntersectionObserver` và KHÔNG gọi `preloadHD` bên trong `useEffect`.

4. **`web/src/features/projects/components/ProjectHeroGallery.tsx`:**
   - Dòng 83: đổi `className="relative aspect-[16/10] w-full shrink-0 snap-center bg-tlc-media sm:aspect-[4/3]"` → `className="relative aspect-[16/10] w-full shrink-0 snap-center bg-tlc-media"`.
   - Giữ nguyên `rounded-none`, `object-cover select-none`, điều hướng bàn phím/mũi tên và caption sạch.

5. **`web/src/features/projects/components/ProjectCard.tsx`:**
   - Dòng 174: đổi `className="relative min-w-0 aspect-[16/9] overflow-hidden rounded-none bg-tlc-media sm:aspect-[4/3]"` → `className="relative min-w-0 aspect-[16/10] overflow-hidden rounded-none bg-tlc-media"`.
   - Giữ nguyên ảnh sắc góc `0px` không dán tem chồng góc, subgrid 6 hàng trên desktop (`md:row-span-6 md:grid-rows-subgrid`) và swipe/carousel.

6. **`web/src/features/projects/blocks/ProjectOverviewBlock.tsx`:**
   - Đọc `imageFit = 'cover'` từ `data`.
   - Thay lời gọi `<SafeImage>` ở dòng 147–152:
     ```tsx
     <SafeImage
       src={getProjectImageSource(image)}
       alt={imageCaption || heading}
       fit={imageFit}
       aspectClassName="aspect-[16/10]"
       sizes="(min-width: 1024px) 580px, 100vw"
       className="my-0 rounded-none"
       frameClassName="rounded-none"
       imageClassName="rounded-none"
     />
     ```
   - Khi `imageFit === "contain"`, toàn bộ sơ đồ quy hoạch / ảnh thông số hiển thị nguyên vẹn không cắt chữ và vẫn click mở zoom lightbox toàn màn hình.

7. **`web/src/features/projects/blocks/SalesPolicyBlock.tsx`:**
   - Đọc `imageFit = 'cover'` từ `data`.
   - Bỏ `<div className="relative aspect-[4/5] ...">` và thay bằng `<SafeImage>` (import từ `@/components/ui/safe-image`; bỏ import `ResponsiveImage` nếu không còn dùng trong file):
     ```tsx
     <SafeImage
       src={getProjectImageSource(image)}
       alt={heading}
       fit={imageFit}
       aspectClassName="aspect-[16/10]"
       sizes="(min-width: 1024px) 50vw, 100vw"
       className="my-0 rounded-none"
       frameClassName="rounded-none border border-tlc-border"
       imageClassName="rounded-none"
     />
     ```
   - Giúp ảnh CSBH dùng đúng tỷ lệ ngang `16:10`, hỗ trợ chuyển sang `contain` nếu tải bảng chính sách có chữ và hỗ trợ click phóng to rõ nét.

##### Pha C — Admin Media Guidance & Block Editors
8. **`web/src/features/media/components/MediaPickerInput.tsx`:**
   - Thêm 2 prop tùy chọn:
     - `recommendedAspect?: MediaAspectPresetKey`
     - `hint?: string`
   - Theo dõi kích thước tự nhiên `detectedDimensions: { forUrl: string; width: number; height: number } | null` cho URL đang chọn:
     - Cập nhật khi upload xong (`uploaded.width`, `uploaded.height`) và khi preview `<ResponsiveImage onLoad={(event) => ...}>` đọc `event.currentTarget.naturalWidth` / `naturalHeight` (chỉ áp dụng khi `accept !== "pdf"` và `!isPdfMediaUrl(value)`).
   - Khi `recommendedAspect` được truyền vào:
     - Hiển thị 1 dòng gợi ý gọn dưới input (`hint ?? MEDIA_ASPECT_PRESETS[recommendedAspect].guidance`).
     - Nếu `detectedDimensions` khớp `value` và `evaluateImageAspectMatch(width, height, recommendedAspect)` trả `status === "mismatch"`: hiển thị thanh cảnh báo màu hổ phách dịu (`amber`) không chặn lưu kèm thông điệp lệch tỷ lệ.
     - Nếu `status === "ok"` và có kích thước hợp lệ: hiển thị kích thước thực tế nhỏ gọn (`${width}×${height}px · ${(width / height).toFixed(2)}:1`).
   - Giữ nguyên toàn bộ kiểm tra chặn SVG (`isSvgFile`), giới hạn dung lượng 15MB và nén ảnh upload hiện có.

9. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectIdentityCard.tsx`:**
   - Truyền `recommendedAspect="landscape-16-10"` vào `<MediaPickerInput>` của `Ảnh đại diện dự án (Thumbnail)` (dòng 146).

10. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/ProjectOverviewFields.tsx`:**
    - Thêm trường `<select>` **Chế độ hiển thị ảnh** (`data.imageFit ?? "cover"`):
      - `cover`: `"Lấp đầy khung 16:10 — Ảnh phối cảnh / thực địa sạch"`
      - `contain`: `"Hiển thị nguyên ảnh — Sơ đồ quy hoạch / slide có chữ (không cắt mép)"`
    - Truyền `recommendedAspect={data.imageFit === "contain" ? "contain-any" : "landscape-16-10"}` vào `<MediaPickerInput>` ở dòng 78.

11. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/SalesPolicyFields.tsx`:**
    - Bổ sung nhóm trường cho `data.image` (dùng `<MediaPickerInput folder="projects" recommendedAspect={data.imageFit === "contain" ? "contain-any" : "landscape-16-10"} ... />` với `setOptionalProp(data, "image", url || undefined)`) và `<select>` **Chế độ hiển thị ảnh** (`data.imageFit ?? "cover"` tương tự `ProjectOverviewFields.tsx`).

##### Pha D — Automated Tests & Script Wiring
12. **`web/scripts/test-image-presentation.ts` (tạo mới, chạy bằng `tsx --test`):**
    - **Test 1 (`aspect-ratio.ts` math):** `evaluateImageAspectMatch` trả `"ok"` cho `2400×1350` (`16:9`), `1600×1000` (`16:10`), `1500×1000` (`3:2`) trên `"landscape-16-10"`; trả `"mismatch"` cho ảnh vuông `1000×1000` (`1:1`), ảnh dọc `900×1200` (`3:4`) và ảnh siêu rộng `2560×800` trên `"landscape-16-10"`; trả `"ok"` cho mọi kích thước hợp lệ trên `"contain-any"`; trả `"unknown"` khi kích thước `<= 0` hoặc `NaN`.
    - **Test 2 (Schema backward compatibility):** `projectOverviewBlockDataSchema` và `salesPolicyBlockDataSchema` parse thành công cả khi **không có** `imageFit`, khi `imageFit: "cover"`, khi `imageFit: "contain"`, và từ chối giá trị không hợp lệ (ví dụ `"stretch"`).
    - **Test 3 (Public 16:10 consistency guard):** Đọc nguồn `ProjectHeroGallery.tsx`, `ProjectCard.tsx`, `ProjectOverviewBlock.tsx`, `SalesPolicyBlock.tsx` — khẳng định:
      - Không còn `sm:aspect-[4/3]` ở `ProjectHeroGallery.tsx` và `ProjectCard.tsx`.
      - Không còn `aspect-[4/5]` ở `SalesPolicyBlock.tsx`.
      - Cả 4 component đều dùng `aspect-[16/10]`.
      - `ProjectOverviewBlock.tsx` và `SalesPolicyBlock.tsx` đều truyền `fit={imageFit}` (hoặc `imageFit`) vào `SafeImage`.
    - **Test 4 (`SafeImage` dual-mode & safety guard):** Đọc `web/src/components/ui/safe-image.tsx` — khẳng định hỗ trợ `aspectClassName`, `fit`, `object-contain`, `fill` khi có `aspectClassName`, đồng thời giữ không có `IntersectionObserver`.
    - **Test 5 (Admin guidance & editor wiring guard):** Đọc `MediaPickerInput.tsx`, `ProjectIdentityCard.tsx`, `ProjectOverviewFields.tsx`, `SalesPolicyFields.tsx` — khẳng định `MediaPickerInput` dùng `evaluateImageAspectMatch` và hiển thị cảnh báo lệch tỷ lệ; cả `ProjectOverviewFields` và `SalesPolicyFields` đều có chỉnh `imageFit` và truyền `recommendedAspect`.

13. **`web/package.json`:**
    - Chỉ nối thêm `&& tsx --test scripts/test-image-presentation.ts` vào cuối script `"test"`. Không thay đổi bất kỳ trường nào khác.

- **DONE MEANS:**
  - Toàn bộ 13 file trong `OWNS` đáp ứng đủ yêu cầu trên, `git status --short` không chứa file ngoài `OWNS` (trừ `specs/2026-12-24-project-image-aspect-and-fit-standards/report.md`).
  - Trọn bộ lệnh nghiệm thu ở Mục 5 (bao gồm `pnpm layout:check`) xanh 100% và được ghi đầy đủ log bằng chứng (`repo-relative paths` và `1-based line numbers`) vào `specs/2026-12-24-project-image-aspect-and-fit-standards/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung
- **Lưu ý môi trường cho `pnpm build` & `pnpm layout:check`:**
  - Nếu `web/.env.local` đang đặt `NEXT_PUBLIC_SITE_URL=http://localhost:3001`, lệnh `pnpm build` (`NODE_ENV=production`) cần truyền tạm `NEXT_PUBLIC_SITE_URL=https://hosochungcu.com` trên dòng lệnh (tuyệt đối **không sửa file `web/.env.local`**).
  - Nếu `web/.env.local` đang tắt mock (`API_ENABLE_MOCK_FALLBACK=false`) và D1 local chưa có bài/dự án `starlake-the-prime-k8ct1` xuất bản, chạy `pnpm layout:check` với `API_ENABLE_MOCK_FALLBACK=true NEXT_PUBLIC_UI_ENABLE_MOCKS=true` trên tiến trình spawn để kiểm tra đủ toàn bộ route mẫu trên 6 tổ hợp viewport/theme (`393px / 480px / 1440px` × Light & Dark).
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n`, **không dùng `rg`**.
- [x] **Test mới chạy trực tiếp:** `cd web && pnpm exec tsx --test scripts/test-image-presentation.ts` pass 5/5 test case.
- [x] **UI Public đổi (`pnpm layout:check`):** 0 vi phạm bất biến bố cục & 0 lỗi runtime/hydration trên cả 6 tổ hợp viewport/theme.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer / `@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không sửa/xóa bất kỳ file test cũ nào trong `web/scripts/` (đặc biệt `test-media-pipeline.ts` và `test-layout-contracts.mjs`).
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh `pnpm test`.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** `test-image-presentation.ts` phải import và gọi trực tiếp `evaluateImageAspectMatch`, `projectOverviewBlockDataSchema`, `salesPolicyBlockDataSchema`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc đúng 13 file `OWNS` ở Mục 4 (và `specs/2026-12-24-project-image-aspect-and-fit-standards/report.md`). Tuyệt đối không chạm `web/.env.local`.
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn file, số dòng và log lệnh (gồm cả đầu ra `pnpm layout:check`) trong `report.md` đều khớp kết quả chạy thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`) **sau khi working tree đã sạch**:

```text
/run-spec specs/2026-12-24-project-image-aspect-and-fit-standards/spec.md
Thực thi theo đúng chế độ Orchestrator (Neon + Helium) và đúng thứ tự 4 pha (Pha A: aspect-ratio.ts + schemas.ts → Pha B: SafeImage, ProjectHeroGallery, ProjectCard, ProjectOverviewBlock, SalesPolicyBlock → Pha C: MediaPickerInput, ProjectIdentityCard, ProjectOverviewFields, SalesPolicyFields → Pha D: test-image-presentation.ts + package.json) trong Mục 4 của SPEC.
Tuân thủ tuyệt đối OWNS (chỉ 13 file) / MUST NOT TOUCH (không sửa web/.env.local hay các file test cũ), giữ đúng DESIGN_SYSTEM.md Editorial v4 (góc ảnh 0px rounded-none, không tem góc, token --tlc-*), tuân thủ Checklist chống gian lận test ở Mục 6, chạy trọn bộ lệnh nghiệm thu trong web/ (bao gồm pnpm layout:check trên 6 tổ hợp viewport/theme) và ghi đầy đủ bằng chứng vào specs/2026-12-24-project-image-aspect-and-fit-standards/report.md.
```
