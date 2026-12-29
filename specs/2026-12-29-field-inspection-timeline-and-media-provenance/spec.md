# SPEC: Nhật ký Thực địa (`TIMELINE_PROGRESS`) & Nhãn Nguồn gốc Ảnh (`ACTUAL` vs `RENDER`)

> **Trạng thái:** `DONE` *(Audit PASS 2026-12-29 — đã kiểm toán chéo & vá 1 P1 + 2 P2, 20/20 `OWNS`, `241/241` tests & `60/60` `pnpm layout:check` pass)*
> **Ngày tạo:** `2026-12-29`
> **Ngày cập nhật:** `2026-12-29` *(Đã đối chiếu source code, bổ sung và hoàn tất toàn bộ chốt P0/P1/P2 + vòng vá kiểm toán chéo: `pendingTargetIdRef.current = null` trong `requestAnimationFrame` ở `ProjectDetailTabs`, đồng bộ `isFieldLogTimelineStep` ở `TimelineBlock`, và tra cứu đầy đủ `allFieldPhotos` cho Slide 1 + chèn tối đa 3 ảnh thực địa vào Slide 2+ ở `ProjectHeaderSection`)*
> **Người lập SPEC (Architect):** Antigravity + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Schema → Helper → Public/Admin UI → MCP Spec → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Có chuỗi phụ thuộc tuần tự chặt chẽ từ tầng Schema (`schemas.ts`) → module logic dùng chung (`field-log.ts`) → UI công khai (`TimelineBlock`, `FieldInspectionSummarySection`, `ProjectDetailView`, `ProjectDetailTabs`, `ProjectHeaderSection`, `ProjectHeroGallery`, `GalleryBlock`) và Admin Editor (`TimelineFields`, `GalleryFields`) → đồng bộ Internal MCP specs/skill và bộ kiểm thử hợp đồng. Thực thi 1 luồng qua **Orchestrator (Neon + Helium)** đảm bảo không lệch type/contract và tiết kiệm quota.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Trang chi tiết dự án hiện mang nặng cảm giác "trang rao bán brochure" vì 100% hình ảnh là phối cảnh 3D CĐT, chưa tách rõ nhãn nguồn **`Ảnh thực địa`** với **`Phối cảnh 3D · CĐT`**, trong khi `TIMELINE_PROGRESS` bị thiếu ô chọn ảnh ở Admin (`TimelineFields.tsx`) và chưa có khung tổng hợp khảo sát thực địa ở đầu trang.

SPEC này **không thêm migration D1/Prisma** và **không nhân đôi block `TIMELINE_PROGRESS`** — chuẩn hóa 1 nguồn sự thật duy nhất (Single Source of Truth): nhập 1 lần trong `TIMELINE_PROGRESS`, tự động trích xuất lên đầu trang dự án và Hero Gallery.

#### A. Schema & Logic dùng chung (SSOT)
1. **`web/src/features/projects/schemas.ts`**:
   - **`timelineStepImageSchema` & `timelineBlockDataSchema.steps[]`** (giữ nguyên `image?: string` để tương thích ngược 100%):
     - `timelineStepImageSchema`: `z.object({ src: z.string(), alt: z.string().optional(), caption: z.string().optional(), capturedAt: z.string().optional() }).catchall(jsonValueSchema)` *(dùng `src: z.string()` đồng nhất với `floorPlanImageSchema` & `galleryBlockDataSchema` để không làm lỗi Zod khi người dùng thêm hàng ảnh trống rồi bấm lưu nháp)*.
     - `kind?: "field_log" | "milestone"` (*Khảo sát thực địa* vs *Mốc kế hoạch / Bàn giao*).
     - `images?: z.array(timelineStepImageSchema).max(8).optional()` (tối đa 8 ảnh/mốc).
   - **`galleryBlockDataSchema.images[]`**:
     - `sourceType?: "actual" | "render"` (*Ảnh thực địa* vs *Phối cảnh 3D · CĐT*).
     - `capturedAt?: string` (ví dụ `"T12/2026"` hoặc `"28/12/2026"`).
2. **`web/src/features/projects/field-log.ts` *(tạo mới — module thuần, không `"server-only"`, tái sử dụng `normalizeVietnameseText` từ `@/lib/format`)*:**
   - `GALLERY_CATEGORY_PRESETS`: `["Thực địa & Hiện trạng", "Ngoại khu & Cảnh quan", "Tiện ích nội khu", "Tiêu chuẩn bàn giao"] as const`.
   - `normalizeTimelineStepImages(step)`: gom `step.images[]` (ưu tiên trước) và fallback `step.image` cũ thành mảng ảnh chuẩn `Array<{ src: string; alt: string; caption?: string; capturedAt?: string }>`, **tự lọc bỏ mục có `src.trim() === ""`** và khử trùng theo `src` đã chuẩn hóa.
   - `extractLatestFieldInspection(blocks)`: tự động trích **đợt khảo sát thực địa mới nhất có ảnh** từ `TIMELINE_PROGRESS` theo **thứ tự ưu tiên xác định** (duyệt từ cuối `steps[]` lên vì mảng sắp từ cũ → mới):
     1. Mốc **cuối cùng** có `kind === "field_log"` và có ít nhất 1 ảnh hợp lệ.
     2. Nếu chưa có → mốc **cuối cùng** có `status === "ongoing"` và có ít nhất 1 ảnh hợp lệ.
     3. Nếu chưa có → mốc **cuối cùng** có `status === "completed"` và có ít nhất 1 ảnh hợp lệ.
     *(Loại trừ mốc `status === "upcoming"` trừ khi có `kind === "field_log"`, tránh trích nhầm phối cảnh bàn giao tương lai).* Trả kèm `{ stepId, date, title, description, currentStatus, images, totalFieldPhotosCount }` (`totalFieldPhotosCount` là tổng số ảnh hợp lệ đã khử trùng URL trên toàn bộ mốc thực địa đủ điều kiện), trả `null` nếu không có mốc nào phù hợp.
   - `collectLatestFieldPhotos(blocks, maxCount = 3)`: trích tối đa `maxCount` ảnh thực địa mới nhất từ `TIMELINE_PROGRESS` (ưu tiên các mốc đủ điều kiện như trên từ mới nhất về cũ hơn, khử trùng URL) để tự chèn vào Slide 2+ của Hero Gallery.
   - `resolveGallerySourceType(item)`: đọc `item.sourceType` tường minh (`"actual"` / `"render"`); nếu bỏ trống thì dùng `normalizeVietnameseText` nhận diện `"actual"` khi `category` chứa từ khóa thực địa (*"thuc dia"*, *"hien trang"*, *"cong truong"*, *"thuc te"*), còn lại trả `null` (giữ hiển thị mặc định tương thích ngược).

#### B. Giao diện Public (Gallery Pine & Bronze · Editorial v4 · Dual-Theme)
1. **`web/src/features/projects/blocks/TimelineBlock.tsx`** *(Tab `Tiến độ`)*:
   - Gắn `id="timeline-progress-section"` + `scroll-mt-36` trên thẻ `<section>` và `id={\`timeline-step-${step.id}\`}` + **`scroll-mt-36`** (`144px`, vượt qua site header `68px` + sticky tab bar `~48px` / preview `~136px`) trên từng `<li>` cột mốc để nhảy chính xác từ đầu trang xuống đúng mốc không bị thanh tab dính che khuất.
   - **Bỏ hoàn toàn `grayscale`, `opacity-80` trên ảnh mốc `completed` VÀ gỡ hoàn toàn overlay tem góc `<ZoomIn>` (`L170-174`)** — giữ màu sắc công trường trung thực và khung ảnh `0px` (`rounded-none`) sạch hoàn toàn (`cursor-zoom-in`).
   - **Hiển thị ảnh theo số lượng** (giữ `rounded-none`, `0px`, không dán tem góc lên ảnh):
     - **1 ảnh**: hiển thị khung `aspect-[16/10]` gọn trong/dưới thẻ mốc kèm chú thích góc chụp & ngày chụp (nếu có).
     - **2–8 ảnh**: hiển thị lưới `grid-cols-2 sm:grid-cols-3 gap-2.5` dưới mô tả mốc kèm chú thích ngắn.
     - Bấm bất kỳ ảnh nào mở `SafeImageZoomModal` (`preset="original"`, chuyển qua lại toàn bộ ảnh nhật ký công trường theo thứ tự; không thêm `window.addEventListener("keydown")` trùng lặp).
   - Với mốc `kind === "field_log"` (hoặc có ảnh thực tế), hiển thị nhãn chữ mảnh `Khảo sát thực địa` (`text-tlc-pine font-medium`) cùng hàng ngày tháng (không dùng `rounded-full`).
2. **`web/src/features/projects/components/detail/FieldInspectionSummarySection.tsx` *(tạo mới)*:**
   - Nhận `inspection: LatestFieldInspection | null` (nếu `null` → `return null`, không sinh khoảng trắng thừa).
   - Đặt `id="field-inspection-summary"` và `scroll-mt-24` trên thẻ `<section>`.
   - Hiển thị **1 thẻ gọn** theo `Copy Minimalism` & `AGENTS.md` §4 (tách rõ vai trò tiêu đề/mốc thời gian với nút hành động, không trộn chung 1 hàng `flex-wrap` phẳng trên Mobile):
     - Khối tiêu đề: `Ghi nhận thực địa mới nhất` + mốc thời gian (`font-heading italic text-tlc-muted`), tách riêng nút/liên kết **`Xem chi tiết tiến độ →`** phát sự kiện `ho-so-chung-cu:select-project-tab` với `{ tab: "timeline", targetId: \`timeline-step-${inspection.stepId}\` }` (nếu không có `stepId` cụ thể thì scroll tới `#timeline-progress-section`).
     - Tóm tắt hiện trạng ngắn gọn (tối đa 2 dòng `line-clamp-2`) từ `inspection.description`.
     - Dải tối đa **4 ảnh thực địa** (`displayedImages = inspection.images.slice(0, 4)`, `grid-cols-2 sm:grid-cols-4 gap-2.5`, `aspect-[16/10]`, `rounded-none`, bắt buộc dùng `<ResponsiveImage preset="card" ... />` — không `<img>` / `next/image`, bấm phóng to ngay `SafeImageZoomModal` với `preset="original"`).
     - Tính **`remainingCount = Math.max(0, inspection.totalFieldPhotosCount - displayedImages.length)`**: khi `remainingCount > 0`, hiện dòng liên kết `+${remainingCount} ảnh khác trong nhật ký tiến độ →` dùng cùng handler nhảy tới tab `timeline`.
3. **`web/src/features/projects/components/ProjectDetailView.tsx`**:
   - **Vị trí theo chốt của chủ dự án:** Đặt `<FieldInspectionSummarySection inspection={latestFieldInspection} />` **TRƯỚC `<LegalDossierSection />`** ở đầu cột thẩm định chính (`lg:col-span-8`).
   - Cập nhật `quickNavItems`: khi `latestFieldInspection !== null`, chèn `{ href: "#field-inspection-summary", label: "Thực địa", highlight: false }` **đứng đầu tiên** trước `Hồ sơ pháp lý`, `Thẩm định 2 chiều`, `Căn hộ nổi bật`, `Mặt bằng · Giá · Dòng tiền · Mapbox`.
4. **`web/src/features/projects/blocks/ProjectDetailTabs.tsx`**:
   - Mở rộng payload của CustomEvent `ho-so-chung-cu:select-project-tab` để nhận thêm `targetId?: string` (ví dụ `{ tab: "timeline", targetId: "timeline-step-..." }`).
   - **[P0] Cuộn an toàn sau khi React commit bỏ `hidden`:** Trong `handleSelectTab`, lưu `pendingTargetIdRef.current = requested.targetId?.trim() || "project-detail-tabs"` và tăng `scrollRequestNonce` state; thực hiện cuộn trong `useEffect` phụ thuộc `[activeSlug, scrollRequestNonce]` bằng `requestAnimationFrame` (có cleanup `cancelAnimationFrame` và tôn trọng `prefers-reduced-motion` → `"auto"` / `"smooth"`): tìm `document.getElementById(targetId)` (fallback `#project-detail-tabs` nếu không tìm thấy) rồi gọi `scrollIntoView({ behavior, block: "start" })`. Giữ nguyên toàn bộ SSR tab (`hidden={!selected}`) và logic chặn cuộn dọc tự động khi mới mount trang.
5. **`web/src/features/projects/components/detail/ProjectHeaderSection.tsx` & `web/src/features/projects/components/ProjectHeroGallery.tsx`**:
   - Mở rộng `HeroGalleryImage` với `sourceType?: "actual" | "render" | null` và `capturedAt?: string | null`.
   - `ProjectHeaderSection.tsx`:
     - **[P1] Slide 1 thừa hưởng nhãn nguồn gốc:** Trước khi loại trùng `primaryImageUrl`, đối chiếu `primaryImageUrl` (`project.thumbnailUrl`) với ảnh trong `IMAGE_GALLERY` và ảnh thực địa từ `TIMELINE_PROGRESS` để gán đúng `sourceType` (`resolveGallerySourceType`) và `capturedAt` cho Slide 1 (tránh để trống `sourceType` khi `thumbnailUrl` trùng ảnh phối cảnh 3D đầu tiên và tránh gắn nhầm `project.photoTakenAt` lên ảnh 3D).
     - Tự chèn tối đa **3 ảnh thực địa mới nhất** (`collectLatestFieldPhotos(blocks, 3)`) ngay sau ảnh bìa (`Slide 2+`) nếu URL chưa tồn tại; gắn `sourceType` (`resolveGallerySourceType`) và `capturedAt` cho từng slide từ `IMAGE_GALLERY`.
   - `ProjectHeroGallery.tsx`:
     - Trên thanh chú thích dưới khung ảnh sạch (tuyệt đối không dán tem lên góc ảnh), tổ chức khối bên trái (`min-w-0 flex-1`) hiển thị nhãn nguồn gọn (dòng mảnh riêng hoặc `<MetaList>` tách khỏi cụm điều khiển bên phải `shrink-0` để ở `393px` không ép cụt chữ và pass `60/60` `layout:check`):
       - `sourceType === "actual"` → **`Ảnh thực địa`** (`text-tlc-pine font-medium`) kèm `capturedAt` (hoặc `photoTakenAt` nếu có).
       - `sourceType === "render"` → **`Phối cảnh 3D · CĐT`** (`text-tlc-muted`), **không** gắn ngày khảo sát thực địa lên ảnh 3D.
       - Không có `sourceType` → giữ nguyên cách hiển thị hiện tại.
     - Truyền nhãn nguồn tương ứng vào `meta` của `SafeImageZoomModal`.
6. **`web/src/features/projects/blocks/GalleryBlock.tsx`**:
   - Mở rộng điều kiện hiển thị `<figcaption>` thành `(sourceType || img.capturedAt || img.category || img.caption)` để ảnh đã gắn nguồn nhưng chưa nhập `category`/`caption` vẫn hiển thị nhãn nguồn.
   - Trong `<figcaption>` dưới mỗi ảnh, hiển thị nhãn nguồn mảnh phân biệt `Ảnh thực địa` (`text-tlc-pine`) vs `Phối cảnh 3D · CĐT` (`text-tlc-muted`) kèm `capturedAt` và `category` (nếu có) bằng `<MetaList showDotFrom="sm">` (không gõ cứng dấu `·` trong `flex-wrap`).

#### C. Admin Editor & Block Defaults
1. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/TimelineFields.tsx`**:
   - Thêm dòng ghi chú ngắn đầu form: *"Dùng cho tiến độ xây dựng & khảo sát thực địa (% đóng tiền quản lý tại Chính sách bán hàng). Mốc mới nhất có ảnh tự hiển thị trên đầu trang dự án."*
   - Bố cục lại mỗi cột mốc thành **3 hàng rõ ràng** (khắc phục bị cắt chữ):
     - **Hàng 1:** `Thời gian`, `Hạng mục`, `Trạng thái` (`Đã hoàn thành` / `Đang triển khai` / `Sắp tới`), `Loại mốc` (`Khảo sát thực địa` / `Mốc kế hoạch`), nút Xóa.
     - **Hàng 2:** `Mô tả hiện trạng / ghi chú thực địa` bằng `<textarea rows={2}>`.
     - **Hàng 3 — Ảnh thực địa của cột mốc (0–8 ảnh):** nút `+ Thêm ảnh thực địa`; mỗi ảnh gồm `MediaPickerInput` (`assetKind="ACTUAL_PHOTO"`, `folder="projects"`, `recommendedAspect="landscape-16-10"`, tự điền `src: asset.url` cùng `alt`/`caption`/`capturedAt` từ `onSelectAsset` — **bắt buộc ghi `src: asset.url` bên trong `onSelectAsset`** vì `MediaPickerInput` gọi `onChange` và `onSelectAsset` liên tiếp trong cùng tick) + ô `Chú thích góc chụp` + ô `Ngày chụp` + nút xóa ảnh.
   - **[P0] Dùng `setOptionalProp` & dọn `step.image` legacy:** Khi hiển thị lần đầu, đọc tương thích `normalizeTimelineStepImages(step)`. Mọi thao tác thêm/sửa/xóa `images` (kể cả xóa ảnh cuối cùng) và `kind`/`alt`/`caption`/`capturedAt` **bắt buộc dùng `setOptionalProp`** từ `./array-helpers` (tránh lỗi `tsc` do `.catchall(jsonValueSchema)` không nhận `undefined`) và **xóa luôn `step.image` legacy** (`setOptionalProp(..., "image", undefined)`) để ảnh cũ không tự hiện lại.
2. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/GalleryFields.tsx`**:
   - **[P0] Bảo toàn 100% assertion `test-media-dam-ui.ts` (ngoài `OWNS`):** **Giữ nguyên** `assetKind="RENDER"`, `onSelectAsset=`, và `alt: "Hình ảnh dự án"` trên nút *"+ Thêm hình ảnh"*.
   - Đổi `category` mặc định trên nút *"+ Thêm hình ảnh"* từ `"Nội thất"` sang `GALLERY_CATEGORY_PRESETS[1]` (`"Ngoại khu & Cảnh quan"`) để không bật ô tự nhập ngay khi tạo mới.
   - Bổ sung select `Nguồn ảnh` (`Mặc định` / `Ảnh thực địa` / `Phối cảnh 3D · CĐT`) và input `Ngày chụp (tùy chọn)` (dùng `setOptionalProp` khi gán/xóa `sourceType` & `capturedAt`). Trong `onSelectAsset(asset)`: tự suy luận `sourceType` (`asset.assetKind === "ACTUAL_PHOTO"` → `"actual"`, `asset.assetKind === "RENDER"` → `"render"`) khi người dùng chưa chọn, và tự điền `capturedAt` từ `asset.capturedAt` nếu là `ACTUAL_PHOTO`.
   - Nâng cấp ô `Danh mục (Category)` sang `PresetOrCustomSelect` dùng chung (`@/components/admin/PresetOrCustomSelect`) với `GALLERY_CATEGORY_PRESETS` + cho phép nhập tự do.
3. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts`**:
   - Trong `createDefaultBlock("IMAGE_GALLERY")`: đổi `category: "Nội thất"` → `"Ngoại khu & Cảnh quan"` (`GALLERY_CATEGORY_PRESETS[1]`) để đồng bộ preset chuẩn ngay khi biên tập viên tạo mới block Thư viện hình ảnh. *(Tuyệt đối không thay đổi vị trí/nội dung `SINGLETON_BLOCK_TYPES`, `UNRENDERED_LEGACY_BLOCK_TYPES`, `CREATABLE_BLOCK_TYPES`.)*

#### D. Đồng bộ Internal MCP & Skill
1. **`web/src/lib/mcp/internal-resources.ts`**:
   - Cập nhật `hosochungcu://specs/project-blocks` bổ sung:
     - `galleryCategoryPresets: GALLERY_CATEGORY_PRESETS`
     - `TIMELINE_PROGRESS.steps`: ghi rõ `kind?: 'field_log' | 'milestone'`, `images?: [{ src, alt?, caption?, capturedAt? }]` (giữ `image?` legacy) và lưu ý **chỉ dùng cho tiến độ xây dựng & khảo sát thực địa, không nhét lịch % thanh toán**.
     - `IMAGE_GALLERY.images`: bổ sung `sourceType?: 'actual' | 'render'`, `capturedAt?: string`.
2. **`.agents/skills/ingest-project-draft/SKILL.md`**:
   - Nhắc ngắn gọn trong Phase 3: gắn ảnh công trường (`ACTUAL_PHOTO`) vào `TIMELINE_PROGRESS.steps[].images[]` với `kind: "field_log"`, **không** đưa lịch % thanh toán vào `TIMELINE_PROGRESS`, và gắn `sourceType: "actual" | "render"` cho `IMAGE_GALLERY`.

*(Ghi chú hậu thực thi — ngoài code commit)*: Sau khi code xong và deploy, người vận hành có thể dùng Admin hoặc Internal MCP để viết lại `TIMELINE_PROGRESS` của `Maison Privée` bỏ phần % thanh toán và gắn `sourceType: "render"` cho ảnh phối cảnh trong `IMAGE_GALLERY`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không sửa `web/prisma/schema.prisma`, không tạo SQL migration D1 (dữ liệu nằm trọn trong JSON `blocks` hiện có).
- Không tạo thêm loại block mới hay nhân đôi `TIMELINE_PROGRESS`.
- Không thay đổi RBAC, Turnstile, `isProjectComplete`, `media-usage.ts` (đã quét đệ quy mảng `images` và toàn bộ `blocks`).
- Không dán tem/badge chữ đè lên góc ảnh ở Hero, Card hay Timeline (`DESIGN_SYSTEM.md` §4).
- Không chạy `git commit`, `git push`, hoặc `pnpm deploy` khi thực thi SPEC (trừ khi chủ dự án yêu cầu rõ).
- Không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `field-log.ts` là pure TypeScript chạy an toàn cả client/server/test.
- [ ] **D1 & Prisma 7:** Không thay đổi schema D1/Prisma.
- [x] **Bảo mật & RBAC:** Giữ nguyên kiểm tra SVG ở cả UI (`MediaPickerInput`) lẫn server (`internal-guards.ts`, `media-validation.ts`); mọi URL ảnh trong `TIMELINE_PROGRESS` / `IMAGE_GALLERY` đều đi qua `getProjectImageSource`.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; bo góc chỉ `0px`/`4px` (`0px` cho khung ảnh sạch không tem góc, cấm `rounded-full` trên badge/nút); dùng `MetaList` cho metadata phân cách `·`; `Copy Minimalism` & Copy Budget; đảm bảo tương phản tốt ở cả Light & Dark Mode.
- [x] **SEO & Editorial Gate:** Giữ nguyên SSR HTML cho mọi tab trong `ProjectDetailTabs` (`hidden={!selected}`); không phá `isProjectComplete`, `isPostIndexable`, `serializeJsonLd` hay `robots: { index: false }`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

Thực thi 1 luồng qua **Orchestrator (Neon + Helium)**:

### Execution Lane — `Orchestrator`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/projects/schemas.ts`
  - `web/src/features/projects/field-log.ts` *(tạo mới)*
  - `web/src/features/projects/components/detail/FieldInspectionSummarySection.tsx` *(tạo mới)*
  - `web/src/features/projects/components/ProjectDetailView.tsx`
  - `web/src/features/projects/blocks/TimelineBlock.tsx`
  - `web/src/features/projects/blocks/ProjectDetailTabs.tsx`
  - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`
  - `web/src/features/projects/components/ProjectHeroGallery.tsx`
  - `web/src/features/projects/blocks/GalleryBlock.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts` *(chỉ đổi category mặc định của `IMAGE_GALLERY` trong `createDefaultBlock`)*
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/TimelineFields.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/GalleryFields.tsx`
  - `web/src/lib/mcp/internal-resources.ts`
  - `.agents/skills/ingest-project-draft/SKILL.md`
  - `web/scripts/test-domain-services.ts`
  - `web/scripts/test-media-dam.ts`
  - `web/scripts/test-admin-contracts.mjs`
  - `web/scripts/test-layout-contracts.mjs`
  - `web/scripts/test-internal-mcp-contracts.ts`
  - `specs/2026-12-29-field-inspection-timeline-and-media-provenance/report.md` *(tạo mới khi nghiệm thu)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - `web/prisma/schema.prisma`, `web/prisma/migrations/*`
  - `web/package.json`, `web/pnpm-lock.yaml`
  - `web/src/server/media/media-usage.ts` *(chỉ đọc/viết test xác minh)*
  - `web/scripts/test-media-dam-ui.ts`, `web/scripts/test-media-pipeline.ts`, `web/scripts/test-image-presentation.ts` *(giữ 100% tương thích ngược)*
  - Toàn bộ assertion test cũ (chỉ thêm test mới, không xóa/làm yếu test cũ)
  - Toàn bộ file ngoài danh sách `OWNS`
- **DONE MEANS:**
  - `FieldInspectionSummarySection` (`id="field-inspection-summary"`, `scroll-mt-24`, dùng `<ResponsiveImage>` không `<img>`, tách vai trò tiêu đề và nút hành động, tính `remainingCount = Math.max(0, totalFieldPhotosCount - displayedImages.length)`) hiển thị **trước** `LegalDossierSection` khi dự án có ảnh thực địa (tự ẩn khi không có) và nút xem chi tiết chuyển đúng sang tab `timeline` + cuộn tới đúng `#timeline-step-<stepId>` / `#timeline-progress-section` thông qua `useEffect` (`[activeSlug, scrollRequestNonce]` + `requestAnimationFrame` + `prefers-reduced-motion`).
  - `TimelineBlock` bỏ hoàn toàn `grayscale`, `opacity-80` và overlay tem góc `<ZoomIn>`, đặt `scroll-mt-36` trên `#timeline-progress-section` & `#timeline-step-<id>`, render 1–8 ảnh/mốc sạch `0px` kèm zoom toàn màn hình `SafeImageZoomModal`.
  - `ProjectHeaderSection` đối chiếu để Slide 1 (`thumbnailUrl`) thừa hưởng `sourceType`/`capturedAt` trước khi khử trùng và tự chèn tối đa 3 ảnh thực địa vào Slide 2+; `ProjectHeroGallery` (bố cục thanh chú thích gọn cho `393px`) và `GalleryBlock` (điều kiện `<figcaption>` bao gồm `sourceType || capturedAt`) phân biệt rõ nhãn nguồn `Ảnh thực địa` vs `Phối cảnh 3D · CĐT` không gắn nhầm ngày thực địa lên ảnh 3D.
  - `TimelineFields` hỗ trợ `kind`, `<textarea>` mô tả, 0–8 ảnh thực địa qua `MediaPickerInput` (`ACTUAL_PHOTO`, ghi `src: asset.url` trong `onSelectAsset`, dùng `setOptionalProp` và xóa `step.image` legacy khi lưu `images[]`); `GalleryFields` giữ nguyên `assetKind="RENDER"` / `onSelectAsset=` / `alt: "Hình ảnh dự án"` (pass `test-media-dam-ui.ts`), dùng `setOptionalProp` cho `sourceType`/`capturedAt`, dùng `PresetOrCustomSelect` cho `category`, và cả `GalleryFields` lẫn `block-defaults.ts` dùng preset mặc định `"Ngoại khu & Cảnh quan"`.
  - `hosochungcu://specs/project-blocks` và `.agents/skills/ingest-project-draft/SKILL.md` đồng bộ đầy đủ.
  - Báo cáo đầy đủ kết quả lệnh kiểm tra vào `specs/2026-12-29-field-inspection-timeline-and-media-provenance/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

Và cổng bất biến bố cục Playwright headless *(trên WSL2 Linux truyền đường dẫn Chromium nếu không cài `msedge`)*:

```bash
cd web && PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm trong shell:** Dùng `git grep -n` / `grep -rn` (không mặc định gọi `rg`).
- **Tiền kiểm workspace Git:** Trước khi chạy `/run-spec`, nên commit gọn các file chưa commit của đợt chỉnh trước (nếu còn nằm ngoài `OWNS`, ví dụ `ProjectQualityEditor.tsx` / `ProjectHighlightsSection.tsx`) để kiểm tra `OWNS` bằng `git status --short` sạch 100%.
- [ ] **Prisma schema đổi:** Không áp dụng (không sửa schema).
- [ ] **UI Public đổi (`pnpm layout:check`):** Đạt **60/60 combos passed** (`10 routes × 3 viewports [393px / 480px / 1440px] × 2 themes [Light / Dark]`), `LAYOUT_INVARIANTS_OK` (đặc biệt xác minh `FieldInspectionSummarySection` xuất hiện trên mock `starlake-the-prime-k8ct1` và thanh chú thích `ProjectHeroGallery` không tràn/vỡ ở `393px`).
- [ ] **Test mới bắt buộc phải có:**
  1. `web/scripts/test-domain-services.ts`:
     - `normalizeTimelineStepImages` (tương thích ngược `step.image`, ưu tiên `step.images[]`, lọc bỏ `src` rỗng, khử trùng URL).
     - `extractLatestFieldInspection` (trả `null` khi không có ảnh; ưu tiên theo thứ tự `field_log` cuối cùng → `ongoing` cuối cùng → `completed` cuối cùng; loại trừ `upcoming` không gắn `kind: "field_log"`; đếm đúng `totalFieldPhotosCount` khử trùng).
     - `collectLatestFieldPhotos` (giới hạn `maxCount`, khử trùng URL, ưu tiên mới nhất về cũ hơn).
     - `resolveGallerySourceType` (ưu tiên `sourceType` tường minh; fallback nhận diện từ khóa thực địa trong `category`; trả `null` với danh mục phối cảnh/chung chưa gắn).
     - Parse Zod `timelineBlockDataSchema` (cả bản cũ `image`, bản mới `kind` + `images[]` gồm hàng ảnh `src: ""`, và từ chối `images.length > 8`) cùng `galleryBlockDataSchema` (`sourceType` + `capturedAt`).
  2. `web/scripts/test-media-dam.ts`:
     - `extractProjectMediaSlots` nhận đủ URL ảnh trong `TIMELINE_PROGRESS.steps[].images[].src` (không bỏ sót khi đồng bộ `usageCount`).
  3. `web/scripts/test-admin-contracts.mjs`:
     - `TimelineFields.tsx` chứa `MediaPickerInput`, `ACTUAL_PHOTO`, `textarea`, `setOptionalProp`, và select `field_log`.
     - `GalleryFields.tsx` chứa `PresetOrCustomSelect`, `GALLERY_CATEGORY_PRESETS`, `sourceType`, `capturedAt`, `setOptionalProp`, và vẫn giữ `assetKind="RENDER"` (tương thích `test-media-dam-ui.ts`).
     - `block-defaults.ts` dùng preset `"Ngoại khu & Cảnh quan"` cho `IMAGE_GALLERY` trong `createDefaultBlock`.
  4. `web/scripts/test-layout-contracts.mjs`:
     - `ProjectDetailView.tsx` đặt `<FieldInspectionSummarySection` **trước** `<LegalDossierSection` và có `#field-inspection-summary` trước `#legal-dossier-heading` trong `quickNavItems`.
     - `FieldInspectionSummarySection.tsx` có `id="field-inspection-summary"`, dùng `<ResponsiveImage` (không dùng raw `<img` hay `next/image`), và tính `remainingCount` dựa trên `displayedImages.length`.
     - `TimelineBlock.tsx` không còn `grayscale`, `opacity-80`, hay `<ZoomIn` overlay góc ảnh; có `id="timeline-progress-section"`, `timeline-step-`, và `scroll-mt-36`.
     - `ProjectDetailTabs.tsx` hỗ trợ `targetId` trong handler `ho-so-chung-cu:select-project-tab` qua `useEffect` + `requestAnimationFrame` sau khi đổi tab (và vẫn giữ nguyên logic cuộn ngang rail không cuộn dọc khi mount).
     - `ProjectHeaderSection.tsx` truyền/thừa hưởng `sourceType` cho cả Slide 1 (`hero-primary`) và `ProjectHeroGallery.tsx` / `GalleryBlock.tsx` phân biệt nhãn `Ảnh thực địa` và `Phối cảnh 3D`.
  5. `web/scripts/test-internal-mcp-contracts.ts`:
     - `hosochungcu://specs/project-blocks` chứa `galleryCategoryPresets` khớp `GALLERY_CATEGORY_PRESETS`, mô tả `sourceType`, `capturedAt` cho `IMAGE_GALLERY`, và `kind`, `images` cho `TIMELINE_PROGRESS`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không stub `extractLatestFieldInspection`, `normalizeTimelineStepImages` hay `resolveGallerySourceType`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi trong `git status --short` đều nằm trong danh sách `OWNS`.
- [ ] **Bằng chứng xác thực được:** `report.md` ghi đúng kết quả stdout thật, tổng số test pass/fail/skipped và kết quả `layout:check`.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào chat để thực thi SPEC:

```text
/run-spec specs/2026-12-29-field-inspection-timeline-and-media-provenance/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH ở Mục 4, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (kèm pnpm layout:check trên 393px / 480px / 1440px ở cả Light & Dark Mode) và ghi đầy đủ kết quả vào specs/2026-12-29-field-inspection-timeline-and-media-provenance/report.md.
```
