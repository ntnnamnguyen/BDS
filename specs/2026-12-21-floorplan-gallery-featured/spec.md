# SPEC: P2 — Khung ảnh căn hộ PA 1 (nhiều ảnh + Lightbox), Thẻ thông số 2 cột & Dải Căn hộ nổi bật

> **Trạng thái:** `DONE` *(Report PASS 2026-12-21 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-21`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 worker độc lập + 1 `@verifier` khác model)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark + kiểm tra tab floor-plan & trang chi tiết K8CT1)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | — |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | — |
| 3 | **Nhiều file/module tách biệt hoàn toàn, không sửa chung file?** → **CÓ** | **`/swarm`** | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | — |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (DB → Server → UI)? | **Orchestrator** | — |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | — |

**Lý do chọn chế độ cho SPEC này:** Nhóm Data/Admin/Dải Căn hộ nổi bật (`Lane 1`) và nhóm UI Khung ảnh PA 1 + Thẻ căn hộ 2 cột (`Lane 2`) tách biệt hoàn toàn về danh sách file sở hữu, chỉ giao tiếp qua đúng 1 prop cố định (`selectedUnitId?: string` trên `FloorPlanBlock`), phù hợp chạy `/swarm` 2 worker song song + 1 `@verifier` khác model.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

#### Hạng mục A — Khung ảnh căn hộ PA 1 (`FloorPlanUnitStage`)
- **Làm sạch thanh header khung ảnh:** Chỉ giữ breadcrumb `Tòa / Tên căn hộ` + mã căn (`unitCode`) bên trái và nút `Phóng to` bên phải (gỡ dải tab chữ chen chúc trên header trước đây).
- **Ảnh chính kèm mũi tên `‹ / ›`:** Khi `planImages.length > 1`, hiển thị nút mũi tên trái/phải tinh tế hai bên khung ảnh chính (`rounded-[4px]`, nền `bg-tlc-elevated/90` hoặc `bg-tlc-surface/90`, viền `border-tlc-border`, không dùng `rounded-full` trên nút, luôn đủ tương phản Light + Dark).
- **Dải thumbnail ngang bên dưới ảnh chính (PA 1):**
  - Chỉ hiển thị khi `planImages.length > 1`.
  - Bọc trong `<ScrollRail>` (`@/components/ui/layout-primitives`) để vuốt ngang mượt trên Mobile và gọn trên Desktop.
  - Mỗi thumbnail là `<button type="button">` góc vuông `0px` (`rounded-none`) gồm ảnh thu nhỏ (`w-24 sm:w-28 aspect-[16/10] object-cover`) + nhãn caption ngắn bên dưới (`imageItem.caption?.trim() || \`Ảnh ${idx + 1}\``), viền nhấn `border-tlc-pine` cho ảnh đang chọn.
- **Lightbox đồng bộ nhiều ảnh:**
  - Khi bấm nút `Phóng to` hoặc bấm trực tiếp vào ảnh chính, mở Lightbox bằng `@/components/ui/dialog` hiển thị ảnh lớn `object-contain`, caption + bộ đếm `${activeImageIdx + 1} / ${planImages.length}`.
  - Khi `planImages.length > 1`, hỗ trợ nút `Trước` / `Sau` và phím tắt `ArrowLeft` / `ArrowRight` ngay trong Lightbox để lướt hết bộ ảnh của căn hộ (đồng bộ trực tiếp với `activeImageIdx` qua `onSelectImage`).
- **Nhãn chân khung thông minh:** Thay chữ cứng `bản vẽ` bằng `hình ảnh` (ví dụ `${activePlanImage.caption ? `${activePlanImage.caption} · ` : ""}${activeImageIdx + 1} / ${planImages.length} hình ảnh`).

#### Hạng mục B — Thẻ thông số căn hộ 2 cột + icon (`FloorPlanUnitSidebar`)
- **Tối ưu thứ tự đọc cho khách mua BĐS:**
  1. Tiêu đề căn hộ + phạm vi tầng (giữ nguyên phần đầu gọn gàng).
  2. Khối 2 cột `DT thông thủy / đất` | `DT tim tường / sàn`.
  3. **Đẩy cặp `Giá tham khảo` + `Đơn giá / m²` lên nổi bật ngay dưới Diện tích** trong một dải nền `bg-tlc-surface rounded-[4px] p-3.5` chia 2 cột (`grid-cols-2 gap-3`), dùng `.metric-value` (`tabular-nums whitespace-nowrap`). Chỉ render khối này khi có ít nhất `estimatedPrice` hoặc `pricePerSqm`.
  4. **Lưới thông số không gian chia 2 cột + icon mảnh (`lucide-react` 14px–15px):**
     - **Bắt buộc giữ `<SpecGrid>`** (để thỏa mãn hợp đồng tĩnh tại `web/scripts/test-layout-contracts.mjs` L226–L229), cấu hình 2 cột rõ ràng (`className="grid-cols-2 gap-x-4 gap-y-3.5 border-b border-tlc-border py-4 font-sans text-xs"`).
     - Gắn icon mảnh nhất quán cho từng mục:
       - `Phòng ngủ`: `<BedDouble>`
       - `Phòng tắm`: `<Bath>`
       - `Hướng chính`: `<Compass>`
       - `Tầm nhìn`: `<Eye>` *(cho phép `col-span-2` nếu mô tả tầm nhìn dài > 24 ký tự hoặc giữ gọn 2 cột với `min-w-0 break-words` không tràn)*.
  5. `Điểm nhấn không gian` + cụm nút CTA ở đáy thẻ (giữ nút `Tính dòng tiền & lịch trả nợ căn này` kết nối sang Financial Lab).

#### Hạng mục C — Dải "Phương án căn hộ nổi bật" trên trang chi tiết (`FeaturedUnitsSection`)
- **Nguồn dữ liệu duy nhất (Single Source of Truth):** Không tạo cấu trúc nhập liệu rời rạc. Mở rộng `floorPlanUnitSchema` thêm 3 trường tùy chọn:
  - `isFeatured: z.boolean().optional()`
  - `featuredLabel: z.string().optional()` *(nhãn mục tiêu ngắn ≤ 28 ký tự, VD: `"Tối ưu cho thuê"`, `"Tối ưu ở gia đình"`)*
  - `featuredReason: z.string().optional()` *(1 câu ngắn lý do đáng chọn)*
- **Vị trí hiển thị:** Đặt `<FeaturedUnitsSection>` **ngay phía trên `<ProjectDetailTabs>`** trong `ProjectDetailView.tsx` (chỉ render khi dự án có ít nhất 1 căn `isFeatured === true`, hiển thị tối đa 3 thẻ nổi bật trên lưới `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`).
- **Nội dung mỗi thẻ (tối giản, đúng Copy Minimalism):**
  - Nhãn mục tiêu (`featuredLabel`) + mã căn (`unitCode`) trên cùng 1 hàng gọn (`rounded-[4px]`, không dùng `rounded-full`).
  - Tên căn hộ (`unitTitle`).
  - Hàng thông số nhanh 2–3 ý (`areaNet`, `bedroom PN`, `direction`) + `Giá tham khảo` nổi bật với `.metric-value`.
  - Đúng 1 câu `featuredReason` (nếu có).
  - 2 nút hành động dùng `<ActionBar>` hoặc cụm nút `grid-cols-2 gap-2`:
    1. `Xem mặt bằng` → kích hoạt nhảy xuống `#project-detail-tabs`, mở tab `floor-plan` và chọn đúng `unitId` đó trong `FloorPlanBlock`.
    2. `Tính dòng tiền` → kích hoạt nhảy xuống `#project-detail-tabs`, mở tab `financial-lab` và nạp sẵn `unitId` đó (chỉ hiện nếu dự án có tab `financial-lab`).
- **Admin & Dữ liệu mẫu để test PA 1:**
  - Cập nhật `UnitPlanCard.tsx` cho phép bật/tắt `Căn hộ nổi bật` + nhập `Nhãn mục tiêu` & `Lý do nổi bật`.
  - Cập nhật mock `starlake-floor-plan` (Lô K8CT1) trong `web/src/lib/mocks/project-blocks.ts`:
    - Bổ sung **4 ảnh có `caption` rõ ràng** cho căn `K8A-02` (ví dụ: `Mặt bằng 2D`, `Phòng khách & Bếp`, `Phòng ngủ Master`, `Tầm nhìn công viên`) để test trực tiếp PA 1 nhiều ảnh & Lightbox.
    - Bổ sung 2–3 ảnh có `caption` cho căn `K8A-05`.
    - Gắn `isFeatured: true`, `featuredLabel`, `featuredReason` cho 2 căn (`K8A-02` và `K8A-05`) của K8CT1 để hiển thị ngay dải Phương án căn hộ nổi bật.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không sửa `FinancialLabBlock` hay tách 3 chế độ Financial Lab (thuộc SPEC P3).
- Không sửa `PricingBlock`, `TimelineBlock`, `BlueprintStageFrame` (giữ nguyên `BlueprintStageFrame` cho chế độ xem Tổng mặt bằng / Mặt bằng tầng).
- Không sửa `web/prisma/schema.prisma`, không thêm dependency mới vào `web/package.json`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/`; client components đánh dấu `'use client'` đúng chuẩn.
- [ ] **D1 & Prisma 7:** Không thay đổi Prisma schema.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng Auth/RBAC/Lead/Upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):**
  - Tuân thủ `DESIGN_SYSTEM.md` §1–§6 và token `--tlc-*` (Light `:root` & Dark `.dark`).
  - Dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white`, `bg-white` cứng).
  - Bo góc đúng 2 bậc: `rounded-none` (`0px`) cho ảnh căn hộ/thumbnail/khung bản vẽ, `rounded-[4px]` cho thẻ/nút/nhãn/dialog (cấm `rounded-full` trên nút/tem chữ).
  - Bắt buộc giữ `<SpecGrid>` trong `FloorPlanViews.tsx` (contract test `test-layout-contracts.mjs`).
  - Dùng `<ScrollRail>` cho dải thumbnail ngang và `.metric-value` cho diện tích/giá tiền.
- [x] **SEO & Editorial Gate:** Không làm gãy SSR `ProjectDetailTabs` (`hidden={!selected}`), `isProjectComplete`, hay JSON-LD.

---

## 4. Hợp đồng giao diện chung & Phân chia làn việc (Ownership Contract)

### Hợp đồng giao diện chốt cứng giữa Lane 1 & Lane 2
1. **`FloorPlanBlock` props** (`web/src/features/projects/blocks/FloorPlanBlock.tsx`):
   ```ts
   export function FloorPlanBlock({
     data,
     selectedUnitId,
     onSelectUnitForFinancialLab,
     leadContext,
   }: {
     data: FloorPlanBlockData;
     selectedUnitId?: string;
     onSelectUnitForFinancialLab?: (unit: FloorPlanSelectableUnit) => void;
     leadContext?: ProjectBlockLeadContext;
   })
   ```
   - `BlockRenderer.tsx` (Lane 1) truyền `selectedUnitId={selectedUnitId}` vào `<FloorPlanBlock />`.
   - `FloorPlanBlock.tsx` (Lane 2) lắng nghe `selectedUnitId` (qua `useEffect` hoặc derived override) để tự động chuyển đúng `activeZoneIdx`, `activeTowerIdx`, đặt `activeUnitType = "ALL"`, chọn đúng `activePlanIdx`, đặt `activeImageIdx = 0` và `requestedViewMode = "unit"` mỗi khi `selectedUnitId` khớp 1 căn trong `zones`.
2. **Custom event `hanoi-estate:select-project-tab`** (`ProjectDetailTabs.tsx` & `FeaturedUnitsSection.tsx`, đều thuộc Lane 1):
   - Hỗ trợ tương thích ngược cả `string` lẫn `{ tab: string; unitId?: string }`.
   - Khi nhận `{ tab, unitId }`, cập nhật state `selectionOverride`, đồng bộ URL (`?tab=<tab>&unitId=<unitId>` qua `router.replace(..., { scroll: false })`) và cuộn mượt tới `#project-detail-tabs`.

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (`pnpm exec eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ build/test/Playwright về `@verifier` ở bước cuối.

### Lane 1 — `@featured-units-and-data`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/projects/schemas.ts` *(chỉ trong phạm vi `floorPlanUnitSchema`)*
  - `web/src/features/projects/floor-plan.ts`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/floor-plan/UnitPlanCard.tsx`
  - `web/src/lib/mocks/project-blocks.ts` *(chỉ trong phạm vi block `starlake-floor-plan`)*
  - `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx` *(tạo mới)*
  - `web/src/features/projects/components/ProjectDetailView.tsx`
  - `web/src/features/projects/blocks/ProjectDetailTabs.tsx`
  - `web/src/features/projects/blocks/BlockRenderer.tsx`
- **MUST NOT TOUCH:**
  - `web/src/features/projects/blocks/FloorPlanBlock.tsx`
  - `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx`
  - `web/src/features/projects/blocks/floor-plan/BlueprintStageFrame.tsx`
  - `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test hiện có.
- **DONE MEANS:**
  - `floorPlanUnitSchema` thêm 3 trường optional `isFeatured`, `featuredLabel`, `featuredReason`.
  - `floor-plan.ts` mở rộng `FloorPlanSelectableUnit` (thêm `isFeatured?`, `featuredLabel?`, `featuredReason?`, `bedroom?`, `bathroom?`, `direction?`, `view?`, `thumbnailSrc?`) và export helper `collectFeaturedFloorPlanUnits(blocks)` (lọc `isFeatured === true`, giới hạn tối đa 3 thẻ hoặc trả về toàn bộ để UI slice `0..3`).
  - `UnitPlanCard.tsx` cho phép Admin bật/tắt `Căn hộ nổi bật` và nhập `Nhãn mục tiêu`, `Lý do nổi bật`.
  - `starlake-floor-plan` trong `project-blocks.ts` có **4 ảnh kèm `caption` rõ ràng** cho `K8A-02`, 2–3 ảnh kèm `caption` cho `K8A-05`, và đánh dấu `isFeatured: true` kèm `featuredLabel`, `featuredReason` cho cả 2 căn.
  - `FeaturedUnitsSection.tsx` dựng gọn đúng chuẩn Editorial v4 (không `text-white`/`bg-white`/`rounded-full`), đặt ngay phía trên `<ProjectDetailTabs>` trong `ProjectDetailView.tsx`, chỉ render khi có ≥ 1 căn nổi bật, có 2 nút `Xem mặt bằng` & `Tính dòng tiền` phát event `hanoi-estate:select-project-tab` kèm `{ tab, unitId }`.
  - `ProjectDetailTabs.tsx` xử lý cả `string` và `{ tab, unitId }`, giữ `unitId` trên URL cho cả `floor-plan` và `financial-lab`; `BlockRenderer.tsx` truyền `selectedUnitId={selectedUnitId}` vào `<FloorPlanBlock />`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Lane 2 — `@floorplan-unit-ui`
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/features/projects/blocks/FloorPlanBlock.tsx`
  - `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, `BlueprintStageFrame.tsx`, `FloorPlanTowerHeader.tsx`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test hiện có.
- **DONE MEANS:**
  - `FloorPlanBlock.tsx` nhận thêm prop `selectedUnitId?: string` (đúng chữ ký ở Hợp đồng giao diện chung) và tự động đồng bộ `zone` / `tower` / `unitType = "ALL"` / `plan` / `activeImageIdx = 0` / `viewMode = "unit"` khi `selectedUnitId` thay đổi và khớp một căn trong dự án.
  - `FloorPlanUnitSidebar` trong `FloorPlanViews.tsx`:
    - Đẩy cặp `Giá tham khảo` + `Đơn giá / m²` lên dải nổi bật 2 cột ngay dưới `DT thông thủy / đất` & `DT tim tường / sàn`.
    - Giữ `<SpecGrid>` với bố cục 2 cột rõ ràng + icon mảnh `lucide-react` (`BedDouble`, `Bath`, `Compass`, `Eye`) cho Phòng ngủ, Phòng tắm, Hướng chính, Tầm nhìn.
  - `FloorPlanUnitStage` trong `FloorPlanViews.tsx` triển khai trọn vẹn **PA 1**:
    - Header sạch (chỉ còn Tòa / Tên căn / Mã căn + nút `Phóng to`).
    - Khung ảnh chính có mũi tên `‹ / ›` trái/phải khi `planImages.length > 1`.
    - Dải thumbnail ngang bọc `<ScrollRail>` bên dưới ảnh chính khi `planImages.length > 1` (góc `rounded-none`, có caption ngắn).
    - Lightbox dùng `@/components/ui/dialog` hỗ trợ ảnh lớn `object-contain`, caption, bộ đếm, nút `Trước`/`Sau` và phím `ArrowLeft`/`ArrowRight` khi `planImages.length > 1`.
    - Footer hiển thị caption hiện tại + `${activeImageIdx + 1} / ${planImages.length} hình ảnh`.
  - Không dùng `text-white`, `bg-white`, hay `rounded-full` trên nút/tem chữ.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với workers, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-21-floorplan-gallery-featured/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của 2 worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 (bao gồm `pnpm layout:check` chuẩn và kiểm tra riêng trang K8CT1 ở tab `floor-plan` kèm `--include-360`).
  - Đối chiếu Mục 6 chống gian lận test; chỉ ký `PASS` khi mọi gate xanh 100%.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc (UI Public & Layout Invariants)
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n` (không dùng `rg`).
- [x] **Cổng bất biến bố cục chuẩn (`pnpm layout:check`):**
  ```bash
  cd web && pnpm layout:check
  ```
- [x] **Kiểm tra riêng trang chi tiết K8CT1 & tab `floor-plan` kèm deep-link `unitId` ở đủ 4 viewport (gồm `360px`) × Light & Dark:**
  ```bash
  cd web && pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=floor-plan&unitId=starlake-k8a-3pn --include-360
  ```
- [x] **Xác minh hợp đồng tĩnh & cấu trúc mới:**
  - `test-layout-contracts.mjs` pass 5/5 (đặc biệt test kiểm tra `SpecGrid` trong `FloorPlanViews.tsx`).
  - Xác nhận `starlake-k8a-2pn` (`K8A-02`) có ≥ 4 ảnh kèm `caption`, và ít nhất 2 căn K8CT1 có `isFeatured: true`.
  - Xác nhận `FeaturedUnitsSection.tsx`, `FloorPlanViews.tsx`, `FloorPlanBlock.tsx` không có `text-white`, `bg-white`, hay `rounded-full` trên nút/tem chữ.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách `OWNS` của Lane 1 / Lane 2 hoặc `specs/2026-12-21-floorplan-gallery-featured/report.md`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn và số dòng trong `report.md` đều khớp với `git diff` và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-21-floorplan-gallery-featured/spec.md theo quy trình của skill run-spec.
Chia đúng 2 lane độc lập theo Mục 4 (`@featured-units-and-data` và `@floorplan-unit-ui` chạy bằng Helium, bám chặt Hợp đồng giao diện chung `selectedUnitId?: string`, giữ báo cáo [done] ngắn gọn kèm repo-relative paths & 1-based line numbers).
Pin `@verifier` chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong `web/` ở bước cuối (không để worker chạy `pnpm build` song song), chạy cả `pnpm layout:check` chuẩn lẫn `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=floor-plan&unitId=starlake-k8a-3pn --include-360`, kiểm tra Mục 6 chống gian lận test, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-21-floorplan-gallery-featured/report.md.
```
