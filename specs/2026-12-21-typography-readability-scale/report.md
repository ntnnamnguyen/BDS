# EXECUTION REPORT: T1 — Nâng thang cỡ chữ mặc định 2 tầng (Typography Readability Scale · Không thêm nút A-/A+)

> **SPEC nguồn:** `specs/2026-12-21-typography-readability-scale/spec.md`
> **Ngày hoàn tất:** `2026-12-21 10:46`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: Workers `Gemini Helium (High)` (`@theme-and-nav-docs`, `@projects-finlab-type`)
> - Verifier (`@verifier`): `Gemini Neon (High)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đã đối chiếu trực tiếp với `git status --short`, `git diff -U0` và `wc -l` tại gốc repo `BDS`. Tổng diff cuối: `12 files changed, 61 insertions(+), 40 deletions(-)`.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/app/globals.css` *(488 dòng)* | `@theme-and-nav-docs` | `L16-L19`, `L24` | Chỉ trong `@theme inline`: thêm `--text-xs: 0.8125rem;`, `--text-xs--line-height: 1.45;`, `--text-sm: 0.9375rem;`, `--text-sm--line-height: 1.55;`; cập nhật `--text-fluid-body: clamp(0.9375rem, 0.9rem + 0.15vw, 1rem);`; không đổi `--text-base+`, `html { font-size }`, `zoom`, hay token màu | `Có` |
| `web/src/components/layout/LuxuryNavigation.tsx` *(187 dòng)* | `@theme-and-nav-docs` | `L56`, `L125`, `L128-L131` | Menu Desktop `text-[14px] xl:text-sm`; sau vòng reject `#56→#57`: thêm `px-0.5 xl:px-1`, `gap-3 xl:gap-7` và truyền `className="px-0.5 py-2 text-[14px] xl:px-1 xl:text-sm"` trên `<NavigationMenuLink asChild>` để triệt tiêu `p-2`/`text-sm` mặc định làm tràn Header tại `1024px` | `Có` |
| `web/src/components/layout/header.tsx` *(50 dòng)* | `@theme-and-nav-docs` | `L9`, `L18`, `L24`, `L36` | Nút `Trao đổi 1-1` `lg:text-[14px]` (giữ `text-xs` Mobile); sau vòng reject `#56→#57`: cân khoảng đệm ở `lg:` (`lg:gap-2 lg:px-5 xl:gap-4 xl:px-8`, logo `lg:h-7 xl:h-9`, CTA `lg:px-3 xl:px-4`) giúp Header gọn sạch tại `1024px` | `Có` |
| `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx` *(235 dòng)* | `@theme-and-nav-docs` | `L208` | Giá Live Index `text-xs ... sm:text-[13px]` → `text-sm` (giữ nguyên `text-tlc-ink` từ SPEC C1) | `Có` |
| `web/src/features/home/components/HomeBentoTools.tsx` *(215 dòng)* | `@theme-and-nav-docs` | `L104`, `L107`, `L117`, `L126`, `L159`, `L162`, `L165`, `L168`, `L171`, `L174` | Nâng toàn bộ 10 vị trí `text-[10.5px]`/`text-[11px]` lên `text-[12px]` (gỡ `sm:text-[11px]` cũ ở `L159`, `L165`, `L171`); 0 `text-[10/10.5/11px]` còn sót | `Có` |
| `DESIGN_SYSTEM.md` *(139 dòng)* | `@theme-and-nav-docs` | `L62-L75` | Bổ sung tiểu mục `3.1. Thang cỡ chữ & Sàn tối thiểu` vào Mục 3 chốt rõ `--text-xs` (`13px`), `--text-sm` (`15px`), `--text-fluid-body` (`15–16px`), sàn `12px`, và Giá bán/KPI (`16–18px`) | `Có` |
| `web/src/features/projects/components/detail/ProjectHeaderSection.tsx` *(422 dòng)* | `@projects-finlab-type` | `L302`, `L306` | 3 giá trị KPI `text-sm ... sm:text-[15px]` → `text-base ... sm:text-lg` (giữ `text-tlc-ink`); `subValue` `text-[11px]` → `text-[12px]` | `Có` |
| `web/src/features/projects/components/ProjectCard.tsx` *(400 dòng)* | `@projects-finlab-type` | `L281`, `L289`, `L295` | Giá `{price}` `text-[15px] ... sm:text-base` → `text-base ... sm:text-[17px]` (giữ `text-tlc-ink`); tag đặc tính & `+N` `text-[11px]` → `text-[12px]` | `Có` |
| `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx` *(168 dòng)* | `@projects-finlab-type` | `L127` | `Giá tham khảo` thêm `sm:text-lg` (giữ `metric-value font-sans text-base font-semibold text-tlc-ink`) | `Có` |
| `web/src/features/projects/blocks/PricingBlock.tsx` *(162 dòng)* | `@projects-finlab-type` | `L109`, `L123` | Badge trạng thái `text-[11px]` → `text-[12px]`; cột `Khoảng tổng giá` thêm `text-base` (giữ `text-tlc-ink`) | `Có` |
| `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` *(836 dòng)* | `@projects-finlab-type` | `L304`, `L346`, `L651`, `L740`, `L750` | Nâng 5 vị trí `text-[11px]` → `text-[12px]` (giữ nguyên `<SpecGrid>`) | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` *(599 dòng)* | `@projects-finlab-type` | `L323`, `L382`, `L451`, `L482`, `L496`, `L505`, `L527`, `L533` | `L323` `text-[11px]` → `text-xs`; `L382` `text-[11px]` → `text-[12px]`; 6 vị trí `text-[10px]` → `text-[12px]` (giữ nguyên `<DataTableShell>` và `<ScenarioShareBar heading=... />`) | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(toàn bộ 12 file trong `git status --short` đều thuộc `OWNS` của Lane 1 / Lane 2; 0 file test trong `web/scripts/` bị sửa; thư mục `specs/2026-12-21-typography-readability-scale/` chứa `spec.md` và `report.md` này).*
- **Đối chiếu báo cáo worker (`#51`, `#52`, `#57`):** Khớp 100% từng đường dẫn và số dòng `1-based` với `git diff -U0` / `wc -l`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Lượt chạy cuối sau fix `#57` bởi `@verifier` tại `cwd: web/`; toàn chuỗi `EXIT=0`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `prisma generate` (122ms), `cf workers types` (`.cloudflare/types/index.d.ts`), `tsc --noEmit` (0 errors) |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` (0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `Exit code 0` — **88/88 tests passed, 0 failed, 0 skipped, 0 todo** (`test-admin-contracts.mjs`: 22/22; `test-domain-services.ts`: 44/44; `test-sales-policy-engine.ts`: 9/9; `test-quotes.ts`: 8/8; `test-layout-contracts.mjs`: 5/5) |
| `pnpm build` | `PASS` | `Exit code 0` — `vinext` / Vite 8 build complete (5 bundle stages: `2.78s`, `3.20s`, `3.07s`, `4.35s`, `2.60s`), full route tree generated |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `Exit code 0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/,/projects,/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=financial-lab,/analysis --viewports=360,393,1024` | `PASS` | `Exit code 0` — `Summary: 42/42 combos passed (7 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` theo phạm vi SPEC |

**Truy vết lượt trung gian:**
- Lượt 1 (trước fix `#57`): `typecheck`/`lint`/`test` (88/88)/`build`/`seo:release-check` exit 0; `layout:check` chuẩn `60/60` PASS; lượt `360,393,1024` **FAIL `28/42`** (14 lỗi `[no-horizontal-overflow]` ở `1024px`, `scrollWidth=1107..1121` do `<NavigationMenuLink>` mặc định `p-2` + `gap-5` khiến `<nav>` rộng `744px` trong khung `960px` của `header.tsx`).
- Lượt 2 (sau fix `#57`): toàn bộ gate đạt `60/60` và `42/42` (`102/102` combos PASS, exit 0).

---

## 3. Kiểm tra UI & Bất biến bố cục Playwright (`pnpm layout:check`)

- **Lượt 1 — Bộ 10 route chuẩn (`pnpm layout:check`):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact` (`60/60` combos PASS).
- **Lượt 2 — 7 route mật độ cao ở `360px` / `393px` / `1024px`:** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `?tab=pricing`, `?tab=floor-plan`, `?tab=financial-lab`, `/analysis` (`42/42` combos PASS).
- **Vi phạm bố cục / tràn ngang / lỗi console ở tất cả 102 combo Playwright:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, thanh Header `1024px`, `<h1>`, `.metric-value`, bảng `DataTableShell`) |
| :--- | :---: | :---: | :--- |
| `360px` | `PASS` | `PASS` | 7/7 route mật độ cao PASS sau khi nâng `--text-xs` (`13px`), `--text-sm` (`15px`) & sàn `12px` |
| `393px` | `PASS` | `PASS` | 10/10 route chuẩn + 7/7 route riêng PASS |
| `480px` | `PASS` | `PASS` | 10/10 route chuẩn PASS |
| `1024px` | `PASS` | `PASS` | 7/7 route riêng PASS sau fix Header `#56→#57` (hết hoàn toàn tràn ngang `+83..+97px` ở `lg:1024px`, giữ nguyên menu `14px` & CTA `14px`) |
| `1440px` | `PASS` | `PASS` | 10/10 route chuẩn PASS |

---

## 4. Kết quả kiểm định chống gian lận test & Hợp đồng tĩnh (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (0 file trong `web/scripts/` bị sửa).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (0 kết quả trên toàn bộ dòng `+` của `git diff -U0`).
- [x] Không mock giả kết quả nghiệp vụ cốt lõi.
- [x] Không thêm `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` mới (0 kết quả trên toàn bộ dòng `+` của `git diff -U0 -- web/`).
- [x] Đã đối chiếu trực tiếp file path + số dòng ở Mục 1 với `git diff -U0` và `wc -l`.
- [x] **Xác minh hợp đồng tĩnh Mục 2, 4, 5:**
  - `web/src/app/globals.css`: có đủ `--text-xs: 0.8125rem;`, `--text-xs--line-height: 1.45;`, `--text-sm: 0.9375rem;`, `--text-sm--line-height: 1.55;`, `--text-fluid-body: clamp(0.9375rem, 0.9rem + 0.15vw, 1rem);` trong `@theme inline`; không đổi `html { font-size }`, không `zoom`, không sửa token màu hay `--text-base+`.
  - `git grep -n -E 'text-\[(10|10\.5|11)px\]'` trên đủ 6 file nâng sàn (`HomeBentoTools.tsx`, `ProjectHeaderSection.tsx`, `ProjectCard.tsx`, `PricingBlock.tsx`, `FloorPlanViews.tsx`, `FinancialLabResultsPanel.tsx`): **`0` kết quả**.
  - Giữ nguyên 100% `Color Role Contract` của SPEC C1 (giá bán/KPI vẫn `text-tlc-ink`), giữ `<SpecGrid>`, `<DataTableShell>`, `<ScenarioShareBar heading=... />`.
  - `DESIGN_SYSTEM.md`: đã bổ sung tiểu mục `3.1. Thang cỡ chữ & Sàn tối thiểu` (`L62-L75`) trong Mục 3.
  - 0 `text-white`/`bg-white`/`rounded-full` mới trên nút/nhãn chữ.

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- **#56 → #57:** `@verifier` reject `@theme-and-nav-docs` do 14 lỗi `[no-horizontal-overflow]` tại `1024px` (`scrollWidth=1107..1121`) xuất phát từ `<header>` (`LuxuryNavigation.tsx:56,125` + `header.tsx:9,18,24,36`). Worker đã tối ưu padding/gap tại breakpoint `lg:` (và override `className` trên `<NavigationMenuLink asChild>`) mà vẫn giữ nguyên cỡ chữ `14px` theo SPEC; tái kiểm chứng đạt `60/60` + `42/42`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. **Cỡ nhãn badge trên `FeaturedUnitsSection.tsx` (`L98`, `L105`):** Như worker `#52` đã ghi chú, 2 badge `featuredLabel` và `unitCode` vẫn giữ `text-[11px]` do không nằm trong danh sách dòng chỉ định của SPEC T1 (chỉ chỉ định `L127`). Nếu muốn áp sàn `12px` tuyệt đối cho cả thẻ Căn hộ nổi bật, có thể nâng 2 dòng này ở một lượt polish nhỏ.
  2. **Kiểm tra thị giác thanh Header tại `1024px–1279px`:** Việc đặt `px-0.5` và `gap-3` ở `lg:` (vẫn bung rộng lại `xl:px-1 xl:gap-7` từ `1280px+`) đã xóa triệt để tràn ngang ở `1024px` mà vẫn giữ `text-[14px]`; nên xem trực quan thêm trên màn hình `1024px` thật để đánh giá khoảng thở giữa 5 mục menu và logo `lg:h-7`.
  3. **Tác động dây chuyền của `--text-xs` (`13px`) / `--text-sm` (`15px`) trên các trang không nằm trong bộ 10 route Playwright (như `/admin/*` và `/q/[code]`):** Cổng public đã xanh `102/102` combos (`360px`–`1440px` × Light/Dark), nhưng nên lướt kiểm tra nhanh `/admin/projects/[id]/edit` và `/q/[code]` khi có dịp để bảo đảm các bảng/form quản trị và báo giá vẫn thoáng mắt.
