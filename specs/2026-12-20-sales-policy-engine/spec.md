# SPEC 1A: Lõi Dữ liệu Chính sách Bán hàng (`ProjectSalesPolicy`) & Bộ Tính Dòng tiền (`policy-engine.ts`)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Gemini Neon High planner + Gemini Helium High executor)`
> **Mức độ ảnh hưởng UI Public:** `Không (Pha 1A chỉ xây DB schema, pure engine, server service, Server Actions và unit tests — không sửa UI công khai hay admin UI)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | Nhiều module tách biệt hoàn toàn, không phụ thuộc lẫn nhau (`/swarm`)? | Không |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | **Tính năng nhiều bước phụ thuộc tuần tự (Prisma Schema → Zod Contract → Pure Engine → D1 Service/Actions → Unit Tests)?** | **Có** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Toàn bộ SPEC 1A chia sẻ chung một hợp đồng kiểu dữ liệu (`policy-schema.ts`) và bước sinh Prisma Client (`pnpm prisma:generate`) dùng xuyên suốt tầng DB, Service, Engine và Test. Theo quy tắc điều phối chuẩn, ép chuỗi phụ thuộc tuần tự sang `/swarm` sẽ làm giảm hiệu suất và tốn gấp 3–4 lần quota; dùng **`Orchestrator`** (Neon lập kế hoạch/review + Helium viết code/chạy test) là tối ưu nhất. *(Pha 1B — UI Public & Admin UI sau khi hợp đồng này cố định sẽ tách làn chạy `/swarm`.)*

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)
Xây dựng nền tảng tính dòng tiền đa chính sách có quản lý phiên bản (Policy Versioning) cho dự án `BDS`, giải quyết đồng thời 4 yêu cầu cốt lõi:

1. **Lưu trữ đa phiên bản CSBH trên Cloudflare D1 (`ProjectSalesPolicy`):**
   - Thêm model `ProjectSalesPolicy` + enum `SalesPolicyStatus` (`DRAFT | ACTIVE | ARCHIVED`) vào `web/prisma/schema.prisma` và migration SQL idempotent `web/prisma/migrations/0009_project_sales_policies.sql` (bắt buộc dùng `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` để tương thích `web/scripts/init-local-d1.mjs`).
   - Tại một thời điểm mỗi dự án có tối đa 1 phiên bản `ACTIVE`; khi kích hoạt bản mới, bản `ACTIVE` trước đó tự động chuyển sang `ARCHIVED` (không làm hỏng dữ liệu hay link đã gửi khách).
2. **Hợp đồng Zod v4 cho N phương án thanh toán (`web/src/features/investment/policy-schema.ts`):**
   - Bỏ giới hạn cứng 3 phương án; mỗi `ProjectSalesPolicyVersion` chứa mảng `schemes: PaymentScheme[]` (mỗi scheme hỗ trợ: điều kiện loại căn `applicableUnitTypes` như `["2PN+"]`, đặt cọc + cờ `deductDepositFromFirstInstallment`, thuế `vatRate`, `kpbtPercent` + `kpbtBase`, mảng chiết khấu có thứ tự `discounts[]` gồm `PERCENT` và `FIXED_VND` trên `BEFORE_VAT | WITH_VAT | AFTER_PREV_DISCOUNT`, cấu hình vay 2 ngưỡng `maxLtvPercent` vs. `htlsLtvPercent`, và lịch tiến độ tổng quát hỗ trợ `FIXED_DATE | QUARTER | DAYS_AFTER_PREV | MILESTONE_EVENT` kèm tách `buyerPercent` / `bankPercent` / `includeKpbt`).
3. **Bộ tính toán thuần (`web/src/features/investment/policy-engine.ts`):**
   - Không phụ thuộc React hay Prisma/D1; tái sử dụng `calculateMonthlyAmortizingPayment`, `clampFinite` từ `web/src/features/investment/amortization.ts`.
   - Tính chính xác bóc tách giá (có `priceBeforeVatOverride` và cờ `isKpbtEstimated`), trừ đặt cọc vào Đợt 1, lịch từng đợt tách 3 nguồn (`buyerAmount`, `bankAmount`, `kpbtAmount`), gom tổng theo năm (`yearlySummary`), và stress-test sau ân hạn (`base`, `+2%`, `+4%`, tính đúng cả phần vay vượt trần HTLS nếu `selectedLtvPercent > htlsLtvPercent`).
   - **Công thức so sánh công bằng:**
     - Tính **$PV_{\text{cost}}$** (giá trị hiện tại của dòng tiền khách thực chi, chiết khấu kép theo $(1 + r)^{t/12}$ với chi phí cơ hội vốn $r$, mặc định `6%/năm`). Với phương án vay HTLS, luôn tính đủ **cả 2 kịch bản đóng sổ**: `htlsEarlyPayoff` (tất toán dư nợ gốc + `prepaymentFeePercent` ngay khi hết thời gian HTLS) và `htlsFullTerm` (giữ vay hết kỳ hạn ở lãi suất thả nổi).
     - Tính **Lãi suất hòa vốn $r^*$** (`breakEvenRatePercent` — nghiệm IRR chênh lệch theo năm của $\Delta CF_t = CF_t^{(B)} - CF_t^{(A)}$ bằng phương pháp chia đôi / bisection có tính tất định trong khoảng `[-50%, 200%]`, trả `null` nếu không đổi dấu).
     - Áp dụng **Feasibility Gate** (`maxEquityBudget`, `maxMonthlyPaymentBudget`) tách rõ phương án khả thi với ngân sách khách vs. phương án có $PV_{\text{cost}}$ thấp nhất thuần túy.
   - Cung cấp adapter tương thích ngược **`buildLegacySalesPolicyFromFinancialLab`** chuyển đổi `FinancialLabBlockData` cũ sang 3 `PaymentScheme` hợp lệ (`versionCode: "LEGACY_DEFAULT"`).
4. **Tầng D1 Service & Admin Server Actions (`sales-policy.service.ts` + `sales-policy.actions.ts`):**
   - Service hỗ trợ: `listProjectSalesPolicies`, `getActiveProjectSalesPolicy`, `getProjectSalesPolicyByVersionCode`, `createProjectSalesPolicyDraft`, `updateProjectSalesPolicyDraft`, `cloneProjectSalesPolicy`, `activateProjectSalesPolicy`, `archiveProjectSalesPolicy`, `deleteDraftProjectSalesPolicy`.
   - Mọi thao tác ghi đều kiểm tra session + RBAC qua `requireAdminPermission(...)` từ `web/src/lib/admin-access.server.ts` và ghi `audit_logs` qua `recordAudit(...)` từ `web/src/server/audit/audit.service.ts`:
     - Tạo/sửa/nhân bản `DRAFT`: `projects:write` (`ADMIN` & `EDITOR`).
     - Kích hoạt (`ACTIVE`) / lưu trữ (`ARCHIVED`): `projects:publish` (**chỉ `ADMIN`**).
     - Xóa `DRAFT`: `projects:delete_draft` (**chỉ `ADMIN`**).
   - Khi `activateProjectSalesPolicy` chuyển bản cũ sang `ARCHIVED` và bản mới sang `ACTIVE`, sử dụng transaction + rollback bù tương tự pattern `persistProjectEditorAtomically` trong `web/src/server/projects/projects.service.ts:409–470` để an toàn trên Cloudflare D1.
5. **Bộ Unit Test kiểm chứng thực chiến (`web/scripts/test-sales-policy-engine.ts`):**
   - Kiểm chứng khớp từng đồng và đúng công thức $PV_{\text{cost}}$ / $r^*$ / Feasibility Gate trên 3 bộ dữ liệu CSBH thật + legacy adapter + contract RBAC.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG sửa bất kỳ component UI nào** (`FinancialLabBlock.tsx`, `SalesPolicyBlock.tsx`, trang `/admin/projects/*`, `summary-card.ts`, PDF templates) — toàn bộ UI sẽ làm ở SPEC 1B và SPEC 2.
- **KHÔNG tạo bảng `ProjectQuoteSnapshot` hay bảng hàng `ProjectUnit`** trong SPEC 1A.
- **KHÔNG sửa đổi hành vi hay phá vỡ chữ ký hiện có** của `calculateProjectPaymentComparison` trong `web/src/features/investment/payment-comparison.ts` hay các file test sẵn có (`test-admin-contracts.mjs`, `test-domain-services.ts`).
- **KHÔNG chạm** vào các file đang modified sẵn trong `git status` (`AGENTS.md`, `web/src/app/globals.css`, `web/src/features/leads/*`, `web/src/features/projects/components/*`, `web/src/features/insights/*`, `web/src/components/ui/navigation-menu.tsx`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/`; không dùng `eval`/`new Function`; truy cập DB chỉ qua `getPrisma()` tại `web/src/server/db/prisma.ts` (tuyệt đối không khởi tạo `new PrismaClient()` rời rạc).
- [x] **D1 & Prisma 7:** Sửa `web/prisma/schema.prisma` bắt buộc đi kèm SQL migration idempotent `web/prisma/migrations/0009_project_sales_policies.sql` và chạy `pnpm prisma:validate && pnpm prisma:generate`.
- [x] **Bảo mật & RBAC (`AGENTS.md` §3):**
  - Mọi Server Action trong `sales-policy.actions.ts` bắt buộc gọi `requireAdminPermission(...)` với đúng quyền (`projects:write` cho draft/clone, `projects:publish` cho activate/archive, `projects:delete_draft` cho delete draft) — `EDITOR` tuyệt đối không được kích hoạt/lưu trữ/xóa phiên bản CSBH.
  - Mọi thao tác ghi trong `sales-policy.service.ts` bắt buộc gọi `recordAudit(...)` (tự động che dữ liệu nhạy cảm qua `audit-redaction.ts`).
  - Validate toàn bộ payload đầu vào bằng Zod v4 trước khi ghi DB.
- [ ] UI Editorial v4 / `/browser`: Không áp dụng cho SPEC 1A (chỉ có backend/engine/tests).
- [ ] SEO Gate: Không thay đổi route công khai hay sitemap; vẫn phải chạy `pnpm seo:release-check` đảm bảo không gây regression.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Lưu ý Preflight (`git status`):** Working tree đang có sẵn nhiều file UI modified chưa commit (`globals.css`, `leads/`, `projects/components/`, `segment-parser.ts`, `navigation-menu.tsx`, `AGENTS.md`). **Tuyệt đối giữ nguyên toàn bộ các diff đó, không revert hay sửa chúng.**

### Single Sequential Flow — `Orchestrator` (`Neon High` planner + `Helium High` executor)
- **OWNS (chỉ được tạo mới / chỉnh sửa đúng các file sau):**
  1. `web/prisma/schema.prisma` *(chỉnh sửa: thêm enum `SalesPolicyStatus`, model `ProjectSalesPolicy`, và quan hệ `salesPolicies ProjectSalesPolicy[]` trên model `Project`)*
  2. `web/prisma/migrations/0009_project_sales_policies.sql` *(tạo mới: DDL idempotent `CREATE TABLE IF NOT EXISTS "project_sales_policies"` + unique index `(project_id, version_code)` + index `(project_id, status)`)*
  3. `web/src/features/investment/policy-schema.ts` *(tạo mới: Zod v4 schemas + TypeScript types cho `PaymentScheme`, `SalesPolicyVersion`, CRUD inputs)*
  4. `web/src/features/investment/policy-engine.ts` *(tạo mới: pure pricing/schedule/loan/`pvCost`/`breakEvenRatePercent`/Feasibility Gate engine + `buildLegacySalesPolicyFromFinancialLab`)*
  5. `web/src/features/investment/calculator.ts` *(chỉnh sửa: chỉ thêm `export { ... } from "@/features/investment/policy-schema"` và `policy-engine`, giữ nguyên 100% exports cũ)*
  6. `web/src/server/projects/sales-policy.service.ts` *(tạo mới: D1 Prisma CRUD + atomic activate/archive + `recordAudit`)*
  7. `web/src/features/projects/sales-policy.actions.ts` *(tạo mới: `"use server"` actions với Zod validation + `requireAdminPermission` + `revalidatePath`/`updateTag`)*
  8. `web/scripts/test-sales-policy-engine.ts` *(tạo mới: bộ unit test đầy đủ theo Mục 5)*
  9. `web/package.json` *(chỉnh sửa tối thiểu chỉ dòng 14 `"test"`: nối thêm `&& tsx --test scripts/test-sales-policy-engine.ts` vào cuối lệnh test hiện có, không xóa hay sửa phần trước đó)*
- **MUST NOT TOUCH:**
  - Toàn bộ file UI/component trong `web/src/app/`, `web/src/components/`, `web/src/features/projects/blocks/`, `web/src/features/leads/`, `web/src/features/insights/`.
  - `web/src/features/investment/amortization.ts`, `web/src/features/investment/payment-comparison.ts`, `web/src/features/investment/share-params.ts`.
  - `web/src/lib/rbac.ts` *(dùng lại các quyền `projects:write`, `projects:publish`, `projects:delete_draft` đã có sẵn — không sửa ma trận RBAC)*.
  - `web/scripts/test-admin-contracts.mjs`, `web/scripts/test-domain-services.ts`, `web/scripts/init-local-d1.mjs`.
  - `web/pnpm-lock.yaml` (không cài thêm npm package mới).
- **DONE MEANS:**
  - Tất cả 9 file trong `OWNS` hoàn thiện, typecheck/lint/test/build/seo-check đều xanh `Exit code 0`.
  - Toàn bộ test case thực chiến ở Mục 5.2 pass 100% không bỏ qua assertion nào.
  - Ghi báo cáo nghiệm thu đầy đủ (đường dẫn `repo-relative`, số dòng `1-based`, log lệnh thực tế) vào `specs/2026-12-20-sales-policy-engine/report.md`.

---

## 5. Đặc tả kỹ thuật & Tiêu chí nghiệm thu đo được (Verification Proof)

### 5.1. Yêu cầu kỹ thuật bắt buộc cho `policy-engine.ts`
1. **Bóc tách giá & Chiết khấu có thứ tự:**
   - Nhận `listedPriceWithVat` và tùy chọn `priceBeforeVatOverride`. Nếu không có override, ước tính `listedPriceBeforeVat = listedPriceWithVat / (1 + vatRate)` và trả `isKpbtEstimated: true`; nếu có override trả `isKpbtEstimated: false`.
   - Áp dụng tuần tự mảng `discounts[]` theo `order`: hỗ trợ `kind: "PERCENT" | "FIXED_VND"` và `base: "BEFORE_VAT" | "WITH_VAT" | "AFTER_PREV_DISCOUNT"`.
   - Tính `kpbtAmount` dựa trên `kpbtBase: "BEFORE_VAT_LIST" | "BEFORE_VAT_AFTER_DISCOUNT"` (mặc định `BEFORE_VAT_LIST`).
2. **Lịch thanh toán & Trừ cọc:**
   - Mỗi dòng lịch thanh toán trả ra: `order`, `label`, `timingLabel`, `monthOffset` (số thực không âm, VD `1.5` cho 45 ngày hoặc `2` cho 60 ngày), `calendarYear` (nếu có ngày/quý cố định hoặc `referenceDate`), `buyerPercent`, `bankPercent`, `buyerAmount`, `bankAmount`, `kpbtAmount`, `totalAmount`, `cumulativeBuyerAmount`, `cumulativeTotalPercent`.
   - Khi `depositAmount > 0` và `deductDepositFromFirstInstallment === true`: xuất dòng Đặt cọc (`monthOffset: 0`, `buyerAmount: depositAmount`) và trừ đúng `depositAmount` vào `buyerAmount` của Đợt 1 (kẹp không âm nếu `depositAmount` vượt Đợt 1).
   - Trả kèm `yearlySummary[]` gom tổng `buyerAmount`, `bankAmount`, `kpbtAmount`, `totalPercent` theo từng năm lịch (hoặc theo năm tương đối từ `monthOffset`).
3. **Vay 2 ngưỡng LTV & Stress-test:**
   - Hỗ trợ `maxLtvPercent` (VD `85%`) và `htlsLtvPercent` (VD `70%`). Khi khách chọn `selectedLtvPercent > htlsLtvPercent`, tách thành:
     - `htlsLoanAmount = effectivePriceWithVat * (htlsLtvPercent / 100)` (hưởng `htlsRate`, VD `0%`, trong `htlsMonths`).
     - `nonHtlsLoanAmount = effectivePriceWithVat * ((selectedLtvPercent - htlsLtvPercent) / 100)` (tính trả gốc + lãi ngay từ đầu ở mức `nonHtlsInterestRate` hoặc `floatingInterestRate`).
   - Tính `promoMonthlyPayment` (tổng trả trong giai đoạn HTLS — > 0 nếu có `nonHtlsLoanAmount` hoặc `htlsRate > 0`) và 3 kịch bản sau ân hạn (`base`, `+2%`, `+4%`).
4. **Chỉ số so sánh công bằng (`PV_cost`, `r*`, Feasibility Gate):**
   - `calculatePresentValueCost(cashflows, annualOpportunityRatePercent)`: dùng chiết khấu kép chuẩn $\sum \frac{CF_t}{(1 + r)^{t/12}}$ (chỉ tính dòng tiền thực rời khỏi túi khách, không cộng phần ngân hàng tự giải ngân cho CĐT).
   - Với phương án có vay (`loanConfig` & `selectedLtvPercent > 0`), luôn tính 2 trường tách biệt:
     - `pvCostEarlyPayoff`: tất toán toàn bộ dư nợ gốc còn lại + `prepaymentFeePercent` tại đúng tháng hết HTLS (`htlsEndMonthOffset`).
     - `pvCostFullTerm`: giữ khoản vay trả góp đầy đủ suốt `loanTermYears` ở lãi suất thả nổi `floatingInterestRate`.
   - `calculateBreakEvenRatePercent(schemeACashflows, schemeBCashflows)`: giải phương trình $\sum \frac{CF_t^{(B)} - CF_t^{(A)}}{(1 + r^*)^{t/12}} = 0$ bằng phương pháp bisection ổn định trên miền `[-50, 200]` (% năm), trả `number | null` (làm tròn 2 chữ số thập phân hoặc độ chính xác ≤ `0.01%`).
   - `comparePolicySchemes(...)`: kiểm tra `eligibility` theo `unitType` và `Feasibility Gate` (`maxEquityBudget`, `maxMonthlyPaymentBudget`), xếp hạng các phương án khả thi theo `pvCost` tăng dần đồng thời trả rõ `lowestPvSchemeCode` (thuần tài chính) và `recommendedFeasibleSchemeCode` (phù hợp ngân sách).

### 5.2. Các bộ test case bắt buộc trong `web/scripts/test-sales-policy-engine.ts`
1. **Fixture 1 — Starlake The Prime (`K8C-1105`):**
   - `listedPriceWithVat: 23_053_000_000`, `depositAmount: 300_000_000`, `deductDepositFromFirstInstallment: true`, 7 đợt (`10%`, `10%`, `10%`, `10%`, `10%`, `45% + 2% KPBT`, `5%`).
   - Assert chính xác đến từng đồng: Đợt đặt cọc = `300_000_000`, Lần 1 = `2_005_300_000`, Lần 2..5 mỗi đợt = `2_305_300_000`, Lần 6 (chưa KPBT) = `10_373_850_000`, Lần 7 = `1_152_650_000`, tổng tiền mua nhà (chưa KPBT) = `23_053_000_000`.
   - Assert `isKpbtEstimated === true` khi không truyền `priceBeforeVatOverride`, và `isKpbtEstimated === false` + `kpbtAmount === Math.round(priceBeforeVatOverride * 0.02)` khi có truyền override.
2. **Fixture 2 — CapitaLand Maison Privée (4 phương án + chiết khấu kép + điều kiện `2PN+` + tổng theo năm):**
   - 4 phương án (`12% + 500tr`, `10% + 500tr`, `HTLS 6% + 500tr`, `Siêu đặc quyền 2PN+ 10% + 500tr`).
   - Assert chiết khấu kép `% + 500_000_000` trừ đúng thứ tự; `unitType: "3PN"` đánh dấu gói Siêu đặc quyền `isEligible === false`, `unitType: "2PN+"` đánh dấu `isEligible === true`; `yearlySummary` gom đúng mốc năm `2026`, `2027`, `2028`, `2029`.
3. **Fixture 3 — Đối chiếu công bằng `PV_cost`, `r*`, 2 ngưỡng LTV (`85%/70%`) & Feasibility Gate (căn `10 tỷ`):**
   - 3 gói: TTS 95% (CK `10%`: `10%` T0, `15%` T1, `70%` T2, `5%` T30), Tiến độ 13 đợt cách 60 ngày (CK `3%`, `25%` T24, `5%` T30), Vay HTLS (`maxLtv: 85%`, `htlsLtv: 70%`, `0%` trong `24` tháng, bàn giao T24, sổ T30).
   - Assert tại `r = 6%`: `pvCost(TTS 95%) < pvCostEarlyPayoff(HTLS 70%, fee 0%) < pvCost(Tiến độ 13 đợt)`.
   - Assert tại `r = 10%`: `pvCostEarlyPayoff(HTLS 70%, fee 0%) < pvCost(TTS 95%)`.
   - Assert `breakEvenRatePercent` giữa TTS 95% và Tiến độ nằm trong khoảng `[9.5, 10.5]`; giữa TTS 95% và HTLS 70% (`fee 0%`) nằm trong `[6.5, 7.5]`, và tăng lên khi `prepaymentFeePercent = 2` (khoảng `[7.8, 8.6]`).
   - Assert khi giữ vay 20 năm ở lãi thả nổi `10.5%` tại `r = 6%`: `pvCostFullTerm > pvCostEarlyPayoff` và `pvCostFullTerm > 11_000_000_000`.
   - Assert khi chọn `selectedLtvPercent = 85` (vượt trần `htlsLtvPercent = 70`): phần `15%` không ưu đãi tạo `promoMonthlyPayment > 0`.
   - Assert Feasibility Gate với `maxEquityBudget = 3_500_000_000`: TTS 95% có `isFeasible === false`, còn Vay HTLS 70% là `recommendedFeasibleSchemeCode`.
4. **Fixture 4 — Legacy Backward Compatibility:**
   - Assert `buildLegacySalesPolicyFromFinancialLab` tạo đủ 3 scheme (`early_payment`, `installment`, `htls_loan`) và tính hợp lệ không lỗi.
5. **Fixture 5 — RBAC Static Contract Check:**
   - Assert `web/src/features/projects/sales-policy.actions.ts` chứa đúng `requireAdminPermission("projects:write")`, `requireAdminPermission("projects:publish")`, `requireAdminPermission("projects:delete_draft")` và `sales-policy.service.ts` gọi `recordAudit`.

### 5.3. Lệnh kiểm tra bắt buộc (chạy tại `cwd: web/`)
```bash
cd web && pnpm prisma:validate && pnpm prisma:generate && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

Kiểm tra phạm vi file thay đổi (dùng `grep -rn` / `git`, không dùng `rg`):
```bash
git status --short
git diff --stat web/package.json web/prisma/schema.prisma web/src/features/investment/calculator.ts
```

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ 18 test của `test-admin-contracts.mjs` và 42 test của `test-domain-services.ts` phải giữ nguyên pass; các test case mới trong `test-sales-policy-engine.ts` phải assert số liệu chặt theo Mục 5.2.
- [ ] **Không skip/tắt test:** Không có `.skip`, `.todo`, `if (false)`.
- [ ] **Không mock giả công thức toán:** Không hardcode kết quả cho 3 fixture; mọi con số phải sinh ra từ công thức tổng quát của `policy-engine.ts`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi thay đổi mới chỉ nằm trong đúng 9 file tại Mục 4 (và `specs/2026-12-20-sales-policy-engine/report.md`), giữ nguyên mọi diff UI đang có trong `git status`.
- [ ] **Bằng chứng xác thực được:** `report.md` ghi đủ `repo-relative paths`, `1-based line numbers`, và đầu ra thực tế của từng lệnh ở Mục 5.3.

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** rồi dán nguyên khối sau:

```text
/run-spec specs/2026-12-20-sales-policy-engine/spec.md
Thực thi đúng chế độ Orchestrator ở Mục 1. Giữ nguyên 100% các diff đang có sẵn trong git status (không chạm bất kỳ file UI nào).
Tạo migration SQL idempotent (CREATE TABLE/INDEX IF NOT EXISTS) khớp với web/scripts/init-local-d1.mjs, xây dựng policy-schema.ts, policy-engine.ts (đủ chiết khấu kép, trừ cọc, KPBT, 2 ngưỡng LTV, PV_cost cả 2 kịch bản HTLS, break-even rate r*, Feasibility Gate, legacy adapter), sales-policy.service.ts (atomic activate + recordAudit), sales-policy.actions.ts (đúng RBAC projects:write / projects:publish / projects:delete_draft), và đầy đủ 5 bộ test trong web/scripts/test-sales-policy-engine.ts.
Chạy đủ chuỗi lệnh kiểm tra trong web/ (prisma:validate, prisma:generate, typecheck, lint, test, build, seo:release-check), kiểm tra chống gian lận test ở Mục 6 và ghi báo cáo chi tiết vào specs/2026-12-20-sales-policy-engine/report.md. Không commit, không deploy.
```
