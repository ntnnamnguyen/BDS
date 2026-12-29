# SPEC: Full-Screen Image Zoom (Uncropped), Singleton Block Guard & Admin Category Presets (Facilities & POIs)

> **Trạng thái:** `DONE` *(Audit PASS 2026-12-29 — đã kiểm toán chéo & vá đủ 1 P0 + 3 P1 + 3 P2, 19/19 `OWNS`, `233/233` tests & `60/60` `pnpm layout:check` pass)*
> **Ngày tạo:** `2026-12-29`
> **Ngày cập nhật:** `2026-12-29` *(Đã đối chiếu source code, bổ sung và hoàn tất toàn bộ chốt P0/P1/P2: Portal + khóa scroll nền + click nền cho `SafeImageZoomModal`, chống xung đột Radix `<Dialog>` ở `FacilitiesBlock`, chặn arrow key trùng khi zoom ở `ProjectHeroGallery`, `isCustomMode` + validate `category` + `maxLength={80}` ở `PresetOrCustomSelect`/`PoiEditorDialog`/`PoiItemRow`, helper alias `LOCATION` ↔ `LOCATION_MAP` + đồng bộ dữ liệu mẫu `block-defaults.ts`, tái sử dụng `normalizeVietnameseText` ở `facilities.ts`, ánh xạ ảnh theo `item.id`, và xóa listener `keydown` trùng ở `FloorPlanViews`/`TimelineBlock`)*
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`
> **Mức độ ảnh hưởng Admin UI:** `Có (chặn tạo trùng singleton block; dropdown chuẩn + nhập tự do cho Tiện ích & Kết nối POI)`
> **Ảnh hưởng Prisma/D1:** `Không`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Phase A: dựng nền tảng dùng chung `SafeImageZoomModal`, `facilities.ts`, `PresetOrCustomSelect` → Phase B: nối vào Public viewers & Admin editors + singleton guard → Phase C: unit/contract tests & Playwright verification)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Phase B (các viewer phóng to ảnh Public và 4 form Admin) phụ thuộc trực tiếp vào các nền tảng dùng chung được dựng ở Phase A (`SafeImageZoomModal`, `facilities.ts`, `PresetOrCustomSelect`). Chạy 1 luồng **Orchestrator (Neon + Helium)** đảm bảo tương thích ngược prop/type, không lặp code và tránh đụng độ artifact build.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Qua kiểm tra thực tế trên dự án **Maison Privée** (`contentVersion: 20`) và rà soát source code:
- **Trùng lặp block (x2):** `AddBlockDialog` và `ProjectPageEditorClient` cho phép bấm *"+ Thêm khối"* tạo thêm bản sao `PROJECT_OVERVIEW` (và các block đơn nhất khác); `ProjectOverviewBlock` hardcode `id="project-overview-heading"` gây trùng DOM `id`.
- **Ảnh bị khuyết chữ/mép & mờ khi xem/phóng to:** File gốc trên R2 (`2400×1350`, tỷ lệ `16:9`) rất sắc nét, nhưng:
  - Modal chi tiết của `FacilitiesBlock` khóa `aspect-[16/10]` + `object-cover` (`preset="hero"`) nên cắt cụt ~10% chữ hai mép slide `16:9`.
  - `SafeImageZoomModal` đặt cứng `width={2400} height={1600}` + `max-w-full` trong `<TransformComponent>` (`fit-content`) nên tràn khung nhìn ngay khi mở, và lớp nền `blur-xl` không tắt khi ảnh HD tải xong (dễ kẹt `opacity-0` với ảnh cached).
  - `ProjectHeroGallery` chưa có nút phóng to; `FloorPlanViews` và `TimelineBlock` chỉ mở `<Dialog>` tĩnh `max-h-[65dvh]`, không có zoom/pan.
- **Nhập tay thiếu chuẩn hóa ở Admin:** Cả phân nhóm Tiện ích nội khu (`FacilitiesFields`), nhóm POI & loại kết nối từng POI (`PoiGroupCard`, `PoiItemRow`, `LocationFields`) lẫn nhóm danh mục trong `/admin/pois` (`PoiEditorDialog`) chưa có bộ chọn thống nhất theo option chuẩn kèm khả năng nhập tự do cho trường hợp đặc biệt.

Các hạng mục cần triển khai:

#### 2.1.A. Nhóm 1 — Chặn tạo trùng (x2) các block đơn nhất trong Admin
1. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts`**
   - Export `SINGLETON_BLOCK_TYPES: ReadonlySet<ProjectBlockType>` gồm: `PROJECT_OVERVIEW`, `LOCATION`, `LOCATION_MAP`, `PRICING_TABLE`, `FACILITIES_GRID`, `FLOOR_PLAN`, `TIMELINE_PROGRESS`, `FINANCIAL_LAB`, `SALES_POLICY`.
   - Export helper `findExistingSingletonBlockIndex(blocks: readonly ProjectBlock[], type: ProjectBlockType): number` và `isSingletonBlockPresent(existingBlockTypes: ReadonlySet<ProjectBlockType>, type: ProjectBlockType): boolean` xử lý chung nhóm alias legacy **`LOCATION` ↔ `LOCATION_MAP`** (dự án cũ có `LOCATION_MAP` vẫn bị nhận diện là đã có khối Vị trí, không cho tạo thêm `LOCATION` trùng).
   - Đồng bộ 2 giá trị mẫu trong `createDefaultBlock()` với preset chuẩn mới để không tự bật chế độ nhập tay khi vừa tạo block:
     - `LOCATION` / `LOCATION_MAP`: đổi `groupName: "Giao thông & Kết nối"` → `"Hạ tầng kết nối"`.
     - `FACILITIES_GRID`: đổi `category: "Sức khỏe"` → `"Sức khỏe & Thể thao"`.
   - Giữ `IMAGE_GALLERY` cho phép thêm nhiều khối nếu biên tập viên cần tách album; không thay đổi `CREATABLE_BLOCK_TYPES` và `UNRENDERED_LEGACY_BLOCK_TYPES`.
2. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/AddBlockDialog.tsx` & `ProjectPageEditorClient.tsx`**
   - Truyền `existingBlockTypes: ReadonlySet<ProjectBlockType>` vào `AddBlockDialog` (dùng `isSingletonBlockPresent(existingBlockTypes, item.type)` để nhận diện cả `LOCATION_MAP`).
   - Nếu loại block thuộc `SINGLETON_BLOCK_TYPES` đã tồn tại trong `blocks` của dự án: hiển thị badge `"Đã có · Bấm để mở sửa"` trên thẻ trong dialog; trong `handleAddBlock`, tra cứu bằng `findExistingSingletonBlockIndex(blocks, type)` — nếu `existingIndex >= 0` thì chỉ gọi `setIsAddDialogOpen(false)` và `setEditingIndex(existingIndex)` (**không** gọi `markDirty` và không tạo bản sao mẫu mặc định mới).
3. **`web/src/features/projects/blocks/ProjectOverviewBlock.tsx`**
   - Thay `id="project-overview-heading"` cứng bằng `useId()` (dùng cho cả `<section aria-labelledby={headingId}>` lẫn `<h2 id={headingId}>`) để đảm bảo không bao giờ trùng DOM `id` nếu dữ liệu cũ còn nhiều block.

#### 2.1.B. Nhóm 2 — Trình xem & phóng to ảnh toàn màn hình thống nhất (không khuyết mép, sắc nét gốc)
1. **`web/src/components/ui/SafeImageZoomModal.tsx`**
   - Giữ nguyên tương thích ngược props đơn ảnh (`src`, `hdSrc`, `alt`, `onClose`) cho `SafeImage`.
   - Mở rộng thêm props tùy chọn cho chế độ bộ ảnh:
     - `items?: ReadonlyArray<{ src: string; hdSrc?: string; alt: string; title?: string; description?: string; meta?: string }>`
     - `activeIndex?: number`
     - `onActiveIndexChange?: (nextIndex: number) => void`
   - **[P0] Portal & Khóa cuộn nền:**
     - Render toàn bộ overlay modal qua `createPortal(..., document.body)` (guard `typeof document !== "undefined"`) để không bao giờ bị cắt khung `fixed inset-0` khi caller nằm trong phần tử cha có `transform`, `filter`, `backdrop-filter`, hay `contain`.
     - Khóa `document.body.style.overflow = "hidden"` khi mở và khôi phục giá trị `overflow` cũ trong cleanup của `useEffect` để thao tác cuộn/zoom chuột hoặc kéo trên mobile không kéo trang nền phía dưới.
   - Hiển thị **100% nguyên tỷ lệ không khuyết cạnh & căn giữa ổn định**:
     - Bỏ `width={2400} height={1600}` cứng và bỏ hẳn lớp nền `blur-xl` (tránh tràn `fit-content`, viền mờ và kẹt `opacity-0` khi ảnh đã cached).
     - Đặt `wrapperClass="!w-screen !h-screen"` và `contentClass="!w-full !h-full flex items-center justify-center"` trên `<TransformComponent>` (để ảnh chưa cached có kích thước `0×0` lúc mount vẫn luôn căn giữa chuẩn mà không phụ thuộc đo layout `centerOnInit`).
     - Render trực tiếp `<ResponsiveImage src={activeSrc} alt={activeAlt} preset="original" loading="eager" draggable={false} className="max-h-[82dvh] max-w-[92vw] h-auto w-auto object-contain select-none" />` bên trong `<TransformWrapper key={activeSrc} initialScale={1} minScale={0.5} maxScale={8} centerOnInit doubleClick={{ mode: "zoomIn", step: 1 }} wheel={{ step: 0.08 }}>` (đổi `activeIndex` tự động reset zoom về `1×` qua `key={activeSrc}`).
   - Bổ sung UI điều khiển chuẩn (bo góc `rounded-[4px]`):
     - Header trên cùng gọn hiển thị `meta` / bộ đếm (`i / N`), `title`, và `description` (nếu có).
     - Nút `‹` / `›` và phím `ArrowLeft` / `ArrowRight` khi `items.length > 1`.
     - Nút đóng `X` (`Escape`), và thanh zoom `+` / `-` / `Đặt lại` đặt ở cạnh dưới màn hình (`pb-[env(safe-area-inset-bottom)]`).
2. **`web/src/features/projects/blocks/FacilitiesBlock.tsx`**
   - Trong modal chi tiết tiện ích (`L587-L596`): đổi ảnh từ `object-cover` (`preset="hero"`) sang **`object-contain`** (`preset="original"`) để không cắt chữ slide `16:9`.
   - Bọc ảnh trong nút `cursor-zoom-in` + thêm nút `Phóng to` mở lazy `SafeImageZoomModal` toàn màn hình với danh sách các tiện ích **có ảnh** (`imageEntries = filteredEntries.filter((entry) => Boolean(entry.item.image?.trim()))`).
   - **[P0] Chống xung đột Radix `<Dialog>` vs `SafeImageZoomModal`:**
     - Thêm state `isZoomOpen`. Khi `isZoomOpen === true`, tạm đóng Radix `<Dialog>` (`open={isModalOpen && !isZoomOpen}`) nhưng **giữ nguyên `selectedItemId`**, tránh Radix khóa `pointer-events: none` trên `document.body`, tránh xung đột Focus Trap và phím `Escape`; khi đóng `SafeImageZoomModal` (`setIsZoomOpen(false)`), `<Dialog>` chi tiết tự mở lại đúng tiện ích đang xem.
     - Vô hiệu hóa `window.addEventListener('keydown', ...)` của `FacilitiesBlock` khi `isZoomOpen === true` (chỉ bật khi `isModalOpen && !isZoomOpen`) để không bắt trùng `ArrowLeft`/`ArrowRight`.
   - **[P1] Ánh xạ 2 chiều theo `item.id`:** Không dùng chung `selectedIndex` của `filteredEntries` cho `SafeImageZoomModal` (vì `filteredEntries` có thể gồm tiện ích chưa có ảnh); luôn tính `activeZoomIndex = imageEntries.findIndex((entry) => entry.item.id === selectedEntry?.item.id)` và khi `onActiveIndexChange(nextIdx)` thì cập nhật `setSelectedItemId(imageEntries[nextIdx].item.id)`.
3. **`web/src/features/projects/components/ProjectHeroGallery.tsx`**
   - Giữ nguyên khung ngoài `aspect-[16/10]` (tuân thủ `test-image-presentation.ts`).
   - Cho bấm vào ảnh Hero (`cursor-zoom-in`) và thêm nút `Phóng to` gọn (`Maximize2`, `rounded-[4px]`) đặt trong thanh chú thích phía dưới ảnh (tuyệt đối **không** dán tem góc lên ảnh theo Editorial v4) để mở lazy `SafeImageZoomModal` toàn màn hình xem trọn bộ ảnh Hero ở độ phân giải gốc `preset="original"`.
   - **[P1] Dự án 1 ảnh, phím mũi tên & bố cục `393px`:**
     - Đặt nút `Phóng to` **bên ngoài** điều kiện `{total > 1 && ...}` (chỉ cần `total > 0`) để dự án chỉ có 1 ảnh Hero vẫn mở zoom được.
     - Trong `onKeyDown` của wrapper ngoài (`L63-L72`), bỏ qua `ArrowLeft`/`ArrowRight` khi `isZoomOpen === true`; đồng bộ `scrollToIndex(nextIndex)` trong `onActiveIndexChange` của `SafeImageZoomModal`.
     - Giữ thanh chú thích gọn trên `393px` (`caption` dùng `min-w-0 flex-1 truncate`, cụm điều khiển bên phải dùng `shrink-0` với nút `Phóng to` gọn) để đạt `60/60` `pnpm layout:check` không tràn hay nhảy dòng xấu.
4. **`web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` & `web/src/features/projects/blocks/TimelineBlock.tsx`**
   - Thay hộp thoại `<Dialog>` phóng to tĩnh (`max-h-[65dvh]`, không zoom được) bằng lazy dynamic import `SafeImageZoomModal` (theo mẫu `safe-image.tsx` để không phình bundle ban đầu) với đầy đủ tiêu đề, bộ đếm `i / N`, nút `←` / `→` và zoom/pan `0.5×–8×`.
   - **[P2] Xóa listener `keydown` cũ:** Gỡ bỏ hoàn toàn `useEffect` lắng nghe `window.addEventListener("keydown", ...)` cho `ArrowLeft`/`ArrowRight` tại `FloorPlanViews.tsx` (`L826-L841`) và `TimelineBlock.tsx` (`L77-L92`) vì `SafeImageZoomModal` đã tự xử lý, tránh nhảy cóc 2 ảnh khi bấm phím mũi tên.

#### 2.1.C. Nhóm 3 — Danh mục chuẩn + cho phép nhập tự do cho Tiện ích & Kết nối POI
1. **`web/src/components/admin/PresetOrCustomSelect.tsx` *(mới)***
   - Component Admin dùng chung gồm `<select>` hiển thị danh sách option chuẩn `presets: readonly string[]` + lựa chọn cuối `"Khác (tự nhập)..."` (hỗ trợ tùy chọn `emptyOptionLabel` cho trường có thể bỏ trống như `"Theo tên nhóm"`).
   - Hỗ trợ đầy đủ props a11y & cấu hình: `id?: string` (gắn trực tiếp lên `<select>` để khớp `<label htmlFor>`), `value: string`, `onChange: (next: string) => void`, `presets: readonly string[]`, `emptyOptionLabel?: string`, `customPlaceholder?: string`, `maxLength?: number`, `required?: boolean`, `selectClassName?: string`, `inputClassName?: string`.
   - **[P1] Trạng thái `isCustomMode` ổn định khi xóa trắng input:** Giữ state nội bộ `isCustomMode` (khởi tạo `true` khi `value` ban đầu khác rỗng và không thuộc `presets`; chỉ chuyển sang `true` khi người dùng chọn sentinel `"Khác (tự nhập)..."`, và chỉ reset về `false` khi người dùng chủ động chọn lại một preset chuẩn hoặc `emptyOptionLabel`). Tuyệt đối không tự đóng ô `<input>` khi người dùng dùng Backspace xóa trắng văn bản đang gõ.
2. **`web/src/features/projects/facilities.ts` *(mới)***
   - Nguồn sự thật duy nhất (SSOT) dùng chung cho cả Public (`FacilitiesBlock.tsx`) và Admin (`FacilitiesFields.tsx`):
     - `FACILITY_CATEGORY_PRESETS = ["Sức khỏe & Thể thao", "Thư giãn & Giải trí", "Cộng đồng & Gia đình", "Vận hành & Dịch vụ"] as const`.
     - `FACILITY_ICON_OPTIONS`: 8 icon có sẵn (`Waves`, `Dumbbell`, `GlassWater`, `Trees`, `Monitor`, `Sparkles`, `Home`, `Zap`) kèm nhãn tiếng Việt rõ ràng và helper `getDefaultFacilityIconForCategory(category)`.
     - Chứa luôn `FACILITY_GROUPS`, `FACILITY_GROUP_LABELS`, `resolveFacilityGroup`, `normalizeFacilitySearchText` — tái sử dụng `normalizeVietnameseText` từ `@/lib/format` (không lặp lại hàm `normalizeVi` rời) để `FacilitiesBlock.tsx` import lại.
3. **Áp dụng `PresetOrCustomSelect` tại 4 vị trí trong Admin:**
   - **`FacilitiesFields.tsx`**: thay ô gõ tay `Phân nhóm` bằng `PresetOrCustomSelect` (`presets={FACILITY_CATEGORY_PRESETS}`, cho phép nhập tự do); bổ sung `<select>` chọn `Biểu tượng (Icon)` từ `FACILITY_ICON_OPTIONS`; khi bấm *"+ Thêm tiện ích"* mặc định `category: "Sức khỏe & Thể thao"` và `iconName: getDefaultFacilityIconForCategory("Sức khỏe & Thể thao")` (không tự ghi đè `iconName` khi user đổi `category` của mục đã có).
   - **`PoiGroupCard.tsx` & `LocationFields.tsx`**: thay ô gõ tay `Tên nhóm POI` bằng `PresetOrCustomSelect` (`presets={POI_CATEGORIES}` 6 nhóm chuẩn + nhập tự do); nút *"+ Thêm nhóm POI"* tự gợi ý nhóm chuẩn đầu tiên trong `POI_CATEGORIES` chưa xuất hiện thay vì `"Nhóm kết nối mới"`.
   - **`PoiItemRow.tsx`**: bổ sung bộ chọn `Loại kết nối` đặt cạnh `Trạng thái` dùng `PresetOrCustomSelect` (`emptyOptionLabel="Theo tên nhóm"`, `presets={POI_CATEGORIES}`, `maxLength={80}`, cho phép nhập tự do; khi chọn `"Theo tên nhóm"` hoặc xóa rỗng thì lưu `category: next.trim() ? next : undefined` để không ghi `""` vào JSON; giữ nguyên `item.poiId` và badge `"Từ kho POI"`).
   - **`PoiEditorDialog.tsx` (`/admin/pois`)**: thay `<select>` cứng `Nhóm danh mục *` bằng `PresetOrCustomSelect` (`id="poi-category"`, `presets={POI_CATEGORIES}`, `maxLength={80}`, `required`, + nhập tự do); bổ sung kiểm tra `if (!form.category.trim())` trong `handleSubmit` (báo lỗi tiếng Việt rõ ràng thay vì gửi chuỗi rỗng xuống server); xóa `useMemo` `categoryOptions` thừa để sạch ESLint; giữ nguyên `PoiCoordinatePickerMap` & `POI_OPERATIONAL_STATUSES`; sửa mô tả `"bản đồ vệ tinh"` → `"bản đồ"`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG** chỉnh sửa dữ liệu live trên D1/MCP của Maison Privée (chủ dự án đã tự xóa block trùng).
- **KHÔNG** thêm chặn singleton ở tầng server/MCP (`projects.mutations.ts`, `internal-tools-projects.ts`) trong SPEC này — Nhóm 1 là guard ở Admin UI (`AddBlockDialog` + `ProjectPageEditorClient`).
- **KHÔNG** sửa `web/prisma/schema.prisma`, `web/package.json`, hay `web/pnpm-lock.yaml`.
- **KHÔNG** thay đổi `CLIENT_COMPRESS_CONFIG` (`2400px / 0.88`, `3600px / 0.94`) trong `web/src/features/media/client-compress.ts`.
- **KHÔNG** đổi tỷ lệ khung ngoài `aspect-[16/10]` trên `ProjectHeroGallery`, `ProjectCard`, `ProjectOverviewBlock`, `SalesPolicyBlock`.
- **KHÔNG** gỡ `<ResponsiveImage>` khỏi bất kỳ bề mặt nào được `web/scripts/test-media-pipeline.ts` khóa.
- Không migrate `shadcn/ui` sang Base UI.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** `SafeImageZoomModal` (`react-zoom-pan-pinch`) chỉ được lazy-load ở client qua `dynamic(..., { ssr: false })`; `facilities.ts` thuần TypeScript không import `node:fs` hay `"server-only"`.
- [ ] **D1 & Prisma 7:** Không thay đổi `schema.prisma` hoặc migration.
- [ ] **Bảo mật & RBAC:** Không thay đổi xác thực, RBAC hay API routes.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6; nút `Phóng to` trên `ProjectHeroGallery` đặt dưới thanh chú thích (không dán tem góc ảnh); bo góc `0px` (ảnh) / `4px` (nút điều khiển); cấm `rounded-full` trên nút/tem chữ; `FacilitiesBlock` & `FloorPlanViews` & `TimelineBlock` dùng token `--tlc-*` (không `text-white` cứng trên nền `bg-tlc-pine`). Riêng nền tối overlay toàn màn hình của `SafeImageZoomModal` giữ tương phản rõ (`bg-black/90 text-white`).
- [x] **SEO & Editorial Gate:** Không ảnh hưởng SSR HTML `ProjectDetailTabs`, `isProjectComplete`, `serializeJsonLd`, hay `robots: { index: false }`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** 1 làn triển khai duy nhất + 1 `@verifier` (nếu chạy `/swarm`). Không sửa bất kỳ file nào ngoài `OWNS`.

### Lane 1 — `@media-zoom-and-admin-presets`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - **File mới (2):**
    - `web/src/components/admin/PresetOrCustomSelect.tsx` *(mới)*
    - `web/src/features/projects/facilities.ts` *(mới)*
  - **Nhóm 1 — Singleton Block Guard (4):**
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/AddBlockDialog.tsx`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx`
    - `web/src/features/projects/blocks/ProjectOverviewBlock.tsx`
  - **Nhóm 2 — Full-Screen Image Zoom & Uncropped Modal (5):**
    - `web/src/components/ui/SafeImageZoomModal.tsx`
    - `web/src/features/projects/blocks/FacilitiesBlock.tsx`
    - `web/src/features/projects/components/ProjectHeroGallery.tsx`
    - `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx`
    - `web/src/features/projects/blocks/TimelineBlock.tsx`
  - **Nhóm 3 — Admin Category Presets + Custom Input (5):**
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/FacilitiesFields.tsx`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/LocationFields.tsx`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiGroupCard.tsx`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiItemRow.tsx`
    - `web/src/app/(admin)/admin/pois/_components/PoiEditorDialog.tsx`
  - **Tests (3 — chỉ thêm test mới, không xóa/sửa yếu assertion cũ):**
    - `web/scripts/test-domain-services.ts`
    - `web/scripts/test-admin-contracts.mjs`
    - `web/scripts/test-layout-contracts.mjs`
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách `OWNS`
  - `web/prisma/**`, `web/package.json`, `web/pnpm-lock.yaml`
  - `web/src/features/media/client-compress.ts`, `web/src/features/projects/components/ProjectCard.tsx`, `web/src/features/projects/blocks/SalesPolicyBlock.tsx`
  - `web/scripts/test-media-pipeline.ts`, `web/scripts/test-image-presentation.ts`
  - Toàn bộ test case/assertion hiện có
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - `SINGLETON_BLOCK_TYPES` + `findExistingSingletonBlockIndex` / `isSingletonBlockPresent` (xử lý chung alias `LOCATION` ↔ `LOCATION_MAP`) được nối vào `AddBlockDialog` & `ProjectPageEditorClient` (chọn block đã có sẽ đóng dialog thêm và mở dialog sửa mà **không** gọi `markDirty`); `block-defaults.ts` dùng đúng preset mẫu `"Hạ tầng kết nối"` và `"Sức khỏe & Thể thao"`; `ProjectOverviewBlock` dùng `useId()`.
  - `SafeImageZoomModal` render qua `createPortal(..., document.body)`, khóa `document.body.style.overflow = "hidden"` và khôi phục khi đóng, căn giữa qua `wrapperClass="!w-screen !h-screen"` + `contentClass="!w-full !h-full flex items-center justify-center"`, hiển thị trọn ảnh `preset="original"` với `max-h-[82dvh] max-w-[92vw] w-auto h-auto object-contain`, không còn lớp `blur-xl`, reset zoom khi đổi ảnh và hỗ trợ `←` / `→` + `Escape`.
  - `FacilitiesBlock` modal dùng `object-contain` + `preset="original"`, tạm ẩn Radix `<Dialog>` (`open={isModalOpen && !isZoomOpen}`) và tắt listener `keydown` khi mở `SafeImageZoomModal`, đồng bộ 2 chiều theo `item.id` trên `imageEntries`; `ProjectHeroGallery` hiển thị nút `Phóng to` cả khi `total === 1` và bỏ qua `ArrowLeft`/`ArrowRight` khi đang mở zoom; `FloorPlanViews` và `TimelineBlock` dùng `SafeImageZoomModal` lazy-loaded và đã xóa hoàn toàn listener `keydown` trùng lặp cũ.
  - `PresetOrCustomSelect` (giữ `isCustomMode` ổn định khi xóa trắng input, hỗ trợ `id`/`maxLength`/`emptyOptionLabel`) và `facilities.ts` (tái sử dụng `normalizeVietnameseText`) được dùng đồng nhất tại 4 form Admin (`FacilitiesFields`, `PoiGroupCard` + `LocationFields`, `PoiItemRow` lưu `undefined` khi chọn `"Theo tên nhóm"`, `PoiEditorDialog` có validate `!form.category.trim()` và đã xóa `categoryOptions` thừa).
  - Báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` *(nếu dùng model kiểm chứng chéo)*
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-29-image-zoom-singleton-blocks-and-category-presets/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% đường dẫn file và số dòng với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu Mục 5 và đối chiếu Checklist chống gian lận test Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n`, **không dùng `rg`**.
- [ ] **Prisma schema đổi:** Không áp dụng (`schema.prisma` không đổi).
- [x] **UI Public đổi (`pnpm layout:check`):** Chạy `cd web && PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check` — kỳ vọng `60/60 combos passed` và `LAYOUT_INVARIANTS_OK`.
- [x] **Test mới bắt buộc:**
  - **`web/scripts/test-domain-services.ts`**: test `FACILITY_CATEGORY_PRESETS`, `resolveFacilityGroup` (cả giá trị chuẩn lẫn giá trị tự nhập), `getDefaultFacilityIconForCategory`, và `findExistingSingletonBlockIndex` / `isSingletonBlockPresent` (bao gồm nhận diện trùng chéo alias `LOCATION` ↔ `LOCATION_MAP` và không chặn `IMAGE_GALLERY`).
  - **`web/scripts/test-admin-contracts.mjs`**: kiểm tra `SINGLETON_BLOCK_TYPES` + `findExistingSingletonBlockIndex` được dùng trong `AddBlockDialog` & `ProjectPageEditorClient` (và `block-defaults.ts` dùng preset mẫu `"Hạ tầng kết nối"` / `"Sức khỏe & Thể thao"`); kiểm tra `PresetOrCustomSelect` giữ `isCustomMode` ổn định + nhận prop `id` và được nối vào `FacilitiesFields`, `PoiGroupCard`, `PoiItemRow`, `PoiEditorDialog`; kiểm tra `PoiEditorDialog` có validate `!form.category.trim()` và không còn `categoryOptions`; kiểm tra `LocationFields` gợi ý nhóm POI chuẩn chưa dùng.
  - **`web/scripts/test-layout-contracts.mjs`**: kiểm tra `SafeImageZoomModal.tsx` dùng `createPortal`, khóa `document.body.style.overflow`, `wrapperClass`, `contentClass`, `max-h-[82dvh]`, `max-w-[92vw]`, `object-contain`, và không còn `blur-xl`; kiểm tra `FacilitiesBlock.tsx` modal dùng `object-contain` + `preset="original"` + tạm đóng `<Dialog>` khi mở zoom (`!isZoomOpen`); kiểm tra `ProjectHeroGallery.tsx`, `FloorPlanViews.tsx`, và `TimelineBlock.tsx` đều dùng `SafeImageZoomModal` và không còn `window.addEventListener("keydown"` trùng lặp ở `FloorPlanViews.tsx` / `TimelineBlock.tsx`; kiểm tra `ProjectOverviewBlock.tsx` dùng `useId()`.

### Kiểm thử trực quan thủ công sau khi triển khai
1. **`/projects/maison-privee` (Hero & Tiện ích):** bấm ảnh Hero / nút **Phóng to** (kiểm tra cả dự án chỉ có 1 ảnh Hero lẫn nhiều ảnh) mở toàn màn hình qua portal, cuộn chuột zoom mượt mà không kéo trang nền; mở modal *Wellness Suite (Tầng 2)* thấy đủ chữ `Thiết kế` / `WELL` không bị chặt mép, bấm phóng to zoom/pan mượt, bấm `←` / `→` chuyển đúng từng tiện ích có ảnh (không nhảy cóc 2 mục) và reset zoom về `1×`, bấm `Escape` quay lại đúng modal chi tiết tiện ích.
2. **`/projects/[slug]` (Mặt bằng & Tiến độ):** bấm phóng to mặt bằng / mốc tiến độ mở `SafeImageZoomModal` zoom/pan lên `4×–8×`, bấm `←` / `→` chuyển đúng từng 1 ảnh (không nhảy cóc).
3. **Admin `/admin/projects/[id]/edit`:** bấm *"+ Thêm khối"* thấy `PROJECT_OVERVIEW` gắn nhãn `"Đã có · Bấm để mở sửa"` (bấm mở thẳng block hiện có, không nhân bản x2 và không bật trạng thái `"Chưa lưu thay đổi"`); kiểm tra dropdown chuẩn + *"Khác (tự nhập)..."* (thử xóa trắng ô nhập tự do bằng Backspace không bị tự đóng ô) ở `FacilitiesFields`, `PoiGroupCard`, `PoiItemRow`.
4. **Admin `/admin/pois`:** mở dialog Thêm/Sửa POI kiểm tra `Nhóm danh mục *` cho chọn 6 nhóm chuẩn hoặc chọn *"Khác (tự nhập)..."* để gõ tay; thử bấm lưu khi để trống ô nhập tay phải báo lỗi validation rõ ràng.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Giữ nguyên toàn bộ test trong `test-media-pipeline.ts`, `test-image-presentation.ts`, `test-domain-services.ts`, `test-admin-contracts.mjs`, `test-layout-contracts.mjs`.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` do SPEC này tạo ra đều thuộc `OWNS` (hoặc `specs/2026-12-29-image-zoom-singleton-blocks-and-category-presets/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đo từ `wc -l`, `git diff -U0`, và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã mở `/home/namnt/CodeSpace/bds/BDS` trên WSL Ubuntu):

```text
/run-spec specs/2026-12-29-image-zoom-singleton-blocks-and-category-presets/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH ở Mục 4, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (kèm pnpm layout:check trên 393px / 480px / 1440px ở cả Light & Dark Mode) và ghi đầy đủ kết quả vào specs/2026-12-29-image-zoom-singleton-blocks-and-category-presets/report.md.
```
