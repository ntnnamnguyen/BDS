# EXECUTION REPORT: F1 — Kiến trúc Workbench 3 tầng cho Financial Lab, `VndCurrencyInput`, Mốc thời gian linh hoạt & `DataTableShell` tự động Mở rộng toàn site

> **SPEC nguồn:** `specs/2026-12-21-financial-lab-workbench-and-expandable-tables/spec.md`
> **Ngày hoàn tất:** `2026-12-21 12:15`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: Workers `Gemini Helium (High)` (`@primitives-policy-timing`, `@finlab-workbench-ui`)
> - Verifier (`@verifier`): `Gemini Neon (High)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đã đối chiếu trực tiếp với `git status --short`, `git diff -U0` và `wc -l` tại gốc repo `BDS`. Tổng diff cuối: `12 files changed, 1586 insertions(+), 813 deletions(-)` + 1 file tạo mới `vnd-currency-input.tsx`.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/components/ui/vnd-currency-input.tsx` *(tạo mới, 180 dòng)* | `@primitives-policy-timing` | `L1-L180` | `VndCurrencyInputProps` & `VndCurrencyInput` (`"use client"`), `<input type="text" inputMode="numeric">`, định dạng dấu chấm hàng nghìn vi-VN khi gõ/dán giữ vị trí con trỏ, hậu tố `đ`, `allowEmpty` → `null`, `compactHint`, clamp min/max | `Có` |
| `web/src/components/ui/data-table-shell.tsx` *(251 dòng)* | `@primitives-policy-timing` | `L3`, `L6-L12`, `L27-L31`, `L87-L91`, `L94`, `L144-L147`, `L162-L182`, `L208-L248` | Mở rộng `expandable`, `alwaysShowExpand`, `expandTitle`, `expandSubtitle`, `renderExpanded`; tự hiện nút `Mở rộng` (`Maximize2`) khi tràn ngang hoặc `alwaysShowExpand`; `<Dialog>` full-screen `< sm` (`h-[100dvh]`) & `sm:max-w-6xl` chỉ mount khi mở; giữ `stickyFirstColumn`/`darkSurface`; 0 `@container` trên sticky | `Có` |
| `web/src/features/projects/schemas.ts` *(1042 dòng)* | `@primitives-policy-timing` | `L384` | Thêm `timingLabel: z.string().trim().max(120).optional()` vào `financialLabInstallmentSchema` | `Có` |
| `web/src/features/investment/payment-comparison.ts` *(286 dòng)* | `@primitives-policy-timing` | `L16` | Thêm `timingLabel?: string` vào `ProjectPaymentInstallmentMilestone` | `Có` |
| `web/src/features/investment/policy-engine.ts` *(1432 dòng)* | `@primitives-policy-timing` | `L1207-L1214`, `L1220`, `L1223-L1266`, `L1301`, `L1307`, `L1351-L1373`, `L1391`, `L1393-L1394` | Export `LegacySalesPolicyOverrides`; mở rộng `buildLegacySalesPolicyFromFinancialLab(data, overrides?)` clamp hữu hạn 5 tham số override; sửa timing đợt legacy dùng `label` (`timingLabel?.trim()` hoặc `Ký HĐMB`/`Tháng N`), bỏ `milestoneEvent: item.label` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/financial-lab/InstallmentMilestonesFields.tsx` *(139 dòng)* | `@primitives-policy-timing` | `L7`, `L113-L134` | Thêm ô `"Mốc hiển thị (tuỳ chọn)"` (`maxLength={120}`); sau vòng reject `#67→#68` dùng `setOptionalProp` để xóa key khi rỗng, vượt qua `TS2322` | `Có` |
| `web/scripts/test-sales-policy-engine.ts` *(752 dòng)* | `@primitives-policy-timing` | `L650-L752` *(append-only, `+103/-0`)* | Thêm 1 test mới cuối file kiểm chứng `timingLabel`, fallback `"Ký HĐMB"`/`"Tháng 6"`, 5 overrides & tương thích ngược; không sửa/xóa dòng `1-649` | `Có` |
| `web/src/features/projects/blocks/ProjectDetailTabs.tsx` *(319 dòng)* | `@finlab-workbench-ui` | `L148-L155`, `L220-L223` | Xóa `flTab` khỏi `nextParams` và tăng `unitSelectionNonce` trong `handleSelectTab` (khi `nextTab === 'financial-lab'` hoặc có `unitId`) và `handleSelectUnitForFinancialLab` | `Có` |
| `web/src/features/projects/blocks/BlockRenderer.tsx` *(100 dòng)* | `@finlab-workbench-ui` | `L81` | Truyền `unitSelectionNonce={unitSelectionNonce}` vào `<FinancialLabBlock />` | `Có` |
| `web/src/features/projects/blocks/FinancialLabBlock.tsx` *(712 dòng)* | `@finlab-workbench-ui` | `L50`, `L60`, `L108-L109`, `L183-L224`, `L514-L606`, `L615-L694` | Render-time sync `prevUnitSelectionNonce` reset `activeMode="payment"` + re-sync unit; truyền `overrides` vào `buildLegacySalesPolicyFromFinancialLab` khi `!salesPolicy`; bố cục Workbench 3 tầng (`layout="bar"`) cho `payment`, giữ `SplitPane ratio="5-7"` (`layout="sidebar"`) cho `stress` | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` *(838 dòng)* | `@finlab-workbench-ui` | `L48-L49`, `L98-L99`, `L144`, `L212-L762` | Hỗ trợ `layout="bar"` (hàng lõi 3 cột + nút `Tùy chỉnh giả định` thẳng đáy `sm:items-end`, ẩn `CK TT sớm`/`Ân hạn` khi `hasOfficialSalesPolicy`, bỏ chọn 3 phương án lặp) & `layout="sidebar"`; dùng `<VndCurrencyInput>` cho cả 4 ô VNĐ; nâng `text-[10px]`/`text-[11px]` → `text-[12px]`; giữ toàn bộ contract selectors | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` *(728 dòng)* | `@finlab-workbench-ui` | `L3-L72`, `L154`, `L258-L726` | Nhánh `payment` Workbench Tầng 2 full-width 6 cột (kicker + `r =`, `<h3>` 1 dòng, indicator vuông `rounded-[4px]` + `CheckCircle2`, cột 1 `min-w-[180px]`, badges `whitespace-nowrap`, header cột 3-6 ngắt 2 dòng, `expandTitle`) + Tầng 3 lưới 8/4 (`lg:col-span-8` schedule + `lg:col-span-4 lg:sticky lg:top-24` cột Quyết định & Rủi ro, 0 `@container` trên sticky); giữ `<DataTableShell>` & `<ScenarioShareBar heading="Chia sẻ kịch bản qua Zalo" ... />` | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx` *(390 dòng)* | `@finlab-workbench-ui` | `L7`, `L17-L378` | Tương thích ngược 100% `PublicQuoteView.tsx` (props mới optional); dải chọn nhanh phương án (`ScrollRail`); ẩn động cột `NH giải ngân` khi `bankAmount <= 0`; gộp `2% KPBT` thành dòng phụ Bronze khi `kpbtInstallmentCount <= 1`; `alwaysShowExpand` + `renderExpanded` bung bảng tách cột KPBT & toggle `Theo từng đợt / Gom theo năm` trong Dialog; guard `resolveTimingLabel` chống lặp `timingLabel === label` | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(toàn bộ 13 file trong `git status --short` đều thuộc `OWNS` của Lane 1 / Lane 2; thư mục `specs/2026-12-21-financial-lab-workbench-and-expandable-tables/` chứa `spec.md` và `report.md` này).*
- **Đối chiếu báo cáo worker (`#64`, `#65`, `#68`):** Khớp 100% file path và số dòng `1-based` với `git diff -U0` / `wc -l`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Lượt chạy cuối sau fix `#68` bởi `@verifier` tại `cwd: web/`; toàn bộ lệnh đạt `EXIT=0`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `prisma generate` (135ms), `cf workers types` (`.cloudflare/types/index.d.ts`), `tsc --noEmit` (0 errors) |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` (0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `Exit code 0` — **89/89 tests passed, 0 failed, 0 skipped, 0 todo** (`test-admin-contracts.mjs`: 22/22; `test-domain-services.ts`: 44/44; `test-sales-policy-engine.ts`: **10/10**, +1 test append-only; `test-quotes.ts`: 8/8; `test-layout-contracts.mjs`: 5/5) |
| `pnpm build` | `PASS` | `Exit code 0` — `vinext` / Vite 8 build complete (5 bundle stages: `2.71s`, `3.11s`, `3.17s`, `4.23s`, `2.54s`), full route tree generated |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `Exit code 0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=financial-lab,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=stress,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living,/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=floor-plan --viewports=360,393,1440` | `PASS` | `Exit code 0` — `Summary: 30/30 combos passed (5 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| Kiểm tra bảng 6 cột trên `1440px` (Playwright Light & Dark) | `PASS` | `Exit code 0` — LIGHT & DARK đều `columnCount=6`, `scrollerClientWidth=1142`, `scrollerScrollWidth=1142`, `tableScrollWidth=1142`, `noOverflow=true` (`scrollWidth <= clientWidth`) |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` theo phạm vi SPEC |

---

## 3. Kiểm tra UI & Bất biến bố cục Playwright (`pnpm layout:check`)

- **Lượt 1 — Bộ 10 route chuẩn (`pnpm layout:check`):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact` (`60/60` combos PASS).
- **Lượt 2 — 5 route F1 ở `360px` / `393px` / `1440px`:** `?tab=financial-lab` (`payment`), `?tab=financial-lab&flTab=stress`, `?tab=financial-lab&flTab=living`, `?tab=pricing`, `?tab=floor-plan` (`30/30` combos PASS).
- **Đo trực tiếp bảng so sánh Tầng 2 (`FinancialLabResultsPanel.tsx`) tại `1440px` (Light & Dark):** đủ 6 cột (`Phương án & Trạng thái`, `Giá thực trả`, `Vốn tự có (BG / Tổng)`, `Chi phí thực quy đổi (PV)`, `LS quy đổi chiết khấu`, `Trả NH sau ân hạn`), `scrollerScrollWidth=1142 === scrollerClientWidth=1142` (`noOverflow=true`).
- **Vi phạm bố cục / tràn ngang / lỗi console ở tất cả 90 combo Playwright:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (Workbench 3 tầng, `VndCurrencyInput`, `DataTableShell` Mở rộng, 6 cột `1440px`) |
| :--- | :---: | :---: | :--- |
| `360px` | `PASS` | `PASS` | 5/5 route F1 PASS — `VndCurrencyInput`, thanh `Tùy chỉnh giả định`, `DataTableShell` & nút `Mở rộng` không tràn ngang |
| `393px` | `PASS` | `PASS` | 10/10 route chuẩn + 5/5 route F1 PASS |
| `480px` | `PASS` | `PASS` | 10/10 route chuẩn PASS |
| `1440px` | `PASS` | `PASS` | 10/10 route chuẩn + 5/5 route F1 PASS; bảng so sánh Tầng 2 hiển thị trọn 6 cột `1142px / 1142px` không tràn ngang |

---

## 4. Kết quả kiểm định chống gian lận test & Hợp đồng tĩnh (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (`web/scripts/test-sales-policy-engine.ts` chỉ có duy nhất 1 hunk append `@@ -649,0 +650,103 @@`, 0 dòng xóa; số test tăng `88 → 89`).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (0 kết quả trên toàn bộ dòng `+` của `git diff -U0`).
- [x] Không mock giả kết quả nghiệp vụ cốt lõi.
- [x] Không thêm `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (0 kết quả trên toàn bộ 13 file).
- [x] Đã đối chiếu trực tiếp file path + số dòng ở Mục 1 với `git diff -U0` và `wc -l`.
- [x] **Xác minh hợp đồng TypeScript Mục 4.0 & hợp đồng tĩnh Mục 3, 5:**
  - `VndCurrencyInputProps`, `DataTableShellProps`, `LegacySalesPolicyOverrides` + `buildLegacySalesPolicyFromFinancialLab(data, overrides?)` khớp 100% giữa Lane 1 và Lane 2.
  - 0 `text-white` / `bg-white` / `rounded-full` / `@container` / `text-[10px]` / `text-[11px]` trên toàn bộ 8 file UI kiểm soát (`vnd-currency-input.tsx`, `data-table-shell.tsx`, `ProjectDetailTabs.tsx`, `BlockRenderer.tsx`, `FinancialLabBlock.tsx`, `FinancialLabControlsPanel.tsx`, `FinancialLabResultsPanel.tsx`, `FinancialLabPolicyScheduleCard.tsx`).
  - `FinancialLabControlsPanel.tsx`: giữ `max={100}` (`L261`), `"Vượt mức chuẩn dự án"` (`L279`), `bg-tlc-pine-tint` (`L527`, `L731`, `L785`), `triggerFit="truncate"` (`L831`), `<ChevronDown>` + `appearance-none pr-9` (`L168`, `L185`, `L422`, `L427`).
  - `FinancialLabResultsPanel.tsx`: giữ `<DataTableShell` (`L432`), `heading="Chia sẻ kịch bản qua Zalo"` (`L258`), `bordered` (`L259`), `fullWidthFirst` (`L260`), `leadingAction={` (`L267`), `<SummaryImageButton` (`L268`), `PrivateContactFormClient` với `triggerFit="truncate"` (`L689-L705`).
  - `FinancialLabPolicyScheduleCard.tsx`: props mới hoàn toàn optional, giữ tương thích ngược 100% với `PublicQuoteView.tsx` (`test-quotes.ts` 8/8 pass, `tsc --noEmit` 0 lỗi).

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- **#67 → #68:** `@verifier` reject `@primitives-policy-timing` do 1 lỗi `TS2322` tại `InstallmentMilestonesFields.tsx:123` (gán `timingLabel: undefined` không hợp lệ với index signature `[x: string]: JsonValue` từ `.catchall(jsonValueSchema)`). Worker sửa sang `setOptionalProp(item, "timingLabel", ...)` ở `#68`; tái kiểm chứng toàn bộ gate đạt `0` lỗi và `100%` PASS.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. **Màu số `Tổng vốn tự có` ở Tầng 3 (`FinancialLabResultsPanel.tsx:679`):** Đang dùng `valueClassName="font-mono text-sm font-semibold text-tlc-pine"` nằm ngay dưới `Giá thực trả` (`text-tlc-ink` ở `L671`). Theo `DESIGN_SYSTEM.md` §2.1 (*Color Role Contract*), con số tĩnh nên dùng `text-tlc-ink` (giống cột `Giá thực trả`); có thể cân nhắc chuẩn hóa ở đợt polish nhỏ tiếp theo nếu muốn đồng nhất tuyệt đối.
  2. **Trải nghiệm nhập & gõ nhanh trên `VndCurrencyInput` (`web/src/components/ui/vnd-currency-input.tsx:86-139`):** Đã xử lý giữ vị trí con trỏ theo số chữ số trước caret (`useLayoutEffect` + `findCaretPositionForDigitCount`) và chỉ clamp `min` ở `onBlur` (tránh kẹt khi xóa để gõ số mới); nên thử thực tế trên trình duyệt di động (iOS Safari / Android Chrome với `inputMode="numeric"`) để xác nhận IME không nhảy con trỏ khi dán/sửa giữa chuỗi.
  3. **Trạng thái `alwaysShowExpand` của `FinancialLabPolicyScheduleCard` trên `PublicQuoteView.tsx`:** Do `FinancialLabPolicyScheduleCard` đặt `alwaysShowExpand` mặc định (`L351`), trang báo giá công khai `/q/[code]` cũng sẽ tự có nút `Mở rộng` bung bảng tách riêng cột KPBT + nút chuyển `Theo từng đợt / Gom theo năm` — hành vi này có lợi cho người xem báo giá, nhưng nên xác nhận nhanh trên 1 báo giá thật để đảm bảo Dialog không ảnh hưởng luồng in/PDF (`@media print`).
