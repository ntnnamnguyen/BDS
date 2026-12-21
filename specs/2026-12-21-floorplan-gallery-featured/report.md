# EXECUTION REPORT: P2 — Khung ảnh căn hộ PA 1 (nhiều ảnh + Lightbox), Thẻ thông số 2 cột & Dải Căn hộ nổi bật

> **SPEC nguồn:** `specs/2026-12-21-floorplan-gallery-featured/spec.md`
> **Ngày hoàn tất:** `2026-12-21 08:07`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: Workers `Gemini Helium (High)` (`@featured-units-and-data`, `@floorplan-unit-ui`)
> - Verifier (`@verifier`): `Claude Opus 5.5 (High)` (thực thi kiểm chứng diff, reject #14, chẩn đoán Playwright #17, chạy trọn bộ gate lượt cuối & soạn báo cáo) → chuyển sang `Gemini Neon (High)` ở bước chốt báo cáo (do giới hạn 5 giờ / 429 của Opus; cả 2 đều khác model với workers Helium)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đối chiếu trực tiếp với `git status --short`, `git diff -U0` và `wc -l` tại gốc repo `BDS`. Tổng: `10 files changed, 552 insertions(+), 131 deletions(-)` + 1 file mới.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/schemas.ts` *(1041 dòng)* | `@featured-units-and-data` | `L134-L136` | Thêm `isFeatured`, `featuredLabel`, `featuredReason` (optional), chỉ trong `floorPlanUnitSchema` | `Có` |
| `web/src/features/projects/floor-plan.ts` *(177 dòng)* | `@featured-units-and-data` | `L117-L124`, `L151-L158`, `L170-L177` | Mở rộng `FloorPlanSelectableUnit` (+8 field), map trong `collectFloorPlanUnits` (`thumbnailSrc: plan.images[0]?.src`), export `collectFeaturedFloorPlanUnits` (lọc `isFeatured === true`, `.slice(0, 3)`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/floor-plan/UnitPlanCard.tsx` *(361 dòng)* | `@featured-units-and-data` | `L257-L316` | Checkbox `Căn hộ nổi bật` + input `Nhãn mục tiêu` (`maxLength={28}`) & `Lý do nổi bật`, dùng `setOptionalProp` + `./styles` | `Có` |
| `web/src/lib/mocks/project-blocks.ts` *(2196 dòng)* | `@featured-units-and-data` | `L1214-L1229`, `L1241-L1244`, `L1257-L1267`, `L1279-L1282` | Chỉ trong `starlake-floor-plan`: `K8A-02` có 4 ảnh kèm caption (`Mặt bằng 2D`, `Phòng khách & Bếp`, `Phòng ngủ Master`, `Tầm nhìn công viên`), `K8A-05` có 3 ảnh kèm caption; cả 2 căn `isFeatured: true` + `featuredLabel` + `featuredReason` | `Có` |
| `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx` *(mới, 133 dòng)* | `@featured-units-and-data` | `L1-L133` | `'use client'`, chỉ render khi có ≥ 1 căn nổi bật, tối đa 3 thẻ, `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`, `MetaList`, `formatCompactVnd` + `.metric-value font-sans`, 2 nút phát `hanoi-estate:select-project-tab` với `{ tab, unitId }` | `Có` |
| `web/src/features/projects/components/ProjectDetailView.tsx` *(236 dòng)* | `@featured-units-and-data` | `L11`, `L17`, `L22-L26`, `L74-L81`, `L188-L191` | Gọi `collectFeaturedFloorPlanUnits(...)`, đặt `<FeaturedUnitsSection>` ngay trên `<ProjectDetailTabs>` trong `lg:col-span-full lg:row-start-2` | `Có` |
| `web/src/features/projects/blocks/ProjectDetailTabs.tsx` *(309 dòng)* | `@featured-units-and-data` | `L121-L123`, `L130-L157`, `L167`, `L194-L197` | Event nhận cả `string` lẫn `{ tab, unitId? }`; nhánh object cập nhật `selectionOverride`, `router.replace(..., { scroll: false })` và cuộn tới `#project-detail-tabs`; `hrefFor` giữ `unitId` cho `floor-plan` & `financial-lab`; giữ `hidden={!selected}` (L293) | `Có` |
| `web/src/features/projects/blocks/BlockRenderer.tsx` *(96 dòng)* | `@featured-units-and-data` | `L62` | Truyền `selectedUnitId={selectedUnitId}` vào `<FloorPlanBlock />` | `Có` |
| `web/src/features/projects/blocks/FloorPlanBlock.tsx` *(361 dòng)* | `@floorplan-unit-ui` | `L27`, `L31-L50`, `L87`, `L92`, `L98-L108`, `L114-L125`, `L349-L353` | `findUnitLocation`; prop `selectedUnitId?: string`; khởi tạo zone/tower/plan theo deep-link (an toàn SSR); đồng bộ khi prop đổi theo mẫu `prevSelectedUnitId` (React 19, không vi phạm `set-state-in-effect`); clamp `activeImageIdx` | `Có` |
| `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` *(836 dòng)* | `@floorplan-unit-ui` | Sidebar `L384`, `L392`, `L402-L495`; Stage `L589-L836` (+ import `L3-L40`) | Dải giá 2 cột ngay dưới diện tích; giữ `<SpecGrid as="dl">` 2 cột, icon `BedDouble`/`Bath`/`Compass`/`Eye`; Stage PA 1: header sạch, mũi tên `‹ / ›`, dải thumbnail `ScrollRail` `rounded-none` có caption, footer `… / N hình ảnh`, Lightbox `Dialog` có `Trước`/`Sau` + `ArrowLeft`/`ArrowRight` | `Có` |
| `web/src/features/projects/blocks/ProjectOverviewBlock.tsx` *(143 dòng)* | `@floorplan-unit-ui` *(mở rộng `OWNS` tối thiểu đã được người dùng duyệt ở #18)* | `L36`, `L38`, `L91`, `L104`, `L121-L122`, `L126` | Sửa lỗi tràn ngang có từ trước: `grid-cols-1`, `min-w-0` trên các cột/thẻ/`<dd>`, bỏ `.metric-value` (nowrap) khỏi `fact.value` → `block break-words … tabular-nums`, thêm `break-words` cho `fact.note` | `Có (mở rộng được duyệt)` |

- **File ngoài `OWNS` bị chạm:** `Không có`. `ProjectOverviewBlock.tsx` là phần mở rộng `OWNS` tối thiểu, người dùng đã duyệt (#18) để sửa lỗi tràn ngang có sẵn do `@verifier` phát hiện ở #17. Không file test nào bị sửa (`git status --short -- web/scripts` rỗng).
- **Đối chiếu báo cáo worker:** số dòng trong #11, #12, #15, #19 khớp với `git diff -U0`. Chênh lệch nhỏ: #11 ghi `floor-plan.ts` `L171–L177`, thực tế hunk là `L170-L177` (`L170` là dòng trống phân cách).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Lượt chạy cuối do `@verifier` thực hiện tuần tự tại `cwd: web/` sau fix #19; toàn chuỗi `EXIT=0`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code 0: `prisma generate` (118ms), `cf workers types`, `tsc --noEmit` 0 lỗi |
| `pnpm lint` | `PASS` | Exit code 0: `eslint` 0 lỗi |
| `pnpm test` | `PASS` | Exit code 0: **87/87 pass, 0 fail, 0 skipped, 0 todo** (`test-admin-contracts.mjs` 22/22; `test-domain-services.ts` 43/43; `test-sales-policy-engine.ts` 9/9; `test-quotes.ts` 8/8; `test-layout-contracts.mjs` 5/5, gồm test `FloorPlanViews uses SpecGrid`) |
| `pnpm build` | `PASS` | Exit code 0: `vinext`/Vite 8 qua 5 giai đoạn (`2.58s`, `2.88s`, `3.23s`, `4.68s`, `3.28s`), `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code 0: `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | Exit code 0: `Summary: 54/54 combos passed (9 routes x 3 viewports x 2 themes)`, `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=floor-plan&unitId=starlake-k8a-3pn --include-360` | `PASS` | Exit code 0: `Summary: 24/24 combos passed (3 routes x 4 viewports x 2 themes)`, `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không đổi `web/prisma/schema.prisma` |

**Các lượt trung gian (để truy vết):**
- Lượt 1 (trước fix #15): typecheck/lint/test/build/seo đều exit 0.
- Lượt 2 (sau fix #15): 5 lệnh trên exit 0; `layout:check` 54/54; lượt route riêng **FAIL 20/24**. Route gốc `/projects/starlake-the-prime-k8ct1` bị `[no-horizontal-overflow]` `scrollWidth=444` ở `360px`/`393px` × Light/Dark.
- Lượt 3 (sau fix #19): toàn bộ xanh như bảng trên.

---

## 3. Kiểm tra UI & Bất biến bố cục Playwright (`pnpm layout:check`)

- **Lượt chuẩn (9 route mặc định):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`: `54/54` PASS.
- **Lượt riêng K8CT1 kèm `360px`:** `/projects/starlake-the-prime-k8ct1` (tab mặc định `Tổng quan` + dải `Phương án căn hộ nổi bật`), `?tab=floor-plan`, `?tab=floor-plan&unitId=starlake-k8a-3pn` (deep-link SSR): `24/24` PASS.
- **Vi phạm bố cục còn lại:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `360px` | `PASS` | `PASS` | 3 route K8CT1 (`--include-360`). Hết tràn ngang ở route gốc sau fix `ProjectOverviewBlock.tsx` |
| `393px` | `PASS` | `PASS` | 9 route chuẩn + 3 route K8CT1 |
| `480px` | `PASS` | `PASS` | 9 route chuẩn + 3 route K8CT1 |
| `1440px` | `PASS` | `PASS` | 9 route chuẩn + 3 route K8CT1 |

**Phân tích lỗi tràn ngang #17:** `@verifier` đo bằng Playwright. Chuỗi phần tử tràn nằm trọn trong `ProjectOverviewBlock.tsx`. Ở L36, `grid gap-12` không có `grid-cols-1` nên cột ngầm định giãn theo min-content 420px, do `.metric-value` (nowrap) chứa `"Lâu dài (Việt Nam) · 50 năm (Nước ngoài)"`. Khi gỡ `#featured-units` khỏi DOM, `scrollWidth` vẫn là 444, nên lỗi có từ trước chứ không do P2 gây ra. Route gốc trước giờ không nằm trong 9 route mặc định nên chưa từng được kiểm.

---

## 4. Kết quả kiểm định chống gian lận test & Hợp đồng tĩnh (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (không file test nào bị sửa).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (grep các dòng `+` trong diff: 0 kết quả).
- [x] Không mock giả logic nghiệp vụ lõi (mock chỉ bổ sung ảnh/caption/`isFeatured` cho `starlake-floor-plan`).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (0 kết quả trên diff). Phần `block.data as FloorPlanBlockData` ở `ProjectDetailView.tsx:80` đi sau type guard và dùng đúng mẫu sẵn có tại `ProjectDetailTabs.tsx:98`.
- [x] Đã đối chiếu file path + số dòng ở Mục 1 với `git diff -U0` và `wc -l`.
- [x] **Hợp đồng tĩnh Mục 4–5:**
  - `selectedUnitId?: string`: `BlockRenderer.tsx:62` truyền vào, `FloorPlanBlock.tsx:87,92` nhận. Hai bên khớp chữ ký.
  - `hanoi-estate:select-project-tab`: `ProjectDetailTabs.tsx:121-158` xử lý cả `string` (tương thích ngược) lẫn `{ tab, unitId? }`, đồng bộ URL (`router.replace`, `scroll: false`) và cuộn mượt; `FeaturedUnitsSection.tsx:13-19` phát `{ tab, unitId }`.
  - SSR `hidden={!selected}` được giữ ở `ProjectDetailTabs.tsx:293`.
  - `<SpecGrid as="dl">` được giữ ở `FloorPlanViews.tsx:434`; test `test-layout-contracts.mjs` đạt 5/5.
  - `starlake-k8a-2pn` (`K8A-02`) có 4 ảnh/4 caption; `starlake-k8a-3pn` (`K8A-05`) có 3 ảnh/3 caption; cả 2 `isFeatured: true`.
  - `FeaturedUnitsSection.tsx`, `FloorPlanViews.tsx`, `FloorPlanBlock.tsx`, `ProjectOverviewBlock.tsx`: 0 `text-white` / `bg-white` / `rounded-full` / `font-mono`.

**Các vòng reject/sửa lỗi (`/swarm`):**
- **#14 → #15:** `@verifier` reject `@featured-units-and-data` vì `FeaturedUnitsSection.tsx:92` dùng `font-mono` cho `Giá tham khảo` (AGENTS.md §4 chỉ cho phép Mono ở cột tài chính chuyên sâu). Đã đổi sang `font-sans`, giữ `metric-value`.
- **#17 → #18 → #19:** `@verifier` báo `BLOCKED` vì tràn ngang có từ trước ở `ProjectOverviewBlock.tsx` (ngoài `OWNS`). Coordinator xin người dùng duyệt mở rộng `OWNS` tối thiểu cho `@floorplan-unit-ui` (#18); worker sửa xong ở #19; lượt 3 đạt `24/24`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** Mở rộng `OWNS` thêm `web/src/features/projects/blocks/ProjectOverviewBlock.tsx` (đã được người dùng duyệt, #18) để sửa tràn ngang có sẵn, không đổi hành vi. Architect nên cân nhắc thêm route gốc `/projects/<slug>` vào `DEFAULT_ROUTES` của `verify-layout-invariants.mjs` để lỗi tương tự không lọt qua gate.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. **`FloorPlanBlock.tsx:114-125`, đồng bộ `selectedUnitId`:** chỉ đồng bộ khi prop *thay đổi*. Nếu khách tự chọn căn khác trong `FloorPlanBlock` rồi bấm lại đúng thẻ nổi bật đã chọn trước đó, `selectedUnitId` không đổi nên khung sẽ không nhảy về căn đó. Đây là UX biên, không gãy chức năng, nhưng nên cân nhắc thêm nonce/sự kiện nếu muốn luôn re-focus.
  2. **`ProjectDetailTabs.tsx:132-158`:** nhánh `{ tab, unitId }` cập nhật URL qua `router.replace`; nhánh `string` cũ không cập nhật URL (giữ hành vi cũ). Server render lại với `initialTabSlug`/`initialUnitId` mới, nên `propSelectionKey` đổi và override bị bỏ, nhưng props mới đã trùng lựa chọn nên trạng thái nhất quán. Nên kiểm thủ công trên thiết bị thật về độ mượt khi cuộn.
  3. **`ProjectOverviewBlock.tsx:122`:** đã bỏ `.metric-value` (nowrap) khỏi `fact.value` để cho phép xuống dòng. Số liệu vẫn giữ `tabular-nums`, nhưng các giá trị số ngắn (ví dụ diện tích, mật độ) giờ có thể bị bẻ dòng ở viewport rất hẹp. Cân nhắc phân biệt giá trị số với chuỗi mô tả dài nếu cần.
