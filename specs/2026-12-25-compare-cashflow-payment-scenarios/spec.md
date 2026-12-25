# SPEC: Mở rộng So sánh Dòng tiền theo Căn hộ & Phương án Thanh toán (`/projects/compare`)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-25` (cập nhật v2 bám sát mốc Ký HĐMB & đa gói CSBH)
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Phụ thuộc bắt buộc (Prerequisite):** `specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/spec.md` (`DONE` — đã hoàn tất & audit `PASS`)
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark + kiểm tra trực quan PDF & PNG)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB → Server → UI)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Tính năng phụ thuộc tuần tự chặt chẽ từ tầng domain (`compare-cashflow.ts` + `compare.ts`) → SSR route (`page.tsx`) → UI ma trận & bộ lọc (`ComparisonPaymentModeBar.tsx`, `ComparisonTableGroups.tsx`, `ProjectComparisonMatrix.tsx`) → luồng xuất báo cáo (`summary-card.ts`, `ComparisonReportPdf.tsx`) → unit test và kiểm chứng trực quan. Dùng **Orchestrator (Neon + Helium)** đảm bảo đồng nhất hợp đồng kiểu dữ liệu, không tốn quota/va chạm file như `/swarm`.

---

## 2. Mục tiêu, Phân tích Phương án & Phạm vi

### 2.1. Bài toán & Mục tiêu (In-Scope — Giai đoạn 1)

Sau khi khách hàng lọc loại căn hộ trên `/projects/compare` (ví dụ `2PN`, `3PN`, `4PN / Penthouse`), câu hỏi quyết định xuống tiền sát thực tế thị trường chung cư Hà Nội là:

> *"Nếu tôi chọn căn **2PN** ở dự án A vs dự án B và thanh toán theo **Trả sớm / Theo tiến độ / Vay HTLS**, thì **giá thực trả sau chiết khấu**, **vốn tự có phải chuẩn bị sát thực tế** (TTS = chuẩn bị gần như toàn bộ ngay; Tiến độ & Vay HTLS = vốn tự có đến lúc **ký HĐMB**, còn dòng tiền từng đợt sau đó mở thẳng bảng chi tiết của từng căn), và **áp lực trả góp mỗi tháng sau ưu đãi** chênh nhau bao nhiêu?"*

Mục tiêu kỹ thuật:
- Tái sử dụng **100% engine tài chính hợp nhất** tại `web/src/features/investment/policy-engine.ts` (đã có `equityRequiredUntilContract`, `contractSigningBuyerPercent`, `contractSigningMilestoneSource`, `earlyPaymentUpfrontEquity`, `earlyPaymentUpfrontPercent`, `earlyPaymentIncludesKpbt` và khớp loại căn subtype-safe từ SPEC 1) — **không viết lại công thức lãi/chiết khấu và không cần migration D1**.
- Khi khách chọn 1 loại căn cụ thể (`1pn` / `2pn` / `3pn` / `4pn_plus` / `low_rise`), cho phép:
  1. Chọn **Phương án thanh toán chung** (`early_payment` / `installment` / `htls_loan`).
  2. **Đổi nhanh mã căn mẫu** trên từng cột (khi dự án có `≥ 2` căn cùng loại).
  3. **Đổi nhanh gói CSBH** ngay trên từng cột (khi dự án có `≥ 2` gói `isEligible === true` trong cùng phương án, ví dụ *TTS 95%* vs *TTS 70%* hoặc *Vay 70% HTLS 24 tháng* vs *Vay 50% HTLS 36 tháng*).
- Nối deep-link chuẩn xác sang bảng dòng tiền từng đợt của đúng căn và đúng gói CSBH trên trang chi tiết dự án (`/projects/${slug}?tab=financial-lab&unitId=${unitId}&flScheme=${schemeCode}`).
- Đồng bộ đầy đủ sang **Share Link (URL + OG Card)**, **Ảnh tóm tắt PNG (`1080×1350`)**, **PDF A4 ngang (`ComparisonReportPdf.tsx`)**, và **Form nhờ cố vấn (`PrivateContactFormClient`)**.

### 2.2. So sánh 3 phương án triển khai & Lý do chọn

| Tiêu chí | Phương án A+: Tích hợp gọn trong bảng hiện tại + chọn căn & gói CSBH trên từng cột *(Chọn cho Giai đoạn 1)* | Phương án B: Chế độ/Tab "Đối chiếu Dòng tiền" riêng | Phương án C: Ma trận đầy đủ 3 dự án × 3 phương án (9 cột) |
| :--- | :--- | :--- | :--- |
| **Cách hoạt động** | Thêm 1 tầng chọn phương án thanh toán chung (`Trả sớm` / `Theo tiến độ` / `Vay HTLS`) ngay dưới `Nhu cầu căn`, kèm dropdown đổi nhanh **mã căn** (khi có ≥ 2 căn) và **gói CSBH** (khi có ≥ 2 gói hợp lệ cùng mode) trên từng cột. | Tách 2 góc nhìn (`Tổng quan & Pháp lý` ↔ `Đối chiếu Dòng tiền`), cho chọn phương án **chéo nhóm** độc lập từng cột + giả định vay tùy chỉnh + biểu đồ theo năm. | Hiển thị tất cả 3 phương án × 3 dự án song song cùng lúc. |
| **UI/UX thực tế** | Mượt, 1 chạm so ngang ngay, xử lý được thực tế 1 dự án có nhiều gói cùng nhóm (Vay 50% vs 70%, TTS 70% vs 95%) mà không vỡ Mobile `393px`. | Cực mạnh cho khách chốt cọc, nhưng tăng độ phức tạp state/URL; để ở Giai đoạn 2. | Quá tải cột, gãy trải nghiệm Mobile. |
| **Chi phí / Rủi ro** | Thấp–Trung bình (tái sử dụng 100% engine từ SPEC 1 + cấu trúc bảng sẵn có). | Trung bình–Cao. | Cao, dễ vi phạm `layout:check`. |

**Quyết định kiến trúc:** Triển khai **Phương án A+** ở Giai đoạn 1; giữ Phương án B trong Backlog Giai đoạn 2 (Mục 2.6).

### 2.3. 5 khó khăn nghiệp vụ/kỹ thuật & Cách hóa giải

1. **Lệch chuẩn dữ liệu giữa các dự án (`ACTIVE_POLICY` vs `FINANCIAL_LAB` vs thiếu dữ liệu)**:
   - *Hóa giải:* Ưu tiên tuyệt đối `ACTIVE_POLICY` (`ProjectSalesPolicy` status `ACTIVE` nạp qua `getActiveSalesPoliciesByProjectIds`). Nếu chưa có, fallback sang `buildLegacySalesPolicyFromFinancialLab()`. Gắn nhãn nguồn minh bạch ngay trên từng cột: `CSBH: <versionCode>` vs `Ước tính sơ bộ (Financial Lab)` vs `Chưa đủ dữ liệu dòng tiền` — tuyệt đối không gắn mác "CSBH chính thức" cho số ước tính fallback.
2. **Bản chất vốn tự có khác nhau giữa TTS và Tiến độ / Vay HTLS**:
   - *Hóa giải:*
     - **`early_payment`:** Tầng 1 hiển thị **`earlyPaymentUpfrontEquity`** (vốn thực cần sẵn trong ≤ 60 ngày, VD 95% hoặc 70% sau chiết khấu), Tầng 2 ghi rõ tỷ lệ đóng sớm, tình trạng KPBT và phần còn lại đóng sau (5% sổ hồng / bàn giao).
     - **`installment` & `htls_loan`:** Tầng 1 hiển thị **`equityRequiredUntilContract`** (**vốn tự có đến mốc Ký HĐMB**), Tầng 2 ghi rõ `% ký HĐMB` + **`Tổng đến bàn giao (gồm KPBT): ...`** (và thông số vay HTLS nếu ở mode vay) để khách không bị hụt vốn lúc nhận nhà; dòng tiền chi tiết từng đợt sau HĐMB mở bằng 1 click deep-link sang bảng `Tính dòng tiền` của căn.
3. **1 dự án có nhiều gói CSBH cùng nhóm & lọc loại căn không khớp**:
   - *Hóa giải:* Lọc theo `isEligible === true` (đã chuẩn hóa subtype-safe ở SPEC 1), chọn gói mặc định bằng tie-breaker tường minh (Mục 2.5.A), đồng thời cho phép đổi nhanh sang gói hợp lệ khác trong cùng cột nếu dự án có ≥ 2 gói khớp.
4. **Quá tải thông tin trên Mobile `393px` & Ảnh PNG `1080×1350`**:
   - *Hóa giải:* Chỉ đưa **4 dòng số liệu chốt quyết định** vào ma trận so sánh; giữ tối đa **3 thẻ highlight** (không mở thẻ thứ 4 gây mồ côi); trong `summary-card.ts` khi có `cashflowLabel` và 3 dự án thì ép `maxCautionLines = 1` để chống tràn đáy card.
5. **Phình URL chia sẻ & Rủi ro hiểu nhầm thành báo giá cam kết**:
   - *Hóa giải:* Giữ URL ngắn: `?slugs=a,b,c&unit=2pn&pay=htls_loan` (chỉ nối thêm `&units=slugA:id1` hoặc `&schemes=slugA:code1` khi người dùng đổi khác mặc định, tự động dọn `slug` không còn trong danh sách so sánh). Gắn câu miễn trừ ngắn ở chân bảng dòng tiền & bản PDF, phân biệt rõ với **Phiếu tính giá chính thức (`/q/[code]`)**.

### 2.4. Quyết định UI/UX đã chốt cho Giai đoạn 1

- **Quyết định 1 — Đã chốt Lựa chọn `1A` (`opt-in` + toggle tắt):** Khi khách lọc sang một loại căn cụ thể (`1pn` / `2pn` / `3pn` / `4pn_plus` / `low_rise`), trạng thái mặc định là `pay="none"` (không tự bung 4 dòng dòng tiền). Khách bấm 1 trong 3 nút `Trả sớm` / `Theo tiến độ` / `Vay HTLS` để mở khối dòng tiền, và **bấm lại chính nút đang chọn để tắt về `"none"`** (không tạo nút `"Tắt"` riêng). Khi mở liên kết chia sẻ có sẵn `&pay=...` thì tự động bật đúng phương án trên URL.
- **Quyết định 2 — Đã chốt ẩn "Chi phí quy đổi hiện tại (PV)" ở Giai đoạn 1:** Vẫn lưu trường `presentValueCost: number | null` trong DTO `ProjectComparisonCashflowResult` để phục vụ Giai đoạn 2, nhưng **không** hiển thị dòng/ô PV trên giao diện Web, ảnh PNG hay PDF ở Giai đoạn 1.

### 2.5. Đặc tả kỹ thuật chi tiết theo từng lớp

#### A. Tầng Domain (`compare-cashflow.ts` [NEW] & `compare.ts` [MODIFY])

1. **File mới `web/src/features/projects/compare-cashflow.ts`**:
   - Export types:
     - `ComparePaymentMode = "none" | "early_payment" | "installment" | "htls_loan"`
     - `COMPARE_PAYMENT_MODE_LABELS: Record<ComparePaymentMode, string>`:
       - `none`: `"Chưa chọn"`
       - `early_payment`: `"Trả sớm"`
       - `installment`: `"Theo tiến độ"`
       - `htls_loan`: `"Vay HTLS"`
     - `ProjectComparisonCashflowSource = "ACTIVE_POLICY" | "FINANCIAL_LAB" | "NONE"`
     - `ProjectComparisonSelectableUnit`: `{ id: string; label: string; unitCode?: string | null; unitType?: string | null; areaNet?: string | null; areaSqm?: number | null; estimatedPrice?: number | null; pricePerSqm?: number | null; estimatedRentMonthly?: number | null; isFeatured?: boolean }`
     - `ProjectComparisonSelectableScheme`: `{ code: string; name: string; shortLabel?: string | null; category: PaymentSchemeCategory }`
     - `ProjectComparisonCashflowResult`:
       - `source: ProjectComparisonCashflowSource`
       - `policyLabel: string | null` (VD `CSBH: <versionCode>` hoặc `Ước tính sơ bộ (Financial Lab)`)
       - `schemeCode: string | null`
       - `schemeName: string | null`
       - `availableSchemes: ProjectComparisonSelectableScheme[]` *(danh sách toàn bộ gói `isEligible === true` khớp mode hiện tại để render dropdown khi `length >= 2`)*
       - `unit: ProjectComparisonSelectableUnit | null`
       - `listedPriceWithVat: number | null`
       - `effectivePriceWithVat: number | null` (sau chiết khấu)
       - `totalPayableWithKpbt: number | null`
       - `discountPercentLabel: string | null` (VD `"-8% CK"`)
       - `primaryEquityRequired: number | null` *(TTS: `earlyPaymentUpfrontEquity`; Tiến độ & Vay HTLS: `equityRequiredUntilContract`)*
       - `primaryEquityLabel: string | null` *(VD `"Vốn TTS cần sẵn (≤ 60 ngày)"` hoặc `"Vốn tự có đến ký HĐMB"`)*
       - `equityUntilHandover: number | null` *(từ `evaluated.equityRequiredUntilHandover`, hiển thị ngữ cảnh Tầng 2)*
       - `contractSigningBuyerPercent: number | null`
       - `contractSigningMilestoneSource: ContractSigningMilestoneSource | null`
       - `equityNote: string | null`
       - `htlsMonths: number | null`
       - `htlsRate: number | null`
       - `htlsLtvPercent: number | null`
       - `floatingInterestRate: number | null`
       - `loanTermYears: number | null`
       - `postGraceMonthlyPayment: number | null` (lãi thả nổi cơ sở)
       - `stressPlus2MonthlyPayment: number | null` (`+2%`)
       - `estimatedRentMonthly: number | null` *(chỉ lấy từ `unit.estimatedRentMonthly > 0`, tuyệt đối không fallback `defaultMonthlyRent` chung dự án)*
       - `netMonthlyRent: number | null` *(sau trừ `opexPercent = 10`, khớp `FinancialLabBlock`)*
       - `netMonthlyCashflowBase: number | null` *(từ `loan.postGraceBase.netMonthlyCashflow` khi có `estimatedRentMonthly > 0`; âm = phải bù, dương = dư)*
       - `presentValueCost: number | null` *(giữ trong DTO cho Giai đoạn 2; ẩn hoàn toàn trên UI/PNG/PDF ở Giai đoạn 1)*
       - `unavailableReason: string | null` (VD `"Chưa có gói trả sớm"`, `"Chỉ áp dụng cho loại căn: ..."`, `"Chưa có dữ liệu giá theo căn"`)
   - **Logic chọn nguồn dữ liệu:**
     - Ưu tiên 1: `activePolicy` (`ACTIVE_POLICY`) nếu có `schemes.length > 0`.
     - Ưu tiên 2: block `FINANCIAL_LAB` → chuyển qua `buildLegacySalesPolicyFromFinancialLab()`.
     - Không có cả 2 → `source: "NONE"`.
   - **Logic lọc ứng viên & Tie-breaker chọn gói (`selectSchemeForMode`):**
     - Lọc ứng viên theo mode:
       - `early_payment`: `scheme.category === "EARLY_PAYMENT"`
       - `installment`: `scheme.category === "INSTALLMENT"`
       - `htls_loan`: ưu tiên các scheme có `category === "HTLS_LOAN"`; chỉ fallback sang `category === "CUSTOM"` có `loanConfig && loanConfig.htlsMonths > 0` nếu dự án không có scheme `HTLS_LOAN`.
     - Evaluate tất cả ứng viên qua `evaluatePaymentScheme({ scheme, listedPriceWithVat, unitType: unit?.unitType ?? null, monthlyRent: unit?.estimatedRentMonthly ?? 0, opexPercent: 10, referenceDate: policy.defaultParams?.defaultReferenceDate ?? null })`.
     - Lọc các kết quả `isEligible === true` thành `eligibleEvaluations` (đồng thời tạo `availableSchemes` để dropdown hiển thị).
     - Nếu `eligibleEvaluations.length === 0`: trả `unavailableReason` rõ ràng (lấy `ineligibleReason` từ ứng viên đầu tiên nếu có ứng viên nhưng lệch loại căn, hoặc `"Chưa có gói <mode>"` nếu không có ứng viên nào).
     - Nếu khách có `schemeOverride` khớp 1 mã trong `eligibleEvaluations` → dùng gói đó.
     - Nếu không có override, chọn gói mặc định theo **tie-breaker tường minh**:
       - `early_payment`: `pricing.totalPayableWithKpbt` thấp nhất → `pricing.effectivePriceWithVat` thấp nhất → thứ tự khai báo.
       - `installment`: `equityRequiredUntilContract` thấp nhất → mốc bàn giao xa nhất (giãn dòng tiền tốt nhất) → `pricing.totalPayableWithKpbt` thấp nhất → thứ tự khai báo.
       - `htls_loan`: `loan.htlsMonths` dài nhất → `loan.htlsLtvPercent` cao nhất *(khớp `extractSalesPolicySummary` ở `compare.ts`)* → `loan.htlsRate` thấp nhất → `loan.postGraceBase.monthlyPayment` thấp nhất → thứ tự khai báo.
   - **Logic lấy giá niêm yết (`listedPriceWithVat`):**
     - Từ căn đang chọn (`unit.estimatedPrice`, hoặc `unit.pricePerSqm * unit.areaSqm`); nếu căn từ `FLOOR_PLAN` chưa có giá, fallback sang `breakdown.totalPriceRange.min`; nếu không có giá → trả `unavailableReason: "Chưa có dữ liệu giá theo căn"`.
   - **Helpers chuẩn hóa & chấm winner:**
     - `normalizeComparePaymentMode(raw)`
     - `normalizeCompareUnitOverrides(raw)` (parse `slug:unitId,slug2:unitId2`, giới hạn `MAX_COMPARE_PROJECTS` và độ dài hợp lệ)
     - `normalizeCompareSchemeOverrides(raw)` (parse `slug:schemeCode,slug2:schemeCode2`, validate regex mã scheme `^[a-zA-Z0-9_-]+$`, giới hạn `MAX_COMPARE_PROJECTS`)
     - `computeCashflowWinners(items, paymentMode)` (chỉ gắn winner khi **≥ 2 dự án có số liệu hợp lệ và không hòa**):
       - `bestEffectivePriceSlug`: `totalPayableWithKpbt` thấp nhất (mọi mode)
       - `bestEquitySlug`: `primaryEquityRequired` thấp nhất (**chỉ bật ở `installment` và `htls_loan`** — không gắn ở `early_payment` để tránh trùng lặp với `bestEffectivePriceSlug`)
       - `bestMonthlyPaymentSlug`: `postGraceMonthlyPayment` thấp nhất (**chỉ khi `paymentMode === "htls_loan"`**)

2. **Cập nhật `web/src/features/projects/compare.ts`**:
   - Mở rộng `ProjectComparisonUnitBreakdown` thêm `selectableUnits: ProjectComparisonSelectableUnit[]` (sắp xếp: `isFeatured` trước, sau đó theo giá tăng dần; lưu đầy đủ `unitType`, `unitCode`, `areaNet`, `areaSqm`, `estimatedPrice`, `pricePerSqm`, `estimatedRentMonthly`).
   - Lưu kèm `cashflowPolicySource` serializable gọn nhẹ trên `ProjectComparisonItem` (`activePolicy` đã serialize sạch + `financialLabData` gọn nhẹ — **tuyệt đối không** truyền hàm hay Prisma instance qua boundary RSC → Client).
   - Mở rộng `buildCompareProjectsHref(slugs, unitCategory?, paymentMode?, unitOverrides?, schemeOverrides?)`:
     - Giữ tương thích ngược 100% khi không truyền tham số mới.
     - Tự động lọc bỏ `unitOverrides`/`schemeOverrides` của các `slug` không nằm trong `slugs` hiện tại (tránh URL rác khi người dùng xóa/đổi dự án).
     - Không xuất `pay`, `units`, `schemes` khi `unitCategory === "all"` hoặc `paymentMode === "none"`.

#### B. Tầng Route SSR & Metadata (`web/src/app/(public)/projects/compare/page.tsx`)

- Mở rộng `searchParams`: thêm `pay?: string | string[]`, `units?: string | string[]`, `schemes?: string | string[]`.
- Bắt buộc `await searchParams` theo chuẩn Next.js 16.
- Truyền `initialPaymentMode`, `initialUnitOverrides`, `initialSchemeOverrides` xuống `<ProjectComparisonMatrix />`.
- Cập nhật `generateMetadata`: **chỉ** gắn `payLabel` vào title/OG khi `hasComparisonPair && unitCategory !== "all" && unitLabel && payMode !== "none"` (bỏ qua `pay` nếu `unitCategory === "all"`):
  - VD: `So sánh Starlake vs. Heritage · 2PN · Vay HTLS`.

#### C. Tầng UI/UX (Editorial v4 · Gallery Pine & Bronze · Dual-Theme · Thẳng hàng lối)

1. **File mới `web/src/features/projects/components/compare/ComparisonPaymentModeBar.tsx`**:
   - Chỉ hiển thị khi `effectiveUnitCategory !== "all"`.
   - Nằm thành 1 tầng độc lập ngay dưới `ComparisonUnitFilterBar` (không trộn chung hàng checkbox lọc bảng).
   - Dùng `<ScrollRail wrapFrom="md" fadeBgClassName="from-tlc-surface">`, nút `rounded-[4px]` (cấm `rounded-full`), active dùng `bg-tlc-pine text-tlc-pine-on`.
   - Gồm 3 nút phương án: `Trả sớm`, `Theo tiến độ`, `Vay HTLS` (đã chốt 1A: mặc định `"none"`, bấm lại chính nút đang chọn để tắt về `"none"`, không render nút `"Tắt"` riêng).

2. **Cập nhật `web/src/features/projects/components/compare/ComparisonTableGroups.tsx`**:
   - Khi `paymentMode !== "none"` và đang lọc loại căn:
     - **Dòng 1 — `Căn & gói đang mô phỏng`** *(luôn hiển thị, **không** đi qua `showRow(...)` của checkbox "Chỉ hiện điểm khác biệt" để tránh ẩn mất dropdown)*:
       - Tên/diện tích căn; nếu `selectableUnits.length >= 2` hiện `<select>` đổi nhanh mã căn (chevron đồng bộ, bo góc `4px`).
       - Nếu `availableSchemes.length >= 2` hiện `<select>` đổi nhanh gói CSBH ngay bên dưới (bo góc `4px`).
       - Nhãn nguồn nhỏ dưới: `CSBH: <versionCode>` hoặc `Ước tính sơ bộ (Financial Lab)`.
     - **Dòng 2 — `Giá thực trả sau CK (+ KPBT)`**: Tầng 1 = số tiền `.metric-value` `font-mono`; Tầng 2 = `Niêm yết ... · -X% CK` + badge `Thực trả thấp nhất` (nếu là strict winner).
     - **Dòng 3 — Nhãn động theo mode (`Vốn TTS cần sẵn (≤ 60 ngày)` cho `early_payment`, `Vốn tự có đến ký HĐMB` cho `installment` & `htls_loan`)**:
       - Tầng 1 = `primaryEquityRequired` (`.metric-value` `font-mono`).
       - Tầng 2 = ngữ cảnh sát thực tế:
         - `early_payment`: tỷ lệ đóng sớm + trạng thái KPBT + phần còn lại đóng sau.
         - `installment`: `% ký HĐMB` + `Tổng đến bàn giao (gồm KPBT): ...` + badge `Vốn ký HĐMB thấp nhất` (nếu là strict winner).
         - `htls_loan`: `% ký HĐMB` + `Tổng đến bàn giao (gồm KPBT): ...` + `Vay Z% · HTLS R% (M tháng)` + badge `Vốn ký HĐMB thấp nhất` (nếu là strict winner).
     - **Dòng 4 — `Áp lực trả góp / tháng`** *(chỉ hiện khi `paymentMode === "htls_loan"`)*:
       - Tầng 1 = `~XX tr/tháng` (lãi thả nổi cơ sở).
       - Tầng 2 = `Stress-test (+2%): ~YY tr/tháng` + dòng tham khảo thuê **chỉ khi đúng căn có `estimatedRentMonthly > 0`** (`Thuê ròng ~A tr (−10% VH) · Bù/Dư ~B tr/th`) + badge `Trả góp nhẹ nhất`.
     - **Chân khối dòng tiền:** 1 dòng miễn trừ gọn phân biệt với Phiếu tính giá chính thức (`/q/[code]`).
     - **Giữ tuyệt đối nguyên tắc thẳng hàng lối:** `md:align-top` trên mọi `<th>`/`<td>`, **Tầng 1 = số liệu chính, Tầng 2 = badge/ghi chú nằm dưới** (tuyệt đối không chèn badge lên trên số liệu).
   - **Sửa bug deep-link ở dòng `Hồ sơ chi tiết` (dòng 728 hiện tại):**
     - Đổi `?tab=financial-lab&unit=...` → **`?tab=financial-lab&unitId=${encodeURIComponent(unitId)}`** (khớp với `projects/[slug]/page.tsx` và `FinancialLabBlock.tsx`), đồng thời khi `paymentMode !== "none"` và có `schemeCode`, nối thêm **`&flScheme=${encodeURIComponent(schemeCode)}`** (đổi nhãn thành `Mở lịch đóng tiền chi tiết →`).
   - **Bất biến bắt buộc:** Giữ `overflow-x-clip` và `sticky top-[68px]`; **không** bọc `DataTableShell`; **không** `rounded-full`.

3. **Cập nhật `web/src/features/projects/components/ProjectComparisonMatrix.tsx`**:
   - Quản lý state `paymentMode`, `unitOverrides`, `schemeOverrides` (đồng bộ điều chỉnh state trong render chuẩn React 19 — không gọi `setState` đồng bộ trong `useEffect`).
   - Khi `navigateWithSlugs` (xóa/đổi/thêm dự án) hoặc đổi `unitCategory`: lọc sạch `unitOverrides` / `schemeOverrides` cho các slug/loại căn không còn hợp lệ.
   - Đồng bộ URL qua `router.replace(buildCompareProjectsHref(...), { scroll: false })`.
   - **Cập nhật `activeBenchmark.highlights` (giữ nguyên tối đa 3 thẻ, KHÔNG chạm `ComparisonHighlightsStrip.tsx`):** khi `paymentMode !== "none"` và có cashflow winner (`bestMonthlyPaymentSlug` cho `htls_loan` hoặc `bestEffectivePriceSlug` / `bestEquitySlug`), thay thế thẻ `key: "policy"` bằng thẻ highlight dòng tiền tương ứng (tránh sinh thẻ thứ 4 làm vỡ lưới `lg:grid-cols-3` trên Web và bóp hẹp hàng thẻ trên PDF).
   - Đồng bộ sang `ExportShareBar`, `ShareButton`, `ComparisonPdfButton`, và `PrivateContactFormClient`.
   - **Ràng buộc contract:** Tuyệt đối **không** chứa chuỗi `zalo` (bất kể hoa/thường) trong `ProjectComparisonMatrix.tsx` (`test-export-contracts.mjs`).

#### D. Đồng bộ các luồng liên quan (Share Link, Ảnh PNG, PDF, Lead)

| Luồng | Thay đổi kỹ thuật |
| :--- | :--- |
| **Share Link & OG** | URL `?slugs=a,b,c&unit=2pn&pay=htls_loan` (+ `&units=` / `&schemes=` khi đổi khác mặc định). OG card cập nhật subtitle/badge gọn khi `unit !== "all"` và `pay !== "none"`. |
| **Ảnh PNG (`web/src/lib/share/summary-card.ts`)** | Giữ kích thước `1080×1350`. Mở rộng optional `cashflowLabel?: string` trên `CompareSummaryCardProject` (chỉ **1 dòng gọn**, VD `HĐMB 2,1 tỷ · HTLS 0% 24th · Sau ưu đãi ~68 tr/th`). Khi `project.cashflowLabel` có giá trị và vẽ 3 dự án, ép `maxCautionLines = 1` để đảm bảo không tràn đáy card. |
| **PDF A4 ngang (`ComparisonReportPdf.tsx` & `ComparisonPdfButton.tsx`)** | Khi `paymentMode === "none"`: giữ nguyên bố cục hiện tại. Khi `paymentMode !== "none"`: thêm khối dòng tiền 3–4 dòng ngay trong nhóm Định giá (căn & gói, giá thực trả + KPBT, vốn ký HĐMB / TTS cần sẵn + lũy kế bàn giao, trả góp + stress-test nếu vay) kèm ghi chú giả định & disclaimer. Tuân thủ nghiêm: **không** đặt `lineHeight` trên `<View>`, cỡ chữ `8.5–18pt`, gộp chuỗi tiêu đề 1 lần, giữ `orientation="landscape"` và `brand-contract.ts`, không `/cdn-cgi/image`. |
| **Lead (`PrivateContactFormClient`)** | Đưa `paymentMode`, `selectedUnits`, `selectedSchemes`, `estimatedPrimaryEquity`, `estimatedMonthlyPayment` vào `interestData` & `scenarioSummary` để cố vấn nắm đúng kịch bản khách quan tâm ngay cuộc gọi đầu. |

### 2.6. Ngoài phạm vi (Out-of-Scope — Backlog Giai đoạn 2)

- Chọn phương án thanh toán **chéo nhóm độc lập từng cột** (so chéo *Trả sớm* dự án A với *Vay HTLS* dự án B).
- Thanh trượt chỉnh giả định vay trực tiếp trên `/projects/compare` (`LTV`, `lãi thả nổi`, `kỳ hạn`, `chi phí cơ hội`).
- Biểu đồ dòng tiền tự có theo năm (`Năm 1 / Năm 2 / Bàn giao`) trên `/projects/compare`.
- Mọi thay đổi schema D1 / Prisma migration / `/q/[code]` / `policy-engine.ts` (đã xử lý ở SPEC 1).
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `params`/`searchParams` Next.js 16 luôn `await`.
- [ ] **D1 & Prisma 7:** Không thay đổi `web/prisma/schema.prisma`, không cần tạo SQL migration mới.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth/RBAC/form Turnstile hay media upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white` cứng); bo góc chỉ `0px`/`4px` (cấm `rounded-full` trên nút/tem chữ); `Copy Minimalism` & Copy Budget; dùng `ScrollRail`, `.metric-value`; giữ `md:align-top` và nguyên tắc Tầng 1 / Tầng 2 trong bảng đối chiếu.
- [x] **SEO & Editorial Gate:** Giữ `robots: { index: false, follow: true, nocache: true }` ở `/projects/compare`; không ảnh hưởng `sitemap.ts`, `isProjectComplete`, `isPostIndexable`, `ProjectDetailTabs`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** `Orchestrator (Neon + Helium)` — thực thi tuần tự 1 luồng để đảm bảo hợp đồng domain giữa UI, PDF, PNG và test đồng bộ tuyệt đối.

### Execution Lane — `@orchestrator` (Neon plan + Helium execute)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/projects/compare-cashflow.ts` *(NEW)*
  - `web/src/features/projects/compare.ts`
  - `web/src/app/(public)/projects/compare/page.tsx`
  - `web/src/features/projects/components/compare/ComparisonPaymentModeBar.tsx` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonTableGroups.tsx`
  - `web/src/features/projects/components/ProjectComparisonMatrix.tsx`
  - `web/src/features/projects/components/ComparisonPdfButton.tsx`
  - `web/src/features/projects/components/ComparisonReportPdf.tsx`
  - `web/src/lib/share/summary-card.ts` *(chỉ thêm dòng optional `cashflowLabel` và guard `maxCautionLines = 1` cho `CompareSummaryCardProject`)*
  - `web/scripts/test-domain-services.ts` *(chỉ thêm test case mới, không xóa/sửa yếu test cũ)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - `web/prisma/**`, `web/package.json`, `web/pnpm-lock.yaml`
  - `web/src/features/investment/**` *(đã hoàn thiện ở SPEC 1; chỉ tái sử dụng)*
  - `web/src/features/projects/components/compare/ComparisonHighlightsStrip.tsx` *(giữ tối đa 3 thẻ qua thay thế key `"policy"`)*
  - `web/src/lib/pdf/PdfDocumentShell.tsx`, `web/src/lib/export/brand-contract.ts`
  - Các assertion test hiện có trong `web/scripts/**`
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Hoàn thành đầy đủ 4 tầng (domain `compare-cashflow.ts`, SSR `page.tsx`, UI + alignment + deep-link `unitId`/`flScheme`, đồng bộ Link/PNG/PDF/Lead) theo đúng 2 quyết định đã chốt ở Mục 2.4 (`1A` toggle tắt mặc định & ẩn PV ở Giai đoạn 1).
  - Báo cáo đầy đủ kết quả lệnh kiểm chứng và bằng chứng trực quan PDF & PNG vào `specs/2026-12-25-compare-cashflow-payment-scenarios/report.md`.

### Verifier Lane — `@verifier` *(model khác với worker)*
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, ghi báo cáo vào `specs/2026-12-25-compare-cashflow-payment-scenarios/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Đối chiếu `git diff` với danh sách `OWNS` và Checklist Mục 6.
  - Xác nhận pass 100% lệnh ở Mục 5 + kiểm tra trực quan file PDF và ảnh PNG 3 dự án không khuyết chữ, không tràn đáy card, phân trang gọn.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [x] **UI Public đổi (`pnpm layout:check`):**
  - Bộ 10 route mặc định: `60/60` tổ hợp (`393px / 480px / 1440px` × Light & Dark).
  - Đường dẫn `/projects/compare` với dữ liệu mock thật ở các trạng thái:
    - `&unit=2pn&pay=early_payment`
    - `&unit=2pn&pay=installment`
    - `&unit=2pn&pay=htls_loan`
    - Tổ hợp trộn chung cư + biệt thự thấp tầng (`&unit=2pn&pay=htls_loan`)
    - Kiểm tra deep-link bấm `Mở lịch đóng tiền chi tiết →` mở đúng tab `Tính dòng tiền`, đúng `unitId` và đúng `flScheme`.
- [x] **Kiểm tra trực quan PDF & PNG thật (Playwright tải qua nút `Tải PDF` và `Lưu ảnh`):**
  - Xuất PDF khi `pay=none` và khi `pay=htls_loan` (bản 2 và 3 dự án): tiêu đề không mất ký tự, chữ `8.5–18pt` sắc nét, hàng lối thẳng đều, không hở khoảng trắng giãn dòng.
  - Xuất PNG (`1080×1350`) cho **bản 3 dự án** khi `pay=htls_loan`: kiểm tra dòng `cashflowLabel` và 1 dòng `ĐIỂM CẦN LƯU Ý` nằm trọn trong card, không tràn viền hay đè chữ.
- [x] **Unit tests mới trong `web/scripts/test-domain-services.ts`:**
  - `normalizeComparePaymentMode`, `normalizeCompareUnitOverrides`, `normalizeCompareSchemeOverrides` (parse hợp lệ, fallback an toàn khi input bẩn).
  - `buildCompareProjectsHref` giữ tương thích ngược, tự dọn override của slug không còn trong danh sách, và bỏ `pay`/`units`/`schemes` khi `unitCategory === "all"` hoặc `pay === "none"`.
  - Tính dòng tiền từ `ACTIVE_POLICY` cho cả 3 mode: kiểm tra `early_payment` lấy `earlyPaymentUpfrontEquity`, `installment` & `htls_loan` lấy `equityRequiredUntilContract` + `equityUntilHandover`, kiểm tra `postGraceMonthlyPayment`, `stressPlus2MonthlyPayment`, và `netMonthlyCashflowBase` (trừ 10% opex, không fallback `defaultMonthlyRent` khi căn không có giá thuê).
  - Tie-breaker chọn gói mặc định khi dự án có ≥ 2 gói hợp lệ cùng mode và override sang gói khác qua `schemeOverrides`.
  - Fallback sang `FINANCIAL_LAB` (gắn nhãn ước tính) khi không có `ACTIVE_POLICY`, và trả `source: "NONE"` + `unavailableReason` khi thiếu dữ liệu hoặc loại căn không hợp lệ (`isEligible === false`).
  - `computeCashflowWinners`: chỉ trả winner khi ≥ 2 dự án hợp lệ và không hòa; `bestEquitySlug` là `null` ở mode `early_payment`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc danh sách `OWNS` (hoặc `specs/2026-12-25-compare-cashflow-payment-scenarios/report.md`).
- [ ] **Không vi phạm `test-export-contracts.mjs`:** Không xuất hiện chuỗi `zalo` (mọi kiểu chữ hoa/thường) trong `ProjectComparisonMatrix.tsx`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-25-compare-cashflow-payment-scenarios/spec.md
Thực thi theo đúng chế độ Orchestrator (Neon + Helium) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (kèm pnpm layout:check trên dữ liệu mock thật và kiểm tra trực quan file PDF + PNG 3 dự án xuất ra), rồi ghi đầy đủ kết quả vào specs/2026-12-25-compare-cashflow-payment-scenarios/report.md.
```
