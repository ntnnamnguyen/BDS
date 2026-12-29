# EXECUTION REPORT: Full-Screen Image Zoom (Uncropped), Singleton Block Guard & Admin Category Presets (Facilities & POIs)

> **SPEC nguồn:** `specs/2026-12-29-image-zoom-singleton-blocks-and-category-presets/spec.md`
> **Ngày hoàn tất:** `2026-12-29 11:25` *(Kiểm toán chéo, vá 1 P0 + 3 P1 + 3 P2 & chốt `DONE`: `2026-12-29 11:46`)*
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon planner + Helium executor)`
> - Verifier / Auditor (`@verifier`): `Gemini Hands (Kiểm toán chéo 2026-12-29: đối chiếu 19/19 OWNS, vá 1 P0 + 3 P1 + 3 P2, chạy lại trọn bộ pipeline & pnpm layout:check)`
> **Kết luận tổng thể:** `PASS` *(Đã chốt `DONE` trong `spec.md` ngày `2026-12-29`)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Số dòng đo thực tế bằng `wc -l` và `git diff -U0` sau vòng vá P0/P1/P2)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/components/admin/PresetOrCustomSelect.tsx` *(mới)* | `@media-zoom-and-admin-presets` | `L1-L97` (`97` dòng) | Component Admin chọn option chuẩn kèm thoát nhập tự do (`Khác (tự nhập)...`), giữ `forceCustomMode` ổn định khi xóa trắng, hỗ trợ `id`, `emptyOptionLabel`, `maxLength`, `required` | `Có` |
| `web/src/features/projects/facilities.ts` *(mới)* | `@media-zoom-and-admin-presets` | `L1-L190` (`190` dòng) | SSOT cho 4 nhóm `FACILITY_CATEGORY_PRESETS`, `FACILITY_ICON_OPTIONS`, `FACILITY_GROUPS`, `FACILITY_GROUP_LABELS`, `normalizeFacilitySearchText` (tái sử dụng `normalizeVietnameseText` từ `@/lib/format`), `resolveFacilityGroup`, `getDefaultFacilityIconForCategory` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts` | `@media-zoom-and-admin-presets` | `L16-L56`, `L212`, `L300` (`461` dòng) | Export `SINGLETON_BLOCK_TYPES` (gồm `LOCATION_MAP`), `isSingletonBlockPresent`, `findExistingSingletonBlockIndex` đặt trước `UNRENDERED_LEGACY_BLOCK_TYPES`; đồng bộ preset mẫu `"Hạ tầng kết nối"` và `"Sức khỏe & Thể thao"` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/AddBlockDialog.tsx` | `@media-zoom-and-admin-presets` | `L12-L77` (`82` dòng) | Nhận `existingBlockTypes`, dùng `isSingletonBlockPresent` (nhận diện cả `LOCATION_MAP`), gắn nhãn `Đã có · Bấm để mở sửa` cho block đơn nhất đã tồn tại | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx` | `@media-zoom-and-admin-presets` | `L29-L33`, `L129-L148`, `L402` (`428` dòng) | Trong `handleAddBlock`, dùng `findExistingSingletonBlockIndex(blocks, type)` mở thẳng dialog sửa không gọi `markDirty` nếu block đơn nhất đã tồn tại | `Có` |
| `web/src/features/projects/blocks/ProjectOverviewBlock.tsx` | `@media-zoom-and-admin-presets` | `L4`, `L32`, `L71`, `L97` (`269` dòng) | Thay `id="project-overview-heading"` cứng bằng `useId()` | `Có` |
| `web/src/components/ui/SafeImageZoomModal.tsx` | `@media-zoom-and-admin-presets` | `L3-L261` (`261` dòng) | Render qua `createPortal(..., document.body)`, khóa/khôi phục `document.body.style.overflow`, click nền trống đóng modal (không ảnh hưởng drag/pan hay click ảnh), `wrapperClass`/`contentClass` căn giữa, bỏ `width={2400} height={1600}` cứng và lớp `blur-xl`, hiển thị nguyên tỷ lệ `max-h-[82dvh] max-w-[92vw] object-contain` với `preset="original"`, reset zoom theo `key`, hỗ trợ `←`/`→`/`Escape` | `Có` |
| `web/src/features/projects/blocks/FacilitiesBlock.tsx` | `@media-zoom-and-admin-presets` | `L3-L575` (`577` dòng) | Dùng lại `facilities.ts`; đổi ảnh trong modal tiện ích sang `object-contain` + `preset="original"`; tạm đóng `<Dialog>` (`open={isModalOpen && !isZoomOpen}`) & tắt listener `keydown` khi mở lazy `SafeImageZoomModal`, ánh xạ 2 chiều theo `item.id` | `Có` |
| `web/src/features/projects/components/ProjectHeroGallery.tsx` | `@media-zoom-and-admin-presets` | `L3-L249` (`251` dòng) | Giữ `aspect-[16/10]`, cho bấm ảnh Hero và thêm nút `Phóng to` dưới thanh chú thích (kể cả khi chỉ có 1 ảnh, không dán tem góc ảnh) mở lazy `SafeImageZoomModal`, bỏ qua phím mũi tên carousel khi `zoomIndex !== null` | `Có` |
| `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` | `@media-zoom-and-admin-presets` | `L3-L58`, `L969-L986` (`988` dòng) | Thay `<Dialog>` phóng to tĩnh bằng lazy `SafeImageZoomModal` hỗ trợ zoom/pan `0.5×–8×`, xóa `window.addEventListener("keydown")` cũ | `Có` |
| `web/src/features/projects/blocks/TimelineBlock.tsx` | `@media-zoom-and-admin-presets` | `L3-L26`, `L184-L197` (`200` dòng) | Thay `<Dialog>` phóng to tĩnh bằng lazy `SafeImageZoomModal` hỗ trợ `←`/`→` và zoom/pan, xóa `window.addEventListener("keydown")` cũ | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/FacilitiesFields.tsx` | `@media-zoom-and-admin-presets` | `L5-L221` (`227` dòng) | Thay ô gõ tay `Phân nhóm` bằng `PresetOrCustomSelect` (`FACILITY_CATEGORY_PRESETS`), thêm chọn `Biểu tượng (Icon)` từ `FACILITY_ICON_OPTIONS`, mặc định `"Sức khỏe & Thể thao"` + `getDefaultFacilityIconForCategory` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/LocationFields.tsx` | `@media-zoom-and-admin-presets` | `L8-L11`, `L330-L360` (`491` dòng) | Nút `+ Thêm nhóm POI` tự gợi ý nhóm chuẩn đầu tiên trong `POI_CATEGORIES` chưa dùng | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiGroupCard.tsx` | `@media-zoom-and-admin-presets` | `L5-L51`, `L94` (`101` dòng) | Thay ô gõ tay `Tên nhóm POI` bằng `PresetOrCustomSelect` (`POI_CATEGORIES`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiItemRow.tsx` | `@media-zoom-and-admin-presets` | `L5-L24`, `L139-L198` (`203` dòng) | Thêm bộ chọn `Loại kết nối` (`PresetOrCustomSelect`, `emptyOptionLabel="Theo tên nhóm"`, `maxLength={80}`, `setOptionalProp`) cạnh `Trạng thái` | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoiEditorDialog.tsx` | `@media-zoom-and-admin-presets` | `L3-L259` (`463` dòng) | Thay `<select>` cứng `Nhóm danh mục *` bằng `PresetOrCustomSelect` (`id="poi-category"`, `maxLength={80}`, `POI_CATEGORIES` + tự nhập); validate chuỗi rỗng (`!trimmedCategory`); xóa `categoryOptions` thừa; sửa mô tả `"bản đồ vệ tinh"` → `"bản đồ"` | `Có` |
| `web/scripts/test-domain-services.ts` | `@media-zoom-and-admin-presets` | `L139-L149`, `L6912-L7000` | Thêm unit test cho `FACILITY_CATEGORY_PRESETS`, `resolveFacilityGroup`, `getDefaultFacilityIconForCategory`, `SINGLETON_BLOCK_TYPES`, `isSingletonBlockPresent`, `findExistingSingletonBlockIndex` (`LOCATION` ↔ `LOCATION_MAP`) | `Có` |
| `web/scripts/test-admin-contracts.mjs` | `@media-zoom-and-admin-presets` | `L1406-L1540` | Thêm contract test cho `SINGLETON_BLOCK_TYPES` + helpers + preset mẫu `block-defaults.ts`, `PresetOrCustomSelect` (`forceCustomMode`, `id`) ở 4 editor, `maxLength={80}` ở `PoiItemRow`, validate `!trimmedCategory` ở `PoiEditorDialog`, và gợi ý `POI_CATEGORIES` | `Có` |
| `web/scripts/test-layout-contracts.mjs` | `@media-zoom-and-admin-presets` | `L516-L599` | Thêm contract test cho `SafeImageZoomModal` (`createPortal`, `document.body.style.overflow`, `wrapperClass`, `contentClass`, `max-h-[82dvh]`, `max-w-[92vw]`, `object-contain`, không `blur-xl`), `FacilitiesBlock` (`!isZoomOpen`), `ProjectHeroGallery` (`zoomIndex !== null`), xóa `window.addEventListener("keydown")` ở `FloorPlanViews`/`TimelineBlock`, và `useId()` trên `ProjectOverviewBlock` | `Có` |

- **File ngoài `OWNS` bị chạm bởi SPEC này:** `Không có` *(19/19 file đều thuộc `OWNS`; 7 file thuộc cụm chốt 2 SPEC ngày 28/12 + vá P2 Mapbox nằm tách biệt).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy lại trọn bộ tại `cwd: web/` sau khi hoàn tất vá 1 P0 + 3 P1 + 3 P2 ngày `2026-12-29`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0`, `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0`, `eslint` 0 errors |
| `pnpm test` | `PASS` | `TOTAL tests=233 pass=233 fail=0 skipped=0` (toàn bộ 18 suites; 3 test mới bao phủ đủ toàn bộ chốt P0/P1/P2; giữ nguyên toàn bộ `test-media-pipeline.ts` và `test-image-presentation.ts`) |
| `pnpm build` | `PASS` | `Exit code 0`, `Build complete.` (`✓ built in 2.21s / 2.90s / ... / 2.03s`) |
| `pnpm seo:release-check` | `PASS` | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check` | `PASS` | `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` (`EXIT_CODE=0`) |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `schema.prisma` |

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless 3 viewport × 2 theme)

- **Trang đã kiểm tra:** `10` route công khai (`/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `?tab=financial-lab`, `?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`)
- **Console errors / runtime / hydration errors:** `0` (`60/60 combos passed`)

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (`7` bất biến vật lý gồm `no-metric-value-overflow`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` |
| `480px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` |
| `1440px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` |

---

## 4. Kết quả kiểm định chống gian lận test (`Anti-Test-Gaming Gate`)

- [x] Không xóa hay làm yếu assertion/test case cũ (đã đặt `SINGLETON_BLOCK_TYPES` + helpers trước `UNRENDERED_LEGACY_BLOCK_TYPES` để giữ nguyên `test-admin-contracts.mjs:155`).
- [x] Không thêm `.skip` / `.todo` / tắt check (`0` kết quả ở cả file mới lẫn diff).
- [x] Không mock giả logic nghiệp vụ cốt lõi.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`0` kết quả ở cả file mới lẫn diff).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l` và `git diff -U0`.

**Ghi chú các vòng sửa lỗi & kiểm toán chéo:**
1. `PoiItemRow.tsx:165`: `tsc --noEmit` báo lỗi index signature `JsonValue` khi gán `category: undefined`; đã chuyển sang dùng helper chuẩn `setOptionalProp(item, "category", ...)`.
2. `test-admin-contracts.mjs:158`: test cũ tách chuỗi giữa `UNRENDERED_LEGACY_BLOCK_TYPES` và `CREATABLE_BLOCK_TYPES`; đã đặt `SINGLETON_BLOCK_TYPES`, `isSingletonBlockPresent` và `findExistingSingletonBlockIndex` trước `UNRENDERED_LEGACY_BLOCK_TYPES` trong `block-defaults.ts:16-56`.
3. `test-layout-contracts.mjs:551`: test mới ban đầu dùng `.split("<Dialog")[1]` bị cắt trúng `<DialogContent`; đã sửa thành `.split("<Dialog\n")[1]?.split("</Dialog>")[0]`.

4. **Vòng kiểm toán chéo (`2026-12-29 11:46`):** vá trực tiếp 1 P0 (`createPortal` cho `SafeImageZoomModal`), 3 P1 (chặn arrow key trùng khi `zoomIndex !== null` ở `ProjectHeroGallery`, helper `LOCATION` ↔ `LOCATION_MAP` + 2 preset mẫu chuẩn trong `block-defaults.ts`, `maxLength={80}` ở `PoiItemRow`), và 3 P2 (click nền đen đóng `SafeImageZoomModal` an toàn không ảnh hưởng drag/pan + `wrapperClass`/`contentClass`, tái sử dụng `normalizeVietnameseText` trong `facilities.ts`, bổ sung đầy đủ assertion vào 3 file test) rồi chạy lại trọn bộ pipeline + `pnpm layout:check`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (toàn bộ yêu cầu gốc và 11 chốt P0/P1/P2 đã hoàn tất, kiểm chứng thực tế `PASS` 100%).
- **Điểm cần chủ dự án kiểm tra trực quan thủ công trên trình duyệt:**
  1. `/projects/maison-privee` (Hero & Tiện ích): bấm ảnh Hero / nút **Phóng to** mở toàn màn hình qua portal (cuộn zoom mượt không kéo trang nền, bấm nền tối bên ngoài ảnh để đóng, bấm `←`/`→` không nhảy cóc); mở modal *Wellness Suite (Tầng 2)* thấy đủ chữ `Thiết kế` / `WELL`, phóng to zoom/pan mượt, bấm `←`/`→` tự reset zoom về `1×`, bấm `Escape` quay lại đúng modal chi tiết.
  2. `/projects/[slug]` (Mặt bằng & Tiến độ): mở phóng to mặt bằng / mốc tiến độ zoom/pan `4×–8×`, bấm `←`/`→` chuyển đúng từng 1 ảnh.
  3. `/admin/projects/[id]/edit`: bấm *"+ Thêm khối"* kiểm tra nhãn `"Đã có · Bấm để mở sửa"` trên block đơn nhất đã có (mở sửa không bật `"Chưa lưu thay đổi"`); kiểm tra `PresetOrCustomSelect` ở `FacilitiesFields`, `PoiGroupCard`, `PoiItemRow` và `/admin/pois`.
