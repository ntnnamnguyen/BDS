# SPEC C: Gợi ý Chéo Phương án Thanh toán Theo Tài chính & Tối ưu Bố cục Gọn trên `/projects/compare`

> **Trạng thái:** `DONE` *(Report PASS 2026-12-25 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 42/42 targeted compare/budget/landing/living · 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Domain → State → UI → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Luồng phụ thuộc tuần tự từ Domain (`compare-advisor.ts` + `compare-cashflow.ts`) → State (`useComparisonMatrixState.ts`) → UI (`ComparisonBudgetBar.tsx`, `ComparisonAdvisorStrip.tsx`, `ComparisonCashflowRows.tsx`, `ProjectComparisonMatrix.tsx`, `ReverseBudgetPanel.tsx`) → Unit Tests (`test-domain-services.ts`). Chạy **Orchestrator (Neon + Helium)** đảm bảo đồng bộ kiểu dữ liệu và không phát sinh xung đột.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Giải quyết đồng thời 3 bài toán cốt lõi trên luồng `/analysis` → `/projects/compare`:
- **Tư duy tư vấn (dừng ở mức gợi ý — khách tự quyết):** Khi khách nhập ngân sách (`budgetEq` / `budgetPay`), tự động kiểm tra chéo **cả 3 phương án thanh toán** (`early_payment`, `installment`, `htls_loan`) cho từng dự án để gợi ý phương án hợp tài chính nhất, giải thích ngắn gọn bằng số (*vì sao chọn / vì sao loại 2 phương án kia*), và đưa ra **lối thoát cụ thể theo 3 nấc** nếu căn đang xem ngoài tầm tài chính.
- **Tối ưu UI/UX (Mobile + Desktop):** Dọn bỏ tình trạng xếp chồng 2 tầng hộp tóm tắt (`ComparisonHighlightsStrip` + `ComparisonQuickVerdictCard`), sửa lỗi preset `1,5–5 tỷ` nằm lệch ngữ cảnh dưới ô trả góp trên Mobile, và thu gọn `ComparisonBudgetBar` thành 1 dòng trên Mobile khi đã có số.
- **Liền mạch cầu nối `/analysis` → `/projects/compare`:** Không để mất ngữ cảnh ngân sách khi khách đi từ bài toán tầm giá ngược sang `/projects/compare` mà chưa có `unit`/`pay` (hoặc chưa chọn đủ 2 dự án); tự động gắn `slugs` từ Khay so sánh nếu đã có sẵn và tự bật `pay` khi khách chọn loại căn.

Chi tiết từng phần:

1. **Module Domain thuần `web/src/features/projects/compare-advisor.ts` *(NEW)*:**
   - Export các kiểu dữ liệu & hàm thuần (không phụ thuộc React, không circular import với `compare-cashflow.ts`):
     - `export type CompareAdviceTier = "safe_fit" | "tight_fit" | "stretch" | "out_of_budget" | "unassessed";`
     - `export interface CompareSchemeEvaluationCandidate`: đánh giá cho từng gói khả dụng trong mỗi `mode: ActiveComparePaymentMode` (`early_payment` | `installment` | `htls_loan`) bằng `evaluateComparisonItemCashflow(...)`, gồm `mode`, `tier`, `schemeCode`, `schemeName`, `source`, `cashflow`, `equityGap`, `handoverEquityGap`, `monthlyGap`, `stressPlus2Gap`, `monthlyAccumulationRequired`, `presentValueCost`, `rejectionReason` (chuỗi ngắn bằng số giải thích vì sao gói này kém hơn/bị loại).
       - **Quét đủ mọi gói trong từng chế độ:** Với mỗi `mode`, gọi `evaluateComparisonItemCashflow` lần đầu để lấy `availableSchemes`; nếu `availableSchemes.length >= 2`, tiếp tục gọi với `schemeOverrideCode` cho các gói còn lại trong `availableSchemes` để không bỏ sót gói vừa túi tiền hơn (VD: gói vay 50% đạt `safe_fit` trong khi gói mặc định vay 70% bị `stretch`).
     - `export type CompareRecoveryAction`:
       - `{ kind: "smaller_unit"; unitId: string; unitLabel: string; areaLabel: string | null; recommendedMode: ActiveComparePaymentMode; schemeCode: string | null; label: string }` *(Nấc 1: căn có giá niêm yết thấp hơn cùng loại trong `selectableUnits` đạt `safe_fit`/`tight_fit`)*
       - `{ kind: "lower_category"; unitCategory: SpecificCompareUnitCategory; unitCategoryLabel: string; label: string }` *(Nấc 2: hạ 1 bậc loại căn có dữ liệu trong `item.unitBreakdowns` theo đúng enum `SpecificCompareUnitCategory`: `"4pn_plus" -> "3pn" -> "2pn" -> "1pn"`, và `"low_rise" -> "4pn_plus" -> "3pn" -> "2pn" -> "1pn"` nếu dự án có nhóm căn hộ; nhãn đọc từ `COMPARE_UNIT_CATEGORY_LABELS`)*
       - `{ kind: "browse_budget"; href: string; safeBudgetLabel: string; label: string }` *(Nấc 3: dùng `calculateReverseSafeBudget` & `formatBudgetRangeLabel` từ `@/features/investment/reverse-budget` + `resolveBudgetBucketForPrice` từ `@/features/projects/filters`)*
     - `export interface CompareProjectCrossPaymentAdvice`:
       - `slug: string`
       - `projectName: string`
       - `tier: CompareAdviceTier`
       - `tierLabel: string` *(ngắn 1–3 chữ: `Vừa sức`, `Căng dòng tiền`, `Cần cố nhẹ`, `Ngoài tầm`, `Chưa đủ dữ liệu`)*
       - `isReferenceEstimate: boolean` *(`recommendedCandidate.source === "FINANCIAL_LAB"`, tức `source !== "ACTIVE_POLICY"` trong tập nguồn hợp lệ)*
       - `recommendedMode: ActiveComparePaymentMode | null`
       - `recommendedSchemeCode: string | null`
       - `recommendedSchemeLabel: string | null`
       - `currentModeCandidate: CompareSchemeEvaluationCandidate | null` *(kết quả chấm của gói đang chọn trên bảng để đồng bộ badge Row 3 không mâu thuẫn)*
       - `headline: string` *(1 dòng ngắn ≤ 14 từ, VD `"Gợi ý: Vay HTLS · Đủ vốn HĐMB, trả 42 tr/th"` hoặc `"Ngoài tầm căn 2PN 88 m² (thiếu 650 tr HĐMB)"`)*
       - `reasons: string[]` *(tối đa 3 gạch đầu dòng ngắn bằng số cho `<details>`: (1) Vì sao chọn gói này, (2) Vì sao 2 phương án kia kém hơn/không chọn, (3) Lưu ý rủi ro stress +2% hoặc kế hoạch tích lũy đến bàn giao)*
       - `recoveryAction: CompareRecoveryAction | null` *(chỉ xuất hiện khi `tier === "out_of_budget"` hoặc `tier === "stretch"`)*
     - `export function toCompareBudgetAssessment(candidate: CompareSchemeEvaluationCandidate | null, paymentMode: ComparePaymentMode): CompareBudgetAssessment`:
       - Quy đổi kết quả chấm của `currentModeCandidate` sang kiểu `CompareBudgetAssessment` (`safe_fit -> "fit"`, `tight_fit | stretch -> "tight"`, `out_of_budget -> "over_budget"`, `unassessed -> "unassessed"`) kèm `summaryLabel` khớp hoàn toàn với Card Advisor phía trên (không sửa `compare-decision.ts` để bảo toàn 100% unit test SPEC B).
     - `export function evaluateProjectCrossPaymentAdvice(input: { item: ProjectComparisonItem; activeUnitCategory: CompareUnitCategory; currentPaymentMode: ActiveComparePaymentMode; currentUnitId: string | null; currentSchemeCode?: string | null; budget: CompareBudgetInput }): CompareProjectCrossPaymentAdvice`:
       - **Quy tắc phân bậc chặt chẽ (khóa cứng):**
         - Nếu cả `maxEquityUntilContract` và `maxMonthlyPayment` đều `null`/`<= 0`, **hoặc** cả 3 phương án đều không có dữ liệu khả dụng (`unavailableReason !== null` / `source === "NONE"`) → `tier: "unassessed"`, `recoveryAction: null` (không báo nhầm `Ngoài tầm` khi thiếu dữ liệu).
         - **Chặn chấm nhầm khi thiếu dữ liệu đối chiếu:** Bất kỳ ứng viên nào có đồng thời `equityGap === null` và `monthlyGap === null` bắt buộc xếp `tier: "unassessed"` (VD: khi khách **chỉ nhập `budgetPay`** mà chưa nhập `budgetEq`, gói `early_payment` và `installment` không có nghĩa vụ trả góp ngân hàng phải xếp `unassessed`, tuyệt đối không cho lọt thành `safe_fit` để gợi ý Trả sớm).
         - **Tích lũy đến bàn giao cho gói Tiến độ (`installment`):**
           - Dùng `handoverMonths` từ `ProjectComparisonCashflowResult` (lấy từ `resolveHandoverOffset`, clamp tối thiểu `12` tháng, tối đa `36` tháng khi tính mức tích lũy; fallback `24` tháng nếu `handoverMonths` là `null`/`undefined`/`<= 0`).
           - Khi `maxEquity` có giá trị, `primaryEquityRequired <= maxEquity` (đủ ký HĐMB), nhưng `equityUntilHandover > maxEquity`:
             - Nếu có `maxMonthlyPayment > 0`: tính `monthlyAccumulationRequired = (equityUntilHandover - maxEquity) / months`. Nếu `<= maxMonthlyPayment * 0.6` → `safe_fit`; nếu `<= maxMonthlyPayment * 0.85` → `tight_fit`; nếu `<= maxMonthlyPayment * 1.0` (vượt nhẹ `≤ 15%` so với trần tích lũy `85%`) → `stretch`; nếu `> maxMonthlyPayment` → `out_of_budget`. Ghi rõ mức cần tích lũy/tháng trong `reasons`.
             - Nếu **chưa nhập `maxMonthlyPayment`** (`null`): không tự xếp `safe_fit` — tối đa `tight_fit` kèm lý do `"Đủ vốn ký HĐMB, cần chuẩn bị thêm X tỷ đến bàn giao"`.
         - **Kiểm tra vốn bàn giao cho gói Vay (`htls_loan`):** Cửa bắt buộc là `primaryEquityRequired` (vốn ký HĐMB) và `postGraceMonthlyPayment`. Nếu `equityUntilHandover > maxEquity` dù đã đủ `primaryEquityRequired`, hạ tối đa xuống `tight_fit` (nếu đang `safe_fit`) và ghi rõ phần chênh cần bổ sung đến bàn giao trong `reasons`.
         - **`safe_fit`:** Có ít nhất 1 cửa được chấm (`equityGap !== null || monthlyGap !== null`), đủ vốn ban đầu (`equityGap >= 0` nếu có `maxEquity`), đủ dòng tiền cơ sở (`monthlyGap >= 0` nếu có vay & có `maxMonthly`), đủ điều kiện tích lũy (nếu `installment`), **VÀ** chịu được Stress `+2%` (`stressPlus2Gap >= 0` hoặc chưa nhập `maxMonthlyPayment`).
         - **`tight_fit`:** Đủ vốn ban đầu và dòng tiền cơ sở, nhưng Stress `+2%` vượt trần, hoặc gói `installment` cần tích lũy `60%–85%` ngân sách tháng / chưa nhập `maxMonthly` trong khi `equityUntilHandover > maxEquity`, hoặc gói `htls_loan` có `equityUntilHandover > maxEquity`.
         - **`stretch`:** Vượt nhẹ `≤ 15%` ở vốn ban đầu hoặc dòng tiền cơ sở (và không có cửa bắt buộc nào vượt quá `15%`).
         - **`out_of_budget`:** Vượt `> 15%` ở ít nhất 1 cửa bắt buộc trên tất cả các gói được chấm.
       - **Quy tắc chọn gói tối ưu (Ưu tiên An toàn dòng tiền, tie-break `PV_cost`):**
         - Loại ứng viên `unassessed` khỏi tập tranh giải (chỉ trả `unassessed` nếu mọi ứng viên đều `unassessed`); chọn các ứng viên ở bậc cao nhất (`safe_fit` > `tight_fit` > `stretch` > `out_of_budget`).
         - Nếu nhiều ứng viên cùng bậc: ưu tiên gói có **biên an toàn trả góp hàng tháng lớn nhất** (gói không vay có nghĩa vụ trả ngân hàng `0 đ` được ưu tiên nếu không vượt ngưỡng tích lũy và chênh `presentValueCost <= 3%`), tie-break tiếp bằng **`presentValueCost` thấp nhất**.
       - **Recovery Waterfall khi `tier === "out_of_budget"` hoặc `tier === "stretch"`:**
         - **Nấc 1 (`smaller_unit`):** Quét các căn khác trong `item.activeUnitBreakdown?.selectableUnits` có giá niêm yết (tính qua `resolveComparisonUnitListedPrice` từ `compare-cashflow.ts`, dùng `estimatedPrice ?? pricePerSqm * areaSqm`) **thấp hơn** căn hiện tại; chọn căn diện tích lớn nhất vẫn đạt `safe_fit` hoặc `tight_fit` ở ít nhất 1 phương án → trả `smaller_unit` (kèm `recommendedMode` & `schemeCode` tối ưu của căn đó).
         - **Nấc 2 (`lower_category`):** Nếu Nấc 1 không có, tìm trong `item.unitBreakdowns` bậc loại căn thấp hơn gần nhất có dữ liệu (`"low_rise" -> "4pn_plus" -> "3pn" -> "2pn" -> "1pn"`, đọc nhãn từ `COMPARE_UNIT_CATEGORY_LABELS`) → trả `lower_category`.
         - **Nấc 3 (`browse_budget`):** Nếu cả Nấc 1 & Nấc 2 không có:
           - Nếu có đủ `maxEquity > 0` và `maxMonthly > 0`: gọi `calculateReverseSafeBudget({ equity: maxEquity, maxMonthlyPayment: maxMonthly, loanTermYears: 20 })`, định dạng `safeBudgetLabel = formatBudgetRangeLabel(safeBudgetMin, safeBudgetMax)` và dẫn sang `/projects?budget=${resolveBudgetBucketForPrice(safeBudgetMax)}`.
           - Nếu **chỉ có `maxEquity > 0`** (không nhập `maxMonthly`): ước tính trần tham chiếu thận trọng (`maxEquity` nếu đang xem TTS, hoặc `maxEquity * 2` với đòn bẩy 50%) và dẫn `/projects?budget=${resolveBudgetBucketForPrice(targetPrice)}` kèm nhãn gợi ý rõ ràng.
           - Nếu **chỉ có `maxMonthly > 0`** (chưa nhập `maxEquity`): dùng `buildAnalysisSharePath({ mode: "reverse", cap: maxMonthly })` từ `@/features/investment/share-params` dẫn sang `/analysis?mode=reverse&...` để khách nhập vốn tự có và tính tầm giá chính xác (tránh lỗi `safeBudgetMin = 0` → luôn nhảy `under_5`).

2. **Bổ sung trường tóm tắt nhẹ & helper giá/thời gian vào `web/src/features/projects/compare-cashflow.ts`:**
   - Export helper `resolveComparisonUnitListedPrice(unit, fallbackTotalPriceMin)` (tái sử dụng chính `resolveListedPriceWithVat` hiện có, không nhân bản logic giá).
   - Thêm trường optional `handoverMonths?: number | null` vào `ProjectComparisonCashflowResult` (đánh dấu optional `?:` để tương thích ngược hoàn toàn với fixture `makeCashflow` trong test SPEC B cũ mà không phải sửa dòng test cũ; vẫn luôn gán `resolveHandoverOffset(scheme, evaluated)` trong `evaluateComparisonItemCashflow` và `null` trong `buildEmptyCashflowResult`).
   - Khai báo `export interface CompareCrossPaymentRecommendationSummary { recommendedMode: ActiveComparePaymentMode; recommendedSchemeCode: string | null; recommendedModeLabel: string; tierLabel: string; isDifferentFromCurrent: boolean; }` và thêm `crossPaymentRecommendation?: CompareCrossPaymentRecommendationSummary;` vào `ProjectComparisonCashflowResult`.
   - Mục đích: `compare-advisor.ts` dùng chung nguồn tính giá & số tháng bàn giao chuẩn, còn `ComparisonCashflowRows.tsx` đọc trực tiếp từ `cashflowBySlug[item.slug]` mà **không phải sửa `ComparisonTableGroups.tsx` hay `ComparisonPricingRows.tsx`**.

3. **Tối ưu `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx`:**
   - **Sửa lỗi lệch ngữ cảnh preset trên Mobile:** Đặt 4 nút chọn nhanh vốn (`1,5 tỷ`, `2 tỷ`, `3 tỷ`, `5 tỷ`) **trực tiếp bên dưới ô `Vốn sẵn ký HĐMB` / `Vốn sẵn TTS`** (nằm cùng khối/cột với ô vốn, trước khi tới ô thứ 2 trên Mobile). Đặt 3 nút chọn nhanh dòng tiền tháng (`30 tr`, `50 tr`, `80 tr`) ngay dưới ô thứ 2 (áp dụng khi `paymentMode === "htls_loan" || paymentMode === "installment"` để khớp 1-1 với cả trả góp và tích lũy tiến độ). Mỗi dải preset bọc trong `<ScrollRail wrapFrom="md" fadeBgClassName="from-tlc-surface">`.
   - **Đổi nhãn ô thứ 2:** `Trả / tích lũy tối đa / tháng` (dùng thống nhất cho cả vay HTLS lẫn tích lũy tiến độ).
   - **Tự thu gọn 1 dòng trên Mobile (`md:hidden` summary bar) không giật khi đang gõ:**
     - Quản lý state `isMobileExpanded`: khởi tạo `false` nếu trang mở sẵn có ngân sách (`equityBudget !== null || monthlyBudget !== null`), và `true` nếu chưa có ngân sách. **Tuyệt đối không tự thu gọn trong lúc người dùng đang gõ** vào input; chỉ thu gọn về thanh 1 dòng khi người dùng bấm nút `Áp dụng` / `Xong` (hoặc khi mở sẵn từ URL có `budgetEq`/`budgetPay`).
     - Thanh 1 dòng (`md:hidden`): bố cục `flex items-center justify-between gap-2`; phần tóm tắt bên trái đặt `min-w-0 truncate text-xs text-tlc-ink` (VD `Ngân sách: 5 tỷ · 80 tr/th`); cụm 2 nút bên phải (`Sửa` và `Xóa`) đặt trong `flex shrink-0 items-center gap-1.5` với cùng chiều cao cứng `h-7 shrink-0 whitespace-nowrap rounded-[4px]` để đảm bảo 0 lỗi `no-button-text-overflow` / `height-drift` ở `393px`.
     - Trên Desktop (`hidden md:block`) luôn mở gọn 2 cột ngang. **Tuyệt đối 0 chuỗi `zalo`**.

4. **Tạo `web/src/features/projects/components/compare/ComparisonAdvisorStrip.tsx` *(NEW)*:**
   - Khối gợi ý duy nhất đặt ngay dưới `ComparisonBudgetBar` khi khách đã nhập ngân sách (thay cho việc chồng 2 tầng `ComparisonHighlightsStrip` + `ComparisonQuickVerdictCard`):
     - Desktop: lưới `grid-cols-2` (hoặc `grid-cols-3` khi 3 dự án) song song khớp cột dự án bên dưới. Mobile: xếp dọc gọn (`space-y-2.5`).
     - Mỗi card (`rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 dark:bg-tlc-surface`):
       - **Hàng 1:** Tên dự án (`font-heading text-sm font-medium text-tlc-ink min-w-0 truncate`) + badge trạng thái (`Vừa sức` `border-tlc-safe-border bg-tlc-safe-bg text-tlc-safe`, `Căng dòng tiền` / `Cần cố nhẹ` `border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn`, `Ngoài tầm` `border-tlc-risk-border bg-tlc-risk-bg text-tlc-risk`, `Chưa đủ dữ liệu` `border-tlc-border bg-tlc-surface text-tlc-muted`, bo góc `rounded-[4px]`, **không `rounded-full`**) + nhãn nhỏ `Tham chiếu` nếu `isReferenceEstimate`.
       - **Hàng 2:** `headline` (1 dòng gọn, `.metric-value` cho số tiền) + tối đa **1 nút hành động gợi ý mảnh** (`h-7 max-w-full overflow-hidden rounded-[4px]` kèm `<span className="truncate">` bên trong để đảm bảo `0` lỗi `no-button-text-overflow` ở `393px`):
         - Nếu khả thi & khác chế độ đang xem: **`Xem theo {ModeLabel} →`** (làm rõ toàn bảng sẽ chuyển chế độ sang phương án này).
         - Nếu khả thi, cùng chế độ nhưng khác mã gói: **`Chọn gói này →`** (chỉ đổi gói của riêng dự án đó).
         - Nếu `out_of_budget` / `stretch` & có `recoveryAction`:
           - `smaller_unit`: nhãn rút gọn ưu tiên diện tích hoặc mã căn (VD **`Thử căn 68 m² →`** thay vì nhồi cả `unitLabel` dài).
           - `lower_category`: **`Thử nhóm {unitCategoryLabel} →`** (gọi `onSelectUnitCategory`).
           - `browse_budget`: **`<Link href={href}>Xem dự án trong tầm giá →</Link>`**.
       - **Hàng 3 (đóng mặc định):** `<details>` với `<summary>` mảnh **`Xem lý do gợi ý`** — mở ra hiển thị 2–3 gạch đầu dòng từ `advice.reasons`. **Tuyệt đối 0 chuỗi `zalo`**.

5. **Tích hợp sạch tại `useComparisonMatrixState.ts`, `ComparisonCashflowRows.tsx`, `ProjectComparisonMatrix.tsx`:**
   - `useComparisonMatrixState.ts`:
     - Tính `crossPaymentAdviceBySlug` khi `activePaymentMode !== "none"` và có ít nhất 1 ngân sách (`hasActiveBudget = buyerEquityBudget !== null || buyerMonthlyBudget !== null`).
     - Khi `hasActiveBudget`: đồng bộ `budgetAssessments[item.slug]` và `cashflowBySlug[item.slug].budgetAssessment` từ `toCompareBudgetAssessment(advice.currentModeCandidate, activePaymentMode)` (đảm bảo badge trong bảng không bao giờ mâu thuẫn với Card Advisor) và gắn `crossPaymentRecommendation` vào `cashflowBySlug[item.slug]`.
     - **Tự bật phương án thanh toán khi chọn loại căn nếu đã có ngân sách:** Trong `handleSelectUnitCategory(nextUnit)`, khi `nextUnit !== "all"` và `selectedPaymentMode === "none"` và `hasActiveBudget` là `true`, tự nâng `nextPay` thành `buyerMonthlyBudget !== null ? "htls_loan" : "installment"` (giúp khách đi từ `/analysis` chỉ cần chọn loại căn là thấy ngay `ComparisonBudgetBar` + `ComparisonAdvisorStrip`, không cần click thêm lần nữa).
     - Expose `hasActiveBudget`, `crossPaymentAdviceBySlug`, `handleApplyRecommendedOption(slug, mode, schemeCode, unitId?)`:
       - Nếu `mode !== activePaymentMode`: chuyển `selectedPaymentMode` sang `mode`, **xóa sạch `schemeOverrides` của các dự án khác** và chỉ giữ `{ [slug]: schemeCode }` nếu `schemeCode` hợp lệ (tránh rác URL mã gói cũ của dự án khác); giữ `unitOverrides` và cập nhật `[slug]: unitId` nếu có.
       - Nếu `mode === activePaymentMode`: chỉ cập nhật `schemeOverrides[slug]` (và `unitOverrides[slug]` nếu có).
       - Đồng bộ URL bằng `router.replace(..., { scroll: false })` kèm `budgetEq` / `budgetPay`.
     - Bỏ tính `quickTakeaways` không còn dùng để giữ code sạch (vẫn giữ nguyên hàm `buildQuickDecisionTakeaways` trong `compare-decision.ts` cho test SPEC B).
   - `ComparisonCashflowRows.tsx`:
     - Dưới dropdown chọn gói, nếu `cf.crossPaymentRecommendation?.isDifferentFromCurrent`, hiển thị đúng 1 dòng chữ siêu mảnh (`text-[11px] text-tlc-pine`): `Gợi ý hợp túi tiền hơn: {cf.crossPaymentRecommendation.recommendedModeLabel}`.
   - `ProjectComparisonMatrix.tsx`:
     - **Dải giữ ngữ cảnh ngân sách 1 dòng khi thiếu `slugs`/`unit`/`pay`:** Khi `hasActiveBudget && (items.length < 2 || effectiveUnitCategory === "all" || activePaymentMode === "none")`, hiển thị 1 dải gọn (`rounded-[4px] border border-tlc-border bg-tlc-surface px-4 py-2.5 flex items-center justify-between gap-2`) xác nhận ngân sách đã mang theo (VD `Ngân sách: 3 tỷ · 60 tr/th` kèm hướng dẫn 1 vế ngắn: *"Chọn 2 dự án để chấm vừa túi tiền"* khi `items.length < 2`, *"Chọn loại căn để bật gợi ý phương án"* khi `effectiveUnitCategory === "all"`, hoặc *"Chọn phương án thanh toán để xem gợi ý"* khi `activePaymentMode === "none"`), phần chữ đặt `min-w-0 flex-1 text-xs text-tlc-ink` và nút `Xóa mức` (`h-7 shrink-0 whitespace-nowrap rounded-[4px]`) gọi `handleBudgetChange(null, null)` để đạt 0 lỗi tràn/lệch ở `393px`. Đặt ngay trên `<ComparisonSelectorBar />` khi `items.length < 2`, và ngay dưới `<ComparisonUnitFilterBar />` / `<ComparisonPaymentModeBar />` khi `items.length >= 2`.
     - **Khử trùng lặp 2 tầng hộp trên bảng & dọn file mồ côi:**
       - Gỡ import/render `<ComparisonQuickVerdictCard />` và **xóa hẳn file `web/src/features/projects/components/compare/ComparisonQuickVerdictCard.tsx`** (tránh dead code / ESLint unused; vẫn giữ nguyên `buildQuickDecisionTakeaways` trong `compare-decision.ts` để bảo toàn unit test SPEC B).
       - Khi `hasActiveBudget && activePaymentMode !== "none"`: hiển thị `<ComparisonAdvisorStrip />` và **không** render `<ComparisonHighlightsStrip />`.
       - Khi **chưa nhập ngân sách** (hoặc `activePaymentMode === "none"`): chỉ render `<ComparisonHighlightsStrip />`.
     - Giữ nguyên `ExportShareBar`, `CtaPanel`, và **0 chuỗi `zalo` (case-insensitive)**.

6. **Hoàn thiện đầu nối `compareByBudgetHref` tại `web/src/features/investment/components/ReverseBudgetPanel.tsx`:**
   - Đọc khay so sánh bằng `useOptionalCompareTray()` từ `@/features/projects/components/CompareTrayContext` (import `MAX_COMPARE_PROJECTS` từ `@/features/projects/compare`).
   - Dựng `compareByBudgetHref` bằng `URLSearchParams`:
     - Nếu khay so sánh có `tray.items.length >= 2`: gắn `slugs` (tối đa `MAX_COMPARE_PROJECTS` slug hợp lệ, nối bằng `,`) để đi thẳng vào bảng đối chiếu.
     - Chỉ gắn `budgetEq` khi `Number.isFinite(equity) && equity > 0` (`String(Math.round(equity))`); **tuyệt đối không xuất `budgetEq=0`**.
     - Chỉ gắn `budgetPay` khi `Number.isFinite(maxMonthlyPayment) && maxMonthlyPayment > 0` (`String(Math.round(maxMonthlyPayment))`); **tuyệt đối không xuất `budgetPay=0`**.
     - Gắn sẵn `pay=htls_loan` khi `maxMonthlyPayment > 0`, hoặc `pay=installment` khi chỉ có `equity > 0` (không gắn `pay` nếu cả 2 đều `<= 0`).
   - Giữ nguyên `<ExportShareBar />` và mọi quy chuẩn Editorial v4 (không thêm `rounded-full`, không `text-white` cứng trên `bg-tlc-pine`).

7. **Append Unit Tests tại `web/scripts/test-domain-services.ts` *(chỉ append cuối file)*:**
   - Suite `SPEC C (compare-advisor cross-payment & recovery)`:
     1. Kiểm tra chéo 3 phương án: cùng 1 ngân sách (`equity = 3 tỷ`, `monthly = 60 tr`), dự án có gói HTLS vừa sức (`safe_fit`) trong khi TTS thiếu vốn và Tiến độ vượt ngưỡng tích lũy → chọn đúng `htls_loan`, sinh đủ `reasons` (lý do chọn + lý do loại), và `toCompareBudgetAssessment` đồng bộ trạng thái với `currentModeCandidate`.
     2. Kiểm tra quét nhiều gói trong cùng 1 chế độ: dự án có 2 gói `HTLS_LOAN` (gói mặc định vay 70% bị `stretch`, gói vay 50% đạt `safe_fit`) → advisor chọn đúng mã gói vay 50%.
     3. Kiểm tra tích lũy đến bàn giao cho gói Tiến độ (`installment`) theo `handoverMonths`: khách đủ vốn ký HĐMB nhưng `equityUntilHandover > budgetEq` vẫn đạt `tight_fit`/`safe_fit` khi khoản tích lũy/tháng `<= 85%` ngân sách tháng; và khi **chỉ nhập `budgetEq`** (`maxMonthlyPayment = null`) thì không tự xếp `safe_fit` (tối đa `tight_fit`).
     4. Kiểm tra phân biệt `safe_fit` vs `tight_fit` khi cơ sở đạt nhưng Stress `+2%` vượt `maxMonthlyPayment`, và xác nhận `isReferenceEstimate === true` khi `source === "FINANCIAL_LAB"` (vs `false` khi `source === "ACTIVE_POLICY"`).
     5. Kiểm tra Recovery Nấc 1 (`smaller_unit` dùng `resolveComparisonUnitListedPrice`), Nấc 2 (`lower_category` theo đúng enum `"4pn_plus" -> "3pn" -> "2pn" -> "1pn"`), và Nấc 3 (`browse_budget` xử lý cả đủ 2 ô ngân sách lẫn trường hợp chỉ có `maxMonthlyPayment` mà thiếu `maxEquity`: đảm bảo `early_payment`/`installment` bị xếp `unassessed` thay vì gợi ý Trả sớm, và Nấc 3 dẫn sang `/analysis?mode=reverse&...` không bị ép về `under_5`).
     6. Kiểm tra dự án thiếu dữ liệu (`source === "NONE"` / mọi mode đều `unavailableReason !== null`) → trả `tier: "unassessed"`, `recoveryAction: null` (không báo nhầm `out_of_budget`).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- Không thay đổi Admin UI (`/admin/*`) hay `FinancialLab*`.
- Không chỉnh sửa `ComparisonTableGroups.tsx` (`overflow-x-clip` / `sticky top-[68px]`), `ComparisonPricingRows.tsx`, `ComparisonSecondaryRows.tsx`, `ComparisonReportPdf.tsx`, hay `summary-card.ts`.
- Không thêm nút chọn khẩu vị tài chính rườm rà ở tầng ngoài (mặc định ưu tiên *An toàn dòng tiền*, tie-break `PV_cost`).
- Không xóa/sửa/làm yếu bất kỳ assertion test cũ nào trong `web/scripts/**`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`eval`/`new Function`/`next-mdx-remote`; không value-import `@/server/` trong Client Components.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay query DB.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth/RBAC/Turnstile/media upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Token `--tlc-*`; dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white` cứng); bo góc chỉ `0px`/`4px` (cấm `rounded-full` trên nút/badge chữ); `Copy Minimalism` (nhãn/câu gợi ý ngắn ≤ 14 từ, lý do đóng mặc định trong `<details>`); dùng `.metric-value` (`tabular-nums`) và `ScrollRail` cho dải preset trên Mobile.
- [x] **SEO & Editorial Gate:** Giữ `robots: { index: false }` ở `/projects/compare`; 0 chuỗi `zalo` trong `ProjectComparisonMatrix.tsx`, `ComparisonBudgetBar.tsx`, `ComparisonAdvisorStrip.tsx`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** 1 làn tuần tự (`Orchestrator`: Planner `Neon` + Executor `Helium`). Không chạy nhiều `pnpm build` song song.

### Lane 1 — `@compare-advisor-orchestrator`
- **OWNS (chỉ được sửa/tạo/xóa các file sau):**
  - `web/src/features/projects/compare-advisor.ts` *(NEW)*
  - `web/src/features/projects/compare-cashflow.ts`
  - `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx`
  - `web/src/features/projects/components/compare/ComparisonAdvisorStrip.tsx` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonQuickVerdictCard.tsx` *(DELETE)*
  - `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx`
  - `web/src/features/projects/components/compare/useComparisonMatrixState.ts`
  - `web/src/features/projects/components/ProjectComparisonMatrix.tsx`
  - `web/src/features/investment/components/ReverseBudgetPanel.tsx`
  - `web/scripts/test-domain-services.ts` *(chỉ append test mới)*
- **MUST NOT TOUCH:**
  - Toàn bộ file ngoài danh sách `OWNS` (đặc biệt `ComparisonTableGroups.tsx`, `ComparisonPricingRows.tsx`, `ComparisonSecondaryRows.tsx`, `FinancialLab*`, `web/prisma/**`, mọi assertion cũ trong `web/scripts/**`).
  - `web/package.json`, `web/pnpm-lock.yaml`.
- **DONE MEANS:**
  - Hoàn tất đầy đủ 7 mục In-Scope tại Mục 2.1, pass toàn bộ cổng kiểm tra Mục 5, ghi báo cáo đầy đủ (`repo-relative` paths + `1-based` line numbers) vào `specs/2026-12-25-compare-cross-payment-advisor-and-ux-compact/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 7 route targeted (gồm trạng thái có ngân sách, trạng thái ngoài tầm tài chính, trạng thái hạ cánh từ `/analysis` thiếu `unit`/`pay` & không ngân sách):** `42/42` tổ hợp (`7 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`:
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment&budgetEq=5000000000&budgetPay=80000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=2000000000&budgetPay=50000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=800000000&budgetPay=15000000` *(kiểm chứng UI Recovery ngoài tầm tài chính trên 393px / 480px / 1440px)*
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cbiet-thu-ciputra-khu-k-t&unit=2pn&pay=htls_loan&budgetEq=3000000000&budgetPay=60000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&budgetEq=3000000000&budgetPay=60000000` *(kiểm chứng dải giữ ngữ cảnh ngân sách 1 dòng khi đi từ `/analysis` chưa có `unit`/`pay` trên 393px / 480px / 1440px)*
  - `/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living`
- [ ] **`test-export-contracts.mjs` `6/6`:** Pass toàn bộ 6 kiểm định tự động (bao gồm `ProjectComparisonMatrix.tsx` và `<ExportShareBar />` trong `ReverseBudgetPanel.tsx`).
- [ ] **Kiểm tra thủ công 0 chuỗi `zalo` (case-insensitive) trên 3 file UI Compare:** Chạy `grep -rni "zalo" web/src/features/projects/components/ProjectComparisonMatrix.tsx web/src/features/projects/components/compare/ComparisonBudgetBar.tsx web/src/features/projects/components/compare/ComparisonAdvisorStrip.tsx` → bắt buộc trả `0` kết quả.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Chỉ append test mới vào cuối `web/scripts/test-domain-services.ts`.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không phá chuẩn Editorial v4:** Không thêm `rounded-full` trên nút/badge chữ, không thêm `text-white` cứng trên `bg-tlc-pine`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi thuộc SPEC C đều nằm trong danh sách `OWNS` (và `specs/2026-12-25-compare-cross-payment-advisor-and-ux-compact/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng (`1-based`) và log lệnh trong `report.md` đều trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

```text
/run-spec specs/2026-12-25-compare-cross-payment-advisor-and-ux-compact/spec.md
Thực thi theo chế độ Orchestrator (Neon planner + Helium executor) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH (không đụng ComparisonTableGroups.tsx hay ComparisonPricingRows.tsx), checklist chống gian lận test ở Mục 6, chạy đủ bộ lệnh kiểm tra + pnpm layout:check (60/60 mặc định + 42/42 targeted gồm cả kịch bản ngoài tầm tài chính và hạ cánh từ /analysis) trong web/ và ghi đầy đủ bằng chứng vào specs/2026-12-25-compare-cross-payment-advisor-and-ux-compact/report.md.
```
