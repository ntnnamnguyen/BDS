# SPEC: Vá lỗi toán học P0 & Chuẩn hóa Financial Lab trước Go-Live

> **Trạng thái:** `DONE` *(Audit PASS 2026-12-29 — đã kiểm toán chéo `git diff`, vá bổ sung 2 điểm biên P2 tại `amortization.ts` & `FinancialLabResultsPanel.tsx`, 22/22 `OWNS`, `245/245` tests & `60/60` `pnpm layout:check` pass)*
> **Ngày tạo:** `2026-12-29`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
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
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Core Math/Types → Public/Admin UI & Share/PDF → Schemas/MCP → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Chuỗi thay đổi có phụ thuộc tuần tự trực tiếp từ tầng công thức & type lõi (`living-cost.ts`, `amortization.ts`, `policy-loan.ts`, `payment-comparison.ts`, `policy-engine.ts`) sang giao diện Public/Admin/Export (`ForwardCalculatorPanel`, `StressBarChart`, `InvestmentReport`, `share-payloads`, cụm `FinancialLab*`, `PublicQuoteView`, `CreateQuoteForm`), schema MCP/Quote và 4 bộ kiểm thử hợp đồng. Thực thi 1 luồng qua **Orchestrator (Neon + Helium)** tránh lệch type/contract và đảm bảo an toàn cho toàn bộ snapshot báo giá cũ trong D1.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Trước khi Go-Live **Hồ Sơ Chung Cư**, cần vá dứt điểm 4 nhóm lỗi toán học – nghiệp vụ P0 đã kiểm chứng trên mã nguồn hiện tại mà **không làm gãy schema D1/snapshot `/q/[code]` cũ** và **không phá vỡ `Copy Minimalism`**:

#### P0-1. Trần lệ phí trước bạ 500 triệu (Điều 8 Nghị định 10/2022/NĐ-CP)
1. **`web/src/features/investment/living-cost.ts`**:
   - Export hằng số `MAX_REGISTRATION_FEE_VND = 500_000_000`.
   - Thêm `isRegistrationFeeCapped: boolean` vào `LivingCostBreakdown["moveInOneTime"]`.
   - Trong `calculateLivingCostBreakdown`: tính `rawRegistrationFee = Math.round(propertyPrice * (registrationFeeRatePercent / 100))`, `isRegistrationFeeCapped = rawRegistrationFee > MAX_REGISTRATION_FEE_VND`, và `registrationAndTitleFee = Math.min(MAX_REGISTRATION_FEE_VND, rawRegistrationFee)`.
2. **`web/src/features/projects/blocks/financial-lab/FinancialLabLivingPanel.tsx`**:
   - Cập nhật `MetricRow` cho `"Lệ phí cấp sổ (~0,5%)"` (L358–L361): bổ sung `hint={breakdown.moveInOneTime.isRegistrationFeeCapped ? "Đã áp trần 500 tr (NĐ 10/2022)" : "Trần tối đa 500 tr"}`.
   - *(Ghi chú: `runLivingCostsTool` trong `public-calculators.ts` gọi trực tiếp `calculateLivingCostBreakdown` nên tự động áp trần mà không cần sửa file.)*

#### P0-2. Tách rủi ro "Ở thực" vs "Cho thuê" (chặn gắn đỏ oan khi `rent = 0`)
Giữ nguyên enum cũ (`"SAFE" | "CAUTION" | "RISK"` và `"positive" | "moderate" | "high"`) để tương thích 100% với snapshot đã lưu trong D1, PNG summary card và Public MCP.

1. **Nhánh A — Máy tính xuôi (`/analysis` & Public MCP):**
   - **`web/src/features/investment/amortization.ts`**:
     - Thêm `assessmentMode: "RENTAL" | "OWNER_OCCUPIER"` vào `RateStressCardScenario`.
     - Trong `calculateInterestStressScenarios`: đặt `assessmentMode = netMonthlyRent > 0 ? "RENTAL" : "OWNER_OCCUPIER"`.
     - Nhánh `"RENTAL"`: giữ nguyên hoàn toàn logic so sánh `monthlyGap` với `netMonthlyRent`.
     - Nhánh `"OWNER_OCCUPIER"` (`netMonthlyRent <= 0`): không ép `"RISK"` đồng loạt; phân bậc theo lãi suất kịch bản:
       - `spec.rate >= 12` → `safetyLevel = "RISK"`, `badgeLabel = "SỐC LÃI SUẤT"`
       - `spec.rate >= 10.5` → `safetyLevel = "CAUTION"`, `badgeLabel = "THẢ NỔI CƠ SỞ"`
       - `spec.rate < 10.5` → `safetyLevel = "SAFE"`, `badgeLabel = "MỨC ƯU ĐÃI"`
   - **`web/src/features/investment/components/ForwardCalculatorPanel.tsx`**:
     - Khi `results.netRentMonthly <= 0`:
       - Trong `<MetaList>` (L455–L466): thay `"Thuê ròng ..."` bằng `"Chế độ mua ở thực"`.
       - Ở chân mỗi thẻ kịch bản (L494–L507): thay `"Bù sau thuê: ~..."` bằng `"Trả từ thu nhập: ~.../th"`.
       - Ở `isStress11HighPressure` (L408–L415): giữ điều kiện cảnh báo hợp lý — khi `results.netRentMonthly <= 0` chỉ bật cảnh báo áp lực ngân sách khi `stress11Scenario.monthlyGap >= 25_000_000` (không bật oan vì nhãn ở thực).
     - Giữ nguyên `<ExportShareBar>` đúng contract `test-admin-contracts.mjs` & `test-export-contracts.mjs`.
   - **`web/src/features/investment/components/StressBarChart.tsx`**:
     - Khi `netRentMonthly <= 0`: đổi tiêu đề sang `"Nghĩa vụ trả nợ theo kịch bản lãi suất (/tháng)"` và không render hàng `"Thuê ròng / th"` có thanh 0 đồng.
   - **`web/src/features/investment/share-payloads.ts`**:
     - Trong `buildStressRow` (L42–L55): khi `scenario?.assessmentMode === "OWNER_OCCUPIER"`, dùng `note: "Nghĩa vụ trả NH hàng tháng (không tính thu nhập thuê)"`.
     - Trong phần `warning` (L157–L160): nếu `results.netRentMonthly <= 0` và `stress11.monthlyGap > 0`, dùng câu phù hợp ở thực (*"Ở mức thả nổi 11,0%/năm, nghĩa vụ trả ngân hàng khoảng ~.../tháng; nên dự phòng thêm 2% KPBT và chi phí nội thất."*).

2. **Nhánh B — Policy Engine (Financial Lab & Báo giá đóng băng `/q/[code]`):**
   - **`web/src/features/investment/policy-loan.ts`**:
     - Di chuyển hàm `buildStressScenario` + interface `BuildStressScenarioInput` + `StressTestScenarioResult` từ `payment-comparison.ts` sang `policy-loan.ts` làm nguồn sự thật duy nhất (SSOT).
     - Bổ sung `maxMonthlyPaymentBudget?: number | null` vào `BuildStressScenarioInput` và `ComputeLoanBreakdownInput`.
     - Cập nhật logic `pressureLevel` trong `buildStressScenario`:
       - Nếu `netMonthlyRent > 0`: giữ nguyên logic so sánh `monthlyOutOfPocket` với `netMonthlyRent * 0.75`.
       - Nếu `netMonthlyRent <= 0` và `typeof maxMonthlyPaymentBudget === "number" && Number.isFinite(maxMonthlyPaymentBudget) && maxMonthlyPaymentBudget > 0`:
         - `monthlyPayment <= maxMonthlyPaymentBudget * 0.85` → `"positive"`
         - `monthlyPayment <= maxMonthlyPaymentBudget` → `"moderate"`
         - Ngược lại → `"high"`
       - Nếu `netMonthlyRent <= 0` và chưa có `maxMonthlyPaymentBudget` (ví dụ báo giá `/q/[code]`):
         - `key === "base"` → `"positive"`
         - `key === "plus2"` → `"moderate"`
         - `key === "plus4"` → `"high"`
     - Truyền `maxMonthlyPaymentBudget` vào cả 3 lời gọi `buildStressScenario` (`postGraceBase`, `postGracePlus2`, `postGracePlus4`).
   - **`web/src/features/investment/policy-engine.ts`**:
     - Trong `evaluatePaymentScheme` (L352–L361): truyền `maxMonthlyPaymentBudget: input.maxMonthlyPaymentBudget ?? null` vào `computeLoanBreakdownAndCashflows`.
   - **`web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`**:
     - Nhận thêm prop `maxMonthlyPaymentBudget?: number | null`.
     - Khi `!includeRentOffset` (mặc định Tab 2 Stress-test): chỉ bật `stressHasHighWarning` khi người dùng có nhập `maxMonthlyPaymentBudget` bị vượt ở `+2%`/`+4%` hoặc ở kịch bản sốc cực đoan (`stressPostGracePlus4.pressureLevel === "high"`), không gắn cảnh báo đỏ oan khi đang ở chế độ ở thực không có trần trả nợ.
   - **`web/src/features/quotes/components/PublicQuoteView.tsx`**:
     - Xác định `const isRentalMode = Math.abs(scenario.netMonthlyCashflow + scenario.monthlyPayment) > 1` (tức có thu nhập thuê bù vào, tương thích cả snapshot cũ lẫn mới).
     - Khi `!isRentalMode`: hiển thị nhãn cột `"Đánh giá"` ở bảng Stress-test theo ngữ nghĩa ở thực (`"positive"` → `"Cơ sở"`, `"moderate"` → `"Thận trọng +2%"`, `"high"` → `"Sốc lãi +4%"`) thay vì gắn `"Áp lực cao"` đồng loạt.
     - Giữ nguyên tuyệt đối các ràng buộc của `test-quotes.ts` (`DataTableShell`, không `text-white`, không `bg-white`, không `rounded-full`, không `internalNote`, không `@/server/`).

#### P0-3. Minh bạch hóa ROE, mặc định `PV_cost` & ghi chú Niên kim vs Gốc đều
1. **Minh bạch hóa ROE trên tổng tiền túi (`amortization.ts`, `ForwardCalculatorPanel.tsx`, `InvestmentReport.tsx`, `share-payloads.ts`):**
   - `web/src/features/investment/amortization.ts`:
     - Giữ nguyên `roe` (tương thích ngược 100%) và bổ sung vào `InvestmentCalculation`:
       - `totalCashOutOfPocket: number` (`equity + (netCashflow < 0 ? Math.abs(netCashflow) * forecastMonths : 0)`)
       - `effectiveRoeOnTotalCash: number` (`totalCashOutOfPocket > 0 && forecastYears > 0 ? (totalProfit / forecastYears / totalCashOutOfPocket) * 100 : 0`)
     - Thêm `effectiveRoeOnTotalCash?: number` và `formatTotalCashOutOfPocket?: string` vào `InvestmentReportData` và điền trong `createInvestmentReportData`.
   - `web/src/features/investment/components/ForwardCalculatorPanel.tsx` (L521–L531):
     - Đổi tiêu đề khối ROE sang `ROE trên vốn ban đầu (${input.forecastYears} năm)`.
     - Khi `results.netCashflow < 0`: hiển thị thêm 1 dòng gọn `Trên tổng tiền túi (gồm bù lỗ): ${results.effectiveRoeOnTotalCash.toFixed(1)}%/năm`.
     - Chú thích chân thẻ: `Ước tính trước thuế TNCN chuyển nhượng 2% & phí giao dịch`.
   - `web/src/features/investment/components/InvestmentReport.tsx` (L196–L200) & `web/src/features/investment/share-payloads.ts` (L143–L145, L202):
     - Bổ sung ghi chú ngắn `(trước thuế TNCN 2% & phí bán)` ở nhãn ROE; trong PDF nếu `data.effectiveRoeOnTotalCash` khác `data.roe` đáng kể thì hiển thị gọn thêm dòng tham chiếu trên tổng tiền túi.
2. **Đổi mặc định `loanEvaluationMode` từ `"EARLY_PAYOFF"` sang `"FULL_TERM"` (giữ tương thích ngược snapshot cũ):**
   - `web/src/features/investment/policy-engine.ts` (L363, L413): đổi mặc định `input.loanEvaluationMode ?? "FULL_TERM"`.
   - `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts` (L134): `initialScenario.loanEvaluationMode ?? "FULL_TERM"`.
   - `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` (L162): `loanEvaluationMode = "FULL_TERM"`.
   - `web/src/app/(admin)/admin/quotes/_components/CreateQuoteForm.tsx` (L151): `useState<QuoteLoanEvaluationMode>("FULL_TERM")`.
   - `web/src/features/quotes/schemas.ts` (L81): `.default("FULL_TERM")` trên `createQuoteSnapshotInputSchema` *(tuyệt đối KHÔNG sửa `quotes.service.ts` L83–L84 hay `policyLoanBreakdownSchema` để báo giá cũ trong D1 vẫn đọc đúng `"EARLY_PAYOFF"`)*.
   - `web/src/lib/mcp/public-tool-schemas.ts` (L74): `.default("FULL_TERM")` trên `simulateProjectPaymentOptionsInputSchema`.
   - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`: nhận prop `loanEvaluationMode?: FinancialLabLoanEvaluationMode` (mặc định `"FULL_TERM"`), đổi nhãn tiêu đề phụ cột PV (L881–L885) theo đúng chế độ (`PV · vay hết kỳ` vs `PV · tất toán HTLS`) và ghi chú 1 dòng giải nghĩa ngắn cho `LS quy đổi chiết khấu` (*"Sinh lời vốn cao hơn mức này sẽ lợi hơn gói mốc"*).
3. **Ghi chú 1 dòng bảo vệ uy tín về Niên kim cố định vs Gốc đều dư nợ giảm dần:**
   - Thêm 1 dòng chú thích ngắn gọn (`text-xs text-tlc-muted`, tuân thủ `Copy Minimalism`) tại đúng 3 màn hình kết quả vay:
     - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` (ngay dưới khối Stress-test)
     - `web/src/features/investment/components/ForwardCalculatorPanel.tsx` (ngay dưới `StressBarChart`)
     - `web/src/features/quotes/components/PublicQuoteView.tsx` (ngay dưới bảng `DataTableShell` của Stress-test)
   - Nội dung chuẩn: `"Ước tính theo niên kim cố định; nếu vay gốc đều giảm dần, tháng đầu sau ân hạn thường cao hơn ~15%–25%."`

#### P0-4. Gỡ `calculateProjectPaymentComparison` chạy song song khỏi Financial Lab
1. **`web/src/features/investment/payment-comparison.ts`**:
   - Không xóa file để giữ tương thích cho `ProjectPaymentOptionKey` (`share-params.ts`, `public-tools-discovery.ts`) và các unit test hiện có trong `test-domain-services.ts`.
   - Re-export `buildStressScenario`, `type BuildStressScenarioInput`, `type StressTestScenarioResult` từ `@/features/investment/policy-loan` để không trùng lặp định nghĩa.
   - Gắn JSDoc `/** @deprecated Dùng comparePolicySchemes trong policy-engine.ts */` cho `calculateProjectPaymentComparison`.
2. **`web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts`**:
   - Xóa import `calculateProjectPaymentComparison` và xóa hoàn toàn `useMemo` tính `result` (L264–L290).
   - Tính trực tiếp `const netMonthlyRent = Math.max(0, Number.isFinite(monthlyRent) ? monthlyRent : 0) * (1 - clampFinite(opexPercent, 0, 80) / 100);` và trả ra `netMonthlyRent` cùng `stressLoan` trong return object.
   - Trong `interestData`, `activePostGracePayment`, `scenarioSummary` (L300–L340): đọc duy nhất từ `activeEvaluatedScheme` và `stressLoan` (fallback về `0` khi phương án không vay).
3. **`web/src/features/projects/blocks/FinancialLabBlock.tsx`**:
   - Gỡ `result: state.result` khỏi `sharedControlsProps` và `sharedResultsProps`.
   - Truyền `netMonthlyRent: state.netMonthlyRent`, `loanAmount: state.stressLoan?.totalLoanAmount ?? Math.round((state.propertyPrice * state.ltvPercent) / 100)` cho Controls; truyền `netMonthlyRent: state.netMonthlyRent`, `propertyPrice: state.propertyPrice`, `loanEvaluationMode: state.loanEvaluationMode`, `maxMonthlyPaymentBudget: state.maxMonthlyPaymentBudget` cho Results.
   - Thay toàn bộ fallback `state.result.htlsLoan.*` ở `buildZaloText` và khối `living*` (L150–L267) bằng `state.stressLoan` / `state.activeEvaluatedScheme` (fallback về `0`).
4. **`web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx`**:
   - Gỡ prop `result: ProjectPaymentComparisonResult`; nhận `loanAmount: number` và `netMonthlyRent: number`.
   - Thay `result.htlsLoan.loanAmount` (L312) → `loanAmount`; thay `result.netMonthlyRent` (L587) → `netMonthlyRent`.
   - Giữ nguyên tuyệt đối contract của `test-admin-contracts.mjs` (`max={100}`, `"Vượt mức chuẩn dự án"`, `bg-tlc-pine-tint`, không `text-white`, không `bg-white`).
5. **`web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`**:
   - Gỡ prop `result: ProjectPaymentComparisonResult` và import `ProjectPaymentComparisonResult`; nhận `propertyPrice: number`, `netMonthlyRent: number`, `loanEvaluationMode?: FinancialLabLoanEvaluationMode`, `maxMonthlyPaymentBudget?: number | null`.
   - Xóa nhánh fallback dựng từ `result.htlsLoan` trong `buildSummaryCardPayload` và Stress-test; khi `stressLoan === null` (dự án không có gói vay), hiển thị trạng thái rỗng/0 an toàn không crash.
   - Giữ nguyên tuyệt đối contract của `test-admin-contracts.mjs`, `test-export-contracts.mjs`, `test-layout-contracts.mjs` (`<ExportShareBar heading="Chia sẻ kịch bản" ... />`, `<DataTableShell`).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không xây Monthly Cashflow Ledger v2 (`cashflow-ledger.ts`), MIRR, Multi-tranche, hay Gốc đều dư nợ giảm dần tính đầy đủ từng tháng (thuộc roadmap v2 sau Go-Live).
- Không thay đổi thuật toán `reverse-budget.ts` (giữ nguyên hệ phương trình hiện tại, tránh thay đổi ngưỡng tầm giá diện rộng trước Go-Live).
- Không sửa `web/prisma/schema.prisma`, không tạo migration D1, không sửa `web/src/server/quotes/quotes.service.ts` hay `web/src/lib/mcp/public-calculators.ts`.
- Không xóa file `web/src/features/investment/payment-comparison.ts` hay các unit test hiện có của `calculateProjectPaymentComparison`.
- Không migrate `shadcn/ui` sang Base UI, không chạy `git commit` / `git push` / `pnpm deploy`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Toàn bộ logic tài chính là pure TypeScript, không dùng `node:fs`, `eval`, `new Function`.
- [ ] **D1 & Prisma 7:** Không thay đổi schema D1/Prisma; bảo toàn tương thích ngược 100% cho `ProjectQuoteSnapshot` đã lưu trong D1 (`loanEvaluationMode: "EARLY_PAYOFF"` và `pressureLevel`).
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng RBAC/Turnstile; không để lộ `internalNote` hay import `@/server/` vào `PublicQuoteView.tsx`.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; cấm `text-white`, `bg-white`, `rounded-full` trên nút/nhãn chữ; giữ `Copy Minimalism` & Copy Budget; giữ nguyên `<DataTableShell>`, `<ExportShareBar>`, `<MetaList>`, `<MetricRow>`, `.metric-value`.
- [x] **SEO & Editorial Gate:** Không phá `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, hay `robots: { index: false }`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

Thực thi 1 luồng tuần tự qua **Orchestrator (Neon + Helium)**:

### Execution Lane — `Orchestrator`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/investment/living-cost.ts`
  - `web/src/features/investment/amortization.ts`
  - `web/src/features/investment/policy-loan.ts`
  - `web/src/features/investment/payment-comparison.ts`
  - `web/src/features/investment/policy-engine.ts`
  - `web/src/features/investment/share-payloads.ts`
  - `web/src/features/investment/components/ForwardCalculatorPanel.tsx`
  - `web/src/features/investment/components/StressBarChart.tsx`
  - `web/src/features/investment/components/InvestmentReport.tsx`
  - `web/src/features/projects/blocks/FinancialLabBlock.tsx`
  - `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPanel.tsx`
  - `web/src/features/quotes/schemas.ts`
  - `web/src/features/quotes/components/PublicQuoteView.tsx`
  - `web/src/app/(admin)/admin/quotes/_components/CreateQuoteForm.tsx`
  - `web/src/lib/mcp/public-tool-schemas.ts`
  - `web/scripts/test-domain-services.ts`
  - `web/scripts/test-sales-policy-engine.ts`
  - `web/scripts/test-quotes.ts`
  - `web/scripts/test-public-mcp-contracts.ts`
  - `specs/2026-12-29-financial-p0-golive-fixes/report.md` *(tạo mới khi nghiệm thu)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - `web/prisma/schema.prisma`, `web/prisma/migrations/*`
  - `web/package.json`, `web/pnpm-lock.yaml`
  - `web/src/server/quotes/quotes.service.ts`
  - `web/src/lib/mcp/public-calculators.ts`
  - `web/src/features/investment/reverse-budget.ts`
  - `web/scripts/test-admin-contracts.mjs`, `web/scripts/test-export-contracts.mjs`, `web/scripts/test-layout-contracts.mjs`, `web/scripts/test-internal-mcp-contracts.ts` *(phải pass nguyên trạng)*
  - Toàn bộ assertion test cũ (chỉ thêm test mới, không xóa/làm yếu test cũ)
  - Toàn bộ file ngoài danh sách `OWNS`
- **DONE MEANS:**
  - `calculateLivingCostBreakdown` áp trần `500_000_000` VND cho `registrationAndTitleFee`, trả `isRegistrationFeeCapped`, và `FinancialLabLivingPanel` hiển thị hint tương ứng.
  - `calculateInterestStressScenarios` tách `assessmentMode: "RENTAL" | "OWNER_OCCUPIER"`; khi `netMonthlyRent = 0` không ép `"RISK"` toàn bộ và UI (`/analysis`, `StressBarChart`, `share-payloads`) hiển thị đúng ngữ nghĩa mua ở thực.
  - `buildStressScenario` chuyển sang `policy-loan.ts` (re-export ngược lại ở `payment-comparison.ts`), hỗ trợ `maxMonthlyPaymentBudget` và không gắn `"high"` toàn bộ khi ở thực; `PublicQuoteView` hiển thị nhãn đánh giá ở thực hợp lý cho báo giá không có tiền thuê.
  - `calculateInvestment` trả thêm `totalCashOutOfPocket` và `effectiveRoeOnTotalCash`; `ForwardCalculatorPanel`, `InvestmentReport` và `share-payloads` ghi rõ giả định ROE và hiển thị ROE trên tổng tiền túi khi dòng tiền âm.
  - Mặc định `loanEvaluationMode` chuyển thống nhất sang `"FULL_TERM"` ở `policy-engine.ts`, Financial Lab, `CreateQuoteForm`, `createQuoteSnapshotInputSchema`, `simulateProjectPaymentOptionsInputSchema`; `FinancialLabResultsPanel` gắn nhãn PV theo chế độ.
  - Ghi chú 1 dòng về niên kim cố định vs gốc đều giảm dần hiển thị gọn gàng trên 3 màn hình vay (`ForwardCalculatorPanel`, `FinancialLabResultsPanel`, `PublicQuoteView`).
  - Không còn lời gọi `calculateProjectPaymentComparison` hay prop `result` trong toàn bộ `web/src/features/projects/blocks/FinancialLabBlock.tsx` và `web/src/features/projects/blocks/financial-lab/*`.
  - Toàn bộ lệnh nghiệm thu ở Mục 5 xanh và báo cáo ghi đầy đủ kèm đường dẫn `repo-relative` + số dòng `1-based` vào `specs/2026-12-29-financial-p0-golive-fixes/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

Và cổng bất biến bố cục Playwright headless *(trên WSL2 Linux truyền đường dẫn Chromium nếu không cài `msedge`)*:

```bash
cd web && PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm trong shell:** Dùng `git grep -n` / `grep -rn` (không mặc định gọi `rg`):
  - Xác nhận `git grep -n "calculateProjectPaymentComparison" web/src/features/projects/blocks/` trả **0 matches**.
- [ ] **UI Public đổi (`pnpm layout:check`):** Bắt buộc PASS 100% các tổ hợp `393px / 480px / 1440px` × Light & Dark, 0 console/hydration errors.
- [ ] **Test mới bắt buộc phải bổ sung:**
  - `web/scripts/test-domain-services.ts`:
    1. `calculateLivingCostBreakdown`: giá 20 tỷ → `registrationAndTitleFee === 100_000_000`, `isRegistrationFeeCapped === false`; giá 120 tỷ → `registrationAndTitleFee === 500_000_000`, `isRegistrationFeeCapped === true`.
    2. `calculateInterestStressScenarios`: `netMonthlyRent = 0` → `assessmentMode === "OWNER_OCCUPIER"`, `8.5%` là `"SAFE"`, `11.0%` là `"CAUTION"`, `12.5%` là `"RISK"`.
    3. `calculateInvestment`: kịch bản dòng tiền âm → `totalCashOutOfPocket === equity + Math.abs(netCashflow) * forecastMonths` và `effectiveRoeOnTotalCash < roe`.
    4. `buildStressScenario`: kiểm đủ 3 nhánh (có thuê / ở thực có `maxMonthlyPaymentBudget` / ở thực không có `maxMonthlyPaymentBudget`).
  - `web/scripts/test-sales-policy-engine.ts`:
    1. Gọi `evaluatePaymentScheme` không truyền `loanEvaluationMode` → mặc định `"FULL_TERM"` (`pvCost === pvCostFullTerm`).
    2. Gọi `evaluatePaymentScheme` với `monthlyRent = 0` + `maxMonthlyPaymentBudget` → `postGraceBase.pressureLevel` phản ánh đúng ngưỡng ngân sách thay vì luôn `"high"`.
  - `web/scripts/test-quotes.ts`:
    1. `createQuoteSnapshotInputSchema.parse(...)` không truyền `loanEvaluationMode` → mặc định `"FULL_TERM"`.
    2. Parse snapshot cũ với `loanEvaluationMode: "EARLY_PAYOFF"` và `pressureLevel: "high"` → vẫn hợp lệ 100%.
  - `web/scripts/test-public-mcp-contracts.ts`:
    1. `runLivingCostsTool` với `propertyPriceVnd = 120_000_000_000` → `registrationAndTitleFee === 500_000_000`.
    2. `runMortgageStressTestTool` với `monthlyRentVnd = 0` → `assessmentMode === "OWNER_OCCUPIER"`.
    3. `simulateProjectPaymentOptionsInputSchema.parse({ projectSlug: "starlake" }).loanEvaluationMode === "FULL_TERM"`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc danh sách `OWNS` (hoặc `specs/2026-12-29-financial-p0-golive-fixes/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-29-financial-p0-golive-fixes/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC (Orchestrator Neon + Helium). Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, bảo toàn 100% tương thích ngược snapshot báo giá D1 và static contracts, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (bao gồm pnpm layout:check) và ghi đầy đủ kết quả vào specs/2026-12-29-financial-p0-golive-fixes/report.md.
```
