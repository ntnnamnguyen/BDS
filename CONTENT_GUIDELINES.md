# CONTENT_GUIDELINES.md — Quy chuẩn Viết bài Markdown & Trực quan hóa (SEO · GEO · PDF)

> **Áp dụng cho:** Toàn bộ bài viết phân tích (`/expert-insights/[slug]`) do người biên tập hoặc AI Agent (Antigravity, MCP Content Agent) soạn thảo cho **Hồ Sơ Chung Cư**.
> **Đồng bộ kỹ thuật với:** `DESIGN_SYSTEM.md` (Editorial v4), `AGENTS.md` §5, `web/src/features/insights/editorial.ts`, `web/src/features/insights/article-markdown-normalizer.ts`, `web/src/lib/seo/geo-markdown.ts`, `web/src/features/insights/mdx/components/ArticleReportPdf.tsx`.

---

## 1. Hợp đồng Metadata & Cổng xuất bản (`isPostIndexable`)

Bài viết chỉ được xuất bản ở trạng thái `indexable: true` (lập chỉ mục Google, vào `sitemap.xml`, `/llms.txt`, `/llms-full.txt`, và `/expert-insights/[slug].md`) khi vượt qua toàn bộ ràng buộc của `getPostIndexabilityIssues()` (`web/src/features/insights/editorial.ts`) và `updateArticleInputSchema` (`web/src/features/insights/schemas.ts`):

| Trường | Ràng buộc bắt buộc | Chuẩn biên tập cho SEO / GEO / PDF |
| :--- | :--- | :--- |
| `title` | 3–200 ký tự | **Khuyến nghị 42–68 ký tự.** `PostLayout` tự render làm `<h1>` duy nhất; giữ độ dài gọn để không vượt quá **2 dòng trên Desktop** và **3 dòng trên Mobile** (`verify-layout-invariants.mjs`). |
| `slug` | Regex `^[a-z0-9]+(?:-[a-z0-9]+)*$` | Không dấu, ngắn gọn, chứa thực thể/từ khóa chính (ví dụ: `phap-ly-chung-cu-tay-ho-2026`). |
| `category` | Đúng 1 trong 6 giá trị: `Thị trường`, `Đầu tư`, `Quy hoạch`, `Pháp lý`, `Phong thủy`, `Phong cách sống` | Nếu tiêu đề/chuyên mục thuộc nhóm **Pháp lý · Tài chính · Thuế · Lãi suất**, **bắt buộc có `reviewer`** (nếu thiếu sẽ bị chặn xuất bản với mã `ARTICLE_EDITORIAL_GATE_FAILED`). |
| `excerpt` | Không rỗng, tối đa 600 ký tự | **Khuyến nghị 130–160 ký tự** cho meta description và thẻ xem trước bài viết. |
| `summary` | **Tối thiểu 40 ký tự**, tối đa 2.000 ký tự | **Khuyến nghị 2–3 câu chốt kết luận trực diện.** Hiển thị ở hộp **TL;DR 30 giây** trên Web + PDF và đầu bài trong GEO `.md`. |
| `methodology` | **Tối thiểu 20 ký tự**, tối đa 2.000 ký tự | Nêu rõ phạm vi mẫu, mốc thời gian khảo sát, công thức hoặc tiêu chí đối chiếu; tách bạch dữ kiện đã kiểm chứng với giả định/dự báo. |
| `author` / `authorUrl` | Bắt buộc đủ cả 2 trường | Ví dụ: `Nguyễn Thế Nam` và `/about` (chấp nhận URL `https://...` hoặc đường dẫn nội bộ `/...`). |
| `reviewer` / `reviewerUrl` | Bắt buộc có `reviewer` với nội dung YMYL (pháp lý, tài chính, thuế, lãi suất) | Ví dụ: `Ban thẩm định Hồ Sơ Chung Cư` và `/methodology`. |
| `sources[]` | **Tối thiểu 1 nguồn**, tối đa 30 nguồn; URL phải là `http(s)://` | Đầy đủ `title`, `url`, khuyến nghị bổ sung `publisher`, `publishedAt`, `accessedAt` (`YYYY-MM-DD`). Xuất trực tiếp vào Schema `Article.citation`, GEO và cuối trang PDF. |

---

## 2. Cấu trúc văn bản, Ngân sách GEO & Phễu liên kết

### 2.1. Phân cấp tiêu đề & Mục lục (TOC)
- **Cấm dùng `# H1`** trong cột `content` (tránh trùng `<h1>` với `PostLayout`).
- Dùng **`## H2`** cho 4–7 phần nội dung chính — hệ thống tự trích xuất các mục `H2` vào thanh Mục lục (`extractArticleHeadings` trong `ArticleContentRenderer.tsx`).
- Dùng **`### H3`** cho tiểu mục con và tiêu đề ngay phía trên bảng GFM (hiển thị chuẩn `heading3` trong PDF, không làm loãng TOC). Hạn chế dùng `#### H4`.

### 2.2. Ngân sách "10.000 ký tự vàng" cho AI Search (`/llms-full.txt`)
- `web/src/lib/seo/geo-markdown.ts` đặt trần **`MAX_LLMS_FULL_ARTICLE_CHARS = 12_000`** cho mỗi bài trong `/llms-full.txt` (bài dài hơn sẽ bị rút gọn kèm link đọc toàn văn tại `/expert-insights/[slug].md`).
- **Quy tắc cho AI Agent:** Đặt luận điểm cốt lõi, bảng số liệu quan trọng nhất và kết luận hành động trong **10.000 ký tự đầu tiên** (hoặc viết cô đọng trong khoảng 6.000–11.500 ký tự).

### 2.3. Copy Minimalism & Chống dữ liệu lỗi thời (Anti-Stale-Data)
- Viết câu trực diện, đoạn văn 2–4 dòng; ưu tiên bảng hoặc danh sách thay cho đoạn tường thuật dài.
- Mọi số liệu biến động (**giá bán, đơn giá/m², lãi suất, giá thuê, phí dịch vụ**) bắt buộc ghi rõ **mốc thời điểm khảo sát** (ví dụ `tháng 12/2026` hoặc `Quý 4/2026`) và tách rõ giữa **dữ kiện gốc** với **ước tính/kịch bản**.

### 2.4. Phễu liên kết nội bộ (Deep-Link Funnel)
- Mỗi bài viết nên gắn 1–3 liên kết nội bộ tự nhiên bằng đường dẫn gốc tương đối (`markdown-inline.tsx` tự render bằng Next.js `<Link>`, không dùng URL đầy đủ cho link nội bộ):
  - Hồ sơ dự án: `/projects/<slug>`
  - Mô phỏng dòng tiền dự án: `/projects/<slug>?tab=financial-lab`
  - Công cụ tính dòng tiền & Stress-Test: `/analysis` hoặc `/analysis?mode=reverse`
  - Ma trận so sánh dự án: `/projects/compare` (hoặc `/projects/compare?slugs=slug-1,slug-2`)
  - Khung thẩm định 6 mốc pháp lý: `/methodology`

---

## 3. Quy chuẩn 4 nhóm thành phần trực quan

### 3.1. Bảng số liệu — Bắt buộc dùng Markdown GFM (Cấm `<DataTable>` cho bài mới)
`markdown-blocks.tsx` đã tự bọc bảng Markdown GFM trong `<DataTableShell framed surface="elevated">` và hỗ trợ căn lề chuẩn; `ArticleReportPdf.tsx` cũng tự render bảng GFM thành bảng PDF có phân trang từng dòng. Do đó **không dùng thẻ `<DataTable/>` cho bất kỳ bài viết mới nào** *(chỉ giữ trong renderer để tương thích ngược dữ liệu cũ)*.

- **Quy tắc căn lề (đồng bộ cả Web và PDF):**
  - Cột chữ / mô tả: `:---` (căn trái).
  - Cột phân loại / trạng thái ngắn: `:---:` (căn giữa).
  - **Cột số tiền, đơn giá, diện tích, tỷ lệ %, mốc pháp lý:** **bắt buộc dùng `---:`** (căn phải). Trên Web tự bật `tabular-nums` + chữ đậm `text-tlc-ink`; trên PDF tự dùng `IBMPlexMono` căn phải.
- **Quy tắc kích thước cho Mobile (`393px`) & A4 dọc (`ArticleReportPdf`):**
  - **Tối đa 4–5 cột** (cột đầu tự nhận tỷ lệ rộng hơn `flex: 1.5` trên PDF khi bảng có từ 3 cột trở lên).
  - Đặt tiêu đề bảng bằng một dòng `### Tên bảng (Mốc thời điểm)` ngay phía trên bảng.
  - Không xuống dòng trong ô bảng; nếu văn bản có dấu `|`, bắt buộc escape thành `\|`.

```markdown
### So sánh đơn giá tham chiếu khu vực Tây Hồ Tây (Quý 4/2026)

| Dự án | Phân khúc | Đơn giá (tr/m²) | Pháp lý gốc |
| :--- | :---: | ---: | :---: |
| Starlake The Prime — K8CT1 | Cao cấp | 115 – 130 | 5/6 mốc |
| The Heritage West Lake | Hạng sang | 150 – 175 | 6/6 mốc |
```

---

### 3.2. Biểu đồ số liệu — `<ChartEngine>`
Chỉ dùng `<ChartEngine>` khi biểu đồ giúp người đọc nhận ra **xu hướng theo thời gian** hoặc **cơ cấu tỷ trọng** nhanh hơn bảng số. Với dữ liệu đa chiều nhiều cột, dùng bảng GFM.

- **3 loại biểu đồ được hỗ trợ (`RechartsRenderer.tsx`):**
  - `type="area"`: Biến động theo trục thời gian (giá bán theo năm/quý, lãi suất, lợi suất). Trục Y tự tính biên độ qua `computeSafeAreaDomain` (khóa cận dưới `>= 0` cho dữ liệu không âm, đệm 15% biên độ).
  - `type="bar"`: So sánh trực tiếp 3–7 hạng mục độc lập (trục Y luôn bắt đầu từ `0`).
  - `type="pie"`: Cơ cấu tỷ trọng tổng bằng `100%` (**tối đa 5 lát cắt** khớp đúng 5 biến màu `COLORS` trong `ChartEngine.tsx`).
- **Quy tắc cú pháp bắt buộc:**
  - Thuộc tính `data` bọc bằng **nháy đơn `'...'`**, bên trong là **JSON hợp lệ dùng nháy kép `"..."`**.
  - Giá trị của `yKey` phải là **số thuần (`number`)**, tuyệt đối không chèn đơn vị vào giá trị (đưa đơn vị vào thuộc tính `unit="..."`).
  - Không cần viết lại bảng số trùng lặp ngay dưới biểu đồ: trên Web đã có `<dl className="sr-only">` trong `<figure>` cho SSR/crawler, còn GEO `.md` và PDF tự dịch `<ChartEngine>` thành bảng số liệu chuẩn qua `article-markdown-normalizer.ts`.

```markdown
<ChartEngine
  type="area"
  title="Diễn biến đơn giá căn hộ thứ cấp Tây Hồ (2023–2026)"
  xKey="year"
  yKey="price"
  unit="tr/m²"
  data='[{"year":"2023","price":85},{"year":"2024","price":105},{"year":"2025","price":128},{"year":"2026","price":145}]'
/>
```

---

### 3.3. Sơ đồ quy trình, luồng pháp lý & cây quyết định
- **Cấm tuyệt đối:**
  - Sơ đồ vẽ bằng ký tự ASCII / box-drawing trong code block (vỡ khung trên Mobile `393px`, sai chuẩn Editorial v4, xấu trên PDF).
  - Tệp SVG (`image/svg+xml`) — bị chặn cứng ở cả UI và `media-validation.ts`.
  - Mã Mermaid thô (renderer không parse Mermaid, sẽ hiện thành chữ thuần).
- **Quy chuẩn 2 tầng:**
  1. **Tầng 1 — Quy trình tuần tự & cây quyết định (Mặc định):** Dùng danh sách đánh số có cấu trúc (`1.` → `6.`) cho các bước tuần tự (quy trình kiểm tra pháp lý, các mốc giải ngân HTLS), hoặc **bảng GFM `Điều kiện | Phương án phù hợp | Rủi ro cần lưu ý`** cho cây quyết định. Hiển thị sạch 100% trên Web Light/Dark, GEO `.md` và PDF.
  2. **Tầng 2 — Sơ đồ quan hệ phức tạp nhiều nhánh (ví dụ luồng tiền 3 bên CĐT – Ngân hàng – Khách mua):** Dựng ngoại tuyến theo hệ màu **Gallery Pine & Bronze Light Mode** (`#F5F3EE` canvas, `#FFFFFF` card, `#DED9CE` border, `#183930` Pine, `#8E6338` Bronze, font Hanken Grotesk / Newsreader) → xuất ảnh raster **WebP/PNG `2x`** → tải lên R2 (`/api/media/...`). **Bắt buộc đặt ngay dưới ảnh 1 khối tóm tắt 3–5 gạch đầu dòng hoặc bảng GFM** mô tả lại từng luồng để bản PDF (`includeImages: false`) và AI Search dạng text không bị mất thông tin.

---

### 3.4. Ảnh bản vẽ mặt bằng, bản đồ quy hoạch & ảnh thực địa
- **Định dạng & chất lượng (`media-validation.ts`, `test-media-pipeline.ts`):**
  - Chỉ dùng ảnh raster **`WebP`, `PNG`, `JPEG`, `AVIF`** (tối đa 15 MB; ảnh bản vẽ mặt bằng/quy hoạch giữ độ phân giải cao tối đa 3600px cạnh dài để người mua zoom rõ kích thước).
  - URL ảnh chỉ chấp nhận đường dẫn R2 nội bộ `/api/media/...` hoặc `https://...` đã xác nhận quyền sử dụng (tuyệt đối không dùng `//` hay nguồn chưa rõ bản quyền).
- **Cách nhúng bắt buộc để bật Modal Zoom (`SafeImage`):**
  - Với ảnh Markdown `![alt](src)`: **luôn đặt trên 1 đoạn riêng hoàn toàn** (có dòng trống trước và sau) để `markdown-blocks.tsx` tự render bằng `<SafeImage>` hỗ trợ phóng to. Tuyệt đối không đặt ảnh giữa câu văn (sẽ rơi về `<img>` nhỏ không zoom được).
  - Khi cần hiển thị chú thích nguồn & thời điểm khảo sát (`caption`) dưới ảnh, dùng `<SafeImage src="..." alt="..." caption="..." />`.
- **Quy tắc "Cặp dữ liệu văn bản" cho mọi bản vẽ:**
  - `alt` phải mô tả thông số cụ thể (loại căn, diện tích, hướng, khu vực), không viết chung chung như `"Mặt bằng"`.
  - **Bắt buộc kèm 1 bảng GFM thông số cốt lõi ngay bên dưới ảnh bản vẽ** để khi xuất PDF (ẩn ảnh) hoặc GEO `.md`, người đọc và AI Search vẫn đọc đủ 100% thông số kỹ thuật.

```markdown
<SafeImage
  src="/api/media/mat-bang-k8ct1-2pn-plus.webp"
  alt="Mặt bằng căn 2PN+ trục 05 tòa K8CT1 Starlake, 86 m² thông thủy, ban công Đông Nam"
  caption="Mặt bằng điển hình căn 2PN+ trục 05 (tài liệu tham khảo CĐT, cập nhật 12/2026)."
/>

| Thông số mặt bằng | Giá trị | Ghi chú thẩm định |
| :--- | ---: | :--- |
| Diện tích thông thủy / tim tường | 86,0 / 94,2 m² | Tỷ lệ hao hụt 8,7% |
| Hướng cửa / ban công | Tây Bắc / Đông Nam | Tránh nắng Tây buổi chiều |
| Không gian đa năng (+1) | 7,5 m² | Đủ bố trí phòng làm việc |
```

---

## 4. Ma trận thành phần: Cho phép · Hạn chế · Cấm

| Thành phần | Trạng thái | Hiển thị Web | Xuất GEO (`.md`) | Xuất PDF A4 |
| :--- | :---: | :--- | :--- | :--- |
| Markdown chuẩn (`##`, `###`, danh sách, `>`, bảng GFM) | **Ưu tiên tối đa** | Editorial v4 + `DataTableShell` | Nguyên bản 100% | Render đủ (`h2`/`h3`/`p`/`quote`/`bullet`/`table`) |
| `<ChartEngine />` (`area` / `bar` / `pie`) | **Cho phép** (có kiểm soát) | Recharts + `<dl className="sr-only">` SSR | Tự dịch thành bảng GFM | Tự dịch thành bảng PDF |
| `<ExpertInsight name="...">...</ExpertInsight>` | **Cho phép** (1–2 khối/bài) | Hộp nhận định nổi bật | Tự dịch thành blockquote `>` | Hộp trích dẫn viền Bronze |
| `<ProjectHighlight items='...' />` | **Cho phép** (tối đa 1 khối/bài) | Lưới thẻ KPI 2–4 chỉ số | Danh sách `- **Nhãn:** Giá trị` | Danh sách gạch đầu dòng |
| Ảnh Markdown độc lập / `<SafeImage />` | **Cho phép** (bản vẽ bắt buộc kèm bảng GFM) | `SafeImage` có modal zoom | `![alt](absoluteUrl)` | Tự ẩn (`includeImages: false`) |
| `<ImageGallery />`, `<TwoColumn>`, `<ContactCta />` | **Hạn chế** | Render UI bình thường | Phẳng hóa (`ContactCta` bị ẩn) | Ẩn ảnh & `ContactCta` |
| `<DataTable />` | **Cấm cho bài mới** | Legacy tương thích ngược | Dịch thành GFM | Dịch thành bảng PDF |
| `# H1` trong thân bài, ASCII diagram, Mermaid thô, HTML `<table>`/`<div>`, ảnh `.svg` | **Cấm tuyệt đối** | Phá layout / lỗi bảo mật / sai ngữ nghĩa | Gây nhiễu AI Search | Vỡ bố cục PDF |

---

## 5. Checklist tự kiểm tra bắt buộc (Pre-Publish / AI Agent Gate)

Trước khi lưu hoặc xuất bản bài viết, người biên tập / AI Agent phải xác nhận đủ 5 điểm sau:

1. **Đạt cổng `isPostIndexable`:** Đủ `category` hợp lệ, `excerpt`, `summary` (>= 40 ký tự), `methodology` (>= 20 ký tự), `author` + `authorUrl`, ít nhất 1 nguồn `http(s)://`, và có `reviewer` nếu nội dung liên quan Pháp lý / Tài chính / Thuế / Lãi suất.
2. **Tiêu đề & Cấu trúc sạch:** `title` gọn (42–68 ký tự); không có `# H1` trong `content`; 4–7 mục `## H2`; không dùng `<DataTable />`, không dùng sơ đồ ASCII, Mermaid thô hay ảnh `.svg`.
3. **Bảng & Biểu đồ đúng chuẩn:** Mọi bảng GFM tối đa 5 cột và căn phải `---:` cho cột số; mọi `<ChartEngine>` có JSON `data` hợp lệ với giá trị `yKey` kiểu `number` thuần và `unit` tách riêng.
4. **Độc lập với hình ảnh (Text-Complete):** Khi ẩn toàn bộ ảnh (chế độ PDF A4 / AI crawler), bài viết vẫn giữ nguyên 100% số liệu, mốc thời gian khảo sát và kết luận.
5. **Tối ưu GEO & Phễu chuyển đổi:** Kết luận và bảng dữ liệu trọng tâm nằm trong 10.000 ký tự đầu; có 1–3 liên kết nội bộ (`/projects/...`, `/analysis`, `/projects/compare`, `/methodology`).
