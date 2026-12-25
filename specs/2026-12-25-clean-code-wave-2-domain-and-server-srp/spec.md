# SPEC: Clean Code Đợt 2 — Tách nhỏ Domain & Server theo SRP (`policy-engine`, `compare`, `projects.service`)

> **Trạng thái:** `READY` *(Khuyến nghị commit sạch SPEC 1 + SPEC 2 + Clean Code Đợt 1 trước khi thực thi)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` *(3 worker Helium tách biệt hoàn toàn + 1 `@verifier` model khác: Neon/Carbon)*
> **Mức độ ảnh hưởng UI Public:** `Không (refactor nội bộ tầng Domain & Server, giữ nguyên 100% public exports và hành vi)`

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

**Lý do chọn chế độ cho SPEC này:** 3 module (`policy-engine.ts`, `compare.ts`, `projects.service.ts`) nằm ở 3 thư mục hoàn toàn tách biệt, không sửa chung file nào. Chạy `/swarm` với 3 worker `Helium` + 1 `@verifier` khác model (Neon/Carbon) cho tốc độ cao, không xung đột `OWNS`.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Refactor **giữ nguyên 100% hành vi và hợp đồng export hiện có** để xóa 3 điểm nóng kích thước lớn & độ lồng sâu nhất ở tầng Domain và Server (từ báo cáo Clean Code toàn dự án `2026-12-25`):

1. **Lane 1 — Tách `web/src/features/investment/policy-engine.ts` (`1.493L`, `evaluatePaymentScheme` `546L`, `resolveInstallmentTiming` `depth=5`):**
   - Tách thành các module thuần (không React/DOM/Prisma/`node:fs`):
     - `web/src/features/investment/policy-pricing.ts` *(NEW)*: `calculateSchemePricing`, discount chaining, KPBT estimation.
     - `web/src/features/investment/policy-schedule.ts` *(NEW)*: `resolveInstallmentTiming` (giảm độ lồng `< 4` bằng early return), `adjustInstallmentPercentagesForLtv`, `buildYearlySummary`, `resolveContractSigningInstallmentIndex`.
     - `web/src/features/investment/policy-loan.ts` *(NEW)*: `computeLoanBreakdownAndCashflows` (2-tier LTV, partial principal grace, stress-test `+2%`/`+4%` tái sử dụng `buildStressScenario` từ `payment-comparison.ts`).
     - `web/src/features/investment/policy-legacy.ts` *(NEW)*: `buildLegacySalesPolicyFromFinancialLab` & `LegacySalesPolicyOverrides`.
   - Giữ `web/src/features/investment/policy-engine.ts` làm orchestrator ngắn gọn (`evaluatePaymentScheme`, `comparePolicySchemes`, `calculatePresentValueCost`, `calculateBreakEvenRatePercent`) và **re-export đầy đủ 100% symbol cũ** để không vỡ `calculator.ts`, `quotes`, `compare-cashflow.ts` hay tests.

2. **Lane 2 — Tách `web/src/features/projects/compare.ts` (`1.334L`, `extractProjectComparisonMetrics` `438L`, `depth=6`):**
   - Tách thành các module thuần:
     - `web/src/features/projects/compare-format.ts` *(NEW)*: các parser/formatter nội bộ (`parseAreaSqmValue`, `parseAreaRangeText`, `parsePricePerSqmRangeText`, `formatBillionPriceRange`, `formatAreaRangeLabel`, `formatAreaNumber`, `formatPercent`, `truncateCompactText`, `uniqueNonEmpty`).
     - `web/src/features/projects/compare-unit-buckets.ts` *(NEW)*: `classifyCompareUnitCategory`, `collectFloorPlanBuckets`, `collectPricingTableBuckets`, `finalizeUnitBreakdowns` (giảm độ lồng `extractProjectComparisonMetrics` từ `depth=6` xuống `<= 3`).
     - `web/src/features/projects/compare-benchmark.ts` *(NEW)*: `findStrictWinnerSlug`, `computeComparisonBenchmark`, `getAvailableCompareUnitCategories`, `applyUnitCategoryToComparison`, `buildSuggestedComparisonPairs`.
   - Giữ `web/src/features/projects/compare.ts` chứa các type chính, `extractProjectComparisonMetrics`, `normalizeCompareSlugs`, `buildCompareProjectsHref` và **re-export đầy đủ 100% symbol cũ**.

3. **Lane 3 — Tách `web/src/server/projects/projects.service.ts` (`930L`):**
   - Tách rõ trách nhiệm đọc/ghi & serialize:
     - `web/src/server/projects/projects.serialization.ts` *(NEW)*: helper map/serialize Prisma record sang DTO, `isProjectComplete` / block parsing helpers.
     - `web/src/server/projects/projects.queries.ts` *(NEW)*: các hàm đọc công khai & quản trị (`getProjects`, `getProjectBySlug`, `getProjectsBySlugsForComparison`, `getAdminProjects`, v.v.) dùng `getPrisma()`.
     - `web/src/server/projects/projects.mutations.ts` *(NEW)*: các hàm ghi/atomic update (`contentVersion`), publish/archive/delete draft kèm `recordAudit()`.
   - Giữ `web/src/server/projects/projects.service.ts` có `"server-only"` ở dòng 1 và **re-export đầy đủ 100% hàm/type cũ**.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi công thức tài chính, thứ tự chiết khấu, quy tắc tie-breaker, logic khớp loại căn hay schema Zod.
- Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- Không thay đổi bất kỳ file UI (`.tsx`), API Route, hay `web/src/features/investment/calculator.ts` / `compare-cashflow.ts`.
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; các file mới trong `src/server/` bắt buộc có `import "server-only";`.
- [x] **D1 & Prisma 7:** Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration; truy cập DB luôn đi qua `getPrisma()` tại `web/src/server/db/prisma.ts` (tuyệt đối không khởi tạo `new PrismaClient()`).
- [x] **Bảo mật & RBAC:** Giữ nguyên kiểm tra quyền và `recordAudit()` trong `projects.mutations.ts`; không làm yếu logic che dữ liệu nhạy cảm (`audit-redaction.ts`).
- [ ] **UI Editorial v4 & Layout v5:** Không chỉnh sửa file UI `.tsx`.
- [x] **SEO & Editorial Gate:** Giữ nguyên hành vi `isProjectComplete` và danh sách dự án hợp lệ vào `sitemap.ts` / public routes.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** 3 làn hoàn toàn disjoint. Worker chỉ chạy check nhẹ scoped vào file mình sở hữu (ví dụ `pnpm exec eslint <owned-files>`); **tuyệt đối không chạy `pnpm build` hay `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ pipeline kiểm chứng về `@verifier`.

### Lane 1 — `@policy-engine-srp`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/investment/policy-engine.ts`
  - `web/src/features/investment/policy-pricing.ts` *(NEW)*
  - `web/src/features/investment/policy-schedule.ts` *(NEW)*
  - `web/src/features/investment/policy-loan.ts` *(NEW)*
  - `web/src/features/investment/policy-legacy.ts` *(NEW)*
- **MUST NOT TOUCH:** Toàn bộ file ngoài danh sách `OWNS`, bao gồm `policy-schema.ts`, `calculator.ts`, `payment-comparison.ts`, `unit-type-match.ts`, `web/scripts/**`.
- **DONE MEANS:**
  - `evaluatePaymentScheme` ngắn gọn (`<= 120L`), `resolveInstallmentTiming` độ lồng `<= 3`, không mất bất kỳ named export nào của `policy-engine.ts`.
  - Gửi `[done]` cho `@verifier` kèm danh sách `repo-relative` paths và `1-based` line counts/ranges.

### Lane 2 — `@compare-metrics-srp`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/projects/compare.ts`
  - `web/src/features/projects/compare-format.ts` *(NEW)*
  - `web/src/features/projects/compare-unit-buckets.ts` *(NEW)*
  - `web/src/features/projects/compare-benchmark.ts` *(NEW)*
- **MUST NOT TOUCH:** Toàn bộ file ngoài danh sách `OWNS`, bao gồm `compare-cashflow.ts`, `components/**`, `web/scripts/**`.
- **DONE MEANS:**
  - `extractProjectComparisonMetrics` độ lồng `<= 3` và `<= 150L`, không mất bất kỳ named export nào của `compare.ts`, giữ nguyên `buildSelectableUnitLabel` chống lặp diện tích.
  - Gửi `[done]` cho `@verifier` kèm danh sách `repo-relative` paths và `1-based` line counts/ranges.

### Lane 3 — `@projects-service-srp`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/server/projects/projects.service.ts`
  - `web/src/server/projects/projects.serialization.ts` *(NEW)*
  - `web/src/server/projects/projects.queries.ts` *(NEW)*
  - `web/src/server/projects/projects.mutations.ts` *(NEW)*
- **MUST NOT TOUCH:** Toàn bộ file ngoài danh sách `OWNS`, bao gồm `sales-policy.service.ts`, `web/prisma/**`, `web/scripts/**`.
- **DONE MEANS:**
  - Toàn bộ file `projects.*.ts` đều có `import "server-only";`, dùng `getPrisma()`, giữ nguyên `recordAudit()`, `contentVersion` atomic guard, `isProjectComplete` và toàn bộ named exports của `projects.service.ts`.
  - Gửi `[done]` cho `@verifier` kèm danh sách `repo-relative` paths và `1-based` line counts/ranges.

### Verifier Lane — `@verifier` *(Bắt buộc model KHÁC với worker: Neon hoặc Carbon)*
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng toàn cục, ghi báo cáo vào `specs/2026-12-25-clean-code-wave-2-domain-and-server-srp/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm tra không có circular import giữa các file mới tách.
  - Đối chiếu `git status --short` với `OWNS` và Checklist Mục 6.
  - Chạy xanh 100% lệnh tại Mục 5.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy duy nhất một lần bởi `@verifier` trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [ ] **Không đổi hành vi:** Toàn bộ `128/128` test hiện có (đặc biệt `test-domain-services.ts`, `test-sales-policy-engine.ts`, `test-quotes.ts`, `test-admin-contracts.mjs`) phải PASS nguyên vẹn không cần sửa bất kỳ assertion nào.
- [ ] **Kiểm tra độ phức tạp sau refactor:** Đo lại số dòng của `evaluatePaymentScheme`, `extractProjectComparisonMetrics` và các file `projects.*.ts` (ghi số liệu thực vào `report.md`).
- [ ] **Kiểm tra không có `new PrismaClient(` và không có `node:fs`:** Chạy `git grep -n "new PrismaClient\|node:fs" -- web/src/server/projects web/src/features/investment web/src/features/projects/compare*.ts`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không chạm vào bất kỳ file test nào trong `web/scripts/**` (refactor thuần, 100% test cũ phải tự xanh).
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)`.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` (thuộc phạm vi SPEC này) đều nằm trong `OWNS`.
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng (`1-based`) và đầu ra lệnh trong `report.md` đều trích từ log thật.

---

## 7. Prompt bàn giao sang Antigravity App

*(Khuyến nghị commit sạch SPEC 1 + SPEC 2 + Clean Code Đợt 1 trước khi chạy)*

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-25-clean-code-wave-2-domain-and-server-srp/spec.md theo quy trình của skill run-spec.
Chia đúng 3 lane code theo Mục 4 (@policy-engine-srp, @compare-metrics-srp, @projects-service-srp) trên worker Helium, giữ báo cáo [done] ngắn gọn để tiết kiệm quota.
Pin @verifier chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong web/ ở bước cuối (không để nhiều worker chạy pnpm build song song), kiểm tra chống gian lận theo Mục 6, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-25-clean-code-wave-2-domain-and-server-srp/report.md.
```
