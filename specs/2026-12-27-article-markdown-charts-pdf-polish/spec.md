# SPEC: Nâng cấp ArticleContentRenderer (GFM Table), ChartEngine/RechartsRenderer & ArticleReportPdf

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-27`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark, kèm route /expert-insights/gia-can-ho-tay-ho-2026)`
> **Ảnh hưởng Prisma/D1:** `Không (không đổi schema hay migration)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Tách SSOT normalizer → cập nhật `geo-markdown.ts` & `ArticleReportPdf.tsx` → nâng cấp `markdown-blocks.tsx`, `RechartsRenderer.tsx`, `ChartEngine.tsx` → viết unit test & kiểm chứng UI/PDF)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Gồm 8 file (2 mới + 6 sửa) có phụ thuộc tuần tự từ lớp chuẩn hóa nội dung dùng chung (`article-markdown-normalizer.ts`) sang cả GEO (`geo-markdown.ts`) và PDF (`ArticleReportPdf.tsx`), kèm chỉnh sửa UI bài viết (`markdown-blocks.tsx`, `ChartEngine.tsx`, `RechartsRenderer.tsx`) cần kiểm chứng tổng thể bằng `pnpm test` + `pnpm build` + `pnpm layout:check`. Dùng **Orchestrator (Neon + Helium)** đảm bảo đồng bộ contract và không xung đột artifact build.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Chuẩn hóa trải nghiệm hiển thị bài viết phân tích theo hướng **Markdown-first** (thay thế nhu cầu dùng `<DataTable>` cho mọi bài mới), khắc phục lỗi trục Y và mù dữ liệu SSR của `<ChartEngine>`, và chấm dứt việc xóa mất bảng/biểu đồ khi người dùng tải báo cáo PDF (`ArticleReportPdf`).

#### 1. Tách lớp chuẩn hóa nội dung dùng chung (SSOT, client-safe) — `web/src/features/insights/article-markdown-normalizer.ts` *(NEW)* & `web/src/lib/seo/geo-markdown.ts`
- Tạo module thuần `web/src/features/insights/article-markdown-normalizer.ts` **không phụ thuộc React, `node:fs`, `projects/` hay `@/config/site`** (chỉ dùng `splitArticleSegments` từ `./components/segment-parser`, `isSafeNavigationHref` từ `@/lib/format`, và `marked` đã có sẵn trong `web/package.json`):
  - `normalizeArticleContentToMarkdown(rawContent: string, options?: { resolveUrl?: (raw: string | null | undefined) => string | null; includeImages?: boolean }): string`:
    - Dịch `<ChartEngine ... />` → tiêu đề + đơn vị + bảng GFM từ mảng JSON `data` (có giải mã entity `&quot;`, `&#39;`, `&apos;`, `&lt;`, `&gt;`, `&amp;`).
    - Dịch `<DataTable ... />` → tiêu đề/mô tả + bảng GFM từ `columns` & `data` (tôn trọng `align`).
    - Dịch `<ExpertInsight ...>...</ExpertInsight>` → blockquote `> ...` (giữ tên chuyên gia nếu có).
    - Dịch `<ProjectHighlight ... />` → danh sách gạch đầu dòng `- **Nhãn:** Giá trị`.
    - Dịch `<SafeImage ... />` / `<ImageGallery ... />` → chỉ xuất ảnh Markdown khi `options?.includeImages !== false` và URL hợp lệ qua `options?.resolveUrl` (hoặc `isSafeNavigationHref`). Khi `includeImages: false` (nhánh PDF), bỏ qua ảnh để tránh in URL trần hoặc gây lỗi CORS.
    - Dịch `<TwoColumn>...</TwoColumn>` → Markdown phẳng đệ quy.
    - Bỏ `<ContactCta />` và `<div ... />`.
  - `export type PdfCellAlign = "left" | "center" | "right"` và `export type ParsedPdfBlock`:
    - `{ kind: "h2" | "h3" | "p" | "quote" | "bullet"; text: string }`
    - `{ kind: "table"; headers: string[]; aligns: PdfCellAlign[]; rows: string[][] }`
  - `extractArticlePdfBlocks(rawContent: string): ParsedPdfBlock[]`:
    - Chạy `normalizeArticleContentToMarkdown(rawContent, { includeImages: false })` rồi phân tách bằng `marked.lexer(normalized, { gfm: true, breaks: false })`.
    - Map token sang `ParsedPdfBlock[]`: `heading` (`depth <= 2` → `h2`, `depth >= 3` → `h3`), `blockquote` → `quote`, `list` (kể cả danh sách lồng/có số thứ tự) → từng `bullet`, `table` → block `{ kind: "table", headers, aligns, rows }`, `paragraph` → `p` (loại bỏ đoạn chỉ chứa ảnh Markdown `![...](...)`, strip markdown inline `**...**`, `*...*`, `` `...` ``, `[label](url)` → `label`).
- Cập nhật `web/src/lib/seo/geo-markdown.ts`:
  - Giữ nguyên chữ ký `export function normalizeArticleContentForGeo(rawContent: string): string` (bảo toàn 100% hợp đồng `verify-seo-release.mjs` và `test-geo-contracts.ts`), ủy quyền trực tiếp sang `normalizeArticleContentToMarkdown(rawContent, { resolveUrl: toSafeAbsoluteHttpUrl, includeImages: true })` và xóa phần code trùng lặp trong `geo-markdown.ts`.

#### 2. Nâng cấp bảng Markdown GFM để thay thế `<DataTable>` — `web/src/features/insights/components/markdown-blocks.tsx`
- Import `cn` từ `@/lib/utils`.
- Trong nhánh `case "table":` (`L179–L221`):
  - Giữ nguyên `<DataTableShell key={key} framed surface="elevated" ...>` (bắt buộc để vượt `test-admin-contracts.mjs:1217-1230` và `test-layout-contracts.mjs:111-155`).
  - Đọc căn lề GFM của từng cột: `const align = cell.align ?? table.align[cIdx]`.
  - Áp lớp căn lề nhất quán cho cả `<th>` và `<td>`:
    - `align === "right"` → `text-right` (trên `<td>` bổ sung `font-medium tabular-nums text-tlc-ink` để số tiền/đơn giá/tỷ lệ thẳng trục tương đương `DataTable.tsx`).
    - `align === "center"` → `text-center`.
    - Mặc định → `text-left`.
  - Thêm `transition-colors hover:bg-tlc-surface/60` trên `<tr>` trong `<tbody>` để đồng bộ thẩm mỹ Editorial v4.

#### 3. Sửa bug trục Y biểu đồ `area` — `web/src/features/insights/mdx/components/RechartsRenderer.tsx`
- Export hàm thuần `computeSafeAreaDomain(data: readonly ChartDatum[], yKey: string): [number, number] | ["auto", "auto"]`:
  - Lọc các giá trị số hữu hạn (`typeof raw === "number" && Number.isFinite(raw)`). Nếu không có giá trị hợp lệ → trả `["auto", "auto"]`.
  - Tính `min`, `max`, `span = max - min`, phần đệm tỷ lệ `pad = span > 0 ? span * 0.15 : Math.max(Math.abs(max) * 0.1, 1)`.
  - **Khóa mốc `0` cho dữ liệu không âm:** nếu `min >= 0`, `lower = Math.max(0, min - pad)` (không bao giờ tụt xuống số âm); chỉ cho phép `lower = min - pad` khi `min < 0`. Cận trên `upper = max + pad`.
  - Làm tròn gọn `lower` (floor) và `upper` (ceil) theo bậc độ lớn (2 chữ số thập phân nếu `span > 0 && span < 1`, 1 chữ số thập phân nếu `span < 10`, số nguyên nếu `span >= 10`) để tick trục Y gọn, tránh số thập phân dài.
- Thay thế `domain={[(min: number) => min - 10, (max: number) => max + 10]}` ở `AreaChart` (`YAxis`) bằng `domain={computeSafeAreaDomain(data, yKey)}`.
- Cập nhật `formatNumericTick` dùng `value.toLocaleString("vi-VN", { maximumFractionDigits: 2 })` để tránh lỗi dấu phẩy động.
- Giữ nguyên trục Y của `BarChart` bắt đầu từ gốc `0` (không bóp méo tỷ lệ chiều cao cột).

#### 4. Cung cấp dữ liệu SSR cho crawler & screen reader — `web/src/features/insights/mdx/components/ChartEngine.tsx`
- Đổi thẻ bọc ngoài từ `<div>` sang `<figure>` (giữ nguyên `ref={containerRef}` và toàn bộ class Editorial v4).
- Ngay bên trong `<figure>` (sau khung biểu đồ), luôn render dữ liệu dạng ngữ nghĩa ẩn trực quan (`sr-only`) để có mặt 100% trong SSR HTML:
  - `<p className="sr-only">Dữ liệu biểu đồ {title}{unit ? \` (Đơn vị: ${unit})\` : ""}</p>`
  - `<dl className="sr-only">` liệt kê từng điểm `{datum[xKey]}` trong `<dt>` và giá trị đã format (kèm `unit` nếu có) trong `<dd>`.
- **Ràng buộc chống bẫy test (bắt buộc):** Tuyệt đối **không** đặt thẻ `<table>` hay `<Table>` trong `ChartEngine.tsx` (vì `web/scripts/test-layout-contracts.mjs:123,151-154` bắt buộc mọi file `.tsx` public có `<table>` phải bọc `<DataTableShell>`). Dùng `<dl className="sr-only">` vừa chuẩn accessibility vừa pass 100% contract test.

#### 5. Render đủ bảng, biểu đồ (dạng bảng số liệu), tiêu đề phụ & danh sách trong PDF — `web/src/features/insights/mdx/components/ArticleReportPdf.tsx`
- Thay `extractReadableBlocks` bằng `extractArticlePdfBlocks(rawContent)` từ `@/features/insights/article-markdown-normalizer`.
- Bổ sung styles trong `StyleSheet.create` dùng **100% hằng từ `EXPORT_PALETTE` / `EXPORT_RADIUS`** (`@/lib/export/brand-contract`, giữ nguyên `PdfDocumentShell`, không chèn `/cdn-cgi/image`):
  - `heading3`, `bulletText`.
  - `tableWrap` (viền `0.6`, màu `EXPORT_PALETTE.border`, `marginVertical: 8`), `tableHeaderRow` (nền `EXPORT_PALETTE.canvas`, `borderBottomWidth: 0.8`), `tableRow`, `tableRowAlt` (zebra nhẹ bằng `EXPORT_PALETTE.canvas` hoặc nền trắng xen kẽ), `tableHeaderCell`, `tableCell` (`fontSize: 7.8`), `tableCellRight` (`fontFamily: PDF_FONT_MONO`, `textAlign: "right"`), `tableCellCenter` (`textAlign: "center"`).
- Render đầy đủ các loại `ParsedPdfBlock`:
  - `h2`, `h3`, `p`, `quote` (`wrap={false}`), `bullet` (`• ...`).
  - `table`: cột đầu `flex: block.headers.length >= 3 ? 1.5 : 1`, các cột sau `flex: 1`; áp căn lề theo `block.aligns[cIdx]`. Đặt `wrap={false}` trên **từng `tableHeaderRow` và `tableRow`**, **không** đặt `wrap={false}` trên `tableWrap` để bảng dài tự sang trang A4 mượt mà.

#### 6. Unit & Contract Tests — `web/scripts/test-article-rendering.ts` *(NEW)* & `web/package.json`
- Tạo `web/scripts/test-article-rendering.ts` và nối `&& tsx --test scripts/test-article-rendering.ts` vào cuối `scripts.test` trong `web/package.json` (giữ nguyên toàn bộ 11 bộ test cũ). Phủ đủ **6 nhóm test case**:
  1. `computeSafeAreaDomain`: dữ liệu biên độ nhỏ không âm (`4.2 – 4.8`) không tụt xuống số âm và không giãn `±10`; dữ liệu giá lớn (`85 – 165`, `8.5e9 – 12.5e9`); dữ liệu có số âm (dòng tiền ròng âm cho phép cận dưới âm); mảng giá trị bằng nhau; mảng rỗng trả `["auto", "auto"]`.
  2. `normalizeArticleContentToMarkdown`: giữ đầy đủ hành vi chuẩn hóa `<ChartEngine>`, `<DataTable>`, `<ExpertInsight>`, `<ProjectHighlight>`, `<TwoColumn>`, bỏ `<ContactCta>` / `<div/>`, và tôn trọng `includeImages: false` (không xuất ảnh Markdown trong nhánh PDF).
  3. `extractArticlePdfBlocks`: trích xuất đúng `h2`, `h3`, `p`, `quote`, `bullet` và block `table` (đủ `headers`, `aligns`, `rows`) từ cả bảng Markdown GFM thuần lẫn `<DataTable>` và `<ChartEngine>` (không còn xóa mất dữ liệu bảng/biểu đồ).
  4. Static contract `markdown-blocks.tsx`: giữ `<DataTableShell`, đọc `table.align` / `cell.align`, áp `text-right` và `tabular-nums` cho cột số căn phải.
  5. Static contract `ChartEngine.tsx`: dùng `<figure>` và `<dl className="sr-only">` cho SSR, không chứa thẻ `<table>` trần.
  6. Static contract `ArticleReportPdf.tsx`: dùng `extractArticlePdfBlocks`, dùng `EXPORT_PALETTE`/`PdfDocumentShell`, render block `table` với `wrap={false}` ở từng row, không chứa `/cdn-cgi/image`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **Chưa xóa** `web/src/features/insights/mdx/components/DataTable.tsx` và nhánh `case "DataTable"` trong `custom-tag-renderer.tsx` (giữ tương thích ngược cho bài seed `0002_seed_initial_articles.sql` và dữ liệu mock hiện có).
- Không sửa `web/src/lib/mocks/insights.ts`, `web/prisma/*`, `web/pnpm-lock.yaml`, hoặc các file test cũ.
- Không thêm npm dependency mới (tái sử dụng `marked` và `recharts` đã cài).
- Không bổ sung khối sơ đồ mới (```` ```flow ```` / Mermaid) trong SPEC này.
- Không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; toàn bộ module mới phải chạy sạch trên cả `workerd` lẫn trình duyệt (client PDF bundle).
- [ ] **D1 & Prisma 7:** *(Không áp dụng — SPEC này không truy vấn hay sửa schema D1.)*
- [ ] **Bảo mật & RBAC:** *(Không thêm mutation/admin endpoint; mọi URL trong `article-markdown-normalizer.ts` phải đi qua `isSafeNavigationHref` / `resolveUrl`, chặn `javascript:` và `//`.)*
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Giữ nguyên token `--tlc-*`, `<DataTableShell framed surface="elevated">`, `tabular-nums`, bo góc `0px`/`4px`; không phá vỡ bất kỳ bất biến bố cục nào trên 393px / 480px / 1440px (Light & Dark); PDF giữ nguyên Light Mode cố định thông qua `EXPORT_PALETTE` & `PdfDocumentShell`.
- [x] **SEO & Editorial Gate:** Không làm gãy `normalizeArticleContentForGeo` trong `geo-markdown.ts`, `test-geo-contracts.ts`, `verify-seo-release.mjs`, `test-export-contracts.mjs`, `test-layout-contracts.mjs`, `test-admin-contracts.mjs`, hay `test-media-pipeline.ts`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 làn (`Orchestrator`: Planner **Neon** + Executor **Helium**). Không chạy nhiều `pnpm build` song song trên cùng workspace.

### Lane 1 — `@article-markdown-charts-pdf`
- **OWNS (chỉ được sửa/tạo đúng 8 file sau — 2 mới + 6 sửa):**
  - *Tạo mới (2 file):*
    - `web/src/features/insights/article-markdown-normalizer.ts` *(NEW)*
    - `web/scripts/test-article-rendering.ts` *(NEW)*
  - *Chỉnh sửa (6 file):*
    - `web/src/lib/seo/geo-markdown.ts`
    - `web/src/features/insights/components/markdown-blocks.tsx`
    - `web/src/features/insights/mdx/components/RechartsRenderer.tsx`
    - `web/src/features/insights/mdx/components/ChartEngine.tsx`
    - `web/src/features/insights/mdx/components/ArticleReportPdf.tsx`
    - `web/package.json` *(chỉ nối thêm `&& tsx --test scripts/test-article-rendering.ts` vào `scripts.test`)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài 8 file `OWNS` ở trên (bao gồm `DataTable.tsx`, `custom-tag-renderer.tsx`, `web/prisma/*`, `web/pnpm-lock.yaml`, và toàn bộ 11 file test cũ).
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Đủ 2 file mới và 6 file sửa khớp 100% hợp đồng kỹ thuật ở Mục 2.1.
  - Vượt qua toàn bộ 6 nhóm test trong `web/scripts/test-article-rendering.ts` cùng toàn bộ lệnh nghiệm thu tại Mục 5 (bao gồm `pnpm layout:check`).
  - Báo cáo `[done]` kèm danh sách `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-27-article-markdown-charts-pdf-polish/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo `git status --short` chỉ chứa các file trong danh sách 8 file `OWNS` + `specs/2026-12-27-article-markdown-charts-pdf-polish/report.md` *(nếu SPEC 1 chưa commit, ghi rõ ranh giới file của SPEC này)*.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`** vì `ripgrep` chưa được cài sẵn trên `PATH`.
- [x] **Test mới cho tính năng này:** `cd web && tsx --test scripts/test-article-rendering.ts` (được tích hợp trực tiếp vào `pnpm test`) phải pass đủ 6 nhóm test case tại Mục 2.1.6; đồng thời `test-geo-contracts.ts`, `test-export-contracts.mjs`, `test-layout-contracts.mjs`, `test-admin-contracts.mjs` và `test-media-pipeline.ts` giữ nguyên 100% PASS.
- [x] **UI Public đổi (`pnpm layout:check`):** Bắt buộc chạy:
  ```bash
  cd web && pnpm layout:check && pnpm layout:check --routes=/expert-insights/gia-can-ho-tay-ho-2026
  ```
  để đo đủ 6 bất biến vật lý + 0 lỗi runtime/hydration trên cả 6 tổ hợp viewport/theme (`393px / 480px / 1440px` × Light & Dark), đặc biệt trên trang bài viết chi tiết có bảng và biểu đồ `ChartEngine`.
- [ ] **Prisma schema đổi:** Không áp dụng (SPEC này không sửa schema/migration).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` thuộc phạm vi SPEC này đều nằm trong danh sách 8 file `OWNS` (và `specs/2026-12-27-article-markdown-charts-pdf-polish/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật (không có kết luận định tính không kèm bằng chứng).

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-27-article-markdown-charts-pdf-polish/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (bao gồm cả pnpm layout:check và pnpm layout:check --routes=/expert-insights/gia-can-ho-tay-ho-2026) và ghi đầy đủ kết quả vào specs/2026-12-27-article-markdown-charts-pdf-polish/report.md.
```
