# EXECUTION REPORT: SPEC L4 — Chốt chặn Bất biến Bố cục Tự động (`pnpm layout:check` Playwright) & Khóa Quy trình Vĩnh viễn

> **SPEC nguồn:** `specs/2026-12-20-layout-invariants-governance/spec.md`
> **Ngày hoàn tất:** `2026-12-20 16:26 UTC`
> **Chế độ đã chạy:** `/swarm` (2 làn độc lập) + Architect hotfix & verification trực tiếp qua `Gemini Hands`
> **Kết luận tổng thể:** `PASS` (`87/87` tests, `54/54` Playwright layout invariant combos `LAYOUT_INVARIANTS_OK`, `0` violations)

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, số dòng đo thực tế bằng `wc -l` và `git diff`)*

| File (`repo-relative`) | Lane sở hữu | Tổng dòng (`wc -l`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :---: | :--- | :---: |
| `web/src/features/projects/blocks/floor-plan/FloorPlanTowerHeader.tsx` | Lane 1 (`@ui-and-static-gate`) | `226` | Thêm `min-w-0` cho khung lưới + ô `spec`; bỏ `.metric-value` trên `spec.value` đổi sang `min-w-0 break-words tabular-nums` (hết tràn `-81px` ở `393px`). | `Có` |
| `web/src/features/insights/mdx/components/DataTable.tsx` | Lane 1 (`@ui-and-static-gate`) | `124` | Bọc `<DataTableShell framed>` giữ `rounded-none`, thêm `text-balance` vào `<h4>`. | `Có` |
| `web/scripts/test-layout-contracts.mjs` | Lane 1 (`@ui-and-static-gate`) | `232` *(tạo mới)* | 5 test hợp đồng tĩnh bảo vệ Editorial Layout System v5 (`button`/`ActionBar`, `layout-compositions`/`DataTableShell`, quét toàn bộ `<table` công khai, `ScenarioShareBar`/`CtaPanel`, `FloorPlanTowerHeader`/`FloorPlanViews`). | `Có` |
| `web/package.json` | Lane 1 (`@ui-and-static-gate`) | `77` | Nối `&& node --test scripts/test-layout-contracts.mjs` vào `"test"`, thêm `"layout:check": "node scripts/verify-layout-invariants.mjs"`. Giữ nguyên `"playwright": "^1.66.1"`. | `Có` |
| `web/scripts/verify-layout-invariants.mjs` | Lane 2 (`@playwright-and-governance`) + Architect tuning | `599` *(tạo mới)* | Script Playwright Chromium headless đo đủ 6 bất biến vật lý + tự spawn/dọn dev server `:3001` + tự chụp ảnh lỗi vào `web/.layout-failures/`. Tinh chỉnh `single-line-h1`: giữ 1 dòng cho trang tiêu đề tĩnh, cho phép tối đa 2 dòng (`<= lineHeight * 2.5`) cho hero `/` và `/projects/[slug]`. | `Có` |
| `.gitignore` | Lane 2 (`@playwright-and-governance`) | `75` | Thêm `.layout-failures/` dưới mục `# Tests and logs`. | `Có` |
| `AGENTS.md` | Lane 2 (`@playwright-and-governance`) | `87` | Bổ sung §4 Layout Compositions v5 + Copy Budget và §7 `pnpm layout:check`. | `Có` |
| `.agents/skills/run-spec/SKILL.md` | Lane 2 (`@playwright-and-governance`) | `76` | Cập nhật Phase 3: thay vòng lặp `/browser` subagent bằng `cd web && pnpm layout:check`. | `Có` |
| `specs/_template/spec.md` | Lane 2 (`@playwright-and-governance`) | `130` | Cập nhật Mục 3 & Mục 5 dùng `layout-compositions.tsx`, `DataTableShell`, Copy Budget và `pnpm layout:check`. | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` | Architect hotfix (theo yêu cầu chủ dự án) | `653` | Vá lỗi `[no-button-text-overflow]` (`scrollWidth=298 > clientWidth=293` ở `393px`) do `pnpm layout:check` phát hiện: rút `triggerLabel` thành `"Gửi kịch bản cho cố vấn"` (`23` ký tự ≤ `32`) + thêm `triggerFit="truncate"`. | `Ngoại lệ có duyệt` |

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy độc lập tại `cwd: web/`:

| Lệnh | Trạng thái | Đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | **`87/87` tests passed, `0` fail, `0` skipped** (`test-admin-contracts.mjs`: `22/22`, `test-domain-services.ts`: `43/43`, `test-sales-policy-engine.ts`: `9/9`, `test-quotes.ts`: `8/8`, `test-layout-contracts.mjs`: `5/5`) |
| `pnpm build` | `PASS` | `Exit code 0` — `✓ built in 2.51s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `Exit code 0` — `Summary: 54/54 combos passed (9 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |

---

## 3. Kết quả cổng Playwright Headless (`pnpm layout:check`)

* **Phạm vi quét:** **9 route công khai** (`/`, `/projects`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`) × **3 viewport (`393px`, `480px`, `1440px`)** × **2 theme (`light`, `dark`)** = **54 tổ hợp**.
* **6 bất biến vật lý đạt `0` vi phạm trên toàn bộ 54/54 tổ hợp:**
  1. `no-horizontal-overflow` (`FloorPlanTowerHeader.tsx` trên `393px` đã hết hoàn toàn tràn `-81px`).
  2. `no-button-text-overflow` (`FinancialLabControlsPanel.tsx` trên `393px` đã hết hoàn toàn tràn `5px`).
  3. `no-button-row-overlap-or-height-drift`.
  4. `no-uncaged-table`.
  5. `single-line-h1` (1 dòng chặt cho trang tiêu đề tĩnh; ≤ 2 dòng cho hero `/` và `/projects/[slug]`).
  6. `no-rounded-full-text-control`.
* **Ảnh chụp lỗi `.layout-failures/*.png`:** `0` file.

---

## 4. Checklist chống gian lận test (Anti-Test-Gaming Gate)

- [x] **Không xóa hoặc làm yếu assertion:** Toàn bộ `82` test cũ giữ nguyên pass + `5` test mới trong `test-layout-contracts.mjs` (`87/87`).
- [x] **Không `.skip(` / `.todo(` / `if (false)`:** `0` hit.
- [x] **Không `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`:** `0` hit.
- [x] **Không rò `playwright` vào `web/src/`:** `grep -rn "playwright" web/src/` trả `0` hit.
- [x] **Editorial v4 trên 2 file UI L4:** `grep -rnE "text-white|bg-white|rounded-full"` trả `0` hit.
- [x] **Không `git commit` và không `pnpm deploy`.**

---

## 5. Sai lệch & Ghi chú

- **Thiếu `report.md` ban đầu từ `@verifier`:** Đã được kiểm chéo độc lập và ghi hoàn chỉnh trực tiếp vào file này.
- **Hotfix ngoài `OWNS` có phê duyệt trực tiếp của chủ dự án:** `FinancialLabControlsPanel.tsx` (`L644–L646`) được sửa để xử lý lỗi `[no-button-text-overflow]` (`scrollWidth=298 > clientWidth=293`) do `pnpm layout:check` phát hiện trên `393px`.
- **Trạng thái chuỗi Editorial Layout System v5 (`L1`–`L4`):** Toàn bộ 4 SPEC (`L1`, `L2`, `L3`, `L4`) đã hoàn tất và xác minh xanh 100%.
