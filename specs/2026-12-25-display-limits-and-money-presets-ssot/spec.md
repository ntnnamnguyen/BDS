# SPEC F: Chuẩn hóa Giới hạn Hiển thị (`display-limits.ts`) & Hệ thống Thang tiền 3 Trục (`money-presets.ts`) kèm tách mốc `Dưới 3 tỷ` / `3–5 tỷ`

> **Trạng thái:** `DONE` *(Đã hoàn tất, verify PASS — xem `report.md`)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 30/30 targeted: /projects?budget=under_3, /projects?budget=3_5, /analysis, /analysis?mode=reverse, /projects/compare 2 dự án · 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (2 SSOT → Schemas/Filters/ShareParams → Pages & UI → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Mọi chỉnh sửa đi tuần tự từ 2 file nguồn sự thật thuần (`display-limits.ts`, `money-presets.ts`) → schema/filters/share-params (`schemas.ts`, `filters.ts`, `share-params.ts`) → 4 page public & 6 component UI dùng chung → bộ test (`test-domain-services.ts`). Chạy **Orchestrator (Neon + Helium)** đảm bảo đồng nhất type, không lệch số liệu giữa các công cụ và kiểm soát gọn trên 1 luồng build duy nhất.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Gom toàn bộ các hằng số giới hạn hiển thị (tag + thẻ dự án) và hệ thống mốc tiền đang hardcode rải rác thành **2 nguồn sự thật duy nhất (SSOT)**, đồng thời phản ánh thực tế thị trường hiện tại (giá sơ cấp điều chỉnh mềm hơn, mốc ký HĐMB thấp 10–20%, tiến độ giãn sâu, lãi suất cao → cần hạ mốc thấp nhất cho gia đình trẻ nhưng vẫn phủ đủ tệp Tây Hồ 10–50+ tỷ):

1. **SSOT 1 — Mật độ hiển thị Tag & Danh mục Dự án (`web/src/features/projects/display-limits.ts` *(NEW)* — domain thuần, không phụ thuộc React):**
   - Import `MAX_PROJECT_TAGS`, `PRESET_PROJECT_LIFESTYLE_TAGS` từ `@/features/projects/tags` và `MAX_COMPARE_PROJECTS` từ `@/features/projects/compare`.
   - Export `TAG_DISPLAY_LIMITS`:
     - `maxPerProject: MAX_PROJECT_TAGS` (`6`)
     - `projectCard: 2`
     - `compareRowMobile: 4`
     - `compareRowDesktop: MAX_PROJECT_TAGS` (`6`)
     - `detailHeader: MAX_PROJECT_TAGS` (`6`)
     - `explorerQuickChips: 8`
     - `queryMaxTags: PRESET_PROJECT_LIFESTYLE_TAGS.length` (`16`)
     - `queryMaxAreas: 12`
   - Export `CATALOG_DISPLAY_LIMITS`:
     - `homeShowcaseFetch: 24`
     - `homeHeroSlides: 4`
     - `homeRecentIndex: 3`
     - `projectsListPageSize: 12`
     - `projectsMapPageSize: 50`
     - `compareMaxProjects: MAX_COMPARE_PROJECTS` (`3`)
     - `compareSuggestedPairs: 3`
     - `compareEmptyQuickAdd: 5`
     - `selectorDropdownMax: 100` *(khắc phục giới hạn `limit: 24` tại `/projects/compare` và `limit: 12` tại `/contact` vốn làm ẩn dự án khi DB vượt 12–24 dự án; khớp `max(100)` của `projectListQuerySchema.limit`)*
   - Nối toàn bộ consumer đọc trực tiếp từ `display-limits.ts` (bỏ các hằng số local/magic number trùng lặp):
     - `web/src/features/projects/components/ProjectCard.tsx` (`TAG_DISPLAY_LIMITS.projectCard`)
     - `web/src/features/projects/components/compare/ComparisonTagsRow.tsx` (`TAG_DISPLAY_LIMITS.compareRowMobile`, `TAG_DISPLAY_LIMITS.compareRowDesktop`)
     - `web/src/features/projects/components/detail/ProjectDetailTagList.tsx` (chặn phòng thủ `.slice(0, TAG_DISPLAY_LIMITS.detailHeader)`)
     - `web/src/features/projects/components/ProjectsExplorer.tsx` (`TAG_DISPLAY_LIMITS.explorerQuickChips`)
     - `web/src/features/projects/components/compare/ComparisonSelectorBar.tsx` (`CATALOG_DISPLAY_LIMITS.compareEmptyQuickAdd`)
     - `web/src/features/projects/components/ProjectComparisonMatrix.tsx` (`CATALOG_DISPLAY_LIMITS.compareSuggestedPairs`)
     - `web/src/app/(public)/page.tsx` (`CATALOG_DISPLAY_LIMITS.homeShowcaseFetch`, `homeHeroSlides`, `homeRecentIndex`)
     - `web/src/app/(public)/projects/page.tsx` (`TAG_DISPLAY_LIMITS.queryMaxAreas`, `TAG_DISPLAY_LIMITS.queryMaxTags`, `CATALOG_DISPLAY_LIMITS.projectsMapPageSize`, `projectsListPageSize`)
     - `web/src/app/(public)/projects/compare/page.tsx` (`CATALOG_DISPLAY_LIMITS.selectorDropdownMax` — nâng từ `24` lên `100`)
     - `web/src/app/(public)/contact/page.tsx` (`CATALOG_DISPLAY_LIMITS.selectorDropdownMax` — nâng từ `12` lên `100`)

2. **SSOT 2 — Hệ thống Thang tiền 3 Trục thống nhất (`web/src/features/investment/money-presets.ts` *(NEW)* — domain thuần, không phụ thuộc React):**
   - Tách rạch ròi 3 trục tiền (slider vẫn giữ nguyên `min` `1,5 tỷ` giá / `500 tr` vốn / `0 đ` trả tháng trong `share-params.ts`):
     - **`PRIMARY_BUDGET_BUCKETS`** (7 khoảng lọc Tổng giá trị BĐS chuẩn — tách riêng `Dưới 3 tỷ` và `3 – 5 tỷ`):
       1. `under_3`: `"Dưới 3 tỷ"` (`min: 0, max: 3, inclusiveMin: true, inclusiveMax: false`)
       2. `3_5`: `"3 – 5 tỷ"` (`min: 3, max: 5, inclusiveMin: true, inclusiveMax: false`)
       3. `5_10`: `"5 – 10 tỷ"` (`min: 5, max: 10, inclusiveMin: true, inclusiveMax: false`)
       4. `10_15`: `"10 – 15 tỷ"` (`min: 10, max: 15, inclusiveMin: true, inclusiveMax: false`)
       5. `15_30`: `"15 – 30 tỷ"` (`min: 15, max: 30, inclusiveMin: true, inclusiveMax: true`)
       6. `30_50`: `"30 – 50 tỷ"` (`min: 30, max: 50, inclusiveMin: false, inclusiveMax: true`)
       7. `over_50`: `"Trên 50 tỷ"` (`min: 50, max: Number.POSITIVE_INFINITY, inclusiveMin: false, inclusiveMax: true`)
     - **`PROPERTY_PRICE_PRESETS`** (5 mốc giá mẫu tính xuôi `/analysis` kèm giá thuê ước tính):
       - `3 tỷ` (`3_000_000_000`, `rent: 12_000_000`)
       - `6 tỷ` (`6_000_000_000`, `rent: 24_000_000`)
       - `10 tỷ` (`10_000_000_000`, `rent: 40_000_000`)
       - `18 tỷ` (`18_000_000_000`, `rent: 55_000_000`)
       - `50 tỷ` (`50_000_000_000`, `rent: 115_000_000`)
     - **`EQUITY_PRESETS`** (5 mốc Vốn tự có theo thang `1–2–5`, dùng chung cho `/analysis` Tính ngược và `/projects/compare`):
       - `1 tỷ` (`1_000_000_000`), `2 tỷ` (`2_000_000_000`), `5 tỷ` (`5_000_000_000`), `10 tỷ` (`10_000_000_000`), `20 tỷ` (`20_000_000_000`)
     - **`MONTHLY_PAYMENT_PRESETS`** (5 mốc Trả / tích lũy hàng tháng, dùng chung cho `/analysis` Tính ngược và `/projects/compare`):
       - `15 tr` (`15_000_000`), `30 tr` (`30_000_000`), `50 tr` (`50_000_000`), `80 tr` (`80_000_000`), `120 tr` (`120_000_000`)

3. **Tách `under_3` & `3_5` trong Schema & Filters (bảo toàn 100% URL cũ `under_5`, `under_15`):**
   - `web/src/features/projects/schemas.ts`: thêm `"under_3"`, `"3_5"` vào `PROJECT_BUDGET_BUCKETS` (giữ nguyên `"under_5"` và `"under_15"` làm legacy aliases).
   - `web/src/features/projects/filters.ts`: derive `BUDGET_FILTER_OPTIONS` (`""` `"Mọi ngân sách"` + 7 khoảng từ `PRIMARY_BUDGET_BUCKETS`), bổ sung `under_3` & `3_5` vào `BUDGET_BUCKET_LABELS` và `BUDGET_BOUNDS` (giữ nguyên `under_5` `[0, 5)` và `under_15` `[0, 15)`), cập nhật `resolveBudgetBucketForPrice(priceVnd)` trả `"under_3"` khi `< 3`, `"3_5"` khi `[3, 5)`.
   - `web/src/features/investment/share-params.ts`: cập nhật `DEFAULT_RENT_TIERS` đồng bộ với `PROPERTY_PRICE_PRESETS` (`>= 45B -> 115M`, `>= 15B -> 55M`, `>= 9B -> 40M`, `>= 6B -> 24M`, `>= 4.5B -> 16M`, `< 4.5B -> 12M`).

4. **Đồng bộ 4 thành phần UI dùng chung SSOT tiền:**
   - `web/src/features/leads/components/BudgetAlertCard.tsx`:
     - Derive `BUDGET_ALERT_TIERS` trực tiếp từ `PRIMARY_BUDGET_BUCKETS` (7 khoảng khớp 1-1 `/projects`, bỏ kiểu gộp `"Trên 15 tỷ"` gây lệch link lọc).
     - `resolveBudgetAlertTierForPrice(priceVnd)` gọi trực tiếp `resolveBudgetBucketForPrice(priceVnd)` → tra nhãn từ `PRIMARY_BUDGET_BUCKETS` (không lặp `if/else`).
     - Render dải 7 nút chọn tầm tài chính bằng `<ScrollRail wrapFrom="sm" fadeBgClassName="from-tlc-elevated">` (1 hàng cuộn gọn trên Mobile `393px`, tự wrap gọn trên Desktop `sm+`, nút `h-9 shrink-0 whitespace-nowrap`).
     - **Bắt buộc giữ nguyên** copy tư vấn Zalo trong Lead flow (`test-export-contracts.mjs` Test 6).
   - `web/src/features/investment/components/ForwardCalculatorPanel.tsx`: thay `QUICK_PROPERTY_PRESETS` local bằng `PROPERTY_PRICE_PRESETS` từ `@/features/investment/money-presets`.
   - `web/src/features/investment/components/ReverseBudgetPanel.tsx`:
     - Thay `QUICK_EQUITY_PRESETS` local bằng `EQUITY_PRESETS` từ `@/features/investment/money-presets`.
     - Bổ sung dải chọn nhanh **`MONTHLY_PAYMENT_PRESETS`** (trong `<ScrollRail wrapFrom="sm" fadeBgClassName="from-tlc-elevated">`, nút `h-8 shrink-0 whitespace-nowrap`) ngay phía trên `StepperSlider` của mục `Trả góp / tháng (≤ 40% thu nhập)`.
   - `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx`:
     - Thay `EQUITY_PRESETS` & `MONTHLY_PRESETS` local bằng `EQUITY_PRESETS` & `MONTHLY_PAYMENT_PRESETS` từ `@/features/investment/money-presets` (đã nằm trong `<ScrollRail wrapFrom="md" fadeBgClassName="from-tlc-surface">`; giữ `0` chuỗi `zalo`).

5. **Cập nhật & Append Unit Tests tại `web/scripts/test-domain-services.ts`:**
   - Cập nhật có chủ đích đúng 2 assertion cũ khớp nghiệp vụ tách `under_3` / `3_5`:
     - `L2223`: `BUDGET_FILTER_OPTIONS` gồm `["", "under_3", "3_5", "5_10", "10_15", "15_30", "30_50", "over_50"]`.
     - `L2231`: `resolveBudgetBucketForPrice(4_200_000_000) === "3_5"`.
     - *(Giữ nguyên toàn bộ assertion tương thích ngược `under_5` và `under_15`.)*
   - **Append 1 test suite `SPEC F` ở cuối file** kiểm chứng:
     - `TAG_DISPLAY_LIMITS` & `CATALOG_DISPLAY_LIMITS` nhất quán (`projectCard < compareRowMobile <= compareRowDesktop === maxPerProject`, `selectorDropdownMax <= 100`).
     - `under_3` (`2,5 tỷ` match `under_3` / `under_5` / `under_15`, không match `3_5`), `3_5` (`4,2 tỷ` match `3_5` / `under_5` / `under_15`, không match `under_3`), biên `3,0 tỷ` vào `3_5`, `5,0 tỷ` vào `5_10`.
     - `PROPERTY_PRICE_PRESETS`, `EQUITY_PRESETS`, `MONTHLY_PAYMENT_PRESETS` tăng dần nghiêm ngặt, đều nằm trong `ANALYSIS_PARAM_BOUNDS`, và `BUDGET_ALERT_TIERS` khớp 1-1 với `PRIMARY_BUDGET_BUCKETS`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- Không thay đổi giá trị default mở màn của `/analysis` (`ANALYSIS_PARAM_BOUNDS.*.default`) ngoài đồng bộ `DEFAULT_RENT_TIERS` cho mốc `< 6 tỷ`.
- Không thay đổi `ComparisonTableGroups.tsx`, `ComparisonCashflowRows.tsx`, `SectionHeading.tsx`, `web/package.json`, `web/pnpm-lock.yaml`.
- Không xóa chữ `Zalo` trong `BudgetAlertCard.tsx` (Lead flow) và không thêm chữ `zalo` vào `ComparisonBudgetBar.tsx` / `ProjectComparisonMatrix.tsx`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`eval`/`new Function`; không value-import `@/server/` trong Client Components.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay migration SQL.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Dùng token `--tlc-*`, `<ScrollRail>` cho các dải preset (`BudgetAlertCard`, `ReverseBudgetPanel`, `ComparisonBudgetBar`), bo góc `0px`/`4px` (cấm `rounded-full` trên nút/badge), cấm `text-white` cứng trên `bg-tlc-pine`, `.metric-value` chỉ dùng cho số/nhãn ngắn.
- [x] **SEO & Hợp đồng Export/Lead:** Giữ nguyên URL legacy `under_5` / `under_15`; giữ nguyên Zalo advisory copy trong `BudgetAlertCard.tsx` (`test-export-contracts.mjs` Test 6); giữ `0` chuỗi `zalo` trong `ComparisonBudgetBar.tsx` và `ProjectComparisonMatrix.tsx`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** 1 làn tuần tự (`Orchestrator`: Planner `Neon` + Executor `Helium`). Không chạy nhiều `pnpm build` song song.

### Lane 1 — `@display-limits-and-money-ssot`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/projects/display-limits.ts` *(NEW)*
  - `web/src/features/investment/money-presets.ts` *(NEW)*
  - `web/src/features/projects/schemas.ts`
  - `web/src/features/projects/filters.ts`
  - `web/src/features/investment/share-params.ts`
  - `web/src/features/projects/components/ProjectCard.tsx`
  - `web/src/features/projects/components/compare/ComparisonTagsRow.tsx`
  - `web/src/features/projects/components/detail/ProjectDetailTagList.tsx`
  - `web/src/features/projects/components/ProjectsExplorer.tsx`
  - `web/src/features/projects/components/compare/ComparisonSelectorBar.tsx`
  - `web/src/features/projects/components/ProjectComparisonMatrix.tsx`
  - `web/src/app/(public)/page.tsx`
  - `web/src/app/(public)/projects/page.tsx`
  - `web/src/app/(public)/projects/compare/page.tsx`
  - `web/src/app/(public)/contact/page.tsx`
  - `web/src/features/leads/components/BudgetAlertCard.tsx`
  - `web/src/features/investment/components/ForwardCalculatorPanel.tsx`
  - `web/src/features/investment/components/ReverseBudgetPanel.tsx`
  - `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx`
  - `web/scripts/test-domain-services.ts` *(chỉ sửa đúng `L2223`, `L2231` và append test mới cuối file)*
- **MUST NOT TOUCH:**
  - Toàn bộ file ngoài danh sách `OWNS` (đặc biệt `ComparisonTableGroups.tsx`, `ComparisonCashflowRows.tsx`, `SectionHeading.tsx`, `web/prisma/**`, `web/package.json`, `web/pnpm-lock.yaml`).
- **DONE MEANS:**
  - Hoàn tất đầy đủ 5 mục In-Scope tại Mục 2.1, pass toàn bộ cổng kiểm tra Mục 5, ghi báo cáo đầy đủ (`repo-relative` paths + `1-based` line numbers) vào `specs/2026-12-25-display-limits-and-money-presets-ssot/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n`, không mặc định gọi `rg`.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 5 route targeted (`30/30` tổ hợp → `LAYOUT_INVARIANTS_OK`):**
  - `/projects?budget=under_3`
  - `/projects?budget=3_5`
  - `/analysis`
  - `/analysis?mode=reverse`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake`
- [ ] **`test-export-contracts.mjs` `6/6`:** Xác nhận `BudgetAlertCard.tsx` giữ nguyên copy tư vấn Zalo và `ComparisonBudgetBar.tsx` / `ProjectComparisonMatrix.tsx` giữ `0` chuỗi `zalo`.
- [ ] **`test-admin-contracts.mjs` & `test-layout-contracts.mjs`:** Pass 100%.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

- [ ] **Không xóa hoặc làm yếu assertion:** Chỉ sửa đúng 2 assertion nghiệp vụ `L2223` & `L2231` khớp tách `under_3` / `3_5`; giữ nguyên mọi test `under_5` / `under_15`; append test suite `SPEC F` cuối `web/scripts/test-domain-services.ts`.
- [ ] **Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`.**
- [ ] **Không thêm `rounded-full` trên nút/badge hoặc `text-white` cứng trên `bg-tlc-pine`.**
- [ ] **Không sửa ngoài `OWNS`** (trừ `specs/2026-12-25-display-limits-and-money-presets-ssot/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi path, `wc -l`, line range và log lệnh trong `report.md` trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

```text
/run-spec specs/2026-12-25-display-limits-and-money-presets-ssot/spec.md
Thực thi theo chế độ Orchestrator (Neon planner + Helium executor) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, giữ nguyên tương thích ngược URL cũ under_5 / under_15 và copy tư vấn Zalo trong BudgetAlertCard.tsx (giữ 0 chuỗi zalo trong ComparisonBudgetBar.tsx & ProjectComparisonMatrix.tsx), chạy đủ bộ lệnh kiểm tra + pnpm layout:check (60/60 mặc định + 30/30 targeted gồm /projects?budget=under_3, /projects?budget=3_5, /analysis, /analysis?mode=reverse, compare 2 dự án) trong web/ và ghi đầy đủ bằng chứng vào specs/2026-12-25-display-limits-and-money-presets-ssot/report.md.
```
