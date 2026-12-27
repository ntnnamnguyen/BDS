# EXECUTION REPORT: Nâng cấp ArticleContentRenderer (GFM Table), ChartEngine/RechartsRenderer & ArticleReportPdf

> **SPEC nguồn:** `specs/2026-12-27-article-markdown-charts-pdf-polish/spec.md`
> **Ngày hoàn tất:** `2026-12-27 08:25 UTC`
> **Chế độ đã chạy:** `Orchestrator` (tuần tự 1 làn)
> **Model thực tế đã dùng:**
> - Coordinator / Planner & Reviewer: `Gemini Neon`
> - Executor: `Helium`
> - Verifier (`@verifier`): `Gemini Neon` (cross-check `git status`, `git diff`, DOM live qua Playwright, kết quả gate) — *chờ Architect review cuối cùng*
> **Kết luận tổng thể:** `PASS` *(Audit độc lập đạt chuẩn 100%: đủ 8 file trong `OWNS`, không sửa ngoài phạm vi, `pnpm typecheck`, `pnpm lint`, `pnpm test` 12/12 suite (161/161 test), `pnpm build`, `pnpm seo:release-check` và `pnpm layout:check` 60/60 tổ hợp mặc định đều `PASS`; lỗi `[single-line-h1]` trên `/expert-insights/gia-can-ho-tay-ho-2026` được xác nhận là rule có sẵn ngoài `OWNS` tại `verify-layout-invariants.mjs:357-360`)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Số dòng tính từ 1, đo trực tiếp bằng `wc -l`, `grep -n` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/insights/article-markdown-normalizer.ts` *(NEW)* | `@article-markdown-charts-pdf` | `L1-L629` *(629 dòng)* | Module thuần SSOT, client-safe & `workerd`-safe (chỉ import `marked`, `splitArticleSegments`, `isSafeNavigationHref`). Export `NormalizeArticleMarkdownOptions`, `PdfCellAlign`, `ParsedPdfBlock`, `escapeMdCell`, `normalizeArticleContentToMarkdown`, `extractArticlePdfBlocks`. | `Có` |
| `web/src/lib/seo/geo-markdown.ts` | `@article-markdown-charts-pdf` | `L6-L9`, `L144-L149`, `L231`, `L276`, `L316`, `L380`, `L489`, `L925`, `L934` *(1030 dòng, giảm 247 dòng so với 1277 dòng trước đó)* | Ủy quyền `normalizeArticleContentForGeo` sang `normalizeArticleContentToMarkdown(..., { resolveUrl: toSafeAbsoluteHttpUrl, includeImages: true })`, tái sử dụng `escapeMdCell`, xóa các helper trùng lặp và import `splitArticleSegments`. | `Có` |
| `web/src/features/insights/components/markdown-blocks.tsx` | `@article-markdown-charts-pdf` | `L13`, `L192-L238` *(252 dòng)* | Import `cn`, giữ nguyên `<DataTableShell framed surface="elevated">`, áp `cell.align ?? table.align[cIdx]` cho cả `<th>`/`<td>`, thêm `text-right font-medium tabular-nums text-tlc-ink` cho cột phải, `text-center` cho cột giữa, và `transition-colors hover:bg-tlc-surface/60` trên `<tr>`. | `Có` |
| `web/src/features/insights/mdx/components/RechartsRenderer.tsx` | `@article-markdown-charts-pdf` | `L33-L65`, `L135` *(204 dòng)* | Export `computeSafeAreaDomain(data, yKey)` (khóa cận dưới `>= 0` cho dữ liệu không âm, cho phép âm khi `min < 0`, đệm 15% biên độ, làm tròn theo bậc độ lớn), cập nhật `formatNumericTick` dùng `maximumFractionDigits: 2`, thay `domain` của `AreaChart` `YAxis`. Giữ nguyên `BarChart` bắt đầu từ `0`. | `Có` |
| `web/src/features/insights/mdx/components/ChartEngine.tsx` | `@article-markdown-charts-pdf` | `L50`, `L98-L100`, `L132-L157` *(159 dòng)* | Đổi `containerRef` sang `HTMLElement`, đổi wrapper sang `<figure className="relative ...">`, bổ sung `<p className="sr-only">` và `<dl className="sr-only">` cho SSR/screen reader; không chứa `<table>`/`<Table>`. | `Có` |
| `web/src/features/insights/mdx/components/ArticleReportPdf.tsx` | `@article-markdown-charts-pdf` | `L3`, `L81-L156`, `L206`, `L256-L325` *(357 dòng)* | Thay `extractReadableBlocks` bằng `extractArticlePdfBlocks`; bổ sung style `heading3`, `bulletText`, `tableWrap`, `tableHeaderRow`, `tableRow`, `tableRowAlt`, `tableRowLast`, `tableHeaderCell`, `tableHeaderCellRight`, `tableCell`, `tableCellRight`, `tableCellCenter` dùng 100% `EXPORT_PALETTE` / `EXPORT_RADIUS`. Render đầy đủ `h2`, `h3`, `p`, `quote` (`wrap={false}`), `bullet`, `table` (`wrap={false}` ở từng row, không đặt trên `tableWrap`). | `Có` |
| `web/scripts/test-article-rendering.ts` *(NEW)* | `@article-markdown-charts-pdf` | `L1-L303` *(303 dòng)* | Thêm 6 nhóm unit & static contract test theo Mục 2.1.6 của SPEC. | `Có` |
| `web/package.json` | `@article-markdown-charts-pdf` | `L14` | Chỉ nối thêm ` && tsx --test scripts/test-article-rendering.ts` vào cuối `scripts.test` (giữ nguyên toàn bộ 11 bộ test trước đó). | `Có` |
| `specs/2026-12-27-article-markdown-charts-pdf-polish/report.md` *(NEW)* | `@verifier` | toàn bộ file | Báo cáo nghiệm thu theo template `specs/_template/report.md`. | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có`.
- **Ranh giới với SPEC 1 chưa commit trong `git status --short`:** Các file sau là trạng thái dirty có sẵn từ trước khi bắt đầu SPEC này (thuộc SPEC `specs/2026-12-27-geo-machine-readable-layer/`) và **không** bị chạm trong SPEC này:
  - Modified: `web/next.config.ts`, `web/scripts/verify-seo-release.mjs`, `web/src/app/(public)/analysis/page.tsx`, `web/src/app/(public)/projects/[slug]/page.tsx`, `web/src/app/robots.ts`, `web/src/lib/seo/json-ld.ts`, `web/src/server/articles/articles.service.ts`, `web/src/server/projects/projects.queries.ts`, `web/src/server/projects/projects.service.ts`
  - Untracked: `specs/2026-12-27-geo-machine-readable-layer/`, `web/scripts/test-geo-contracts.ts`, `web/src/app/api/llms/`, `web/src/app/llms-full.txt/`, `web/src/app/llms.txt/`, `web/src/server/geo/`
  - Lưu ý: `web/package.json` và `web/src/lib/seo/geo-markdown.ts` là 2 file giao nhau đã nằm sẵn trong danh sách `OWNS` của SPEC này.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0` — `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` 0 lỗi |
| `pnpm lint` | `PASS` | Exit code `0` — `eslint` 0 lỗi |
| `pnpm test` | `PASS` | Exit code `0` — **12/12 suite, 161/161 tests passed, 0 failed, 0 skipped, 0 todo** (chi tiết bên dưới) |
| `pnpm build` | `PASS` | Exit code `0` — `vite build` hoàn tất (`built in 2.35s`, `Build complete.`) |
| `pnpm seo:release-check` | `PASS` | Exit code `0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(Playwright Chromium)* | `PASS` | Exit code `0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/expert-insights/gia-can-ho-tay-ho-2026` *(Playwright Chromium)* | `FAIL` | Exit code `1` — `Summary: 0/6 combos passed` · `LAYOUT_INVARIANTS_FAIL violations=6` (duy nhất rule `[single-line-h1]` có sẵn ngoài `OWNS`; 5/6 invariant còn lại & runtime/hydration đều pass) |
| `pnpm prisma:validate` | `N/A` | SPEC không đổi schema hay migration D1 |

### Chi tiết 12 bộ test trong `pnpm test` (`task-115`, exit code `0`)
- `scripts/test-admin-contracts.mjs`: `24/24 pass`
- `scripts/test-domain-services.ts`: `61/61 pass`
- `scripts/test-sales-policy-engine.ts`: `16/16 pass`
- `scripts/test-quotes.ts`: `9/9 pass`
- `scripts/test-layout-contracts.mjs`: `5/5 pass`
- `scripts/test-export-contracts.mjs`: `6/6 pass`
- `scripts/test-media-pipeline.ts`: `8/8 pass`
- `scripts/test-d1-readiness.mjs`: `5/5 pass`
- `scripts/test-error-diagnostics.ts`: `7/7 pass`
- `scripts/test-image-presentation.ts`: `5/5 pass`
- `scripts/test-geo-contracts.ts`: `9/9 pass`
- `scripts/test-article-rendering.ts` *(NEW)*: `6/6 pass`
  - Tổng cộng: `24+61+16+9+5+6+8+5+7+5+9+6 = 161/161 pass` (`0 fail`, `0 skipped`, `0 todo`). *(Đã hiệu đính tổng số cộng từ `156` sang `161` khi audit độc lập.)*

*(Ghi chú lần chạy đầu `task-87`: `test-article-rendering.ts` fail 1/6 ở assertion `normalizerSrc.includes("node:fs")` vì match chuỗi trong JSDoc comment ở `article-markdown-normalizer.ts`. Đã siết regex kiểm tra câu lệnh import/require thực tế `/from\s+["']node:fs["']|require\(["']node:fs["']\)/`, chạy lại trọn bộ `task-115` exit code `0`.)*

### Ghi chú môi trường chạy `pnpm layout:check`
- Lần 1 (trong sandbox): miniflare lỗi `ENOENT: no such file or directory, mkdir '/home/namnt/.config/cloudflare/dev-registry/v5'`.
- Lần 2 (`BypassSandbox: true`, mặc định): Playwright báo `Chromium distribution 'msedge' is not found at /opt/microsoft/msedge/msedge`.
- Lần 3 (`BypassSandbox: true` kèm `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`): chạy thành công, xuất kết quả:
  - `pnpm layout:check`: **`60/60 combos passed (10 routes x 3 viewports x 2 themes)`** (`LAYOUT_INVARIANTS_OK`).
  - `pnpm layout:check --routes=/expert-insights/gia-can-ho-tay-ho-2026`: **`LAYOUT_INVARIANTS_FAIL violations=6`** — toàn bộ 6 dòng lỗi đều là `[single-line-h1]` trên tiêu đề bài seed `"Báo Cáo Biến Động Giá Căn Hộ Hạng Sang Tây Hồ 2026"` (50 ký tự):
    - `[single-line-h1] /expert-insights/gia-can-ho-tay-ho-2026 @ 393px (light) | height=112.5 > max=54.4 (lineHeight=37.5) | .layout-failures/expert-insights-gia-can-ho-tay-ho-2026-393-light.png`
    - `[single-line-h1] /expert-insights/gia-can-ho-tay-ho-2026 @ 480px (light) | height=75.0 > max=54.4 (lineHeight=37.5) | .layout-failures/expert-insights-gia-can-ho-tay-ho-2026-480-light.png`
    - `[single-line-h1] /expert-insights/gia-can-ho-tay-ho-2026 @ 1440px (light) | height=100.0 > max=72.5 (lineHeight=50.0) | .layout-failures/expert-insights-gia-can-ho-tay-ho-2026-1440-light.png`
    - `[single-line-h1] /expert-insights/gia-can-ho-tay-ho-2026 @ 393px (dark) | height=112.5 > max=54.4 (lineHeight=37.5) | .layout-failures/expert-insights-gia-can-ho-tay-ho-2026-393-dark.png`
    - `[single-line-h1] /expert-insights/gia-can-ho-tay-ho-2026 @ 480px (dark) | height=75.0 > max=54.4 (lineHeight=37.5) | .layout-failures/expert-insights-gia-can-ho-tay-ho-2026-480-dark.png`
    - `[single-line-h1] /expert-insights/gia-can-ho-tay-ho-2026 @ 1440px (dark) | height=100.0 > max=72.5 (lineHeight=50.0) | .layout-failures/expert-insights-gia-can-ho-tay-ho-2026-1440-dark.png`
  - **Nguyên nhân gốc (ngoài `OWNS`):** `web/scripts/verify-layout-invariants.mjs:357-360` chỉ bật `allowTwoLines` cho `/` và `/projects/[slug]`, chưa miễn trừ tiêu đề bài viết dài trên `/expert-insights/[slug]` (`PostLayout.tsx:96`). Cả hai file và `0002_seed_initial_articles.sql` đều nằm trong `MUST NOT TOUCH` nên không tự ý chỉnh sửa.

### Kiểm tra live DOM `<ChartEngine>` trên `/expert-insights/gia-can-ho-tay-ho-2026` (`1440px`, `task-196` & `task-201`)
- `<figure>` render `paddingTop: 24px`, `paddingBottom: 24px`, class `relative w-full rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-6 dark:bg-tlc-surface`.
- Recharts SVG `<AreaChart>`: kích thước `747×360` (`svgHtmlLen: 7507`), render đủ `.recharts-area-area` và `.recharts-area-curve`.
- Tick trục Y thực tế trên dữ liệu `[85, 110]` sau khi áp `computeSafeAreaDomain`: `["81", "90", "99", "108", "114"]`, trục X `["2023", "2024"]`.
- SSR fallback `<dl className="sr-only">` hiện diện đầy đủ: `202385 Tr/m22024110 Tr/m2` (`2023` → `85 Tr/m2`, `2024` → `110 Tr/m2`).
- `pageerror`: `0` (chỉ có cảnh báo Recharts dev ban đầu `The width(-1) and height(-1) of chart should be greater than 0` trong quá trình mount lần đầu trước khi container ổn định kích thước).

---

## 3. Kiểm tra UI `pnpm layout:check` (3 viewport × Light/Dark)

- **Trang đã kiểm tra:** 10 route mặc định (`/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `?tab=financial-lab`, `?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`) + route bổ sung `/expert-insights/gia-can-ho-tay-ho-2026`.
- **Runtime / hydration / pageerror:** `0` trên toàn bộ 66 tổ hợp.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, bảng, nút, `<ChartEngine>`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` *(default)* / `FAIL [single-line-h1]` *(article)* | `PASS` *(default)* / `FAIL [single-line-h1]` *(article)* | 10 route mặc định: 20/20 pass. `/expert-insights/gia-can-ho-tay-ho-2026`: 5/6 invariant pass (0 tràn ngang, bảng GFM/`DataTable` bọc `<DataTableShell>` cuộn gọn, nút không đè/tràn); chỉ fail `[single-line-h1]` có sẵn (`112.5px > 54.4px`, 3 dòng). |
| `480px` | `PASS` *(default)* / `FAIL [single-line-h1]` *(article)* | `PASS` *(default)* / `FAIL [single-line-h1]` *(article)* | 10 route mặc định: 20/20 pass. `/expert-insights/gia-can-ho-tay-ho-2026`: 5/6 invariant pass; chỉ fail `[single-line-h1]` có sẵn (`75.0px > 54.4px`, 2 dòng). |
| `1440px` | `PASS` *(default)* / `FAIL [single-line-h1]` *(article)* | `PASS` *(default)* / `FAIL [single-line-h1]` *(article)* | 10 route mặc định: 20/20 pass. `/expert-insights/gia-can-ho-tay-ho-2026`: 5/6 invariant pass, `<ChartEngine>` render SVG `747×360` với Y-ticks `[81, 90, 99, 108, 114]` + `<dl className="sr-only">`; chỉ fail `[single-line-h1]` có sẵn (`100.0px > 72.5px`, 2 dòng). |

*(Đã xem ảnh thực tế `expert-insights-gia-can-ho-tay-ho-2026-393-light.png`, `1440-light.png`, `1440-dark.png` — bố cục bảng, màu nền Dual-Theme, tương phản và `tabular-nums` căn phải sắc nét. Lưu ý ảnh failure của `verify-layout-invariants.mjs` được chụp sau khi settle 300ms nên khi đó `<ChartEngine>` lazy chunk của Recharts vẫn đang hiển thị placeholder `"Đang chuẩn bị biểu đồ…"` hoặc vùng trống khi cuộn/nạp lần đầu.)*

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (chỉ nối thêm `test-article-rendering.ts` vào cuối `web/package.json:14`, giữ nguyên toàn bộ 11 suite trước đó).
- [x] Không thêm `.skip` / `.todo` / tắt check (đã xác nhận bằng `grep -rn` trên cả 7 file source/test của SPEC: `0` kết quả khớp).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (cả 6 nhóm test gọi trực tiếp `computeSafeAreaDomain`, `normalizeArticleContentToMarkdown`, `extractArticlePdfBlocks` và kiểm tra contract file thật).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn (`grep -rn` trả về rỗng trên cả 7 file).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l`, `grep -n` và `git diff -U0`.

*(Lệnh đã chạy: `grep -rn "@ts-ignore\|@ts-expect-error\|eslint-disable\|as any\|\.skip(\|\.todo(" web/src/features/insights/article-markdown-normalizer.ts web/src/lib/seo/geo-markdown.ts web/src/features/insights/components/markdown-blocks.tsx web/src/features/insights/mdx/components/RechartsRenderer.tsx web/src/features/insights/mdx/components/ChartEngine.tsx web/src/features/insights/mdx/components/ArticleReportPdf.tsx web/scripts/test-article-rendering.ts` — exit 0, 0 dòng khớp.)*

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:**
  1. Phải truyền `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome` (và chạy ngoài sandbox) khi gọi `pnpm layout:check` do máy WSL/Linux không cài `msedge` và miniflare cần tạo `/home/namnt/.config/cloudflare/dev-registry/v5`.
  2. `pnpm layout:check --routes=/expert-insights/gia-can-ho-tay-ho-2026` thất bại ở `[single-line-h1]` (6/6 tổ hợp) do quy tắc có sẵn trong `web/scripts/verify-layout-invariants.mjs:357-360` không nằm trong `OWNS`; giữ nguyên `MUST NOT TOUCH` và chờ Architect xử lý ở SPEC riêng.
- **Việc cần Gemini Web (Neon) / Architect review kỹ trong `git diff`:**
  1. **Quy tắc `single-line-h1` cho `/expert-insights/[slug]`:** Xem xét cập nhật `web/scripts/verify-layout-invariants.mjs:357-360` (trong một tác vụ riêng) để cho phép tiêu đề bài phân tích dài hiển thị 2–3 dòng tự nhiên trên Desktop/Mobile.
  2. **`extractArticlePdfBlocks` & `ArticleReportPdf.tsx`:** Kiểm tra hành vi ngắt trang A4 cho bảng dài (chỉ đặt `wrap={false}` ở `tableHeaderRow` và `tableRow`, không đặt ở `tableWrap`), căn lề `IBMPlexMono` cho cột phải và fallback khi chuỗi bảng lồng ký tự `|` hoặc inline markdown.
  3. **`computeSafeAreaDomain` (`RechartsRenderer.tsx:33-60`):** Xác nhận cách làm tròn theo bậc độ lớn (`decimals = 2 | 1 | 0`) và việc giữ cảnh báo console Recharts dev `width(-1)/height(-1)` (vô hại ở SSR/hydration nhưng xuất hiện 1 lần khi `ResponsiveContainer` mount lần đầu) có cần tối ưu ở lần polish sau hay không.
