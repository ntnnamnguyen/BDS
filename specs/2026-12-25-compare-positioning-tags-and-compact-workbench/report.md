# EXECUTION REPORT: Hàng Định vị & Đặc trưng (`project.tags`) & Nén gọn Khung điều khiển trên `/projects/compare`

> **SPEC nguồn:** `specs/2026-12-25-compare-positioning-tags-and-compact-workbench/spec.md`
> **Ngày hoàn tất:** `2026-12-25 16:36`
> **Chế độ đã chạy:** `Orchestrator` (Planner **Neon** + Executor **Helium**)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon + Helium)`
> - Verifier (`@verifier`): `N/A — chờ Gemini Web (Neon) audit diff cuối`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng `1-based` lấy trực tiếp từ `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/compare-benchmark.ts` | `@compare-tags-and-compact-orchestrator` | `L48` | Bổ sung `tags?: string[]` vào `ProjectComparisonItem` (optional để tương thích ngược fixture cũ) | `Có` |
| `web/src/features/projects/compare-tags.ts` *(NEW)* | `@compare-tags-and-compact-orchestrator` | `L1-L83` (`83` dòng) | Module domain thuần: `ProjectComparisonTagPartition`, `ComparisonTagsDiffResult`, `computeComparisonTagsDiff(...)` tách nhãn khác biệt (chỉ tính `shared` khi MỌI dự án đều có) | `Có` |
| `web/src/features/projects/compare.ts` | `@compare-tags-and-compact-orchestrator` | `L28`, `L68-L72`, `L422` | Import `normalizeProjectTags`, re-export `computeComparisonTagsDiff` & types, gán `tags: normalizeProjectTags(project.tags)` trong `extractProjectComparisonMetrics` | `Có` |
| `web/src/features/projects/components/compare/ComparisonTagsRow.tsx` *(NEW)* | `@compare-tags-and-compact-orchestrator` | `L1-L117` (`117` dòng) | Hàng `Định vị & Đặc trưng` đầu `<tbody>`: nhãn khác biệt dùng trục Bronze, nhãn chung trung tính, kết nối `onlyDifferences`, giới hạn 4 nhãn + `+N` trên Mobile `< md`, không `rounded-full`/icon/`<Link>`/`zalo` | `Có` |
| `web/src/features/projects/components/compare/ComparisonTableGroups.tsx` | `@compare-tags-and-compact-orchestrator` | `L29`, `L181-L186` | Gắn `<ComparisonTagsRow />` ngay đầu `<tbody>` trên nhóm `compare-pricing`; giữ nguyên `overflow-x-clip`, `sticky top-[68px]`, không dùng `DataTableShell` | `Có` |
| `web/src/features/projects/components/compare/ComparisonSelectorBar.tsx` | `@compare-tags-and-compact-orchestrator` | `L11`, `L18`, `L31`, `L41-L46`, `L55-L58`, `L87-L92`, `L103-L106`, `L114-L117` | Thêm `embedded?: boolean`, nén chip dự án, đồng bộ `select` `h-8 min-h-8` với nút `+ Thêm` `h-8`; giữ nguyên nhánh `!embedded` | `Có` |
| `web/src/features/projects/components/compare/ComparisonUnitFilterBar.tsx` | `@compare-tags-and-compact-orchestrator` | `L14`, `L22`, `L30-L35` | Thêm `embedded?: boolean`, giữ nguyên `<ScrollRail wrapFrom="md" fadeBgClassName="from-tlc-surface">` | `Có` |
| `web/src/features/projects/components/compare/ComparisonPaymentModeBar.tsx` | `@compare-tags-and-compact-orchestrator` | `L13`, `L19`, `L25-L30` | Thêm `embedded?: boolean`, giữ nguyên `<ScrollRail wrapFrom="md" fadeBgClassName="from-tlc-surface">` | `Có` |
| `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx` | `@compare-tags-and-compact-orchestrator` | `L18`, `L71`, `L139-L143` | Thêm `embedded?: boolean`, giữ nguyên toàn bộ logic draft, presets, thanh 1 dòng Mobile và `0` chuỗi `zalo` | `Có` |
| `web/src/features/projects/components/compare/ComparisonHighlightsStrip.tsx` | `@compare-tags-and-compact-orchestrator` | `L15-L55`, `L60`, `L85`, `L95` | Khi `highlights.length === 1`: thanh ngang 1 dòng (`px-3.5 py-2`, `overflow-hidden`, `min-w-0 flex-1 truncate`); khi `>= 2`: `gap-2.5` và `px-3.5 py-2.5` | `Có` |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | `@compare-tags-and-compact-orchestrator` | `L169-L174`, `L193-L195`, `L215`, `L221-L225`, `L233`, `L239`, `L246-L447` | Nén header (`py-6 sm:py-8`, `mb-3`, `pb-4`, ẩn `description` khi `items.length >= 2`, nút `Danh mục` `h-9` khớp `ShareButton size="sm"`), gộp Unified Control Deck (`divide-y divide-tlc-border`), gỡ đóng hộp Utility Strip + đổi `fadeBgClassName="from-tlc-canvas"` cho dải cặp Mobile | `Có` |
| `web/scripts/test-domain-services.ts` | `@compare-tags-and-compact-orchestrator` | `L71`, `L5495-L5603` | Import `computeComparisonTagsDiff` và append 1 test suite mới cuối file kiểm chứng đầy đủ 5 ca biên SPEC D | `Có` |

- **Diff stat tổng hợp:** `10 files changed, 372 insertions(+), 138 deletions(-)` + 2 file mới (`83 + 117 = 200` dòng).
- **File ngoài `OWNS` bị chạm:** `Không có` (ngoài file báo cáo `specs/2026-12-25-compare-positioning-tags-and-compact-workbench/report.md`).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — dùng `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome` do host chưa cài `/opt/microsoft/msedge/msedge`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0`, Prisma Client generated (`108ms`), `cf workers types`, `tsc --noEmit` 0 lỗi |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` 0 lỗi, 0 warning |
| `pnpm test` | `PASS` | Exit code `0`, **136/136 tests passed, 0 failed, 0 skipped** (`22 + 53 + 16 + 9 + 5 + 6 + 8 + 5 + 7 + 5`), bao gồm `test-admin-contracts.mjs` (`22/22`), `test-domain-services.ts` (`53/53`), `test-layout-contracts.mjs` (`5/5`), `test-export-contracts.mjs` (`6/6`) |
| `pnpm build` | `PASS` | Exit code `0`, `✓ built in 2.27s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0`, `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | Exit code `0`, `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `node scripts/verify-layout-invariants.mjs --routes="<7 routes>"` | `PASS` | Exit code `0`, `Summary: 42/42 combos passed (7 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `grep -rni "zalo" <4 compare UI files>` | `PASS` | Exit code `0`, `0` kết quả (`ZALO_CLEAN`) |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi Prisma schema hay migration |

### Danh sách 7 route targeted đã pass (`42/42`)
1. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake`
2. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake%2Cbiet-thu-ciputra-khu-k-t`
3. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
4. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment&budgetEq=5000000000&budgetPay=80000000`
5. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=2000000000&budgetPay=50000000`
6. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=800000000&budgetPay=15000000`
7. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&budgetEq=3000000000&budgetPay=60000000`

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Trang đã kiểm tra:** 10 route mặc định (`60/60`) + 7 route `/projects/compare` targeted (`42/42`). Reused local dev server `http://localhost:3001`.
- **Console errors / hydration errors:** `0` (`LAYOUT_INVARIANTS_OK` ở toàn bộ 102 tổ hợp).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`, `height-drift`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | Hàng tag giới hạn 4 nhãn + `+N`, thanh highlight đơn 1 dòng có `overflow-hidden` + `truncate`, không tràn ngang |
| `480px` | `PASS` | `PASS` | Unified Control Deck & Utility Strip tách rõ hàng tương tác với dòng đơn giá TB |
| `1440px` | `PASS` | `PASS` | Nút `Danh mục` (`h-9`) khớp chiều cao `ShareButton size="sm"`, `select` `h-8` khớp nút `+ Thêm` `h-8` |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (chỉ append `1` test mới tại `web/scripts/test-domain-services.ts:L5495-L5603`).
- [x] Không thêm `.skip` / `.todo` / tắt check (`DIFF_CLEAN`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`DIFF_CLEAN` & `NEW_FILES_CLEAN`).
- [x] Không thêm `rounded-full` trên nút/badge/tag chữ, không thêm `text-white` cứng trên `bg-tlc-pine`, không dùng `.metric-value` trên câu văn bản dài (`DIFF_CLEAN` & `NEW_FILES_CLEAN`).
- [x] Giữ nguyên `overflow-x-clip`, `sticky top-[68px]` và không dùng `DataTableShell` trong `ComparisonTableGroups.tsx` (`test-admin-contracts.mjs` `22/22` & `test-layout-contracts.mjs` `5/5`).
- [x] `0` chuỗi `zalo` (case-insensitive) trong `ProjectComparisonMatrix.tsx`, `ComparisonBudgetBar.tsx`, `ComparisonHighlightsStrip.tsx`, `ComparisonTagsRow.tsx`.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l` và `git diff -U0`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (chi tiết duy nhất chủ đích khớp nền mới: `fadeBgClassName` của `<ScrollRail>` chuyển cặp Mobile trên thanh Utility Strip trong `ProjectComparisonMatrix.tsx` đổi từ `from-tlc-surface` sang `from-tlc-canvas` để khớp nền `bg-tlc-canvas` sau khi gỡ đóng hộp).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - Kiểm tra bố cục `ComparisonTagsRow.tsx` khi dự án có 5–6 tag trên Mobile `393px` (4 nhãn + chip `+N`) và ở trạng thái bật `Chỉ hiện tiêu chí có điểm khác biệt` khi 1 cột chỉ có tag chung (`Cùng đặc trưng chung`).
  - Kiểm tra chiều cao thực tế phần đầu trang + Unified Control Deck trên laptop `1440×900` xem bảng giá đã lên rõ phía trên fold như kỳ vọng hay muốn nén thêm padding dòng trong `ComparisonTablePrimitives.tsx` ở đợt sau.
