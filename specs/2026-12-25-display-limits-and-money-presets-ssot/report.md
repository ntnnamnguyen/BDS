# EXECUTION REPORT: Chuẩn hóa Giới hạn Hiển thị (`display-limits.ts`) & Hệ thống Thang tiền 3 Trục (`money-presets.ts`)

> **SPEC nguồn:** `specs/2026-12-25-display-limits-and-money-presets-ssot/spec.md`
> **Ngày hoàn tất:** `2026-12-25 17:22`
> **Chế độ đã chạy:** `Orchestrator` (Planner **Neon** + Executor **Helium**)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon + Helium)`
> - Verifier (`@verifier`): `N/A — chờ Gemini Web (Neon) audit diff cuối`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, số dòng `1-based` trích trực tiếp từ `wc -l`, `grep -n` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/display-limits.ts` *(NEW)* | `@display-limits-and-money-ssot` | `L1-L30` (`30` dòng) | SSOT thuần cho `TAG_DISPLAY_LIMITS` (`6/2/4/6/6/8/16/12`) và `CATALOG_DISPLAY_LIMITS` (`24/4/3/12/50/3/3/5/100`) | `Có` |
| `web/src/features/investment/money-presets.ts` *(NEW)* | `@display-limits-and-money-ssot` | `L1-L126` (`126` dòng) | SSOT thuần cho `PRIMARY_BUDGET_BUCKETS` (7 bậc, tách `under_3`/`3_5`), `resolvePrimaryBudgetBucketForPrice`, `PROPERTY_PRICE_PRESETS` (`3/6/10/18/50 tỷ`), `EQUITY_PRESETS` (`1/2/5/10/20 tỷ`), `MONTHLY_PAYMENT_PRESETS` (`15/30/50/80/120 tr`) | `Có` |
| `web/src/features/projects/schemas.ts` | `@display-limits-and-money-ssot` | `L563-L564` | Thêm `"under_3"`, `"3_5"` vào `PROJECT_BUDGET_BUCKETS` (giữ nguyên legacy `"under_5"`, `"under_15"`) | `Có` |
| `web/src/features/projects/filters.ts` | `@display-limits-and-money-ssot` | `L1-L4`, `L26-L29`, `L33-L34`, `L73-L74`, `L92` | Derive `BUDGET_FILTER_OPTIONS` từ `PRIMARY_BUDGET_BUCKETS`; bổ sung label/bounds `under_3` & `3_5` (giữ `under_5`, `under_15`); delegate `resolveBudgetBucketForPrice` sang SSOT | `Có` |
| `web/src/features/investment/share-params.ts` | `@display-limits-and-money-ssot` | `L40-L41`, `L46` | Đồng bộ `DEFAULT_RENT_TIERS` (`6B -> 24M`, `4.5B -> 16M`, mặc định `< 4.5B -> 12M`) | `Có` |
| `web/src/features/projects/components/ProjectCard.tsx` | `@display-limits-and-money-ssot` | `L13`, xóa `MAX_CARD_VISIBLE_TAGS`, `L156` | Thay hằng số local bằng `TAG_DISPLAY_LIMITS.projectCard` | `Có` |
| `web/src/features/projects/components/compare/ComparisonTagsRow.tsx` | `@display-limits-and-money-ssot` | `L6`, xóa `MOBILE_VISIBLE_TAG_LIMIT`, `L41-L45`, `L56-L65`, `L82-L105` | Chặn phòng thủ `.slice(0, TAG_DISPLAY_LIMITS.compareRowDesktop)` và dùng `TAG_DISPLAY_LIMITS.compareRowMobile` | `Có` |
| `web/src/features/projects/components/detail/ProjectDetailTagList.tsx` | `@display-limits-and-money-ssot` | `L13`, `L25-L26`, `L36` | Chặn phòng thủ `.slice(0, TAG_DISPLAY_LIMITS.detailHeader)` | `Có` |
| `web/src/features/projects/components/ProjectsExplorer.tsx` | `@display-limits-and-money-ssot` | `L33`, `L224-L227` | Thay `Math.max(8, activeTags.length)` bằng `TAG_DISPLAY_LIMITS.explorerQuickChips` | `Có` |
| `web/src/features/projects/components/compare/ComparisonSelectorBar.tsx` | `@display-limits-and-money-ssot` | `L11`, `L177-L179` | Dùng `CATALOG_DISPLAY_LIMITS.compareEmptyQuickAdd` | `Có` |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | `@display-limits-and-money-ssot` | `L41`, `L128-L131` | Dùng `CATALOG_DISPLAY_LIMITS.compareSuggestedPairs` | `Có` |
| `web/src/app/(public)/page.tsx` | `@display-limits-and-money-ssot` | `L9`, `L69`, `L93-L96`, `L104-L107` | Dùng `homeHeroSlides`, `homeShowcaseFetch`, `homeRecentIndex` | `Có` |
| `web/src/app/(public)/projects/page.tsx` | `@display-limits-and-money-ssot` | `L6-L9`, `L93`, `L100`, `L194-L197` | Dùng `queryMaxAreas`, `queryMaxTags`, `projectsMapPageSize`, `projectsListPageSize` | `Có` |
| `web/src/app/(public)/projects/compare/page.tsx` | `@display-limits-and-money-ssot` | `L22`, `L155` | Nâng `limit: 24` → `CATALOG_DISPLAY_LIMITS.selectorDropdownMax` (`100`) | `Có` |
| `web/src/app/(public)/contact/page.tsx` | `@display-limits-and-money-ssot` | `L3`, `L36-L39` | Nâng `limit: 12` → `CATALOG_DISPLAY_LIMITS.selectorDropdownMax` (`100`) | `Có` |
| `web/src/features/leads/components/BudgetAlertCard.tsx` | `@display-limits-and-money-ssot` | `L8-L14`, `L24-L45`, `L195-L220` | Derive `BUDGET_ALERT_TIERS` (7 bậc khớp `/projects`) từ `PRIMARY_BUDGET_BUCKETS`, render bằng `<ScrollRail wrapFrom="sm" fadeBgClassName="from-tlc-elevated dark:from-tlc-surface">`, giữ nguyên copy Zalo (`10` vị trí) | `Có` |
| `web/src/features/investment/components/ForwardCalculatorPanel.tsx` | `@display-limits-and-money-ssot` | `L25`, `L103`, `L107` | Thay `QUICK_PROPERTY_PRESETS` local bằng `PROPERTY_PRICE_PRESETS` | `Có` |
| `web/src/features/investment/components/ReverseBudgetPanel.tsx` | `@display-limits-and-money-ssot` | `L21-L24`, `L108-L116`, `L153-L180` | Thay `QUICK_EQUITY_PRESETS` bằng `EQUITY_PRESETS` và bổ sung `<ScrollRail>` chọn nhanh `MONTHLY_PAYMENT_PRESETS` (`15–120 tr`) | `Có` |
| `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx` | `@display-limits-and-money-ssot` | `L7-L10`, xóa preset local, `L252` | Thay preset local bằng `EQUITY_PRESETS` & `MONTHLY_PAYMENT_PRESETS` (giữ `0` chuỗi `zalo`) | `Có` |
| `web/scripts/test-domain-services.ts` | `@display-limits-and-money-ssot` | `L17`, `L32-L42`, `L2235`, `L2243`, `L5670-L5805` | Import SSOT, cập nhật đúng 2 assertion nghiệp vụ (`under_3`/`3_5`), append test suite `SPEC F` (`5805` dòng) | `Có` |

- **Diff stat tổng hợp:** `18 files changed, 302 insertions(+), 109 deletions(-)` + 2 file mới (`30 + 126 = 156` dòng).
- **File ngoài `OWNS` bị chạm:** `Không có`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — dùng `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0`, Prisma Client generated (`120ms`), `cf workers types`, `tsc --noEmit` 0 lỗi |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` 0 lỗi, 0 warning |
| `pnpm test` | `PASS` | Exit code `0`, **138/138 tests passed, 0 failed, 0 skipped** (`22 + 55 + 16 + 9 + 5 + 6 + 8 + 5 + 7 + 5`), gồm `test-admin-contracts.mjs` (`22/22`), `test-domain-services.ts` (`55/55`), `test-layout-contracts.mjs` (`5/5`), `test-export-contracts.mjs` (`6/6`) |
| `pnpm build` | `PASS` | Exit code `0`, `✓ built in 2.56s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0`, `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | Exit code `0`, `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `node scripts/verify-layout-invariants.mjs --routes="<5 routes>"` | `PASS` | Exit code `0`, `Summary: 30/30 combos passed (5 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `grep -rni "zalo"` (`ComparisonBudgetBar.tsx`, `ProjectComparisonMatrix.tsx`) | `PASS` | Exit code `0`, `0` kết quả (`ZALO_CLEAN`) |
| `grep -ci "zalo"` (`BudgetAlertCard.tsx`) | `PASS` | Exit code `0`, `10` vị trí được bảo toàn nguyên vẹn (`test-export-contracts.mjs` Test 6 PASS) |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi Prisma schema hay migration SQL |

### Danh sách 5 route targeted đã pass (`30/30`)
1. `/projects?budget=under_3`
2. `/projects?budget=3_5`
3. `/analysis`
4. `/analysis?mode=reverse`
5. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake`

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Trang đã kiểm tra:** 10 route mặc định (`60/60`) + 5 route targeted (`30/30`). Reused local dev server `http://localhost:3001`.
- **Console errors / hydration errors:** `0` (`LAYOUT_INVARIANTS_OK` ở toàn bộ 90 tổ hợp).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | Dải 7 bậc `BudgetAlertCard`, 5 mốc vốn & 5 mốc trả/tháng trên `ReverseBudgetPanel` & `ComparisonBudgetBar` cuộn ngang gọn qua `<ScrollRail>`, không tràn |
| `480px` | `PASS` | `PASS` | `/projects?budget=under_3` và `/projects?budget=3_5` hoạt động mượt với trạng thái rỗng/khớp |
| `1440px` | `PASS` | `PASS` | Các dải preset 5 nút căn đều gọn trên 1 hàng; `BudgetAlertCard` 7 bậc tự wrap gọn ở `sm+` |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hoặc làm yếu assertion cũ (chỉ sửa đúng 2 assertion nghiệp vụ `under_3`/`3_5` tại `web/scripts/test-domain-services.ts:L2235,L2243`; giữ nguyên mọi test legacy `under_5` / `under_15`; append test suite `SPEC F` tại `L5670-L5805`).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`DIFF_CLEAN` & `NEW_FILES_CLEAN`).
- [x] Không thêm `rounded-full` trên nút/badge hoặc `text-white` cứng trên `bg-tlc-pine` (`DIFF_CLEAN` & `NEW_FILES_CLEAN`).
- [x] Giữ nguyên copy tư vấn Zalo trong `BudgetAlertCard.tsx` (`test-export-contracts.mjs` `6/6`) và `0` chuỗi `zalo` trong `ComparisonBudgetBar.tsx` & `ProjectComparisonMatrix.tsx` (`ZALO_CLEAN`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l`, `grep -n` và `git diff -U0`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Điểm cần lưu ý sau khi triển khai:**
  - Nếu tổng số dự án `PUBLISHED` trên D1 sau này vượt quá `100` (trần của `projectListQuerySchema.limit`), nên chuyển dropdown `/projects/compare` và `/contact` sang API tìm kiếm server-side thay vì tải 1 lần `limit: 100`.
  - Hiện chưa có dự án mock nào có giá `< 3 tỷ`, nên `/projects?budget=under_3` hiển thị trạng thái rỗng sạch (đúng thiết kế). Có thể bổ sung 1 căn mẫu 2,5–2,9 tỷ vào mock/D1 nếu muốn trình diễn ngay khi demo.
