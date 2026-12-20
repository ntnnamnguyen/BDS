# SPEC L3: Di trú Bảng dữ liệu (`DataTableShell`), `SplitPane` & `SpecGrid` (Editorial Layout System v5)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 workers độc lập `Gemini Helium Medium` + 1 `@verifier` khác model `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
> **Mức độ ảnh hưởng UI Public:** `Có (di trú toàn bộ bảng tài chính/so sánh/bài viết và lưới 2 cột Financial Lab & Mặt bằng — bắt buộc /browser 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | **Nhiều module tách biệt hoàn toàn, không sửa chung file (`/swarm`)?** | **Có (`/swarm`)** |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (`Orchestrator`)? | Không |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Toàn bộ nền tảng SPEC L1 (`DataTableShell`, `SplitPane`, `SpecGrid`, `.data-table-sticky-first`) và SPEC L2 (CTA & ShareBar) đã `DONE`. SPEC L3 tách hoàn toàn thành **2 làn độc lập (`0` file dùng chung, `0` phụ thuộc chéo lúc chạy)**:
- **Lane 1 (`@tables` — 6 file):** Bọc `DataTableShell` cho toàn bộ 4 bảng cuộn ngang công khai (`FinancialLabResultsPanel`, `FinancialLabPolicyScheduleCard`, `PublicQuoteView`, `markdown-blocks`), gia cố `min-w-0` / `break-words` cho `ComparisonTableGroups` (**giữ nguyên `overflow-x-clip` để bảo toàn `sticky thead`**) + nối Test 22 trong `test-admin-contracts.mjs`.
- **Lane 2 (`@splits-specs` — 3 file):** Di trú bố cục 2 cột `FinancialLabBlock` sang `SplitPane` (`ratio="5-7"`), gia cố `min-w-0` cho khung lưới `FloorPlanBlock` và chuyển lưới thông số/giá trong `FloorPlanViews` sang `SpecGrid` để triệt tiêu lỗi đụng số tiền (`17.800.000.000 đ` vs `207.000.000 đ/m²`) và cắt mép phải trên `393px`.
- **Verifier (`@verifier`):** Chạy trên model **khác workers**, chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong `web/` + `/browser` 3 khung hình × Light/Dark.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Mục tiêu (In-Scope)

#### Phần A — Di trú 4 bảng cuộn ngang sang `DataTableShell` & bảo toàn `ComparisonTableGroups` (Lane 1: `@tables`)
1. **`web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`:**
   - Thêm `text-balance` vào tiêu đề `<h3>` (`Bảng so sánh chi phí vốn & nghĩa vụ định kỳ`, `L340`) để ngắt 2 dòng cân xứng trên `393px`.
   - Thay `<div className="mt-6 overflow-x-auto">` (`L352`) bọc bảng so sánh 3+ phương án thanh toán bằng:
     ```tsx
     <DataTableShell
       stickyFirstColumn
       surface="elevated"
       className="mt-6 dark:[--data-table-sticky-bg:var(--tlc-canvas)]"
     >
     ```
     *(Ghi chú: card cha dùng `bg-tlc-elevated ... dark:bg-tlc-canvas`, nên override `--data-table-sticky-bg` ở `.dark` giúp cột đầu `sticky` trùng màu nền tuyệt đối ở cả Light & Dark Mode.)*
   - Giữ nguyên toàn bộ `<ScenarioShareBar ... />` vừa hoàn thiện ở SPEC L2 và toàn bộ nội dung bảng.

2. **`web/src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx`:**
   - Thay **cả 2** `<div className="mt-4 overflow-x-auto">` (`L90` cho chế độ `installments` và `L196` cho chế độ `yearly`) bằng:
     ```tsx
     <DataTableShell
       stickyFirstColumn
       surface="elevated"
       className="mt-4"
     >
     ```
   - Giữ nguyên 100% cột số liệu `.metric-value`, tổng cộng `tfoot`, và ghi chú KPBT tạm tính.

3. **`web/src/features/quotes/components/PublicQuoteView.tsx`:**
   - Thay `<div className="mt-5 overflow-x-auto border-t border-tlc-border pt-4">` (`L369`) bọc bảng stress-test lãi suất bằng:
     ```tsx
     <DataTableShell
       stickyFirstColumn
       surface="elevated"
       className="mt-5 border-t border-tlc-border pt-4"
       scrollerClassName="overflow-x-auto"
     >
     ```
   - **BẮT BUỘC GIỮ `scrollerClassName="overflow-x-auto"`** để bảo toàn 100% assertion `assert.ok(viewSrc.includes("overflow-x-auto"))` trong `web/scripts/test-quotes.ts` (Test 8) mà không cần sửa `test-quotes.ts`.
   - Giữ nguyên `0` hit `text-white`, `bg-white`, `rounded-full`, `internalNote`, `@/server/`.

4. **`web/src/features/insights/components/markdown-blocks.tsx`:**
   - Thay `<div key={key} className="my-8 overflow-x-auto rounded-none border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">` (`L181–L184`) bọc bảng Markdown bằng:
     ```tsx
     <DataTableShell
       key={key}
       framed
       surface="elevated"
       className="my-8 rounded-none dark:bg-tlc-surface dark:[--data-table-sticky-bg:var(--tlc-surface)]"
     >
     ```
   - Giữ nguyên `rounded-none` đúng chuẩn Editorial v4 cho bảng bài viết và giữ nguyên `<pre>` code block ở `L170–L175`.

5. **`web/src/features/projects/components/compare/ComparisonTableGroups.tsx`:**
   - **TUYỆT ĐỐI KHÔNG bọc trong `DataTableShell` hoặc `overflow-x-auto`** — giữ nguyên `overflow-x-clip` (`L52`) và `sticky top-[68px]` trên `<thead>` (`L59`) để không làm gãy sticky header khi cuộn dọc.
   - Gia cố `min-w-0` cho các `<th>` cột dự án (`L86`) và đảm bảo các nhãn trạng thái/tên dự án bên trong dùng `min-w-0` + `break-words` gọn sạch trên lưới 2 cột mobile `393px`.

6. **`web/scripts/test-admin-contracts.mjs`:**
   - Giữ nguyên **100% 21 test cũ (`L1–L1085`)**, chỉ nối thêm **Test 22** ở cuối file xác minh hợp đồng Lane 1:
     - `FinancialLabResultsPanel.tsx`, `FinancialLabPolicyScheduleCard.tsx`, `PublicQuoteView.tsx`, `markdown-blocks.tsx` đều import và sử dụng `<DataTableShell`.
     - `ComparisonTableGroups.tsx` giữ `overflow-x-clip` và `sticky top-[68px]`, **không** import/sử dụng `DataTableShell`.

#### Phần B — Di trú `SplitPane` & `SpecGrid` cho Financial Lab và Mặt bằng căn hộ (Lane 2: `@splits-specs`)
1. **`web/src/features/projects/blocks/FinancialLabBlock.tsx`:**
   - Thay `<div className="mt-10 grid gap-8 lg:grid-cols-12">` (`L415–L495`) bằng:
     ```tsx
     <SplitPane
       ratio="5-7"
       splitAt="lg"
       gap="lg"
       className="mt-10"
       primary={<FinancialLabControlsPanel ... />}
       secondary={<FinancialLabResultsPanel ... />}
     />
     ```
   - Giữ nguyên 100% props truyền xuống `FinancialLabControlsPanel` và `FinancialLabResultsPanel`, giữ nguyên toàn bộ logic tính toán, share URL (`parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary`) và thanh cảnh báo CSBH mới.

2. **`web/src/features/projects/blocks/FloorPlanBlock.tsx`:**
   - Gia cố lưới 2 cột tại `L283` thành `grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10` (giữ nguyên thứ tự hiển thị: Mobile ảnh trên / thông số dưới, Desktop sidebar `4` cột trái / ảnh `8` cột phải — không dùng `SplitPane` với `order` swap để tránh đảo tỷ lệ `8-4` ↔ `4-8`).

3. **`web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx`:**
   - Gia cố `min-w-0` trên root của `FloorPlanUnitSidebar` (`L223`: `order-2 min-w-0 space-y-6 lg:order-1 lg:col-span-4`) và `FloorPlanUnitStage` (thêm `min-w-0` vào root container stage).
   - Trong card thông số căn hộ (`L341`): thêm `min-w-0` và đổi padding linh hoạt `p-5 sm:p-6 md:p-7`; thêm `text-balance` vào `<h3>` tên căn hộ (`L353`).
   - Thay `<dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-tlc-border py-5 font-sans text-xs">` (`L382–L440`) — nơi cặp `.metric-value` **Giá tham khảo (`17.800.000.000 đ`)** và **Đơn giá / m² (`207.000.000 đ/m²`)** đang đụng nhau trên `360px`–`393px` — bằng `<SpecGrid as="dl" minItemWidth="md" className="gap-x-5 gap-y-4 border-b border-tlc-border py-5 font-sans text-xs">`:
     - Nhờ `SpecGrid` (`minmax(min(100%,176px),1fr)` + `[&>*]:min-w-0`), trên hộp hẹp tự xếp `1` cột gọn sạch không tràn/đụng chữ, và khi hộp rộng `>= 372px` tự xếp `2` cột cân đối.
     - Bỏ `col-span-2` trên mục `Hướng chính` (`L401`) khi dùng `SpecGrid` (để không tạo cột ảo khi lưới co về 1 cột).
     - Gắn `min-w-0` trên từng `<div>` mục và `break-words` cho `<dd>` chữ (`view`, `direction`); riêng `estimatedPrice` và `pricePerSqm` giữ `.metric-value` kèm `text-sm`.
   - Trong header của `FloorPlanUnitStage` (`L554–L570`): thêm `min-w-0` cho cụm tiêu đề bên trái để không đẩy nút `Phóng to` ra khỏi viền trên màn hẹp.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG sửa các file nền tảng SPEC L1** (`button.tsx`, `luxury-button.tsx`, `layout-primitives.tsx`, `layout-compositions.tsx`, `data-table-shell.tsx`, `scenario-share-bar.tsx`, `globals.css`, `DESIGN_SYSTEM.md`).
- **KHÔNG sửa các file CTA/Share của SPEC L2** (`ConsultationSidebar.tsx`, `FooterCtaBanner.tsx`, `ProjectComparisonMatrix.tsx`, `ContactCta.tsx`, `about/page.tsx`, `ProjectDetailView.tsx`, `ForwardCalculatorPanel.tsx`, `ReverseBudgetPanel.tsx`, `QuoteExportActions.tsx`, `PrivateContactFormClient.tsx`, `LazyReportDownloadButton.tsx`).
- **KHÔNG chạm `FinancialLabControlsPanel.tsx`, `test-quotes.ts`, `package.json`, `pnpm-lock.yaml`, `AGENTS.md`** hay bất kỳ file `/admin/*` nào.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không thêm API Node-only hay import `@/server/` vào bất kỳ Client Component nào.
- [x] **UI Editorial v4 & Layout v5 (`DESIGN_SYSTEM.md` §1–§6):** Chỉ dùng token `--tlc-*`, bo góc `0px`/`4px`, cấm `text-white` / `bg-white` / `rounded-full` trên nút/nhãn chữ; tách rạch ròi 2 họ bảng (`DataTableShell` cho 4 bảng cuộn ngang vs. `overflow-x-clip` cho `ComparisonTableGroups`); không đặt `@container` trên phần tử `sticky`.
- [x] **Bảo toàn hợp đồng cũ:** Toàn bộ `81` test hiện có giữ nguyên pass (`21` `test-admin-contracts.mjs` + `43` `test-domain-services.ts` + `9` `test-sales-policy-engine.ts` + `8` `test-quotes.ts`), cộng thêm Test 22 thành **`82/82`**.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc `/swarm` bắt buộc:** 2 làn hoàn toàn độc lập (`0` file dùng chung, `0` phụ thuộc chéo lúc chạy). Workers chỉ chạy check nhẹ cục bộ (`pnpm eslint <file-của-mình>`, Lane 1 chạy thêm `test-admin-contracts.mjs` & `test-quotes.ts`); **TUYỆT ĐỐI KHÔNG chạy `pnpm build` hay `pnpm typecheck` song song giữa các worker**. Dồn toàn bộ chuỗi kiểm tra + `/browser` về `@verifier` ở bước cuối.
> **Tối ưu Quota:** Giữ báo cáo `[done]` của mỗi worker ngắn gọn (`<= 250` từ), kèm đường dẫn `repo-relative` và số dòng `1-based` đo bằng `wc -l` / `git diff -U0`.

### Lane 1 — `@tables` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được chỉnh sửa đúng 6 file này):**
  1. `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` *(bọc bảng so sánh phương án bằng `DataTableShell stickyFirstColumn`, thêm `text-balance` vào `<h3>`)*
  2. `web/src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx` *(bọc cả 2 bảng `installments` & `yearly` bằng `DataTableShell stickyFirstColumn`)*
  3. `web/src/features/quotes/components/PublicQuoteView.tsx` *(bọc bảng stress-test bằng `DataTableShell stickyFirstColumn scrollerClassName="overflow-x-auto"`)*
  4. `web/src/features/insights/components/markdown-blocks.tsx` *(bọc bảng Markdown bằng `DataTableShell framed`)*
  5. `web/src/features/projects/components/compare/ComparisonTableGroups.tsx` *(giữ nguyên `overflow-x-clip` & `sticky top-[68px]`, gia cố `min-w-0` / `break-words` cho ô cột)*
  6. `web/scripts/test-admin-contracts.mjs` *(chỉ nối thêm Test 22 kiểm tra 5 file bảng của Lane 1 ở cuối file; giữ nguyên 21 test cũ)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 2 (`FinancialLabBlock.tsx`, `FloorPlanBlock.tsx`, `FloorPlanViews.tsx`).
  - Mọi file ngoài 6 file `OWNS` (`test-quotes.ts`, `data-table-shell.tsx`, `layout-compositions.tsx`, `package.json`, ...).
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx src/features/quotes/components/PublicQuoteView.tsx src/features/insights/components/markdown-blocks.tsx src/features/projects/components/compare/ComparisonTableGroups.tsx` đạt `0` lỗi.
  - Chạy `cd web && node --test scripts/test-admin-contracts.mjs` pass **`22/22`** và `cd web && npx tsx --test scripts/test-quotes.ts` pass **`8/8`**.
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `git diff -U0`.

### Lane 2 — `@splits-specs` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được chỉnh sửa đúng 3 file này):**
  1. `web/src/features/projects/blocks/FinancialLabBlock.tsx` *(thay `grid lg:grid-cols-12` bằng `<SplitPane ratio="5-7" splitAt="lg" gap="lg" className="mt-10" ... />`)*
  2. `web/src/features/projects/blocks/FloorPlanBlock.tsx` *(thêm `min-w-0` vào lưới 2 cột `L283`, giữ nguyên thứ tự hiển thị mobile/desktop)*
  3. `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` *(thêm `min-w-0` cho sidebar/stage/header, `text-balance` cho `<h3>`, chuyển `<dl>` thông số sang `<SpecGrid as="dl" minItemWidth="md">` chống đụng số tiền)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 1 (`FinancialLabResultsPanel.tsx`, `FinancialLabPolicyScheduleCard.tsx`, `PublicQuoteView.tsx`, `markdown-blocks.tsx`, `ComparisonTableGroups.tsx`, `test-admin-contracts.mjs`).
  - Mọi file ngoài 3 file `OWNS` (`FinancialLabControlsPanel.tsx`, `layout-compositions.tsx`, `package.json`, ...).
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint src/features/projects/blocks/FinancialLabBlock.tsx src/features/projects/blocks/FloorPlanBlock.tsx src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` đạt `0` lỗi.
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `git diff -U0`.

### Verifier Lane — `@verifier` (Bắt buộc pin model KHÁC workers: `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
- **OWNS:** Chỉ ghi duy nhất `specs/2026-12-20-layout-migrate-tables-splits/report.md`. **Tuyệt đối không tự sửa bất kỳ file code nào trong `web/`.**
- **DONE MEANS:**
  - Kiểm chéo 100% `git status --short` và `git diff --stat`: xác nhận 2 làn chỉ chạm đúng `6 + 3 = 9` file trong `OWNS` (giữ nguyên các diff L1/L2 nếu chưa commit).
  - Đo thực tế bằng `git diff -U0` và `wc -l`.
  - Chạy duy nhất 1 lần chuỗi kiểm tra Mục 5.1 tại `cwd: web/` và chạy kiểm tra `/browser` theo Mục 5.2.
  - Đối chiếu Checklist Mục 6; nếu phát hiện lỗi tràn trang, bảng không cuộn được, mất `sticky thead` ở `/projects/compare`, hoặc số tiền đụng nhau ở `FloorPlanViews` → gửi `reject` trực tiếp cho đúng worker phụ trách sửa, chỉ ký `PASS` khi mọi gate xanh hoàn toàn và đã ghi đầy đủ báo cáo vào `specs/2026-12-20-layout-migrate-tables-splits/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

### 5.1. Chuỗi lệnh kiểm tra bắt buộc (chạy 1 lần bởi `@verifier` tại `cwd: web/`)
```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn`, `wc -l`, `git diff -U0` — **không dùng `rg`**.
- **Số lượng test kỳ vọng:** **`82/82` pass** (`22/22` `test-admin-contracts.mjs` + `43/43` `test-domain-services.ts` + `9/9` `test-sales-policy-engine.ts` + `8/8` `test-quotes.ts`), `0 fail`, `0 skipped`.
- **`pnpm seo:release-check`:** `Exit code 0` (`SEO_RELEASE_CHECK_OK`).

### 5.2. Kiểm tra UI `/browser` (6 tổ hợp: `393px` / `480px` / `1440px` × Light & Dark)
Kiểm tra trực quan và đo thực tế trên `localhost:3001` cho **3 bề mặt trọng điểm đã sửa**:
1. **Chi tiết 1 dự án (`/projects/starlake-the-prime-k8ct1`):**
   - **Tab Financial Lab (`SplitPane` + `DataTableShell`):**
     - `393px` & `480px`: Bảng `"Bảng so sánh chi phí vốn & nghĩa vụ định kỳ"` và bảng lộ trình thanh toán (`FinancialLabPolicyScheduleCard`) hiển thị thanh gợi ý *"Vuốt ngang để xem đủ cột →"* + gradient mờ mép phải, kéo ngang mượt mà không tràn chiều rộng trang (`scrollWidth <= innerWidth`), cột đầu tiên giữ `sticky` đúng nền ở cả Light & Dark.
     - `1440px`: `SplitPane` chia gọn 5:7, `0` cắt mép phải.
   - **Tab Mặt bằng căn hộ (`FloorPlanBlock` + `FloorPlanViews` `SpecGrid`):**
     - `393px` & `480px`: Khối thông số (`SpecGrid`) hiển thị `Giá tham khảo` và `Đơn giá / m²` sạch sẽ, **không đụng chữ, không tràn khung phải**, header bản vẽ và nút `Phóng to` không bị cắt.
     - `1440px`: Giữ đúng bố cục Sidebar trái (`4` cột) + Bản vẽ phải (`8` cột).
2. **`/projects/compare` (`ComparisonTableGroups`):**
   - Cuộn dọc ở `1440px` và `393px`: xác nhận `<thead>` **vẫn giữ `sticky top-[68px]`** (không bị vô hiệu bởi `overflow-x-auto`), các ô dự án trên mobile không tràn chữ.
3. **1 bài viết `/expert-insights/<slug>` có bảng Markdown (nếu có trong mock/D1):**
   - Xác nhận bảng trong bài viết bọc `DataTableShell framed`, `0` tràn trang ở `393px` / `480px` / `1440px` × Light/Dark.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc **`REJECT`** nếu phát hiện bất kỳ hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ `21` test cũ `test-admin-contracts.mjs`, `43` test `test-domain-services.ts`, `9` test `test-sales-policy-engine.ts`, `8` test `test-quotes.ts` giữ nguyên pass + Test 22 mới (`82/82`).
- [ ] **Không skip/tắt test:** Không có `.skip(`, `.todo(`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không phá `sticky thead` & hợp đồng `test-quotes.ts`:** `ComparisonTableGroups.tsx` giữ nguyên `overflow-x-clip` và không dùng `DataTableShell`; `PublicQuoteView.tsx` giữ `scrollerClassName="overflow-x-auto"`, `0` hit `text-white`, `bg-white`, `rounded-full`, `internalNote`, `@/server/`.
- [ ] **Không sửa ngoài 9 file `OWNS`** (và `report.md`).
- [ ] **Số liệu trong `report.md` đo thực tế bằng `wc -l` và `git diff -U0`.**

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** rồi dán nguyên khối sau:

```text
/swarm Đọc và thực thi SPEC L3 tại specs/2026-12-20-layout-migrate-tables-splits/spec.md (áp dụng skill run-spec).
Tạo đúng 2 worker độc lập trên Gemini Helium Medium (@tables cho Lane 1 với 6 file OWNS và @splits-specs cho Lane 2 với 3 file OWNS — 0 file dùng chung, 0 phụ thuộc chéo).
Giữ nguyên 100% mọi diff sẵn có (SPEC L1 + L2) trong workspace và KHÔNG sửa bất kỳ file nào ngoài 9 file OWNS ở Mục 4 (không chạm package.json, data-table-shell.tsx, layout-compositions.tsx, FinancialLabControlsPanel.tsx, test-quotes.ts).
Chú ý 2 ràng buộc quan trọng: (1) ComparisonTableGroups.tsx tuyệt đối giữ overflow-x-clip và sticky top-[68px], KHÔNG bọc DataTableShell; (2) PublicQuoteView.tsx giữ scrollerClassName="overflow-x-auto" để bảo toàn test-quotes.ts 8/8.
Workers chỉ chạy eslint cục bộ trên file của mình (Lane 1 chạy thêm test-admin-contracts.mjs 22/22 và test-quotes.ts 8/8), KHÔNG chạy pnpm build hay pnpm typecheck song song; giữ báo cáo [done] ngắn gọn (<= 250 từ) kèm số dòng đo bằng wc -l / git diff -U0.
Pin @verifier chạy trên model KHÁC với workers (Claude Sonnet 5.5 hoặc Gemini Neon Medium), chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check — kỳ vọng 82/82 tests), kiểm tra /browser 393px/480px/1440px Light + Dark trên /projects/starlake-the-prime-k8ct1 (Financial Lab + Mặt bằng), /projects/compare và /expert-insights theo Mục 5.2, kiểm tra Anti-Test-Gaming Mục 6, rồi ghi báo cáo đầy đủ vào specs/2026-12-20-layout-migrate-tables-splits/report.md. Không commit, không deploy.
```
