# SPEC: P3 — Tách Financial Lab thành 3 chế độ (Dòng tiền / Stress-test / Chi phí khi ở — Đang hoàn thiện)

> **Trạng thái:** `DONE` *(Report PASS 2026-12-21 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-21`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 worker độc lập + 1 `@verifier` khác model)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark + kiểm tra 3 chế độ flTab=payment|stress|living)`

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

**Lý do chọn chế độ cho SPEC này:** Phần hợp đồng query URL (`share-params.ts` + unit test), component placeholder Tab 3 (`FinancialLabLivingPlaceholder.tsx`) và mở rộng route cổng Playwright (`verify-layout-invariants.mjs`) hoàn toàn tách biệt với 3 file UI lõi của Financial Lab (`FinancialLabBlock.tsx`, `FinancialLabControlsPanel.tsx`, `FinancialLabResultsPanel.tsx`). Chia 2 làn `/swarm` độc lập + 1 `@verifier` khác model đảm bảo sạch ranh giới `OWNS`.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

#### Vấn đề hiện tại
- `FinancialLabControlsPanel` và `FinancialLabResultsPanel` hiện dồn chung toàn bộ tham số vay, cho thuê, chiết khấu, stress-test và bảng so sánh phương án vào cùng một màn hình dài, gây quá tải nhận thức với khách mới vào (đặc biệt là khách mua để ở không cần thông số cho thuê).

#### Mục tiêu thiết kế (3 chế độ rõ mục tiêu, đồng bộ ngữ cảnh)
1. **Thanh chuyển 3 chế độ (`role="tablist"`) đặt gọn phía trên `SplitPane` trong `FinancialLabBlock.tsx`:**
   - **Tab 1 — `1. Dòng tiền thanh toán` (`payment`, mặc định):** So sánh các phương án thanh toán (TTS / Tiến độ / HTLS) và xem lịch đóng tiền từng đợt.
   - **Tab 2 — `2. Stress-test lãi suất` (`stress`):** Kiểm tra bước nhảy tiền trả ngân hàng trước/sau ân hạn và kịch bản lãi suất `+2%` / `+4%`.
   - **Tab 3 — `3. Chi phí khi ở` (`living`):** Tạm thời hiển thị trạng thái **`Đang hoàn thiện`** (không tạo form tính toán giả, chưa hiển thị `ScenarioShareBar`).
   - Bọc dải tab bằng `<ScrollRail>` (`@/components/ui/layout-primitives`) hoặc layout co giãn sạch, không dùng `rounded-full`, chỉ dùng `0px` (tab gạch chân) hoặc `rounded-[4px]`, tương phản chuẩn Light + Dark.
2. **Đồng bộ tham số dùng chung giữa Tab 1 & Tab 2:**
   - Toàn bộ state (`selectedUnitId`, `propertyPrice`, `ltvPercent`, `gracePeriodMonths`, `floatingInterestRate`, `loanTermYears`, `earlyDiscountPercent`, `monthlyRent`, `opexPercent`, `selectedSchemeCode`, ...) vẫn do `FinancialLabBlock` quản lý tập trung. Khách đổi căn hộ / giá căn / tỷ lệ vay ở Tab 1 rồi chuyển sang Tab 2 thì số liệu tự đồng bộ ngay, không phải nhập lại.
3. **Cột điều khiển thích ứng theo chế độ (`FinancialLabControlsPanel.tsx`):**
   - **Nhóm lõi luôn hiện ở Tab 1 & Tab 2:** `Chọn căn / loại hình từ Mặt bằng` (kèm chip thông số căn đang chọn), `Giá trị căn (VNĐ)`, `Tỷ lệ vay HTLS` (kèm thanh trượt & `Khoản vay`).
   - **Riêng Tab 1 (`payment`):**
     - **Ẩn hoàn toàn** các trường cho thuê (`Giá thuê / tháng`, `Dự phòng phí quản lý / trống phòng`).
     - Hiển thị gọn các tham số ảnh hưởng phương án thanh toán (`CK TT sớm (%)`, `Ân hạn & HTLS`, `LS thả nổi`, `Kỳ hạn` — gọn trong 1 lưới hoặc 1 khối rõ ràng), khối `<details>` `Tham số nâng cao (Chi phí vốn · Ngân sách)`, danh sách chọn `Phương án muốn thẩm định sâu`, và nút CTA `Gửi kịch bản cho cố vấn`.
   - **Riêng Tab 2 (`stress`):**
     - Hiển thị trọng tâm các tham số vay (`Ân hạn & HTLS (tháng)`, `LS thả nổi (%)`, `Kỳ hạn (năm)`). **Ẩn** `CK TT sớm (%)`, `Tham số nâng cao` và danh sách chọn nhiều phương án (đỡ rối mắt vì Stress-test tập trung bài toán vay).
     - Bổ sung công tắc bật/tắt tùy chọn: **`Tính thêm dòng tiền cho thuê bù lãi`** (mặc định **`false`** để khách mua ở không bị rối bởi số tiền thuê).
     - **Chỉ khi bật công tắc này (`includeRentOffset === true`)** mới hiện 2 trường `Giá thuê / tháng (VNĐ)` và `Dự phòng phí quản lý / trống phòng (%)`.
     - Giữ nút CTA `Gửi kịch bản cho cố vấn` ở đáy cột điều khiển.
   - **Bắt buộc bảo toàn** `triggerFit="truncate"` trên `PrivateContactFormClient` và `<ChevronDown>` + `appearance-none pr-9` trên mọi `<select>` (tránh tái diễn lỗi tràn nút 5px của SPEC L4).
4. **Cột kết quả thích ứng theo chế độ (`FinancialLabResultsPanel.tsx`):**
   - **Riêng Tab 1 (`payment`):**
     - Hiển thị **Bảng so sánh chi phí vốn & nghĩa vụ định kỳ** (bọc `<DataTableShell>`), **Lịch thanh toán chi tiết (`FinancialLabPolicyScheduleCard`)**, thanh chia sẻ **`ScenarioShareBar`** (`Chia sẻ kịch bản qua Zalo` + `SummaryImageButton` tải PNG), và khối **Lưu ý giả định & Rủi ro**.
     - Không hiển thị khối biểu đồ Stress-test ở Tab 1 (có thể đặt 1 liên kết/nút phụ nhỏ `"Chuyển sang Stress-test lãi suất →"` nếu phù hợp).
   - **Riêng Tab 2 (`stress`):**
     - Hiển thị **Stress-test bước nhảy dòng tiền** (4 giai đoạn: Trong HTLS / Hết ân hạn / +2% / +4% + khối cảnh báo áp lực).
     - Khi `includeRentOffset === false`:
       - Không hiển thị dòng *"Dòng tiền ròng sau trừ tiền thuê ròng..."* dưới từng thanh bar.
       - Khối cảnh báo (khi `loanAmount > 0` và `postGracePlus2.monthlyPayment > 0`) dùng câu chữ thuần về nghĩa vụ trả góp (không nhắc *"sau tiền thuê"*), ví dụ: *"Khi lãi suất lên X%/năm, nghĩa vụ trả ngân hàng tăng lên Y/tháng (tăng thêm Z/tháng so với kỳ ưu đãi)."*
     - Khi `includeRentOffset === true`: giữ nguyên hiển thị dòng tiền ròng sau tiền thuê và `result.htlsLoan.warningMessage` như hiện tại.
     - Hiển thị thanh chia sẻ **`ScenarioShareBar`** (`Chia sẻ kịch bản qua Zalo` + `SummaryImageButton` tải PNG) và khối **Lưu ý giả định & Rủi ro**.
     - Không hiển thị Bảng so sánh nhiều phương án và Lịch thanh toán đợt ở Tab 2.
5. **Tab 3 (`living`) — `FinancialLabLivingPlaceholder.tsx`:**
   - Khi `activeMode === "living"`, `FinancialLabBlock` render `<FinancialLabLivingPlaceholder />` gọn trong khung Editorial v4 thay vì `SplitPane`:
     - Nhãn trạng thái `rounded-[4px]`: **`Đang hoàn thiện`** (dùng `border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze`).
     - Tiêu đề ngắn gọn: `"Dự tính chi phí khi nhận nhà & vận hành"`.
     - Tóm tắt ngắn 2 nhóm đầu mục sắp bổ sung (chi phí 1 lần khi nhận nhà: 2% KPBT, lệ phí sổ, hoàn thiện nội thất; chi phí vận hành hàng tháng: phí quản lý, gửi xe, sinh hoạt) — giữ ngắn gọn đúng `Copy Minimalism`.
     - 2 nút điều hướng nhanh quay lại Tab 1 (`Xem dòng tiền thanh toán`) và Tab 2 (`Chạy Stress-test lãi suất`).
     - **Tuyệt đối KHÔNG hiển thị `ScenarioShareBar`** ở Tab 3 (đúng yêu cầu chủ dự án).
6. **Đồng bộ query URL `flTab` (`share-params.ts`) & Cổng Playwright (`verify-layout-invariants.mjs`):**
   - `share-params.ts`: thêm `FinancialLabMode = "payment" | "stress" | "living"`, hỗ trợ query key `flTab` trong `parseFinancialLabSearchParams` và `buildFinancialLabSharePath` (chỉ gắn `flTab` vào URL chia sẻ khi `labMode === "stress"` hoặc khác `"payment"`, đảm bảo 100% tương thích ngược với link cũ và các test hiện có trong `test-domain-services.ts`).
   - `verify-layout-invariants.mjs`: bổ sung route gốc `"/projects/starlake-the-prime-k8ct1"` vào `DEFAULT_ROUTES` (tiếp thu khuyến nghị từ report SPEC P2 để khóa vĩnh viễn tab Tổng quan + dải Căn hộ nổi bật).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không xây dựng công thức/engine tính chi phí khi ở (Tab 3 chỉ là trạng thái *"Đang hoàn thiện"* theo chốt của chủ dự án).
- Không sửa `payment-comparison.ts`, `policy-engine.ts`, `calculator.ts`, `FinancialLabPolicyScheduleCard.tsx`.
- Không sửa `FloorPlanBlock`, `PricingBlock`, `TimelineBlock`, `ProjectDetailView`, `ProjectDetailTabs`.
- Không sửa `web/prisma/schema.prisma`, không thêm dependency mới vào `web/package.json`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/`; client components đánh dấu `"use client"`.
- [ ] **D1 & Prisma 7:** Không thay đổi Prisma schema.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng Auth/RBAC/Lead/Upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):**
  - Tuân thủ `DESIGN_SYSTEM.md` §1–§6 và token `--tlc-*` (Light `:root` & Dark `.dark`).
  - Cấm `text-white`, `bg-white`, `rounded-full` trên nút/nhãn chữ; dùng `text-tlc-pine-on` trên `bg-tlc-pine`.
  - Bắt buộc giữ `<ScenarioShareBar heading=... />` trong `FinancialLabResultsPanel.tsx` và `<DataTableShell>` cho bảng so sánh (để vượt qua hợp đồng tĩnh `test-layout-contracts.mjs`).
  - Giữ `triggerFit="truncate"` trên `PrivateContactFormClient` và `<ChevronDown>` + `appearance-none pr-9` trên `<select>` trong `FinancialLabControlsPanel.tsx`.
  - `Copy Minimalism`: Ngắn gọn, thoáng, không giải thích thừa.
- [x] **SEO & Editorial Gate:** Không làm gãy `ProjectDetailTabs` SSR hay `seo:release-check`.

---

## 4. Hợp đồng giao diện chung & Phân chia làn việc (Ownership Contract)

### Hợp đồng giao diện chốt cứng giữa Lane 1 & Lane 2
1. **Export trong `web/src/features/investment/share-params.ts` (Lane 1):**
   ```ts
   export type FinancialLabMode = "payment" | "stress" | "living";
   ```
   - `FINANCIAL_LAB_QUERY_KEYS` bổ sung `labMode: "flTab"`.
   - `FinancialLabShareScenario` bổ sung trường tùy chọn `labMode?: FinancialLabMode`.
   - `parseFinancialLabSearchParams`: đọc `flTab`, chỉ chấp nhận `"payment" | "stress" | "living"`, nếu không hợp lệ hoặc vắng mặt thì fallback `safeDefaults.labMode` (nếu `undefined` thì không thêm key `labMode` để giữ nguyên 100% tương thích test cũ).
   - `buildFinancialLabSharePath`: chỉ append `flTab` khi `clamped.labMode` là `"stress"` hoặc `"living"` (nếu `"payment"` hoặc `undefined` thì bỏ qua để không làm thay đổi URL của các test hiện có).
2. **Component `FinancialLabLivingPlaceholder` (`web/src/features/projects/blocks/financial-lab/FinancialLabLivingPlaceholder.tsx`, Lane 1):**
   ```ts
   export interface FinancialLabLivingPlaceholderProps {
     projectName?: string;
     unitLabel?: string;
     onSwitchMode: (mode: "payment" | "stress") => void;
   }
   export function FinancialLabLivingPlaceholder(
     props: FinancialLabLivingPlaceholderProps,
   ): JSX.Element;
   ```

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (`pnpm exec eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ build/test/Playwright về `@verifier` ở bước cuối.

### Lane 1 — `@share-params-and-placeholder`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/investment/share-params.ts`
  - `web/scripts/test-domain-services.ts` *(chỉ **append** test case mới ở cuối file; tuyệt đối không sửa/xóa test cũ)*
  - `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPlaceholder.tsx` *(tạo mới)*
  - `web/scripts/verify-layout-invariants.mjs` *(chỉ thêm `"/projects/starlake-the-prime-k8ct1"` vào `DEFAULT_ROUTES`)*
- **MUST NOT TOUCH:**
  - `FinancialLabBlock.tsx`, `FinancialLabControlsPanel.tsx`, `FinancialLabResultsPanel.tsx`, `FinancialLabPolicyScheduleCard.tsx`.
  - `web/package.json`, `web/pnpm-lock.yaml`, và các test case hiện có trong `test-domain-services.ts`.
- **DONE MEANS:**
  - `share-params.ts` export `FinancialLabMode`, hỗ trợ `flTab` đúng Hợp đồng giao diện chung, giữ nguyên mọi hành vi cũ khi không truyền `flTab`.
  - `test-domain-services.ts` có thêm test kiểm chứng `flTab=stress`, `flTab=living`, `flTab=payment` (omitted trên share path) và giá trị `flTab` không hợp lệ fallback an toàn.
  - `FinancialLabLivingPlaceholder.tsx` hiển thị gọn trạng thái `"Đang hoàn thiện"`, 2 nhóm đầu mục sắp triển khai, 2 nút chuyển sang `"payment"` / `"stress"`, không có `ScenarioShareBar`, không có `text-white`/`bg-white`/`rounded-full`.
  - `verify-layout-invariants.mjs` bổ sung `"/projects/starlake-the-prime-k8ct1"` vào `DEFAULT_ROUTES`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Lane 2 — `@financial-lab-3-modes-ui`
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/features/projects/blocks/FinancialLabBlock.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, `FinancialLabPolicyScheduleCard.tsx`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test.
- **DONE MEANS:**
  - `FinancialLabBlock.tsx`:
    - Quản lý `activeMode: FinancialLabMode` (khởi tạo từ `initialScenario.labMode ?? "payment"`), `includeRentOffset: boolean` (mặc định `false`).
    - Render thanh chuyển 3 chế độ (`1. Dòng tiền thanh toán` | `2. Stress-test lãi suất` | `3. Chi phí khi ở`) gọn gàng, dùng `role="tablist"` / `role="tab"` / `aria-selected`, bọc `<ScrollRail>` an toàn trên Mobile `360px`/`393px`.
    - Khi `activeMode === "living"`: render `<FinancialLabLivingPlaceholder />` (không render `SplitPane` và không render `ScenarioShareBar`).
    - Khi `activeMode === "payment"` hoặc `"stress"`: render `<SplitPane>` với `FinancialLabControlsPanel` và `FinancialLabResultsPanel` theo đúng `activeMode`, truyền `labMode: activeMode` vào `buildFinancialLabSharePath`.
  - `FinancialLabControlsPanel.tsx`:
    - Nhận `mode: "payment" | "stress"`, `includeRentOffset: boolean`, `onIncludeRentOffsetChange: (next: boolean) => void`.
    - Ở `payment`: ẩn `Giá thuê / tháng` & `Dự phòng phí quản lý / trống phòng`; giữ chọn căn, giá căn, tỷ lệ vay, các tham số phương án thanh toán, `Tham số nâng cao`, chọn phương án thẩm định sâu, CTA `Gửi kịch bản cho cố vấn`.
    - Ở `stress`: giữ chọn căn, giá căn, tỷ lệ vay, các tham số vay (`Ân hạn & HTLS`, `LS thả nổi`, `Kỳ hạn`); có công tắc bật/tắt `Tính thêm dòng tiền cho thuê bù lãi` (mặc định tắt — chỉ khi bật mới hiện `Giá thuê / tháng` & `Dự phòng phí quản lý / trống phòng`); ẩn `CK TT sớm`, `Tham số nâng cao`, chọn nhiều phương án; giữ CTA `Gửi kịch bản cho cố vấn`.
    - Bảo toàn `triggerFit="truncate"` và `<ChevronDown>` + `appearance-none pr-9` trên mọi `<select>`.
  - `FinancialLabResultsPanel.tsx`:
    - Nhận `mode: "payment" | "stress"`, `includeRentOffset: boolean`, `onSwitchMode?: (mode: "payment" | "stress") => void`.
    - Ở `payment`: hiển thị Bảng so sánh (`DataTableShell`), Lịch thanh toán (`FinancialLabPolicyScheduleCard`), `ScenarioShareBar` (`heading="Chia sẻ kịch bản qua Zalo"`), và Lưu ý giả định & Rủi ro.
    - Ở `stress`: hiển thị Stress-test bước nhảy dòng tiền (ẩn dòng tiền thuê bù lãi và dùng câu cảnh báo thuần trả góp khi `includeRentOffset === false`), `ScenarioShareBar` (`heading="Chia sẻ kịch bản qua Zalo"`), và Lưu ý giả định & Rủi ro.
  - Không dùng `text-white`, `bg-white`, hay `rounded-full` trên nút/tem chữ.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với workers, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-21-financial-lab-3-modes/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của 2 worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 (bao gồm `pnpm layout:check` chuẩn — nay có 10 route = 60 combos — và kiểm tra riêng cả 3 chế độ `flTab=payment|stress|living` kèm `--include-360`).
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
- [x] **Kiểm tra riêng cả 3 chế độ Financial Lab ở đủ 4 viewport (gồm `360px`) × Light & Dark:**
  ```bash
  cd web && pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=payment,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=stress,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living --include-360
  ```
- [x] **Xác minh hợp đồng tĩnh & hành vi mới:**
  - `pnpm test` có số test tăng thêm ít nhất +1 test mới cho `flTab` trong `test-domain-services.ts` (`>= 88` tests pass, 0 fail, 0 skip).
  - `test-layout-contracts.mjs` pass 5/5 (`ScenarioShareBar` + `heading=` trong `FinancialLabResultsPanel.tsx`, `DataTableShell` trên bảng so sánh).
  - `FinancialLabLivingPlaceholder.tsx` không chứa `ScenarioShareBar`, không chứa `text-white`/`bg-white`/`rounded-full`.
  - `FinancialLabControlsPanel.tsx` giữ `triggerFit="truncate"` và `<ChevronDown>` + `appearance-none pr-9`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách `OWNS` của Lane 1 / Lane 2 hoặc `specs/2026-12-21-financial-lab-3-modes/report.md`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn và số dòng trong `report.md` đều khớp với `git diff` và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-21-financial-lab-3-modes/spec.md theo quy trình của skill run-spec.
Chia đúng 2 lane độc lập theo Mục 4 (`@share-params-and-placeholder` và `@financial-lab-3-modes-ui` chạy bằng Helium, bám chặt Hợp đồng giao diện chung `FinancialLabMode` / `flTab` / `FinancialLabLivingPlaceholderProps`, giữ báo cáo [done] ngắn gọn kèm repo-relative paths & 1-based line numbers).
Pin `@verifier` chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong `web/` ở bước cuối (không để worker chạy `pnpm build` song song), chạy cả `pnpm layout:check` chuẩn lẫn `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=payment,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=stress,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living --include-360`, kiểm tra Mục 6 chống gian lận test, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-21-financial-lab-3-modes/report.md.
```
