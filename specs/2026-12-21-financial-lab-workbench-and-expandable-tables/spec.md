# SPEC: F1 — Kiến trúc Workbench 3 tầng cho Financial Lab, `VndCurrencyInput`, Mốc thời gian linh hoạt & `DataTableShell` tự động Mở rộng toàn site

> **Trạng thái:** `DONE` *(Report PASS 2026-12-21 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-21`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 worker độc lập + 1 `@verifier` khác model)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 360px / 393px / 480px / 1440px · Light + Dark trên trang dự án, tab Financial Lab 3 chế độ, Pricing & bài viết)`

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

**Lý do chọn chế độ cho SPEC này:** Nhóm nền tảng (`VndCurrencyInput`, `DataTableShell` tự động Mở rộng, schema/engine mốc thời gian & legacy override, Admin editor, unit test) thuộc `Lane 1` (7 file) và nhóm giao diện Workbench 3 tầng Financial Lab + sửa reset `flTab` khi nhảy từ Mặt bằng thuộc `Lane 2` (6 file) hoàn toàn không sửa chung file; hợp đồng TypeScript dùng chung được khóa cứng ở Mục 4.0 để 2 worker chạy `/swarm` song song an toàn.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

#### Hạng mục A — Ô nhập tiền VNĐ chống đếm số 0 (`VndCurrencyInput`)
- Tạo component dùng chung `web/src/components/ui/vnd-currency-input.tsx` (`"use client"`):
  - Dùng `<input type="text" inputMode="numeric" />` tự động định dạng dấu chấm hàng nghìn chuẩn Việt Nam (`64.500.000.000`, `55.000.000`) ngay khi gõ và hỗ trợ dán chuỗi chứa dấu chấm/phẩy/chữ `đ`.
  - Hiển thị hậu tố mảnh `đ` ở mép phải ô input (`pointer-events-none text-xs text-tlc-muted`).
  - Hỗ trợ chế độ **nullable** (`allowEmpty?: boolean`) cho 2 ô ngân sách (`Không giới hạn`) và dòng đọc rút gọn tùy chọn (`showCompactHint?: boolean`, hiển thị `= 64,5 tỷ` / `= 55 tr/tháng` bằng `formatCompactVnd`, chỉ hiện khi có số > 0).
- Áp dụng `VndCurrencyInput` thay thế cho cả **4 ô nhập VNĐ** trong `FinancialLabControlsPanel.tsx` (`Giá trị căn`, `Giá thuê / tháng`, `Vốn tự có tối đa`, `Trả góp / tháng tối đa`).

#### Hạng mục B — Tính năng `Mở rộng bảng` dùng chung toàn dự án ngay trong `<DataTableShell>`
- Nâng cấp `web/src/components/ui/data-table-shell.tsx`:
  - Giữ nguyên `ResizeObserver` phát hiện tràn ngang (`scrollState.isOverflowing`).
  - Khi `expandable` khác `false` **và** (`scrollState.isOverflowing` hoặc `alwaysShowExpand === true`), thanh công cụ mảnh phía trên bảng tự động hiển thị nút **`Mở rộng`** (icon `Maximize2` 14px + chữ `Mở rộng`, `rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 text-xs font-medium text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine`) ngay cạnh gợi ý `Vuốt ngang để xem đủ cột →`.
  - Nhờ đó **toàn bộ các bảng công khai dùng `<DataTableShell>`** (`PricingBlock`, `FinancialLabResultsPanel`, `FinancialLabPolicyScheduleCard`, `PublicQuoteView`, bảng bài viết) đều tự có nút `Mở rộng` khi bị tràn ngang trên Mobile/Tablet/Desktop.
  - Khi bấm `Mở rộng`, mở `<Dialog>` (`@/components/ui/dialog`):
    - **Trên Mobile (`< sm`):** Bung toàn màn hình (`h-[100dvh] max-h-[100dvh] w-screen max-w-none rounded-none p-3 sm:p-6`) để thu hồi trọn lề ngang cho khách xem bảng thoải mái (đặc biệt khi xoay ngang máy).
    - **Trên Desktop (`≥ sm`):** Bung rộng `sm:h-auto sm:max-h-[90dvh] sm:w-[96vw] sm:max-w-6xl sm:rounded-[4px]` hiển thị trọn vẹn các cột.
    - Chỉ mount nội dung bảng trong Dialog khi `isExpanded === true`.
    - Hỗ trợ `renderExpanded?: () => ReactNode` (nếu không truyền thì render lại `children` trong khung cuộn ngang thoáng có `stickyFirstColumn`).

#### Hạng mục C — Mốc thời gian theo tháng + cho phép nhập chữ tự do & Sửa lỗi đồng bộ Legacy Policy
- **Schema & Admin Editor (`schemas.ts`, `payment-comparison.ts`, `InstallmentMilestonesFields.tsx`):**
  - Thêm trường tùy chọn `timingLabel: z.string().trim().max(120).optional()` vào `financialLabInstallmentSchema` và `ProjectPaymentInstallmentMilestone`.
  - Trong `InstallmentMilestonesFields.tsx`, thêm ô nhập `"Mốc hiển thị (tuỳ chọn)"` (placeholder: `"VD: Tháng 6 hoặc Dự kiến 12/2029"`).
- **Engine (`policy-engine.ts`):**
  - Mở rộng `buildLegacySalesPolicyFromFinancialLab(data, overrides?)` nhận tham số tùy chọn `LegacySalesPolicyOverrides` (`earlyDiscountPercent?`, `gracePeriodMonths?`, `maxLtvPercent?`, `floatingInterestRate?`, `loanTermYears?`) — giữ tương thích ngược 100% khi không truyền `overrides`.
  - Sửa lỗi trùng dữ liệu cột `Đợt` / `Mốc thời gian` ở `installment` legacy (`L1299–L1311`): không gán `milestoneEvent: item.label` nữa; nếu có `item.timingLabel?.trim()` thì truyền vào `timing.label`, ngược lại hiển thị theo tháng (`item.monthOffset === 0 ? "Ký HĐMB" : "Tháng ${item.monthOffset}"`).
- **Sửa 2 lỗi ẩn trong `FinancialLabBlock.tsx` & `ProjectDetailTabs.tsx`:**
  1. **Lỗi ẩn #1 (Sửa `CK TT sớm` / `Ân hạn` ở Tab 1 không đổi bảng):** Khi `!salesPolicy` (chế độ legacy), truyền `overrides` (`earlyDiscountPercent`, `gracePeriodMonths`, `maxLtvPercent: ltvPercent`, `floatingInterestRate`, `loanTermYears`) vào `buildLegacySalesPolicyFromFinancialLab` để sửa số là Bảng so sánh & Lộ trình thanh toán cập nhật tức thì. Khi `salesPolicy !== null` (CSBH chính thức từ Admin), truyền `hasOfficialSalesPolicy={true}` xuống `FinancialLabControlsPanel` để ẩn 2 ô `CK TT sớm` & `Ân hạn` trong Tab 1 (tránh gây hiểu nhầm sửa được mà bảng không đổi).
  2. **Lỗi ẩn #2 (Nhảy từ Mặt bằng / Căn nổi bật sang `Tính dòng tiền` không reset `flTab`):** Trong `ProjectDetailTabs.tsx`, khi chạy `handleSelectUnitForFinancialLab` hoặc nhận sự kiện `hanoi-estate:select-project-tab` với `tab === "financial-lab"`, xóa tham số `flTab` khỏi URL và tăng `unitSelectionNonce`. Truyền `unitSelectionNonce` qua `BlockRenderer.tsx` vào `FinancialLabBlock.tsx` để khi `unitSelectionNonce` đổi (kể cả cùng 1 căn), `FinancialLabBlock` tự đặt lại `activeMode = "payment"` (không dùng `useEffect` setState).

#### Hạng mục D — Kiến trúc Workbench 3 tầng cho Tab 1 (`Dòng tiền thanh toán`) & Tối ưu cột bảng
- **Giữ nguyên thứ tự 3 tab:** `1. Dòng tiền thanh toán` (`payment`) · `2. Stress-test lãi suất` (`stress`) · `3. Chi phí khi ở` (`living` — Đang hoàn thiện).
- **Giữ nguyên bố cục `SplitPane ratio="5-7"` cho Tab 2 (`stress`)** (nâng cấp thêm `VndCurrencyInput` cho Giá căn và Giá thuê).
- **Chuyển Tab 1 (`payment`) sang kiến trúc Workbench 3 tầng (tối ưu trải nghiệm bấm từ Mặt bằng vào xem ngay):**
  - **Tầng 1 — Thanh thiết lập gọn `12/12` (`FinancialLabControlsPanel` với `layout="bar"`):**
    - Hàng lõi 3 cột (`grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start`): `Chọn căn / loại hình` (`lg:col-span-4`) · `Giá trị căn` dùng `VndCurrencyInput` (`lg:col-span-4`) · `Tỷ lệ vay HTLS` slider + khoản vay (`lg:col-span-4`).
    - Dưới hàng lõi là thanh bật/tắt gọn **`Tùy chỉnh giả định`** (nút trạng thái mở dùng `bg-tlc-pine-tint border-tlc-pine text-tlc-pine`, đóng dùng `bg-tlc-surface border-tlc-border text-tlc-ink`) kèm chuỗi tóm tắt 1 dòng (`Ân hạn 24T · Thả nổi 10,5% · Kỳ hạn 20 năm · r = 6.0%`).
    - Khi mở `Tùy chỉnh giả định`, hiển thị lưới 2–4 cột **thẳng đáy tuyệt đối (`sm:items-end`)** gồm các tham số phụ (`Ân hạn`, `CK TT sớm` khi `!hasOfficialSalesPolicy`, `LS thả nổi`, `Kỳ hạn`, `Chi phí vốn r`, `Chế độ đánh giá vay HTLS`, `Vốn tự có tối đa`, `Trả góp / tháng tối đa` dùng `VndCurrencyInput`).
    - **Bỏ hoàn toàn khối `Phương án muốn thẩm định sâu` bị lặp** ở Tab 1 (giữ sạch 1 nguồn chọn duy nhất ở Tầng 2 + thanh đổi nhanh ở Tầng 3).
  - **Tầng 2 — Bảng so sánh 3 phương án FULL-WIDTH `12/12` (`FinancialLabResultsPanel`):**
    - Đưa `Chi phí cơ hội r = 6.0%/năm` lên cùng hàng kicker (`Đối chiếu 3 phương án thanh toán`), để `<h3>` `Bảng so sánh chi phí vốn & nghĩa vụ định kỳ` đứng độc lập 1 dòng toàn chiều rộng; thêm dòng hướng dẫn ngắn `"Chọn một phương án bên dưới để xem lộ trình thanh toán chi tiết."`.
    - Mỗi dòng có dấu radio/chọn trực quan bên trái tên phương án; cột 1 `min-w-[180px]`, toàn bộ badge trạng thái (`Khuyến nghị phù hợp`, `Tối ưu chi phí vốn`, `Khả thi`, `Vượt ngân sách`) đặt `whitespace-nowrap` không bao giờ vỡ dòng; tiêu đề cột 3–6 ngắt 2 dòng gọn (`Vốn tự có` / `(BG / Tổng)`, `Chi phí thực` / `quy đổi (PV)`, `LS quy đổi` / `chiết khấu`, `Trả NH` / `sau ân hạn`).
    - Truyền `expandTitle="Bảng so sánh chi phí vốn & nghĩa vụ định kỳ"` cho `<DataTableShell>` (tự hiện nút `Mở rộng` khi tràn ngang trên Mobile/Tablet; trên Desktop `1440px` bung trọn 6 cột không cần cuộn ngang).
  - **Tầng 3 — Lộ trình thanh toán & Cột Quyết định (Lưới `8/4` cân bằng `grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start`):**
    - **Cột trái (`lg:col-span-8 min-w-0`) — `FinancialLabPolicyScheduleCard`:**
      - Khi có `schemes.length > 1`, hiển thị **dải chọn nhanh phương án** dạng nút gọn (`rounded-[4px]`, active `bg-tlc-pine-tint border-tlc-pine text-tlc-pine`) ngay đầu thẻ để khách đổi lịch giữa 3 phương án tại chỗ mà không phải cuộn ngược lên Tầng 2.
      - **Ẩn động cột `NH giải ngân`** khi `scheduleTotals.bankAmount <= 0` (cả ở `Theo từng đợt` lẫn `Gom theo năm`).
      - **Tối ưu cột `2% KPBT`:** Khi KPBT chỉ xuất hiện ở `≤ 1` đợt (chế độ bảng gọn), gộp KPBT thành dòng phụ màu Bronze ngay dưới `Tổng đợt` (`gồm 432,7 tr KPBT`) và dưới `Tổng cộng` — giảm bảng còn **4–5 cột siêu thoáng**, cột `Đợt` đặt `min-w-[155px]` không còn vỡ 4–5 dòng. Khi bấm **`Mở rộng`** (qua `renderExpanded` của `<DataTableShell>`), bung đầy đủ bảng **tách riêng cột `2% KPBT`** kèm nút chuyển `Theo từng đợt / Gom theo năm` ngay trong Dialog.
      - Guard dự phòng hiển thị mốc: nếu `row.timingLabel === row.label` thì tự hiển thị `row.monthOffset === 0 ? "Ký HĐMB" : "Tháng ${row.monthOffset}"`.
    - **Cột phải (`lg:col-span-4 min-w-0 space-y-6 lg:sticky lg:top-24`) — Cột Quyết định & Rủi ro** *(tuyệt đối không đặt `@container` trên phần tử `sticky` này)*:
      - Thẻ 1 (Tóm tắt & Hành động): tên phương án đang chọn + 2 dòng số liệu chốt (`Giá thực trả`, `Tổng vốn tự có`), nút CTA chính **`Gửi kịch bản cho cố vấn`** (`<PrivateContactFormClient triggerFit="truncate" triggerVariant="primary" triggerClassName="w-full" />`), nút phụ **`Chuyển sang Stress-test lãi suất →`**, và `<ScenarioShareBar heading="Chia sẻ kịch bản qua Zalo" ... />` (giữ `SummaryImageButton` ở `leadingAction`).
      - Thẻ 2: `Lưu ý giả định & Rủi ro`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không đảo thứ tự 3 tab (vẫn giữ `1. Dòng tiền thanh toán` → `2. Stress-test lãi suất` → `3. Chi phí khi ở`).
- Không xây bộ tính thật cho Tab 3 `Chi phí khi ở` (vẫn dùng `FinancialLabLivingPlaceholder`).
- Không sửa `PublicQuoteView.tsx` (chỉ bảo đảm `FinancialLabPolicyScheduleCard` tương thích ngược 100% khi không truyền `schemes`).
- Không sửa `web/prisma/schema.prisma`, `web/package.json`, `web/pnpm-lock.yaml`, `web/src/app/globals.css`, `web/src/app/brand-tokens.css`, hay các file test hiện có ngoài append-only 1 test mới ở cuối `web/scripts/test-sales-policy-engine.ts`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/`; giữ đúng ranh giới `"use client"`.
- [ ] **D1 & Prisma 7:** Không thay đổi Prisma schema.
- [x] **Bảo mật & RBAC:** Giữ nguyên luồng lead form (`PrivateContactFormClient`), URL share params và không lọt PII.
- [x] **UI Editorial v4, Color Role Contract (§2.1), Typography Scale (§3.1) & Layout v5 (§6):**
  - **0** `text-white`, `bg-white`, `rounded-full` trên nút/nhãn chữ (chỉ cho phép chấm/radio tròn `≤ 14px` dạng indicator hoặc dùng ô vuông `rounded-[4px]` / icon `CheckCircle2` để giữ 0 `rounded-full` tuyệt đối trong các file có contract test).
  - Sàn cỡ chữ tối thiểu `text-[12px]` (không để sót `text-[10px]` hay `text-[11px]` mới; nâng luôn `L190`, `L235`, `L268`, `L269`, `L273`, `L417`, `L418` trong `FinancialLabControlsPanel.tsx` lên `text-[12px]`).
  - Bảo toàn 100% contract tests hiện có (`test-admin-contracts.mjs` 22/22, `test-layout-contracts.mjs` 5/5, `test-quotes.ts` 8/8):
    - `DataTableShell`: không chứa `text-white`, `bg-white`, `rounded-full`; không đặt `@container` trên phần tử `sticky`.
    - `FinancialLabControlsPanel.tsx`: giữ `max={100}`, `"Vượt mức chuẩn dự án"`, `bg-tlc-pine-tint`, `triggerFit="truncate"`, `<ChevronDown>` + `appearance-none pr-9`, không chứa `text-white`/`bg-white`.
    - `FinancialLabResultsPanel.tsx`: giữ `<DataTableShell`, `<ScenarioShareBar` với `heading=`, và `SummaryImageButton` trong `leadingAction`; không đặt `@container` trên phần tử `sticky`.
    - `FinancialLabPolicyScheduleCard.tsx`: giữ `<DataTableShell`, tương thích ngược 100% với `PublicQuoteView.tsx`.
- [x] **SEO & Editorial Gate:** Không đổi `<h1>` hay metadata.

---

## 4. Hợp đồng dùng chung & Phân chia làn việc (Ownership Contract)

### 4.0. Hợp đồng TypeScript dùng chung (Khóa cứng giữa Lane 1 & Lane 2)

```ts
// 1. web/src/components/ui/vnd-currency-input.tsx
export interface VndCurrencyInputProps {
  id?: string;
  value: number | null;
  onChange: (next: number | null) => void;
  allowEmpty?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
  suffix?: string; // mặc định "đ"
  compactHint?: string | null; // tùy chọn hiển thị dòng đọc gọn bên dưới (VD: "64,5 tỷ" hoặc "55 tr/tháng")
  ariaLabel?: string;
  className?: string;
  inputClassName?: string;
}
export function VndCurrencyInput(props: VndCurrencyInputProps): JSX.Element;

// 2. web/src/components/ui/data-table-shell.tsx (mở rộng DataTableShellProps)
export interface DataTableShellProps {
  // ...các props cũ giữ nguyên...
  expandable?: boolean; // mặc định true
  alwaysShowExpand?: boolean; // mặc định false (chỉ hiện nút Mở rộng khi scrollState.isOverflowing, trừ khi bật true)
  expandTitle?: string; // tiêu đề hiển thị trong Dialog khi mở rộng
  expandSubtitle?: string;
  renderExpanded?: () => ReactNode; // nội dung bảng mở rộng tùy chỉnh (VD: bung đủ cột KPBT + nút chuyển chế độ)
}

// 3. web/src/features/investment/policy-engine.ts
export interface LegacySalesPolicyOverrides {
  earlyDiscountPercent?: number;
  gracePeriodMonths?: number;
  maxLtvPercent?: number;
  floatingInterestRate?: number;
  loanTermYears?: number;
}
export function buildLegacySalesPolicyFromFinancialLab(
  data: Readonly<FinancialLabBlockData>,
  overrides?: Readonly<LegacySalesPolicyOverrides>,
): ProjectSalesPolicyVersion;
```

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (`pnpm exec eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ build/test/Playwright về `@verifier` ở bước cuối.

### Lane 1 — `@primitives-and-policy-timing`
- **OWNS (chỉ được sửa / tạo mới 7 file sau):**
  - `web/src/components/ui/vnd-currency-input.tsx` *(tạo mới)*
  - `web/src/components/ui/data-table-shell.tsx`
  - `web/src/features/projects/schemas.ts`
  - `web/src/features/investment/payment-comparison.ts`
  - `web/src/features/investment/policy-engine.ts`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/financial-lab/InstallmentMilestonesFields.tsx`
  - `web/scripts/test-sales-policy-engine.ts` *(append-only cuối file, không sửa/xóa test cũ)*
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 2, `PublicQuoteView.tsx`, `globals.css`, `brand-tokens.css`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test khác ngoài append cuối `test-sales-policy-engine.ts`.
- **DONE MEANS:**
  - `vnd-currency-input.tsx`: format dấu chấm hàng nghìn khi gõ/dán, `inputMode="numeric"`, xử lý `allowEmpty`, hậu tố `đ`, tùy chọn `compactHint`, 0 `text-white`/`bg-white`/`rounded-full`.
  - `data-table-shell.tsx`: giữ toàn bộ tính năng cũ (`darkSurface`, `stickyFirstColumn`, `framed`), bổ sung nút `Mở rộng` (`Maximize2`) tự hiện khi tràn ngang (hoặc `alwaysShowExpand`), mở `<Dialog>` full-screen trên `< sm` và `max-w-6xl` trên `≥ sm`, hỗ trợ `expandTitle`/`expandSubtitle`/`renderExpanded`, chỉ mount Dialog body khi mở, 0 `text-white`/`bg-white`/`rounded-full`, không đặt `@container` trên `sticky`.
  - `schemas.ts` & `payment-comparison.ts`: thêm `timingLabel?: string` cho milestone.
  - `policy-engine.ts`: `buildLegacySalesPolicyFromFinancialLab` hỗ trợ `overrides?: Readonly<LegacySalesPolicyOverrides>` và không lặp `item.label` vào `timingLabel` (ưu tiên `item.timingLabel?.trim()`, fallback `monthOffset === 0 ? "Ký HĐMB" : "Tháng ${monthOffset}"`).
  - `InstallmentMilestonesFields.tsx`: thêm ô nhập `"Mốc hiển thị (tuỳ chọn)"` (placeholder `"VD: Tháng 6 hoặc Dự kiến 12/2029"`).
  - `test-sales-policy-engine.ts`: append 1 test mới cuối file kiểm chứng `timingLabel` tự do + fallback tháng + `overrides` (`earlyDiscountPercent`, `gracePeriodMonths`) trong `buildLegacySalesPolicyFromFinancialLab`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Lane 2 — `@financial-lab-workbench-ui`
- **OWNS (chỉ được sửa 6 file sau):**
  - `web/src/features/projects/blocks/ProjectDetailTabs.tsx`
  - `web/src/features/projects/blocks/BlockRenderer.tsx`
  - `web/src/features/projects/blocks/FinancialLabBlock.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, `PublicQuoteView.tsx`, `globals.css`, `brand-tokens.css`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test trong `web/scripts/`.
- **DONE MEANS:**
  - `ProjectDetailTabs.tsx` & `BlockRenderer.tsx`: khi nhảy sang `financial-lab` từ `FloorPlanBlock` hoặc sự kiện `hanoi-estate:select-project-tab`, xóa `flTab` khỏi URL, tăng `unitSelectionNonce`, và truyền `unitSelectionNonce` vào `FinancialLabBlock`.
  - `FinancialLabBlock.tsx`: reset `activeMode` về `"payment"` + re-sync unit khi `unitSelectionNonce` thay đổi (không `useEffect` setState); truyền `overrides` vào `buildLegacySalesPolicyFromFinancialLab` khi `!salesPolicy`; truyền `hasOfficialSalesPolicy={Boolean(salesPolicy)}` và CTA props cần thiết; giữ 3 tab đúng thứ tự `payment`/`stress`/`living`; dùng bố cục Workbench 3 tầng cho `payment` và giữ `<SplitPane ratio="5-7">` cho `stress`.
  - `FinancialLabControlsPanel.tsx`: hỗ trợ `layout="bar"` (Tab 1 gọn 1 hàng + nút mở panel `Tùy chỉnh giả định` thẳng đáy `sm:items-end`, ẩn `CK TT sớm`/`Ân hạn` khi `hasOfficialSalesPolicy`, bỏ khối chọn 3 phương án bị lặp) và `layout="sidebar"` (Tab 2 Stress-test); dùng `<VndCurrencyInput>` cho cả 4 ô VNĐ; bảo toàn `max={100}`, `"Vượt mức chuẩn dự án"`, `bg-tlc-pine-tint`, `triggerFit="truncate"`, `<ChevronDown>` + `appearance-none pr-9`; nâng toàn bộ `text-[10px]`/`text-[11px]` trong file lên `text-[12px]`; 0 `text-white`/`bg-white`/`rounded-full`.
  - `FinancialLabResultsPanel.tsx`: ở `payment`, Tầng 2 Bảng so sánh full-width `12/12` (tiêu đề 1 dòng + `Chi phí cơ hội` cùng hàng kicker + cột 1 `min-w-[180px]` + radio/chọn trực quan + badge `whitespace-nowrap` + header cột 3–6 ngắt 2 dòng + `expandTitle` trên `<DataTableShell>`); Tầng 3 lưới `lg:grid-cols-12` (`lg:col-span-8` đặt `FinancialLabPolicyScheduleCard` truyền `schemes`/`selectedSchemeCode`/`onSelectSchemeCode`, `lg:col-span-4 lg:sticky lg:top-24` đặt thẻ Quyết định gồm tóm tắt phương án + `PrivateContactFormClient` + nút `Chuyển sang Stress-test lãi suất →` + `<ScenarioShareBar heading="Chia sẻ kịch bản qua Zalo" ... />` và thẻ `Lưu ý giả định & Rủi ro`); 0 `@container` trên `sticky`, 0 `text-white`/`bg-white`/`rounded-full`.
  - `FinancialLabPolicyScheduleCard.tsx`: giữ tương thích ngược 100% với `PublicQuoteView.tsx` (props mới đều optional); dải chọn nhanh phương án ở đầu thẻ khi `schemes.length > 1`; ẩn động cột `NH giải ngân` khi `scheduleTotals.bankAmount <= 0`; gộp `2% KPBT` thành dòng phụ Bronze trong ô `Tổng đợt` & `Tổng cộng` ở bảng gọn khi KPBT chỉ xuất hiện `≤ 1` đợt; truyền `alwaysShowExpand` (hoặc `expandTitle` + `renderExpanded`) vào `<DataTableShell>` để chế độ `Mở rộng` bung đủ bảng tách riêng cột `2% KPBT` + bộ chuyển `Theo từng đợt / Gom theo năm`; guard chống lặp `timingLabel === row.label`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với workers, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-21-financial-lab-workbench-and-expandable-tables/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của 2 worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 (gồm `pnpm layout:check` chuẩn 60 combos, lượt riêng `360,393,1440` cho cả 3 chế độ Financial Lab + `pricing` + `floor-plan`).
  - Đối chiếu Mục 6 chống gian lận test; chỉ ký `PASS` khi mọi gate xanh 100%.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc (UI Public & Layout Invariants)
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n` (không dùng `rg`).
- [x] **Cổng bất biến bố cục chuẩn (`pnpm layout:check` — 10 routes × 3 viewports × 2 themes = 60 combos):**
  ```bash
  cd web && pnpm layout:check
  ```
- [x] **Kiểm tra riêng Financial Lab 3 chế độ + Mặt bằng + Bảng giá ở `360px`, `393px`, `1440px` × Light & Dark:**
  ```bash
  cd web && pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=financial-lab,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=stress,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living,/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=floor-plan --viewports=360,393,1440
  ```
- [x] **Xác minh hợp đồng tĩnh & chức năng Mục 2–4:**
  - `pnpm test` tăng số test từ `88` → `89` (0 fail, 0 skip; `test-sales-policy-engine.ts` chỉ append cuối file, 0 dòng test cũ bị sửa/xóa).
  - `test-admin-contracts.mjs` (`22/22`), `test-layout-contracts.mjs` (`5/5`), `test-quotes.ts` (`8/8`) pass 100%.
  - `data-table-shell.tsx`, `vnd-currency-input.tsx`, `FinancialLabBlock.tsx`, `FinancialLabControlsPanel.tsx`, `FinancialLabResultsPanel.tsx`, `FinancialLabPolicyScheduleCard.tsx`: 0 `text-white`/`bg-white`/`rounded-full` trên nút/nhãn chữ; 0 `@container` trên phần tử `sticky`.
  - `FinancialLabResultsPanel.tsx`: trên `1440px`, bảng so sánh 3 phương án full-width hiển thị đủ 6 cột không tràn ngang (`scrollWidth <= clientWidth`).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách `OWNS` của Lane 1 / Lane 2 hoặc `specs/2026-12-21-financial-lab-workbench-and-expandable-tables/report.md`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn và số dòng trong `report.md` đều khớp với `git diff` và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-21-financial-lab-workbench-and-expandable-tables/spec.md theo quy trình của skill run-spec.
Chia đúng 2 lane độc lập theo Mục 4 (`@primitives-and-policy-timing` và `@financial-lab-workbench-ui` chạy bằng Helium, giữ báo cáo [done] ngắn gọn kèm repo-relative paths & 1-based line numbers; tuyệt đối bám đúng hợp đồng TypeScript Mục 4.0).
Pin `@verifier` chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong `web/` ở bước cuối (không để worker chạy `pnpm build` song song), chạy cả `pnpm layout:check` chuẩn lẫn `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=financial-lab,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=stress,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living,/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=floor-plan --viewports=360,393,1440`, kiểm tra Mục 6 chống gian lận test, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-21-financial-lab-workbench-and-expandable-tables/report.md.
```
