# Phase 01 — Financial Lab & Stress-test hết ân hạn theo Căn/Tòa

**Ưu tiên:** P0 (Làm ngay)  
**Trạng thái:** Complete  
**Phụ thuộc:** Không (tái sử dụng trực tiếp `FLOOR_PLAN` đã có khu/tòa và `features/investment/calculator.ts`)

---

## 1. Mục tiêu & Bài toán thị trường

Hiện nay công cụ tính dòng tiền tại `/analysis` (`web/src/features/investment/components/AnalysisClient.tsx`) đang tách rời khỏi trang dự án, chỉ mô phỏng 1 tài sản giả định với 1 mức lãi suất cố định suốt kỳ vay. Trong khi đó, schema `web/src/features/projects/schemas.ts` đã khai báo sẵn loại block `FINANCIAL_LAB` dưới dạng placeholder (`createOpaqueBlockSchema("FINANCIAL_LAB")`), chưa có giao diện và cấu trúc dữ liệu thật.

Phase 01 giải quyết 3 nhu cầu thực chiến tại điểm chốt đơn:
1. Cho phép khách chọn trực tiếp **một căn hoặc loại hình cụ thể** trong `FloorPlanBlock` (ví dụ `Tòa L1 · L1-02 · 76,5 m²`) để mở bài toán tài chính đã điền sẵn giá trị ước tính.
2. Mô phỏng **2 giai đoạn lãi suất** (giai đoạn ưu đãi HTLS 0% trong `N` tháng đầu và giai đoạn thả nổi `M%`/năm sau khi hết ân hạn) + **Stress-test** khi lãi suất thả nổi tăng lên `+2%` / `+4%`.
3. So sánh trực diện **3 phương án thanh toán** thường gặp ở dự án Hà Nội: *Vay HTLS*, *Thanh toán theo tiến độ*, và *Thanh toán sớm (chiết khấu)*.

---

## 2. Thiết kế dữ liệu & Schema (`web/src/features/projects/schemas.ts`)

### 2.1. Mở rộng tùy chọn cho `floorPlanUnitSchema`
Bổ sung các trường tùy chọn để mỗi mã căn có thể gắn trực tiếp đơn giá/tổng giá tham khảo mà không phá vỡ dữ liệu cũ:
- `estimatedPrice?: number` (tổng giá ước tính VNĐ, dùng để prefill ngay vào Financial Lab).
- `pricePerSqm?: number` (đơn giá tham khảo VNĐ/m²).
- `estimatedRentMonthly?: number` (giá thuê tham khảo/tháng để tính yield ngay trên căn).

### 2.2. Định nghĩa chính thức `financialLabBlockDataSchema`
Thay `createOpaqueBlockSchema("FINANCIAL_LAB")` bằng schema có kiểm soát:
- `tagline?: string`
- `heading: string`
- `description: string`
- `defaultPropertyPrice: number` (giá mặc định nếu khách chưa chọn căn cụ thể)
- `defaultMonthlyRent: number`
- `paymentOptions`:
  - `earlyDiscountPercent: number` (VD: `10` cho chiết khấu thanh toán sớm)
  - `gracePeriodMonths: number` (VD: `24` tháng HTLS 0% & ân hạn gốc)
  - `maxLtvPercent: number` (VD: `70`%)
  - `promoInterestRate: number` (mặc định `0`)
  - `floatingInterestRate: number` (mặc định `10.5`)
  - `loanTermYears: number` (mặc định `20`)
  - `installmentMilestones?: Array<{ label: string; monthOffset: number; percent: number }>` (các đợt đóng tiền theo tiến độ)
- `riskNotes?: string[]` (cảnh báo giả định: phí trả nợ trước hạn, biến động lãi suất thả nổi, thời gian trống phòng)

---

## 3. Thiết kế thuật toán & Nghiệp vụ (`web/src/features/investment/calculator.ts`)

Bổ sung hàm thuần (pure function, chạy được cả client lẫn server test) tách biệt khỏi `calculateInvestment()` hiện tại để không làm gãy trang `/analysis`:

- `calculateProjectPaymentComparison(input)`:
  - **Phương án 1 — Thanh toán sớm:** Tính giá sau chiết khấu, vốn tự có 100%, chi phí cơ hội vốn và thời gian hoàn vốn thuần nếu cho thuê.
  - **Phương án 2 — Thanh toán theo tiến độ:** Tính dòng tiền xuất vốn rải theo từng `installmentMilestones` đến khi nhận nhà.
  - **Phương án 3 — Vay ngân hàng có HTLS:**
    - Giai đoạn 1 (`0 -> gracePeriodMonths`): tiền gốc/lãi theo chính sách ân hạn.
    - Giai đoạn 2 (từ tháng `gracePeriodMonths + 1`): tính nghĩa vụ trả nợ hàng tháng theo lãi suất thả nổi cơ sở (`floatingInterestRate`), **kịch bản thận trọng (`+2%`)** và **kịch bản áp lực (`+4%`)**.
    - Xuất ra: *Vốn cần có đến lúc nhận nhà*, *Khoản trả ngân hàng hàng tháng sau hết HTLS*, *Chênh lệch dòng tiền ròng/tháng sau trừ giá thuê*, *Điểm cảnh báo nếu tỷ lệ bù tiền hàng tháng vượt ngưỡng*.

---

## 4. Giao diện người dùng & Luồng chuyển đổi Lead

### 4.1. Block công khai `FinancialLabBlock.tsx`
- Đặt tại `web/src/features/projects/blocks/FinancialLabBlock.tsx`, đăng ký vào `BlockRenderer.tsx` và `ProjectDetailTabs.tsx` (`label: 'Bài toán tài chính'`, `slug: 'financial-lab'`).
- **Liên kết 2 chiều với `FloorPlanBlock`:**
  - Trong `FloorPlanBlock.tsx`, thêm nút thứ cấp cạnh CTA chính: **"Tính dòng tiền & lịch trả nợ căn này"** -> cập nhật URL hash/query hoặc custom event/state để cuộn mượt tới tab/block `FINANCIAL_LAB` với mã căn, tòa, diện tích và giá ước tính đã được chọn sẵn.
  - Người dùng cũng có thể đổi nhanh mã căn (lấy danh sách từ `FLOOR_PLAN` của chính dự án đó) ngay trong thanh chọn đầu `FinancialLabBlock`.
- **Hiển thị trực quan (chuẩn Quiet Luxury, không màu mè AI):**
  - Bảng so sánh 3 phương án thanh toán theo cột rõ ràng.
  - Biểu đồ/thanh mốc dòng tiền **Trước & Sau khi hết ân hạn 0%** (Recharts hoặc thanh so sánh cấu trúc HTML sạch, nhấn mạnh bước nhảy nghĩa vụ trả nợ ở tháng thứ `N+1`).
  - Nút **"Gửi kịch bản căn này cho cố vấn thẩm định"** -> mở modal hoặc cuộn tới `PrivateContactForm`, tự động đính kèm `interestData`:
    - `kind: "project_unit_financial_scenario"`
    - `projectId`, `zoneName`, `towerName`, `unitCode`, `unitTitle`, `areaNet`
    - `selectedPaymentOption`, `estimatedPrice`, `equity`, `floatingInterestRate`, `postGraceMonthlyPayment`, `stressMonthlyPaymentPlus2`.

### 4.2. Trình quản trị Admin
- Cập nhật `BlockEditorDialog.tsx`, `block-defaults.ts`, `ProjectPageEditorClient.tsx`:
  - Đưa `FINANCIAL_LAB` vào `CREATABLE_BLOCK_TYPES` và gỡ khỏi `UNRENDERED_LEGACY_BLOCK_TYPES`.
  - Tạo form `FinancialLabFields` trong `BlockEditorDialog.tsx` cho phép biên tập thông số gói vay mặc định, chiết khấu, số tháng HTLS và lịch thanh toán mẫu.
  - Bổ sung form nhập optional `estimatedPrice`, `estimatedRentMonthly` trong `FloorPlanFields`.
  - Ở trang chi tiết Lead (`/admin/leads/[id]/page.tsx`), format đẹp payload `project_unit_financial_scenario` để cố vấn nhìn ngay khách chọn tòa/căn nào và kịch bản vay nào.

---

## 5. File dự kiến tạo mới & chỉnh sửa

- `web/src/features/projects/schemas.ts`
- `web/src/features/investment/calculator.ts`
- `web/src/features/projects/blocks/FinancialLabBlock.tsx` (tạo mới)
- `web/src/features/projects/blocks/FloorPlanBlock.tsx`
- `web/src/features/projects/blocks/BlockRenderer.tsx`
- `web/src/features/projects/blocks/ProjectDetailTabs.tsx`
- `web/src/app/(admin)/admin/projects/[id]/edit/_components/BlockEditorDialog.tsx`
- `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts`
- `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx`
- `web/src/app/(admin)/admin/leads/[id]/page.tsx`
- `web/src/lib/mocks/project-blocks.ts`
- `web/scripts/test-domain-services.ts` & `web/scripts/test-admin-contracts.mjs`

---

## 6. Tiêu chí nghiệm thu (Verification Gate)

1. Unit tests trong `test-domain-services.ts` chứng minh phép tính 2 giai đoạn HTLS + stress-test `+2%` / `+4%` và chiết khấu thanh toán sớm chính xác ở các biên (vay 0%, ân hạn 0 tháng, giá = 0).
2. Admin có thể thêm/sửa `FINANCIAL_LAB`, lưu atomic và hiển thị trên `/admin/projects/[id]/preview` lẫn trang public.
3. Chọn căn ở `FloorPlanBlock` đồng bộ chính xác sang `FinancialLabBlock` và gửi được `interestData` hợp lệ qua `submitContact`.
4. Pass `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm seo:release-check` và refresh `.codex/local-code-map/`.
