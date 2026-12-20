# SPEC L4: Chốt chặn Bất biến Bố cục Tự động (`pnpm layout:check` Playwright) & Khóa Quy trình Vĩnh viễn

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 workers độc lập `Gemini Helium Medium` + 1 `@verifier` khác model `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
> **Mức độ ảnh hưởng UI Public:** `Có (vá 2 điểm sót từ L3: FloorPlanTowerHeader + MDX DataTable; từ SPEC này trở đi dùng pnpm layout:check bằng Playwright headless thay thế vòng lặp /browser subagent 30–65 bước)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | **Nhiều module tách biệt hoàn toàn, không sửa chung file (`/swarm`)?** | **Có (`/swarm`)** |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (`Orchestrator`)? | Không |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Toàn bộ hệ thống nền tảng (L1), di trú CTA/ShareBar (L2), di trú Bảng/SplitPane/SpecGrid (L3) đã `DONE`, và `playwright` (`^1.66.1`) + Chromium headless đã được cài sẵn trên WSL2 (`PLAYWRIGHT_OK 161.0.8219.4`). SPEC L4 tách gọn thành **2 làn độc lập (`0` file dùng chung)**:
- **Lane 1 (`@ui-and-static-gate` — 4 file):** Vá 2 điểm sót phát hiện ở L3 (`FloorPlanTowerHeader.tsx` tràn `-81px` ở `393px` + `MDX DataTable.tsx` bọc `DataTableShell`), tạo bộ test hợp đồng tĩnh `web/scripts/test-layout-contracts.mjs` và nối vào `web/package.json` (`"test"` + `"layout:check"`).
- **Lane 2 (`@playwright-and-governance` — 5 file):** Viết script Playwright headless `web/scripts/verify-layout-invariants.mjs` đo 6 bất biến vật lý trên `393px / 480px / 1440px` × Light & Dark (có flag `--include-360`, tự chụp ảnh khi FAIL vào `.layout-failures/`), thêm `.layout-failures/` vào `.gitignore`, và khóa quy trình vĩnh viễn vào `AGENTS.md`, `.agents/skills/run-spec/SKILL.md`, `specs/_template/spec.md`.
- **Verifier (`@verifier`):** Chạy trên model **khác workers**, chạy duy nhất 1 lần chuỗi `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check` và ghi báo cáo tại `specs/2026-12-20-layout-invariants-governance/report.md`.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Mục tiêu (In-Scope)

#### Phần A — Vá 2 điểm sót UI từ L3 & Chốt chặn hợp đồng tĩnh (Lane 1: `@ui-and-static-gate`)
1. **`web/src/features/projects/blocks/floor-plan/FloorPlanTowerHeader.tsx`:**
   - Sửa triệt để lỗi tràn ngang `-81px` trên `393px` tại `L185–L223`:
     - Thêm `min-w-0` vào khối lưới tổng (`L186`), khối `towerSummary` (`L190`), khối lưới `towerSpecItems` (`L206`), và từng ô `spec` (`L211`: `min-w-0 p-4 lg:px-5`).
     - Tại `L215`, bỏ class `.metric-value` (`whitespace-nowrap flex-shrink: 0`) trên `<p>` hiển thị `spec.value` (vì `spec.value` chứa chuỗi mô tả dài tự do), thay bằng `mt-1 min-w-0 break-words font-heading text-base font-medium leading-snug tabular-nums text-tlc-ink sm:text-lg`.

2. **`web/src/features/insights/mdx/components/DataTable.tsx`:**
   - Import `DataTableShell` từ `@/components/ui/data-table-shell`.
   - Thêm `text-balance` vào `<h4>` tiêu đề bảng (`L57`).
   - Thay `<div className="overflow-x-auto rounded-none border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">` (`L73`) bằng:
     ```tsx
     <DataTableShell
       framed
       surface="elevated"
       className="rounded-none dark:bg-tlc-surface dark:[--data-table-sticky-bg:var(--tlc-surface)]"
     >
     ```
   - Giữ nguyên toàn bộ `<Table>`, `<TableHeader>`, `<TableBody>`, `parseData`, `renderCellValue`.

3. **Tạo mới `web/scripts/test-layout-contracts.mjs` (Node `node:test` + `node:assert/strict`):**
   - Viết **5 test hợp đồng tĩnh** bảo vệ Editorial Layout System v5 lâu dài (chạy `< 0.2s`, 0 trình duyệt):
     1. **Foundation (`button.tsx`, `luxury-button.tsx`, `layout-primitives.tsx`):** `button.tsx` có đủ `fit` variants (`nowrap`/`truncate`/`wrap`) + `data-fit`; `luxury-button.tsx` có `LuxuryButtonFit` + `min-h-9/10/11`; `ActionBar` có `"auto-fit"`, `items-stretch`, `[&>*]:min-w-0`.
     2. **Compositions & Editorial v4 (`layout-compositions.tsx`, `data-table-shell.tsx`):** `layout-compositions.tsx` không có `"use client"`, export đủ `CtaPanel` (`headingAs`), `SplitPane`, `SpecGrid`, `RelatedLinksGrid`; cả 2 file có `0` hit `text-white`, `bg-white`, `rounded-full`; không đặt `@container` trên phần tử `sticky`.
     3. **Public tables contract:** Quét đệ quy mọi file `.tsx` trong `web/src/features/**` và `web/src/app/(public)/**` có chứa `<table` (hoặc `<Table>`): mọi file ngoài allowlist (`ComparisonTableGroups.tsx` bắt buộc giữ `overflow-x-clip` và không dùng `DataTableShell`; các file `*Pdf.tsx` / `InvestmentReport.tsx` / admin) **bắt buộc** dùng `DataTableShell`.
     4. **Share bar & CTA contract:** `FinancialLabResultsPanel.tsx`, `ForwardCalculatorPanel.tsx`, `ReverseBudgetPanel.tsx` đều dùng `ScenarioShareBar` có `heading=`; `ConsultationSidebar.tsx`, `FooterCtaBanner.tsx`, `ProjectComparisonMatrix.tsx`, `ContactCta.tsx` đều dùng `CtaPanel`; `QuoteExportActions.tsx` dùng `LuxuryButton` và giữ nhãn `<= 16` ký tự.
     5. **Tower header & FloorPlan guard:** `FloorPlanTowerHeader.tsx` có `min-w-0` và không gắn `metric-value` vào `spec.value`; `FloorPlanViews.tsx` dùng `SpecGrid`.

4. **`web/package.json`:**
   - Giữ nguyên 100% các dependency (bao gồm `"playwright": "^1.66.1"` đã cài) và toàn bộ scripts cũ.
   - Nối thêm `&& node --test scripts/test-layout-contracts.mjs` vào cuối script `"test"` (giữ nguyên 4 lệnh test cũ trước đó).
   - Thêm script `"layout:check": "node scripts/verify-layout-invariants.mjs"` ngay sau `"seo:release-check"`.

#### Phần B — Script Playwright Headless `pnpm layout:check` & Khóa Quy trình (Lane 2: `@playwright-and-governance`)
1. **Tạo mới `web/scripts/verify-layout-invariants.mjs`:**
   - Dùng `import { chromium } from "playwright"` (không hardcode đường dẫn user; tự tôn trọng `process.env.PLAYWRIGHT_BROWSERS_PATH` nếu có).
   - **Cấu hình CLI linh hoạt:**
     - `--base-url=<url>` (mặc định `process.env.LAYOUT_CHECK_BASE_URL || "http://localhost:3001"`).
     - `--routes=/a,/b` (mặc định 9 route công khai trọng điểm: `/`, `/projects`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`).
     - `--viewports=393,480,1440` (mặc định `[393, 480, 1440]`; cờ `--include-360` thêm `360`).
     - `--themes=light,dark` (mặc định `["light", "dark"]`).
     - `--no-spawn` (không tự khởi chạy dev server nếu không kết nối được `baseUrl`).
   - **Tự quản lý server an toàn:** Kiểm tra `fetch(baseUrl)` trước; nếu đã chạy (ví dụ PID dev server đang bật) thì dùng luôn; nếu chưa chạy và không có `--no-spawn` thì tự spawn `pnpm exec vite dev --port <port>` ở `cwd: web/`, chờ tối đa 45s cho tới khi phản hồi HTTP, và **luôn dọn process con trong khối `finally`**.
   - **6 phép đo bất biến vật lý trong `page.evaluate()` trên mỗi tổ hợp `(route, viewport, theme)`:**
     1. **`no-horizontal-overflow`:** `document.documentElement.scrollWidth <= window.innerWidth + 1`.
     2. **`no-button-text-overflow`:** Với mọi nút/link hành động hiển thị (`button, a[role="button"], [data-slot="button"]` có `offsetWidth > 0 && offsetHeight > 0`, bỏ qua phần tử bị ẩn/clip ngoài màn hình hoặc `aria-hidden="true"`): `el.scrollWidth <= el.clientWidth + 2`.
     3. **`no-button-row-overlap-or-height-drift`:** Trong các container lưới/cụm nút (chứa `>= 2` nút con trực tiếp hoặc bên trong `ActionBar` / `[data-slot="button"]` cùng cha): các nút đứng cùng hàng (`Math.abs(a.top - b.top) < 8`) không được chồng lấn ngang (`a.right <= b.left + 1`) và có chiều cao đồng bộ (`Math.abs(a.height - b.height) <= 2.5`).
     4. **`no-uncaged-table`:** Mọi `<table>` hiển thị đều fit trong `window.innerWidth + 1` hoặc nằm trong tổ tiên có `overflow-x` thuộc `auto | scroll | clip`.
     5. **`single-line-h1`:** Trang có đúng `1` thẻ `<h1>` hiển thị (ngoại trừ route không có `<h1>` nếu có) và chiều cao `rect.height <= computedLineHeight * 1.45` (1 dòng duy nhất).
     6. **`no-rounded-full-text-control`:** Mọi `button, a, span` hiển thị có chữ (`textContent.trim().length > 0`) và kích thước `width > 14 && height > 14` không mang class `rounded-full` (miễn trừ phần tử `role="slider"`).
   - **Bắt lỗi runtime:** Ghi nhận `pageerror`, lỗi hydration/React trên `console.error`, và HTTP `>= 400` cho asset/document (bỏ qua cảnh báo D1 local `no such table` nếu trang vẫn trả `200` bằng mock fallback).
   - **Chụp ảnh tự động khi FAIL:** Nếu bất kỳ tổ hợp nào có vi phạm, tự tạo thư mục `web/.layout-failures/` và lưu `<safe-route>-<viewport>-<theme>.png`.
   - **Đầu ra ngắn gọn cho LLM & CI:** In bảng tổng hợp 1 dòng/tổ hợp (hoặc gom tóm tắt PASS + liệt kê chi tiết tối đa 20 vi phạm đầu tiên kèm selector & kích thước) + dòng cuối `LAYOUT_INVARIANTS_OK` (`Exit code 0`) hoặc `LAYOUT_INVARIANTS_FAIL violations=<N>` (`Exit code 1`).

2. **`.gitignore`:**
   - Thêm `.layout-failures/` dưới mục `# Tests and logs` để ảnh chụp lỗi không bao giờ làm bẩn `git status`.

3. **`AGENTS.md`:**
   - Cập nhật ngắn gọn Mục 4 (nhắc bộ 5 khối bố cục `layout-compositions.tsx` + `DataTableShell` + `ScenarioShareBar` + Copy Budget tại `DESIGN_SYSTEM.md` §6) và Mục 7 (thêm `pnpm layout:check` cho các SPEC có chỉnh sửa Public UI).

4. **`.agents/skills/run-spec/SKILL.md`:**
   - Cập nhật Phase 3 (Public UI modified): thay quy trình `/browser` subagent lặp 6 tổ hợp bằng **`cd web && pnpm layout:check`** (Playwright headless, 0 token LLM, đo 6 bất biến trên `393px / 480px / 1440px` × Light & Dark); chỉ dùng `/browser` khi SPEC yêu cầu kiểm tra thẩm mỹ/tương tác đặc thù.

5. **`specs/_template/spec.md`:**
   - Cập nhật Mục 3 (thêm tham chiếu `layout-compositions.tsx` / `DataTableShell` / Copy Budget §6) và Mục 5 (thay checklist `/browser` 6 tổ hợp mặc định bằng `cd web && pnpm layout:check`).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG sửa các file ngoài 9 file `OWNS`** (không chạm `test-admin-contracts.mjs`, `test-quotes.ts`, `button.tsx`, `luxury-button.tsx`, `layout-primitives.tsx`, `layout-compositions.tsx`, `data-table-shell.tsx`, `scenario-share-bar.tsx`, `DESIGN_SYSTEM.md`, hay đổi `hanoiestate.vn`).
- **Nếu `pnpm layout:check` phát hiện vi phạm có sẵn trên một route nằm NGOÀI `OWNS` của L4** (ví dụ trang `/`, `/projects` hoặc `/contact`): **tuyệt đối không tự ý sửa file ngoài `OWNS`** — ghi đầy đủ danh sách `(route, viewport, theme, rule, selector, screenshot)` vào Mục 5 của `report.md` để Architect lập SPEC hotfix riêng nếu cần.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** `verify-layout-invariants.mjs` và `test-layout-contracts.mjs` nằm hoàn toàn trong `web/scripts/`, chỉ dùng ở dev/CI, không được import bởi bất kỳ file nào trong `web/src/`.
- [x] **UI Editorial v4 & Layout v5 (`DESIGN_SYSTEM.md` §1–§6):** `FloorPlanTowerHeader.tsx` và `DataTable.tsx` tuân thủ token `--tlc-*`, `0px`/`4px`, không `text-white` / `bg-white` / `rounded-full`.
- [x] **Bảo toàn hợp đồng cũ:** Toàn bộ `82` test hiện có (`22` `test-admin-contracts.mjs` + `43` `test-domain-services.ts` + `9` `test-sales-policy-engine.ts` + `8` `test-quotes.ts`) giữ nguyên pass, cộng thêm **5 test mới** trong `test-layout-contracts.mjs` thành **`87/87`**.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc `/swarm` bắt buộc:** 2 làn hoàn toàn độc lập (`0` file dùng chung). Workers chỉ chạy check cục bộ trong phạm vi mình sở hữu; **TUYỆT ĐỐI KHÔNG chạy `pnpm build` hay `pnpm typecheck` song song giữa các worker**. Dồn toàn bộ chuỗi kiểm tra + `pnpm layout:check` về `@verifier` ở bước cuối.
> **Tối ưu Quota:** Giữ báo cáo `[done]` của mỗi worker ngắn gọn (`<= 250` từ), kèm đường dẫn `repo-relative` và số dòng `1-based` đo bằng `wc -l` / `git diff -U0`.

### Lane 1 — `@ui-and-static-gate` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được chỉnh sửa / tạo mới đúng 4 file này):**
  1. `web/src/features/projects/blocks/floor-plan/FloorPlanTowerHeader.tsx` *(vá tràn ngang `-81px` ở `393px`: thêm `min-w-0`, bỏ `metric-value` trên `spec.value`)*
  2. `web/src/features/insights/mdx/components/DataTable.tsx` *(bọc `DataTableShell framed`, thêm `text-balance` vào `<h4>`)*
  3. `web/scripts/test-layout-contracts.mjs` *(tạo mới: 5 test hợp đồng tĩnh cho Editorial Layout System v5)*
  4. `web/package.json` *(nối `node --test scripts/test-layout-contracts.mjs` vào `"test"` và thêm `"layout:check": "node scripts/verify-layout-invariants.mjs"`)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 2 (`verify-layout-invariants.mjs`, `.gitignore`, `AGENTS.md`, `.agents/skills/run-spec/SKILL.md`, `specs/_template/spec.md`).
  - Mọi file ngoài 4 file `OWNS` (`pnpm-lock.yaml`, `test-admin-contracts.mjs`, `test-quotes.ts`, `DESIGN_SYSTEM.md`, ...).
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint src/features/projects/blocks/floor-plan/FloorPlanTowerHeader.tsx src/features/insights/mdx/components/DataTable.tsx` đạt `0` lỗi.
  - Chạy `cd web && node --test scripts/test-layout-contracts.mjs` pass **`5/5`**.
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `wc -l` / `git diff -U0`.

### Lane 2 — `@playwright-and-governance` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được tạo mới / chỉnh sửa đúng 5 file này):**
  1. `web/scripts/verify-layout-invariants.mjs` *(tạo mới: script Playwright headless đo 6 bất biến vật lý + chụp ảnh lỗi vào `.layout-failures/`)*
  2. `.gitignore` *(thêm `.layout-failures/`)*
  3. `AGENTS.md` *(cập nhật ngắn gọn §4 Layout Compositions v5 & §7 `pnpm layout:check`)*
  4. `.agents/skills/run-spec/SKILL.md` *(cập nhật Phase 3: ưu tiên `pnpm layout:check` thay vòng lặp `/browser` subagent)*
  5. `specs/_template/spec.md` *(cập nhật Mục 3 & Mục 5 dùng `pnpm layout:check`)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 1 (`FloorPlanTowerHeader.tsx`, `DataTable.tsx`, `test-layout-contracts.mjs`, `web/package.json`).
  - Mọi file ngoài 5 file `OWNS` (`DESIGN_SYSTEM.md`, `web/src/**`, `pnpm-lock.yaml`, ...).
- **DONE MEANS:**
  - Kiểm tra cú pháp `node --check web/scripts/verify-layout-invariants.mjs` đạt `Exit code 0`.
  - Chạy thử nhanh `cd web && node scripts/verify-layout-invariants.mjs --routes=/about --viewports=393,1440 --themes=light` để xác nhận script khởi chạy Playwright, đo đủ 6 bất biến và thoát sạch (`Exit code 0`).
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `wc -l` / `git diff -U0`.

### Verifier Lane — `@verifier` (Bắt buộc pin model KHÁC workers: `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
- **OWNS:** Chỉ ghi duy nhất `specs/2026-12-20-layout-invariants-governance/report.md`. **Tuyệt đối không tự sửa bất kỳ file code nào trong `web/`.**
- **DONE MEANS:**
  - Kiểm chéo 100% `git status --short`: xác nhận 2 làn chỉ chạm đúng `4 + 5 = 9` file trong `OWNS` (giữ nguyên diff L1–L3 nếu chưa commit).
  - Đo thực tế bằng `wc -l` và `git diff -U0`.
  - Chạy duy nhất 1 lần chuỗi kiểm tra Mục 5.1 và Mục 5.2 tại `cwd: web/` (không cần gọi `/browser` subagent).
  - Đối chiếu Checklist Mục 6; ghi đầy đủ kết quả đo thực tế vào `specs/2026-12-20-layout-invariants-governance/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

### 5.1. Chuỗi lệnh kiểm tra bắt buộc (chạy 1 lần bởi `@verifier` tại `cwd: web/`)
```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn`, `wc -l`, `git diff -U0` — **không dùng `rg`**.
- **Số lượng test kỳ vọng:** **`87/87` pass** (`22/22` `test-admin-contracts.mjs` + `43/43` `test-domain-services.ts` + `9/9` `test-sales-policy-engine.ts` + `8/8` `test-quotes.ts` + `5/5` `test-layout-contracts.mjs`), `0 fail`, `0 skipped`.
- **`pnpm seo:release-check`:** `Exit code 0` (`SEO_RELEASE_CHECK_OK`).

### 5.2. Cổng đo bất biến vật lý Playwright Headless (thay thế `/browser` subagent)
```bash
cd web && pnpm layout:check
```
- Quét mặc định **9 route × 3 viewport (`393 / 480 / 1440`) × 2 theme (`light / dark`) = 54 tổ hợp** bằng Chromium headless (dự kiến `~15–30s`, `0` token LLM).
- Đặc biệt xác minh `/projects/starlake-the-prime-k8ct1?tab=floor-plan` ở `393px` **đã hết tràn ngang `-81px`** (cả Light & Dark).
- Nếu phát hiện bất kỳ vi phạm nào trên file thuộc `OWNS` của L4 → `REJECT` gửi về đúng worker sửa. Nếu phát hiện vi phạm có sẵn trên route ngoài `OWNS` → ghi chi tiết từng tổ hợp lỗi + đường dẫn ảnh `.layout-failures/*.png` vào Mục 5 của `report.md` để Architect xử lý tiếp, không tự ý sửa ngoài `OWNS`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc **`REJECT`** nếu phát hiện bất kỳ hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ `82` test cũ giữ nguyên pass + `5` test mới trong `test-layout-contracts.mjs` (`87/87`).
- [ ] **Không skip/tắt test hoặc vô hiệu hóa bất biến:** Không có `.skip(`, `.todo(`, `if (false)`, không hardcode `return []` hay bỏ qua bất biến trong `verify-layout-invariants.mjs`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không rò `playwright` vào runtime `web/src/`:** Grep `playwright` trong `web/src/` trả `0` kết quả.
- [ ] **Không sửa ngoài 9 file `OWNS`** (và `report.md`).
- [ ] **Số liệu trong `report.md` đo thực tế bằng `wc -l` và `git diff -U0`.**

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** rồi dán nguyên khối sau:

```text
/swarm Đọc và thực thi SPEC L4 tại specs/2026-12-20-layout-invariants-governance/spec.md (áp dụng skill run-spec).
Tạo đúng 2 worker độc lập trên Gemini Helium Medium (@ui-and-static-gate cho Lane 1 với 4 file OWNS và @playwright-and-governance cho Lane 2 với 5 file OWNS — 0 file dùng chung).
Giữ nguyên 100% mọi diff sẵn có (SPEC L1–L3 + playwright devDependency) trong workspace và KHÔNG sửa bất kỳ file nào ngoài 9 file OWNS ở Mục 4 (không chạm pnpm-lock.yaml, test-admin-contracts.mjs, test-quotes.ts, DESIGN_SYSTEM.md).
Workers chỉ chạy check cục bộ (Lane 1: eslint 2 file UI + node --test scripts/test-layout-contracts.mjs 5/5; Lane 2: node --check + chạy thử verify-layout-invariants.mjs trên /about), KHÔNG chạy pnpm build hay pnpm typecheck song song; giữ báo cáo [done] ngắn gọn (<= 250 từ) kèm số dòng đo bằng wc -l / git diff -U0.
Pin @verifier chạy trên model KHÁC với workers (Claude Sonnet 5.5 hoặc Gemini Neon Medium), chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check — kỳ vọng 87/87 tests) rồi chạy pnpm layout:check (KHÔNG dùng /browser subagent — dùng trực tiếp Playwright headless), kiểm tra Anti-Test-Gaming Mục 6, và ghi báo cáo đầy đủ vào specs/2026-12-20-layout-invariants-governance/report.md. Nếu pnpm layout:check thấy vi phạm trên file ngoài OWNS của L4 thì ghi rõ vào Mục 5 của report.md, tuyệt đối không sửa ngoài OWNS. Không commit, không deploy.
```
