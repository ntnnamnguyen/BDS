# SPEC: Hợp nhất Nguồn chân lý Dòng tiền (Policy Engine 3 giai đoạn), Đồng bộ Stress-Test & Deep-link Compare → Financial Lab

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 24/24 compare dòng tiền · 393px / 480px / 1440px · Light + Dark)`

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
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Các thay đổi phụ thuộc tuần tự từ tầng Domain (`policy-loan.ts` → `policy-engine.ts` → `share-params.ts`) sang tầng UI (`FinancialLabBlock.tsx` / `useFinancialLabState.ts` / `FinancialLabResultsPanel.tsx` / `ComparisonSecondaryRows.tsx`) rồi đến unit tests (`test-sales-policy-engine.ts`, `test-domain-services.ts`). Chạy **Orchestrator (Neon + Helium)** đảm bảo nhất quán kiểu dữ liệu và không phát sinh xung đột.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Khắc phục triệt để các điểm vênh số liệu giữa Tab 1, Tab 2 (`Stress-test`), tin nhắn chia sẻ và deep-link từ `/projects/compare` sang `FinancialLab`:

1. **Mở rộng `web/src/features/investment/policy-loan.ts` hỗ trợ đủ 3 giai đoạn vay khi `principalGraceMonths > effectiveHtlsMonths`:**
   - Bổ sung vào `PolicyLoanBreakdown`:
     - `principalGraceMonths: number`
     - `postHtlsGraceMonths: number` (`Math.max(0, principalGraceMonths - effectiveHtlsMonths)`)
     - `postHtlsGraceMonthlyPayment: number` *(lãi thả nổi trên dư nợ HTLS còn lại + khoản trả góp phần non-HTLS nếu có trong giai đoạn hết HTLS nhưng còn ân hạn gốc)*
     - `amortizingStartMonthOffset: number` (`htlsStartMonthOffset + Math.max(effectiveHtlsMonths, principalGraceMonths)`)
   - Cập nhật `buildLoanCashflowStreams` và `computeLoanBreakdownAndCashflows`:
     - **Giai đoạn 1** (`m = 1..effectiveHtlsMonths`): giữ nguyên công thức hiện tại.
     - **Giai đoạn 2** (`m = 1..postHtlsGraceMonths`, chỉ phát sinh khi `> 0`): phần HTLS chỉ trả lãi thả nổi (`htlsRemainingBalance * (floatingRate / 100 / 12)`), phần non-HTLS tiếp tục khấu hao theo `floatingRate`; thời hạn trả gốc+lãi HTLS ở giai đoạn 3 là `Math.max(1, totalLoanMonths - principalGraceMonths)`.
     - **Giai đoạn 3** (`amortizingStartMonthOffset + 1..`): trả gốc + lãi thả nổi trên toàn bộ dư nợ còn lại; `postGraceBase`, `postGracePlus2`, `postGracePlus4` tính trên `htlsRemainingMonths` và `nonHtlsRemainingMonths` thực tế sau giai đoạn 2.
     - **Quy ước `EARLY_PAYOFF` khi `postHtlsGraceMonths > 0`:** `earlyPayoffCashflows` và `pvCostEarlyPayoff` giữ nguyên mốc tất toán tại `htlsEndMonthOffset` (*"Tất toán gốc cuối HTLS"*); dòng tiền Giai đoạn 2 chỉ đi vào `fullTermCashflows` và `pvCostFullTerm` để giữ nhất quán `r*`.
     - **Tương thích ngược bắt buộc:** Khi `principalGraceMonths <= effectiveHtlsMonths` (hoặc không truyền `principalGraceMonths`), giữ nguyên 100% kết quả cũ để `15/15` test hiện tại trong `test-sales-policy-engine.ts` không lệch 1 đồng nào.

2. **Hợp nhất Tab 2 (`Stress-test lãi suất`) & `buildZaloText` theo Single Source of Truth (`policy-engine.ts`):**
   - Tại `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`:
     - Xác định `stressLoan`: ưu tiên `resolvedActiveScheme?.loan`; nếu gói đang chọn không vay (`EARLY_PAYMENT` / `INSTALLMENT`), fallback sang gói đầu tiên có `loan !== null` trong `comparison?.schemes`; chỉ fallback cuối về `result.htlsLoan` khi dự án không có gói vay nào.
     - `buildStressStageBars`, `maxBarPayment`, bước nhảy dòng tiền, `stressWarningMessage` và `buildSummaryCardPayload` (ảnh PNG) cùng đọc từ `stressLoan` (khi `postHtlsGraceMonths > 0`, hiển thị thêm thanh *"Giai đoạn 2: Hết HTLS, còn ân hạn gốc (`postHtlsGraceMonths` tháng)"* trước thanh trả gốc + lãi thả nổi, `+2%`, `+4%`).
     - Nhận thêm prop `requestedLtvPercent?: number` (truyền `state.ltvPercent` từ `sharedResultsProps` của `FinancialLabBlock.tsx`); khi người dùng kéo slider LTV vượt `stressLoan.maxLtvPercent` (`requestedLtvPercent > stressLoan.maxLtvPercent`) trên dự án có CSBH chính thức, hiển thị chú thích ngắn 1 dòng (≤ 12 từ) ngay trong panel Stress-test rằng CSBH giới hạn vay tối đa `maxLtvPercent%`.
     - **Giữ nguyên 100% static contracts:** `from "@/components/ui/data-table-shell"`, `<DataTableShell`, `<ExportShareBar`, `heading="Chia sẻ kịch bản"`, `image={{`, `share={{`, `bordered`, không `<ZaloShareButton`, không `<ScenarioShareBar`, và không chứa `zalo` trong block `<ExportShareBar ... />`.
   - Tại `web/src/features/projects/blocks/FinancialLabBlock.tsx`:
     - `buildZaloText` đọc số trả góp và stress từ `stressLoan` (cùng nguồn với Tab 1 & Tab 2), không dùng `state.result.htlsLoan` khi đã có `PolicyLoanBreakdown`.
     - **Giữ nguyên 3 identifier static-contract:** `parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary`.

3. **Tinh chỉnh `Feasibility Gate` (`policy-engine.ts`) & Lưu ngưỡng ngân sách vào URL (`share-params.ts`):**
   - Tại `web/src/features/investment/policy-engine.ts` (`collectInfeasibleReasons`):
     - Với `EARLY_PAYMENT`: so sánh `(earlyPaymentUpfrontEquity ?? equityRequiredUntilHandover) > maxEquityBudget`.
     - Với `INSTALLMENT` / `HTLS_LOAN` / `CUSTOM`: không đánh rớt oan vì khoản 5% nhận sổ sau bàn giao (`totalBuyerEquity`); phân tách rõ thông điệp giữa vượt `equityRequiredUntilContract` (*"Vốn đến ký HĐMB vượt ngân sách vốn sẵn có."*) và đủ vốn ký HĐMB nhưng vượt `equityRequiredUntilHandover` (*"Tổng vốn tự có đến bàn giao vượt ngân sách hiện có (cần tích lũy thêm)."*).
   - Tại `web/src/features/investment/share-params.ts`, `FinancialLabBlock.tsx`, `useFinancialLabState.ts`:
     - Thêm `maxEquityBudget?: number | null` (`flMaxEq`) và `maxMonthlyPaymentBudget?: number | null` (`flMaxPay`) vào `FinancialLabShareScenario`, `FINANCIAL_LAB_QUERY_KEYS`, `parseFinancialLabSearchParams`, `buildFinancialLabSharePath` (chỉ xuất ra URL khi `> 0`).
     - Khởi tạo `maxEquityBudget` / `maxMonthlyPaymentBudget` từ `initialScenario` trong `useFinancialLabState.ts`.

4. **Đồng bộ 100% deep-link `/projects/compare` → `FinancialLab`:**
   - Tại `web/src/features/projects/components/compare/ComparisonSecondaryRows.tsx`:
     - Giữ `tab=financial-lab`, `unitId`, `flScheme` và bổ sung `flPrice` (`cf.listedPriceWithVat`), `flLtv` (`cf.htlsLtvPercent` nếu gói có vay), `flRent` (`cf.estimatedRentMonthly ?? 0`) để căn từ `PRICING_TABLE` (không có trong `FLOOR_PLAN`) hay dự án khác `maxLtvPercent`/`defaultMonthlyRent` vẫn khớp số tiền khi mở `FinancialLab`.
   - Tại `FinancialLabBlock.tsx` + `useFinancialLabState.ts`: tôn trọng `flPrice`, `flRent`, `flLtv`, `flScheme` từ URL khi khởi tạo; đảm bảo ở lần mount ban đầu nhánh sync `initialUnitId` / `applySelectedUnit` không tự ghi đè lại `propertyPrice`/`monthlyRent` đã lấy từ URL khi chưa có tương tác chọn căn mới.

5. **Làm rõ nhãn KPBT ước tính:**
   - Tại `FinancialLabResultsPanel.tsx`, khi `activeScheme.pricing.isKpbtEstimated === true`, giữ chú thích ngắn gọn `"KPBT 2% (ước tính)"` ở phần tổng vốn / lịch đóng tiền.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- Không chỉnh sửa bất kỳ file Admin UI (`/admin/*`).
- Không chỉnh sửa `ComparisonTableGroups.tsx` (giữ nguyên `overflow-x-clip` / `sticky top-[68px]`), `ProjectComparisonMatrix.tsx`, hay `FinancialLabControlsPanel.tsx`.
- Không sửa/xóa/làm yếu assertion test hiện có trong `web/scripts/**` (chỉ append test mới).
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; không value-import `@/server/` trong Client Components.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay query DB.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth/RBAC/Turnstile/media upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white` cứng); bo góc chỉ `0px`/`4px` (cấm `rounded-full` trên nút/tem chữ); `Copy Minimalism` (ghi chú ≤ 12 từ); dùng `.metric-value` (`tabular-nums`).
- [x] **SEO & Editorial Gate:** Không làm gãy `ProjectDetailTabs` SSR (`hidden={!selected}`), `isProjectComplete`, `isPostIndexable`, hay `robots: { index: false }` ở `/projects/compare`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** 1 làn tuần tự (`Orchestrator`: Planner `Neon` + Executor `Helium`). Không chạy nhiều `pnpm build` song song.

### Lane 1 — `@cashflow-sync-orchestrator`
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/features/investment/policy-loan.ts`
  - `web/src/features/investment/policy-engine.ts`
  - `web/src/features/investment/share-params.ts`
  - `web/src/features/projects/blocks/FinancialLabBlock.tsx`
  - `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`
  - `web/src/features/projects/components/compare/ComparisonSecondaryRows.tsx`
  - `web/scripts/test-sales-policy-engine.ts` *(chỉ append test mới)*
  - `web/scripts/test-domain-services.ts` *(chỉ append test mới)*
- **MUST NOT TOUCH:**
  - Toàn bộ file ngoài danh sách `OWNS` (đặc biệt `ComparisonTableGroups.tsx`, `ProjectComparisonMatrix.tsx`, `FinancialLabControlsPanel.tsx`, `web/prisma/**`, các assertion cũ trong `web/scripts/**`).
  - `web/package.json`, `web/pnpm-lock.yaml`.
- **DONE MEANS:**
  - Hoàn tất đầy đủ 5 mục In-Scope tại Mục 2.1, bổ sung đủ test mới tại Mục 5, pass toàn bộ cổng kiểm tra, ghi báo cáo đầy đủ (`repo-relative` paths + `1-based` line numbers) vào `specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 4 route `/projects/compare` dòng tiền** *(dùng `%2C` trong `--routes=`)*: `24/24` tổ hợp → `LAYOUT_INVARIANTS_OK`.
- [ ] **Unit tests mới bắt buộc (chỉ append):**
  - `web/scripts/test-sales-policy-engine.ts`:
    1. Gói 3 giai đoạn (`htlsMonths = 24`, `principalGraceMonths = 36`): xác nhận `postHtlsGraceMonths === 12`, giai đoạn 2 chỉ trả lãi thả nổi trên dư nợ HTLS (chưa trả gốc), `amortizingStartMonthOffset` đúng tháng 36, và `postGraceBase` tính trên `totalLoanMonths - 36`.
    2. Tương thích ngược khi `principalGraceMonths <= htlsMonths` (`postHtlsGraceMonths === 0`, giữ nguyên kết quả cũ).
    3. `Feasibility Gate`: `EARLY_PAYMENT` so với `earlyPaymentUpfrontEquity`; `INSTALLMENT`/`HTLS_LOAN` không rớt oan vì khoản 5% nhận sổ sau bàn giao; phân tách thông điệp vượt vốn ký HĐMB vs vượt vốn đến bàn giao.
  - `web/scripts/test-domain-services.ts`:
    4. `parseFinancialLabSearchParams` & `buildFinancialLabSharePath` round-trip đúng `flMaxEq` và `flMaxPay` (chỉ xuất khi `> 0`, clamp an toàn khi âm/bẩn).
    5. Deep-link parity kiểm chứng truyền `flPrice`, `flLtv`, `flRent`, `flScheme` từ `compare` sang `FinancialLab`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Chỉ append test mới vào cuối `test-sales-policy-engine.ts` và `test-domain-services.ts`; không sửa/xóa bất kỳ test cũ nào.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)`.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc `OWNS` (hoặc `specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng (`1-based`) và đầu ra lệnh trong `report.md` đều trích từ log thật.

---

## 7. Prompt bàn giao sang Antigravity App

```text
/run-spec specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/spec.md
Thực thi theo chế độ Orchestrator (Neon planner + Helium executor) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (bao gồm layout:check 60/60 + 24/24 compare dòng tiền) và ghi đầy đủ kết quả vào specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/report.md.
```
