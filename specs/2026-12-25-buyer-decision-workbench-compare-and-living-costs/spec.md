# SPEC: Nâng cấp Trải nghiệm Ra Quyết Định — Bộ lọc "Vừa túi tiền" & Ghép diện tích trên Compare + Tab "Chi phí khi ở" + Cầu nối `/analysis`

> **Trạng thái:** `DONE` *(Đã hoàn tất sau SPEC A `specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/spec.md`)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` *(3 worker Helium hoàn toàn tách biệt `OWNS` + 1 `@verifier` model khác: Neon/Carbon)*
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 24/24 compare dòng tiền + Tab Chi phí khi ở + budget bar · 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | **`/swarm`** | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB → Server → UI)? | Orchestrator | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** 3 cụm tính năng (`/projects/compare` decision tools, Tab 3 `Chi phí khi ở`, cầu nối `/analysis` + unit tests) có `OWNS` không giao nhau và chốt cứng hợp đồng export tại Mục 2.1. Chạy `/swarm` 3 worker `Helium` + 1 `@verifier` khác model (Neon/Carbon) cho tốc độ cao và tối ưu quota.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Giúp khách hàng mua BĐS tự lọc dự án vừa sức trong 30 giây, tránh so sánh lệch diện tích, thấy trọn chi phí nhận nhà/vận hành và nối liền hành trình `/analysis` → `/projects` → `/projects/compare`:

1. **Lane 1 (`@compare-budget-and-area`) — Ra quyết định nhanh trên `/projects/compare`:**
   - Tạo module thuần `web/src/features/projects/compare-decision.ts` *(NEW)* với hợp đồng export cố định:
     - `export type CompareBudgetFitStatus = "fit" | "tight" | "over_budget" | "unassessed";`
     - `export interface CompareBudgetAssessment { status: CompareBudgetFitStatus; equityGap: number | null; monthlyGap: number | null; summaryLabel: string; }`
     - `export interface CompareBudgetInput { maxEquityUntilContract?: number | null; maxMonthlyPayment?: number | null; }`
     - `export function evaluateCompareBudgetFit(cashflow: ProjectComparisonCashflowResult | null | undefined, budget: CompareBudgetInput, paymentMode: ComparePaymentMode): CompareBudgetAssessment` — khóa cứng quy tắc phân loại & dấu để Lane 3 viết test khớp 100%:
       - `equityGap = maxEquityUntilContract - requiredEquity` (`null` nếu thiếu input hoặc thiếu `primaryEquityRequired`); `monthlyGap = maxMonthlyPayment - requiredMonthly` (`null` nếu thiếu input, không có khoản vay hoặc `paymentMode !== "htls_loan"`).
       - Nếu cả `maxEquityUntilContract` và `maxMonthlyPayment` đều `null`/`<= 0`, hoặc `cashflow` không có dữ liệu hợp lệ → `status: "unassessed"`, `summaryLabel: ""`.
       - Nếu `equityGap !== null && equityGap < 0` → `status: "over_budget"`, `summaryLabel`: `"Thiếu vốn TTS (-Y tỷ)"` khi `paymentMode === "early_payment"`, ngược lại `"Thiếu vốn HĐMB (-Y tỷ)"`.
       - Ngược lại, nếu `monthlyGap !== null && monthlyGap < 0` → `status: "tight"`, `summaryLabel`: `"Căng dòng tiền (+X tr/tháng)"` *(với `X = Math.abs(monthlyGap)` vượt trần trả góp)*.
       - Ngược lại → `status: "fit"`, `summaryLabel: "Vừa sức"`.
     - `export function matchComparableUnitsByArea(items: readonly ProjectComparisonItem[]): Record<string, string>` — đọc danh sách căn từ `item.activeUnitBreakdown?.selectableUnits` (dùng trường số `areaSqm` hợp lệ `> 0`, có giá); khi lọc loại căn (`unitCategory !== "all"`) và chưa override thủ công, chọn `unitId` có diện tích gần nhau nhất giữa các dự án (tối ưu độ chênh `max(areaSqm) - min(areaSqm)` nhỏ nhất); bỏ qua dự án không có `selectableUnits` hợp lệ khỏi kết quả trả về.
     - `export function detectAreaMismatchWarning(items: readonly ProjectComparisonItem[], cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>, thresholdPercent?: number): string | null` — mặc định `thresholdPercent = 15`; trả chuỗi ngắn (ví dụ `"Lệch diện tích: 62 m² vs 88 m²"`) khi `(max - min) / min > thresholdPercent / 100`.
     - `export function summarizeCashflowByYear(yearlySummary: readonly { label: string; amount: number }[]): string | null` — nén thành 1 dòng gọn (tối đa 3 mốc: `Năm 1: X tỷ · Năm 2: Y tỷ · Bàn giao: Z tỷ`).
     - `export function buildQuickDecisionTakeaways(input: { items: readonly ProjectComparisonItem[]; benchmark: ProjectComparisonBenchmark; cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>; cashflowWinners: ProjectComparisonCashflowWinners; budgetAssessments: Readonly<Record<string, CompareBudgetAssessment>>; paymentMode: ComparePaymentMode }): Array<{ key: string; label: string; projectName: string; detail: string }>` — tối đa 3 dòng gợi ý deterministic (*Vốn ban đầu nhẹ nhất*, *Trả góp an toàn nhất*, *Pháp lý xác minh cao nhất*).
   - Cập nhật `web/src/features/projects/compare-cashflow.ts`:
     - Bổ sung `yearlyEquitySummary: Array<{ label: string; amount: number }>` vào `ProjectComparisonCashflowResult`, map từ `evaluated.yearlySummary` với `amount: row.buyerAmount` và lọc `row.buyerAmount > 0` (chỉ tính dòng tiền vốn tự có, không lấy `totalAmount`).
     - Bổ sung field tùy chọn `budgetAssessment?: CompareBudgetAssessment` vào `ProjectComparisonCashflowResult` (được `useComparisonMatrixState.ts` gán lên từng entry của `cashflowBySlug`) để `ComparisonCashflowRows.tsx` đọc trực tiếp qua `cashflowBySlug[item.slug]` mà **không cần sửa `ComparisonTableGroups.tsx` hay `ComparisonPricingRows.tsx`**.
     - Export `normalizeCompareBudgetParam(raw: string | readonly string[] | undefined): number | null` để parse an toàn `budgetEq` và `budgetPay` từ URL.
   - Tạo `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx` *(NEW)*:
     - Thanh nhập gọn 2 con số (`Vốn sẵn ký HĐMB` & `Trả góp tối đa / tháng`) kèm nút chọn nhanh (`ScrollRail`), bo góc `4px`, `.metric-value` (`tabular-nums`), `Copy Minimalism` (không viết câu hướng dẫn hiển nhiên), không trộn vai trò trong `flex-wrap`, **không chứa chuỗi `zalo`**.
   - Tạo `web/src/features/projects/components/compare/ComparisonQuickVerdictCard.tsx` *(NEW)*:
     - Card tóm tắt tối đa 3 dòng chốt nhanh theo mục tiêu mua (ẩn khi `< 2` dự án), dùng `border-tlc-border bg-tlc-elevated rounded-[4px]`.
   - Cập nhật `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx`:
     - Hiển thị badge `Vừa sức` / `Căng dòng tiền` / `Thiếu vốn` đọc trực tiếp từ `cashflowBySlug[item.slug]?.budgetAssessment` khi khách đã nhập ngân sách (không cần thêm prop qua `ComparisonTableGroups.tsx` hay `ComparisonPricingRows.tsx`).
     - Hiển thị chú thích lệch diện tích `> 15%` ngay dưới huy hiệu thắng (nếu có).
     - Thêm 1 hàng tóm tắt `Dòng tiền tự có theo năm` (khi `installment` hoặc `htls_loan`).
   - Cập nhật `useComparisonMatrixState.ts`, `ProjectComparisonMatrix.tsx` (**giữ `ExportShareBar`, `CtaPanel`, tuyệt đối 0 chuỗi `zalo` case-insensitive**), và `web/src/app/(public)/projects/compare/page.tsx` (đọc `budgetEq`, `budgetPay` qua `await searchParams` Next.js 16 và truyền `initialBudgetEquity` / `initialBudgetMonthly`).

2. **Lane 2 (`@living-cost-calculator`) — Hoàn thiện Tab 3 `"3. Chi phí khi ở"` trong `FinancialLab`:**
   - Tạo module thuần `web/src/features/investment/living-cost.ts` *(NEW)* với hợp đồng export cố định:
     - `export type InteriorFinishTier = "basic" | "standard" | "premium";`
     - `export const INTERIOR_FINISH_COST_PER_SQM: Record<InteriorFinishTier, number>` *(mặc định Hà Nội: `basic: 4_000_000`, `standard: 7_000_000`, `premium: 12_000_000`)*
     - `export interface LivingCostInput { propertyPrice: number; areaSqm: number; equityUntilHandover: number; kpbtAmount: number; equityIncludesKpbt?: boolean; postGraceMonthlyPayment: number; finishTier: InteriorFinishTier; customFinishCostPerSqm?: number | null; managementFeePerSqm?: number; carSlots?: number; motorbikeSlots?: number; registrationFeeRatePercent?: number; }`
     - `export interface LivingCostBreakdown { moveInOneTime: { kpbtAmount: number; registrationAndTitleFee: number; interiorFinishCost: number; totalMoveInExtra: number; totalAllInCashUntilMoveIn: number; }; monthlyOngoing: { loanPayment: number; managementFee: number; parkingFee: number; totalMonthlyLivingCost: number; totalMonthlyWithLoan: number; }; }`
     - `export function calculateLivingCostBreakdown(input: Readonly<LivingCostInput>): LivingCostBreakdown` *(phí cấp sổ/trước bạ mặc định `0.5%`, phí quản lý mặc định `18_000 đ/m²/tháng`, gửi ô tô mặc định `1_500_000 đ/xe`, xe máy mặc định `120_000 đ/xe`; **chống cộng trùng KPBT**: mặc định `equityIncludesKpbt = true` khớp `policy-schedule.ts` nơi `equityRequiredUntilHandover` đã gồm KPBT → `totalMoveInExtra = kpbtAmount + registrationAndTitleFee + interiorFinishCost`, còn `totalAllInCashUntilMoveIn = equityUntilHandover + registrationAndTitleFee + interiorFinishCost + (equityIncludesKpbt ? 0 : kpbtAmount)`)*.
   - Tạo `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPanel.tsx` *(NEW)*:
     - Giao diện Editorial v4 + Dual-Theme (`--tlc-*`, `SplitPane`, `MetricRow`, `.metric-value`, `rounded-[4px]`, không `rounded-full` trên nút/nhãn, không `text-white` cứng):
       - Cột trái: input diện tích thông thủy `m²` (mặc định parse từ `activeUnit?.areaNet`, fallback `75 m²` khi dự án không có mặt bằng và cho phép user chỉnh tay), 3 nút chọn mức nội thất (`Cơ bản` / `Tiêu chuẩn` / `Cao cấp`), input phí quản lý (`đ/m²/tháng`), số chỗ ô tô & xe máy.
       - Cột phải: Khối 1 **Tổng tiền thực để dọn vào ở** (*Vốn tự có đến bàn giao + KPBT + Lệ phí cấp sổ ~0,5% + Nội thất*, hiển thị rõ khi KPBT đã nằm trong vốn bàn giao) & Khối 2 **Tổng chi phí cố định hàng tháng** (*Trả góp NH sau ân hạn + Phí quản lý + Gửi xe*), kèm `ActionBar` chuyển về Tab 1 / Tab 2.
   - Cập nhật `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPlaceholder.tsx` (giữ export cũ để tương thích ngược) và `web/src/features/projects/blocks/FinancialLabBlock.tsx` (gắn `FinancialLabLivingPanel`, truyền `propertyPrice`, `areaSqm` parse an toàn từ `activeUnit?.areaNet` với fallback `75`, `equityUntilHandover`, `kpbtAmount`, `equityIncludesKpbt: true`, `postGraceMonthlyPayment`; **giữ nguyên 3 identifier static-contract `parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary`**).

3. **Lane 3 (`@analysis-bridge-and-tests`) — Cầu nối `/analysis` → `/projects` & `/projects/compare` + Unit Tests SPEC B:**
   - Cập nhật `web/src/features/investment/components/ReverseBudgetPanel.tsx`:
     - Bổ sung cụm 2 liên kết hành động gọn (`ActionBar`, `rounded-[4px]`, không `text-white` cứng):
       - `/projects?budget=${resolveBudgetBucketForPrice(reverseResult.safeBudgetMin)}` (*"Xem dự án trong tầm giá"*)
       - `/projects/compare?budgetEq=${Math.round(equity)}&budgetPay=${Math.round(maxMonthlyPayment)}` (*"So sánh theo ngân sách này"*)
     - Giữ nguyên static contract `ExportShareBar`, không `<ZaloShareButton`, không `<ScenarioShareBar`.
   - Append unit tests vào cuối `web/scripts/test-domain-services.ts`:
     - `evaluateCompareBudgetFit` (`fit` / `tight` / `over_budget` / `unassessed` cho cả 3 mode, xác nhận đúng dấu `equityGap`/`monthlyGap` = `budget - required`), `matchComparableUnitsByArea`, `detectAreaMismatchWarning` (`> 15%` vs `<= 15%`), `summarizeCashflowByYear`, `buildQuickDecisionTakeaways`, `normalizeCompareBudgetParam`.
     - `calculateLivingCostBreakdown` (cả 3 mức nội thất, lệ phí `0.5%`, chống cộng trùng KPBT khi `equityIncludesKpbt: true` vs `false`, tổng tiền dọn vào ở, tổng chi phí tháng có/không vay).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- Không thay đổi Admin UI (`/admin/*`).
- Không thay đổi `ComparisonTableGroups.tsx` (`overflow-x-clip` / `sticky top-[68px]`), `ComparisonReportPdf.tsx`, `summary-card.ts`, hay `policy-engine.ts` / `policy-loan.ts` (đã thuộc SPEC A).
- Không sửa/xóa bất kỳ assertion test cũ nào trong `web/scripts/**`.
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`eval`/`new Function`/`next-mdx-remote`; `searchParams` Next.js 16 tại `compare/page.tsx` luôn `await`; không value-import `@/server/` trong Client Components.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay query DB.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth/RBAC/Turnstile/media upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + `--tlc-*`; `text-tlc-pine-on` trên `bg-tlc-pine`; bo góc `0px`/`4px` (cấm `rounded-full` trên nút/tem chữ); `Copy Minimalism` & Copy Budget; `ScrollRail`, `ActionBar`, `MetricRow`, `SplitPane`, `.metric-value`.
- [x] **SEO & Editorial Gate:** Giữ `robots: { index: false }` ở `/projects/compare` và `ProjectDetailTabs` SSR (`hidden={!selected}`).

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** 3 làn hoàn toàn disjoint. Worker chỉ chạy check nhẹ scoped vào file mình sở hữu (`pnpm exec eslint <owned-files>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ pipeline kiểm chứng về `@verifier`.

### Lane 1 — `@compare-budget-and-area`
- **OWNS:**
  - `web/src/features/projects/compare-decision.ts` *(NEW)*
  - `web/src/features/projects/compare-cashflow.ts`
  - `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonQuickVerdictCard.tsx` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx`
  - `web/src/features/projects/components/compare/useComparisonMatrixState.ts`
  - `web/src/features/projects/components/ProjectComparisonMatrix.tsx`
  - `web/src/app/(public)/projects/compare/page.tsx`
- **MUST NOT TOUCH:** `ComparisonTableGroups.tsx`, `FinancialLab*`, `ReverseBudgetPanel.tsx`, `web/scripts/**`, mọi file ngoài `OWNS`.
- **DONE MEANS:** Đủ export đúng chữ ký tại Mục 2.1, `ProjectComparisonMatrix.tsx` có **0 chuỗi `zalo`**, pass scoped `eslint`, gửi `[done]` kèm `repo-relative` paths và `1-based` line counts/ranges cho `@verifier`.

### Lane 2 — `@living-cost-calculator`
- **OWNS:**
  - `web/src/features/investment/living-cost.ts` *(NEW)*
  - `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPanel.tsx` *(NEW)*
  - `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPlaceholder.tsx`
  - `web/src/features/projects/blocks/FinancialLabBlock.tsx`
- **MUST NOT TOUCH:** `FinancialLabResultsPanel.tsx`, `FinancialLabControlsPanel.tsx`, `useFinancialLabState.ts`, `compare*`, `web/scripts/**`, mọi file ngoài `OWNS`.
- **DONE MEANS:** Đủ export `living-cost.ts` đúng chữ ký tại Mục 2.1, giữ nguyên 3 identifier static-contract tại `FinancialLabBlock.tsx`, pass scoped `eslint`, gửi `[done]` kèm `repo-relative` paths và `1-based` line counts/ranges cho `@verifier`.

### Lane 3 — `@analysis-bridge-and-tests`
- **OWNS:**
  - `web/src/features/investment/components/ReverseBudgetPanel.tsx`
  - `web/scripts/test-domain-services.ts` *(chỉ append test mới)*
- **MUST NOT TOUCH:** Toàn bộ file ngoài `OWNS` (đặc biệt không chạm `compare-decision.ts`, `living-cost.ts`, hay assertion test cũ trong `test-domain-services.ts`).
- **DONE MEANS:** Thêm 2 liên kết cầu nối tại `ReverseBudgetPanel.tsx` + append đủ unit tests khớp chính xác hợp đồng export Mục 2.1, pass scoped `eslint` trên `ReverseBudgetPanel.tsx`, gửi `[done]` kèm `repo-relative` paths và `1-based` line counts/ranges cho `@verifier`.

### Verifier Lane — `@verifier` *(Bắt buộc model KHÁC với worker: Neon hoặc Carbon)*
- **OWNS:** Chỉ đọc code/diff, chạy toàn bộ lệnh kiểm chứng tại Mục 5, ghi báo cáo vào `specs/2026-12-25-buyer-decision-workbench-compare-and-living-costs/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:** Chờ đủ cả 3 worker báo `[done]`, audit `OWNS` / Anti-Test-Gaming / circular imports, chạy xanh 100% lệnh Mục 5.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy duy nhất một lần bởi `@verifier` trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 4 route `/projects/compare` dòng tiền + 2 route mới (`budgetEq`/`budgetPay` & `flTab=living`):** `36/36` tổ hợp (`6 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`:
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cbiet-thu-ciputra-khu-k-t&unit=2pn&pay=htls_loan`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=2000000000&budgetPay=50000000`
  - `/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living`
- [ ] **`test-export-contracts.mjs` `6/6`:** Xác nhận 0 chuỗi `zalo` trong `ProjectComparisonMatrix.tsx`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Chỉ append test mới vào cuối `web/scripts/test-domain-services.ts`.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không phá chuẩn Editorial v4:** Không thêm `rounded-full` trên nút/tem chữ, không thêm `text-white` cứng trên `bg-tlc-pine`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` (thuộc SPEC này) đều khớp `OWNS`.
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng (`1-based`) và log lệnh trong `report.md` đều trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

*(Khuyến nghị chạy sau khi hoàn tất và commit SPEC A)*

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-25-buyer-decision-workbench-compare-and-living-costs/spec.md theo quy trình của skill run-spec.
Chia đúng 3 lane code theo Mục 4 (@compare-budget-and-area, @living-cost-calculator, @analysis-bridge-and-tests) trên worker Helium, giữ báo cáo [done] ngắn gọn để tiết kiệm quota.
Pin @verifier chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra + pnpm layout:check (60/60 + 36/36 compare/budget/living) trong web/ ở bước cuối (không để nhiều worker chạy pnpm build song song), kiểm tra chống gian lận theo Mục 6, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-25-buyer-decision-workbench-compare-and-living-costs/report.md.
```
