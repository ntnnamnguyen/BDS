# EXECUTION REPORT: Clean Code Đợt 2 — Tách nhỏ Domain & Server theo SRP (`policy-engine`, `compare`, `projects.service`)

> **SPEC nguồn:** `specs/2026-12-25-clean-code-wave-2-domain-and-server-srp/spec.md`
> **Ngày hoàn tất:** `2026-12-25 13:31`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator & 3 Workers (`@policy-engine-srp`, `@compare-metrics-srp`, `@projects-service-srp`): `Gemini Helium (High)` (`gemini-helium-high`)
> - Verifier (`@verifier`): `Gemini Neon (High)` (`gemini-4-neon-high`)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`; số dòng tổng lấy trực tiếp từ `wc -l`, dải dòng thay đổi đối chiếu trực tiếp từ `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Tổng dòng (`wc -l`) | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :---: | :--- | :--- | :---: |
| `web/src/features/investment/policy-engine.ts` | `@policy-engine-srp` | `464L` *(từ `1.493L`)* | `L1-L464` (`-1.327/+298` hunks rải từ `L1` đến `L464`; giữ đủ `19/19` named exports) | Rút gọn thành orchestrator (`evaluatePaymentScheme` `L292-L382`, `comparePolicySchemes` `L387-L464`, `calculatePresentValueCost` `L119-L132`, `calculateBreakEvenRatePercent` `L138-L201`) + re-export đầy đủ `19/19` symbol | `Có` |
| `web/src/features/investment/policy-pricing.ts` | `@policy-engine-srp` | `149L` *(NEW)* | `L1-L149` | `AppliedDiscountDetail`, `PolicyPricingBreakdown`, `computeRawDiscountAmounts`, `calculateSchemePricing` (discount chaining & KPBT estimation) | `Có` |
| `web/src/features/investment/policy-schedule.ts` | `@policy-engine-srp` | `555L` *(NEW)* | `L1-L555` | `EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET`, `resolveInstallmentTiming` (`L249-L267`), `adjustInstallmentPercentagesForLtv`, `buildYearlySummary`, `resolveContractSigningInstallmentIndex`, `buildPaymentSchedule` | `Có` |
| `web/src/features/investment/policy-loan.ts` | `@policy-engine-srp` | `396L` *(NEW)* | `L1-L396` | `PolicyLoanBreakdown`, `buildLoanCashflowStreams`, `computeLoanBreakdownAndCashflows` (2-tier LTV, partial principal grace, stress test `+2%`/`+4%` tái sử dụng `buildStressScenario`) | `Có` |
| `web/src/features/investment/policy-legacy.ts` | `@policy-engine-srp` | `248L` *(NEW)* | `L1-L248` | `LegacySalesPolicyOverrides`, `clampOverride`, `buildLegacySalesPolicyFromFinancialLab` | `Có` |
| `web/src/features/projects/compare.ts` | `@compare-metrics-srp` | `457L` *(từ `1.334L`)* | `L1-L457` (`-1.187/+310` hunks từ `L2` đến `L457`; giữ đủ `25/25` named exports) | Giữ type/hằng số chính, `normalizeCompareUnitCategory`, `normalizeCompareSlugs`, `buildCompareProjectsHref`, `extractProjectComparisonMetrics` (`L319-L457`) + re-export đầy đủ `25/25` symbol | `Có` |
| `web/src/features/projects/compare-format.ts` | `@compare-metrics-srp` | `125L` *(NEW)* | `L1-L125` | Các parser/formatter thuần (`parseAreaSqmValue`, `parseAreaRangeText`, `parsePricePerSqmRangeText`, `formatBillionPriceRange`, `formatAreaNumber`, `formatAreaRangeLabel`, `formatPercent`, `truncateCompactText`, `uniqueNonEmpty`) | `Có` |
| `web/src/features/projects/compare-unit-buckets.ts` | `@compare-metrics-srp` | `439L` *(NEW)* | `L1-L439` | `classifyCompareUnitCategory`, `buildSelectableUnitLabel` (`L140-L155`, giữ nguyên chống lặp diện tích), `collectFloorPlanBuckets`, `collectPricingTableBuckets`, `finalizeUnitBreakdowns` | `Có` |
| `web/src/features/projects/compare-benchmark.ts` | `@compare-metrics-srp` | `446L` *(NEW)* | `L1-L446` | `findStrictWinnerSlug`, `computeComparisonBenchmark`, `getAvailableCompareUnitCategories`, `applyUnitCategoryToComparison`, `buildSuggestedComparisonPairs` | `Có` |
| `web/src/server/projects/projects.service.ts` | `@projects-service-srp` | `19L` *(từ `930L`)* | `L3-L19` (`-928/+17`; giữ `L1` `import "server-only";` & `13/13` named exports) | Barrel tái xuất toàn bộ `6` hàm query và `7` hàm mutation, giữ `import "server-only";` tại `L1` | `Có` |
| `web/src/server/projects/projects.serialization.ts` | `@projects-service-srp` | `336L` *(NEW)* | `L1-L336` | `import "server-only";` (`L1`), Prisma select/include & row types, `serializeProjectSummary`, `serializeProjectDetail`, `rethrowKnownProjectError`, `normalizeEditorMetadata`, `projectVersionConflict`, `assertProjectCompletenessForPublish`, `buildCandidateSummaryForCompleteness` | `Có` |
| `web/src/server/projects/projects.queries.ts` | `@projects-service-srp` | `215L` *(NEW)* | `L1-L215` | `import "server-only";` (`L1`), truy cập D1 qua `getPrisma()`, `hasPersistedProjects`, `findPublishedProjects`, `findPublishedProjectBySlug`, `findPublishedProjectsBySlugs`, `findAdminProjects`, `findAdminProjectById` | `Có` |
| `web/src/server/projects/projects.mutations.ts` | `@projects-service-srp` | `426L` *(NEW)* | `L1-L426` | `import "server-only";` (`L1`), `createProject`, `updateProjectMetadata`, `updateProjectPage`, `updateProjectEditor`, `publishProject`, `archiveProject`, `removeDraftProject` (giữ nguyên `contentVersion` optimistic concurrency + compensating rollback và `recordAudit()`) | `Có` |
| `specs/2026-12-25-clean-code-wave-2-domain-and-server-srp/report.md` | `@verifier` | — | Báo cáo nghiệm thu | Tài liệu báo cáo nghiệm thu SPEC | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` (`git status --short` chỉ chứa đúng 13 file sản phẩm trong `OWNS` + `report.md`; `0` chỉnh sửa trong `web/scripts/**`, `web/prisma/**`, hay bất kỳ file `.tsx` nào).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy 1 lần duy nhất bởi `@verifier` tại `cwd: web/` sau vòng fix #10)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `✔ Generated Prisma Client (7.10.1) to ./src/generated/prisma in 122ms`, `cf workers types` updated `.cloudflare/types/index.d.ts`, `tsc --noEmit` `0 errors` |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` `0 errors, 0 warnings` |
| `pnpm test` | `PASS` | `Exit code 0` — `128/128 tests passed, 0 failed, 0 skipped` trên cả 10 suite (`22 + 47 + 15 + 8 + 5 + 6 + 8 + 5 + 7 + 5`, bao gồm `test-admin-contracts.mjs` 22/22, `test-domain-services.ts` 47/47, `test-sales-policy-engine.ts` 15/15, `test-quotes.ts` 8/8) |
| `pnpm build` | `PASS` | `Exit code 0` — `vinext` / Vite 8 build thành công cả 5 bundle (`2.68s`, `2.93s`, `525ms`, `4.05s`, `2.52s`), `Build complete.` |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` theo Out-of-Scope SPEC |

### Kiểm tra định lượng bổ sung (Độ phức tạp, Hợp đồng Export, Import Graph & Ràng buộc Workers)

- **Độ dài & độ lồng (đo bằng TypeScript Compiler AST):**
  - `evaluatePaymentScheme` (`web/src/features/investment/policy-engine.ts:292-382`): `91L` *(mục tiêu `<= 120L`, giảm từ `546L`)*, `maxControlDepth = 0`.
  - `resolveInstallmentTiming` (`web/src/features/investment/policy-schedule.ts:249-267`): `19L`, `maxControlDepth = 0` *(mục tiêu `<= 3`, giảm từ `depth=5`; các helper `resolveTimingOffsetAndYear` và `resolveTimingLabel` đều `maxControlDepth = 1`)*.
  - `extractProjectComparisonMetrics` (`web/src/features/projects/compare.ts:319-457`): `139L` *(mục tiêu `<= 150L`, giảm từ `438L`)*, `maxControlDepth = 0` *(mục tiêu `<= 3`, giảm từ `depth=6`)*.
- **Bảo toàn 100% Public Named Exports (đối chiếu AST với `HEAD`):**
  - `web/src/features/investment/policy-engine.ts`: `19/19` (`missing=[]`, `added=[]`).
  - `web/src/features/projects/compare.ts`: `25/25` (`missing=[]`, `added=[]`).
  - `web/src/server/projects/projects.service.ts`: `13/13` (`missing=[]`, `added=[]`).
- **Circular Import Check (DFS trên toàn bộ 13 file mới/sửa + module lân cận):** `CYCLES: NONE (PASS)`.
  - Lane 1 DAG: `policy-engine` → `{policy-pricing, policy-schedule, policy-loan, policy-legacy}` (`policy-loan` → `policy-schedule` → `policy-pricing` → `policy-schema`).
  - Lane 2 DAG: `compare` → `{compare-benchmark, compare-unit-buckets, compare-format, compare-cashflow}` (`compare-benchmark` → `compare-unit-buckets` → `compare-format`).
  - Lane 3 DAG: `projects.service` → `{projects.queries, projects.mutations}` (`projects.mutations` → `projects.queries` → `projects.serialization`).
- **`import "server-only";` dòng 1 trên cả 4 file `web/src/server/projects/projects.*.ts`:** `PASS` (`4/4` khớp chính xác `import "server-only";`).
- **Cấm `new PrismaClient` / `node:fs`:** `git grep -n "new PrismaClient\|node:fs" -- web/src/server/projects web/src/features/investment web/src/features/projects/compare*.ts` → **rỗng (`0` kết quả — PASS)**.
- **Pure modules (Lane 1 & Lane 2 không chứa React/DOM/Prisma/`@/server/`):** `grep` → **rỗng (`0` kết quả — PASS)**.

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

- **Trạng thái:** `N/A` — SPEC chỉ refactor nội bộ tầng Domain & Server (`0` file `.tsx` / CSS bị thay đổi).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `N/A` | `N/A` | Không thay đổi UI Public |
| `480px` | `N/A` | `N/A` | Không thay đổi UI Public |
| `1440px` | `N/A` | `N/A` | Không thay đổi UI Public |

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (`0` file trong `web/scripts/**` bị chạm).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check.
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn (`0` kết quả `grep` trên cả 13 file).
- [x] Đã đối chiếu trực tiếp file path, `wc -l`, AST exports và số dòng trong Mục 1 với `git status --short` & `git diff -U0`.

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- Post `#9`: `@verifier` `[reject]` `@policy-engine-srp` do `pnpm typecheck` báo `TS2305` tại `web/src/features/investment/policy-pricing.ts:6` (và sử dụng ở `L37`): import nhầm `PaymentDiscount` thay vì `PolicyDiscount` (export thực tế tại `web/src/features/investment/policy-schema.ts:242`).
- Post `#10`: `@policy-engine-srp` sửa `PaymentDiscount` → `PolicyDiscount` tại `web/src/features/investment/policy-pricing.ts` (`L6`, `L37`), chạy lại scoped `eslint` xanh; `@verifier` chạy lại toàn bộ 5 bước kiểm tra và PASS 100%.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
  - Lưu ý nhỏ về tên hàm trong Mục 2.1 Lane 3 của `spec.md`: phần mô tả ví dụ ghi tắt `getProjects`/`getProjectBySlug`, trong khi code gốc thực tế export bộ 13 hàm `hasPersistedProjects`, `findPublishedProjects`, `findPublishedProjectBySlug`, `findPublishedProjectsBySlugs`, `findAdminProjects`, `findAdminProjectById`, `createProject`, `updateProjectMetadata`, `updateProjectPage`, `updateProjectEditor`, `publishProject`, `archiveProject`, `removeDraftProject`. Lane 3 đã bảo toàn chính xác `13/13` tên export thực tế này.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - `web/src/server/projects/projects.mutations.ts` (`persistProjectEditorAtomically` `L41-L151` và `updateProjectEditor` `L274-L343`): kiểm tra lại đường compensating rollback cho D1 và thứ tự `assertProjectCompletenessForPublish` trước khi ghi khi `requestedPublicationAction === "PUBLISH"`.
  - `web/src/features/projects/compare-unit-buckets.ts` (`collectFloorPlanBuckets` `L241-L273`) và `web/src/features/projects/compare.ts` (`summarizeActivePolicyLoanMetrics` `L88-L159`): hàm chính `extractProjectComparisonMetrics` đã giảm về `maxControlDepth = 0`, tuy nhiên hai helper phụ này vẫn còn `maxControlDepth = 4` (có thể tách nhỏ thêm ở đợt Clean Code tiếp theo nếu muốn toàn bộ helper `<= 3`).
  - `web/src/features/investment/policy-loan.ts` (`computeLoanBreakdownAndCashflows` `L182-L396`): rà lại các mốc `firstBankDisbursementMonthOffset` và luồng 2-tier LTV / ân hạn gốc một phần giữa `policy-schedule.ts` và `policy-loan.ts`.
