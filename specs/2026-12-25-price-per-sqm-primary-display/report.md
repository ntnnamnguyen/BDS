# EXECUTION REPORT: Tách nổi bật Đơn giá `/m²` cho Chung cư trên `ProjectCard`, `ProjectHeaderSection` & Live Index Trang chủ

> **SPEC nguồn:** `specs/2026-12-25-price-per-sqm-primary-display/spec.md`
> **Ngày hoàn tất:** `2026-12-25 17:41`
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
| `web/src/features/projects/price-display.ts` *(NEW)* | `@price-per-sqm-display` | `L1-L85` (`85` dòng) | Helper thuần `resolveProjectPriceDisplay` & `formatSecondaryPriceLabel`: chung cư ưu tiên `/m²` (chuẩn hóa `triệu/m²` → `tr/m²`, `từ ` → `Từ `, hỗ trợ cả dạng đảo & đứng độc lập); thấp tầng giữ tổng giá làm chính | `Có` |
| `web/src/features/projects/components/ProjectCard.tsx` | `@price-per-sqm-display` | `L15-L18`, `L89-L94`, `L294-L303` | Tách 2 dòng trong Track 4 (giữ nguyên `md:row-span-6 md:grid-rows-subgrid` và `priceRange: price` cho `toCompareProjectRef`) | `Có` |
| `web/src/features/projects/components/detail/ProjectHeaderSection.tsx` | `@price-per-sqm-display` | `L17-L20`, `L98-L103`, `L110-L111`, `L140-L145` | Chung cư đổi KPI đầu sang `Đơn giá / m²` + dòng phụ `Tổng giá: ...`; thấp tầng giữ `Giá thực tế` + ghi chú gốc | `Có` |
| `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx` | `@price-per-sqm-display` | `L8-L11`, `L181-L186`, `L218-L227` | Cột giá Live Index trang chủ xếp 2 dòng gọn `primary` / `secondary`, căn `md:text-right` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/EditorialAndLifestyleSection.tsx` | `@price-per-sqm-display` | `L155`, `L206-L209` | Thêm `placeholder` mẫu chuẩn trên `#project-price-range` và 1 dòng hướng dẫn nhập `minPriceBillion`/`maxPriceBillion` theo rổ căn phổ thông (loại trừ ngoại lệ Penthouse / Sky Villa) | `Có` |
| `web/scripts/test-domain-services.ts` | `@price-per-sqm-display` | `L43-L46`, `L5811-L5900` | Import helper & append test suite `SPEC G` kiểm chứng đầy đủ 7 ca biên (`5900` dòng) | `Có` |

- **Lưu ý trạng thái Git:** Working tree hiện giữ đồng thời các thay đổi chưa commit của **SPEC F** (đã đánh dấu `DONE`) và **SPEC G** (đã PASS); phần SPEC G chỉ chạm đúng 6 file `OWNS` trên.
- **File ngoài `OWNS` bị chạm bởi SPEC G:** `Không có`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — dùng `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0`, Prisma Client generated (`118ms`), `cf workers types`, `tsc --noEmit` 0 lỗi |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` 0 lỗi, 0 warning |
| `pnpm test` | `PASS` | Exit code `0`, **139/139 tests passed, 0 failed, 0 skipped** (`22 + 56 + 16 + 9 + 5 + 6 + 8 + 5 + 7 + 5`), gồm `test-admin-contracts.mjs` (`22/22`), `test-domain-services.ts` (`56/56`), `test-layout-contracts.mjs` (`5/5`), `test-export-contracts.mjs` (`6/6`) |
| `pnpm build` | `PASS` | Exit code `0`, `✓ built in 2.36s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0`, `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | Exit code `0`, `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `node scripts/verify-layout-invariants.mjs --routes="/,/projects,/projects/starlake-the-prime-k8ct1,/projects/biet-thu-ciputra-khu-k-t"` | `PASS` | Exit code `0`, `Summary: 24/24 combos passed (4 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi Prisma schema hay migration SQL |

### Danh sách 4 route targeted đã pass (`24/24`)
1. `/`
2. `/projects`
3. `/projects/starlake-the-prime-k8ct1` *(header `APARTMENT` → `Đơn giá / m²`)*
4. `/projects/biet-thu-ciputra-khu-k-t` *(header `LOW_RISE` → `Giá thực tế`)*

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Trang đã kiểm tra:** 10 route mặc định (`60/60`) + 4 route targeted (`24/24`). Reused local dev server `http://localhost:3001`.
- **Console errors / hydration errors:** `0` (`LAYOUT_INVARIANTS_OK` ở toàn bộ 84 tổ hợp).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `subgrid`, `.metric-value`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `ProjectCard` Track 4 giữ `/m²` không bị cắt `...`; Live Index xếp 2 dòng gọn |
| `480px` | `PASS` | `PASS` | Header `APARTMENT` & `LOW_RISE` hiển thị rõ ràng, không tràn ngang |
| `1440px` | `PASS` | `PASS` | Subgrid của `ProjectCard` thẳng hàng; Live Index căn phải gọn |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hoặc làm yếu assertion cũ (chỉ append test suite `SPEC G` ở `web/scripts/test-domain-services.ts:L5811-L5900`).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`DIFF_CLEAN` & `NEW_FILE_CLEAN`).
- [x] Không thêm `rounded-full` trên nút/badge hoặc `text-white` cứng trên `bg-tlc-pine` (`DIFF_CLEAN` & `NEW_FILE_CLEAN`).
- [x] Đã giữ nguyên `subgrid` của `ProjectCard`, giá gốc `priceRange` cho `CompareTrayContext` & `isProjectComplete`.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l`, `grep -n` và `git diff -U0`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần lưu ý sau khi deploy:**
  - Nếu có dự án cũ trên D1 nhập `priceRange` dạng tự do chưa kèm `(XX – YY tr/m²)`, helper tự fallback an toàn về chuỗi gốc (`isPerSqmPrimary: false`) mà không lỗi hiển thị.
  - Áp dụng hướng dẫn biên tập mới trong Admin để rà lại `minPriceBillion`/`maxPriceBillion` cho các dự án có Penthouse/Sky Villa ngoại lệ.
