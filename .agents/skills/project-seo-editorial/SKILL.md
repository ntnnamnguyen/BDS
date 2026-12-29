---
name: project-seo-editorial
description: >-
  Use when authoring, rewriting, or SEO-auditing Hanoi apartment project dossiers
  (`/projects/[slug]`) on Hồ Sơ Chung Cư to target Blue Ocean (low-Ads, high-trust)
  buyer queries—legal verification, risks/cons, hidden operating costs, real site
  progress, floor-plan stacks, and cashflow—instead of colliding with Red Ocean
  Google Ads and property portal keywords. Pairs with `ingest-project-draft`.
---

# Project SEO Editorial (Trang dự án `/projects/[slug]`)

## Mục tiêu & Phạm vi

Quy trình biên tập và tối ưu SEO **chỉ dành riêng cho trang chi tiết dự án `/projects/[slug]`** theo chiến lược **né vùng Đỏ (Google Ads / sàn lớn) — đánh vùng Xanh (thẩm định độc lập & Information Gain)**:

- **Áp dụng cho:** `name`, `seoTitle`, `seoDescription`, `description`, `analysis` (`pros`, `cons`, `notSuitableFor`, `faq`), `expectedYield` / `yieldAssumptions`, tiêu đề `<h2>` & nội dung của 9 Project Blocks, tên file & `altText` của media, và kế hoạch 2–3 bài vệ tinh Hub–Spoke.
- **Không chồng chéo với:**
  - `CONTENT_GUIDELINES.md`: dành cho bài viết Markdown tại `/expert-insights/[slug]`.
  - `.agents/skills/ingest-project-draft/SKILL.md`: quy trình kỹ thuật đọc thư mục local → upload R2 → nạp MCP.

**Tài liệu mẫu & bảng tra cứu chi tiết:** [references/blue-ocean-templates.md](./references/blue-ocean-templates.md)

---

## Nguyên tắc bất di bất dịch (Hard Guardrails)

1. **Không bịa dữ liệu:** Tuyệt đối không tự tạo số hiệu văn bản pháp lý, giá bán, ngày bàn giao, lợi suất cho thuê, hoặc gói HTLS. Dữ liệu thiếu phải ghi rõ là chưa công bố / chờ khảo sát.
2. **Né vùng Đỏ ở vị trí đắt giá nhất (`seoTitle`):** Không đặt `Bảng giá`, `Chính sách bán hàng`, `Mở bán`, `Ưu đãi khủng`, `Chiết khấu`, `Mua bán` làm góc định vị chính của `seoTitle` (đây là vùng dày đặc Google Ads của đại lý F1 và các trang rao vặt lớn).
3. **Cấm văn brochure / sáo rỗng:** Không dùng `đẳng cấp thượng lưu`, `kết nối đa chiều`, `tâm điểm tinh hoa`, `kiệt tác`, `cơ hội vàng`, `biểu tượng sống` — thay bằng số liệu và chứng cứ cụ thể (xem bảng Anti-Hype ở tài liệu tham chiếu).
4. **Tuân thủ ràng buộc thực tế của mã nguồn `web/`:**
   - `web/src/app/(public)/layout.tsx` tự ghép hậu tố ` | Hồ Sơ Chung Cư` (+17–18 ký tự) vào `title` → **`seoTitle` bắt buộc ≤ 42 ký tự** để tổng hiển thị ≤ 60 ký tự, tránh Google cắt chữ hoặc viết lại.
   - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx` cắt `description` trên Hero bằng `line-clamp-2 sm:line-clamp-3` (~200–250 ký tự) → **2 câu đầu `description` bắt buộc ≤ 220 ký tự** theo nguyên tắc Kim tự tháp ngược.
   - `ProjectHeaderSection.tsx` hiển thị trực tiếp `notSuitableFor[0]` (fallback `cons[0]`) làm dải **Lưu ý nhanh** ngay dưới 3 ô KPI → **`notSuitableFor[0]` bắt buộc ≤ 120 ký tự**, chạm đúng điểm nghẽn quyết định.
   - `web/src/app/(public)/projects/[slug]/page.tsx` tự gán `noindex` và tắt `RealEstateListing` / `FAQPage` JSON-LD nếu dự án chưa đạt `isProjectComplete` hoặc chưa `PUBLISHED`; `ProjectSalesPolicy` chỉ xuất vào JSON-LD khi `status === "ACTIVE"` (xem `web/src/lib/seo/json-ld.ts`).
   - `RealEstateListing` JSON-LD (SPEC P0) chỉ xuất `GeoCoordinates` từ tọa độ chính xác (`approximate !== true` hoặc block `LOCATION`) và gom tối đa 6 ảnh raster sạch (ưu tiên `thumbnailUrl` → ảnh thực địa `TIMELINE_PROGRESS` → `IMAGE_GALLERY` `actual` → `render`).
   - `analysis.faq` (SPEC P1) không bắt buộc trong `isProjectComplete`, tự động hiển thị tại `<ProjectFaqSection />` (`#project-faq`), `/projects/[slug].md`, Public MCP (`faq` top-level) và Schema.org `FAQPage` riêng (semantic markup cho AI Search / Knowledge Graph / People Also Ask — **không** kỳ vọng FAQ rich results do Google đã thu hẹp từ tháng 08/2023).
   - **Cảnh báo ghi đè MCP:** `update_project_draft` ghi đè nguyên object `metadata.analysis` → bắt buộc gửi đủ `pros`, `cons`, `investmentTarget`, `notSuitableFor` và `faq` hiện có mỗi khi cập nhật `analysis` để tránh mất dữ liệu.

---

## Quy trình 5 bước

### Bước 1 — Phân tầng từ khóa (Red Ocean vs. 5 trục Blue Ocean)

Trước khi viết `seoTitle` và `<h2>`, lập nhanh bảng 2 cột từ chính dữ liệu thật trong hồ sơ dự án:

- **Vùng Đỏ (né làm trọng tâm Title):** `<tên dự án>`, `bảng giá <tên>`, `chính sách bán hàng <tên>`, `mua bán căn hộ <khu vực>`.
- **5 trục Vùng Xanh (chọn 3–5 trục có bằng chứng gốc):**
  1. **Pháp lý & số hiệu văn bản:** đủ điều kiện bán chưa, có thế chấp không, ngân hàng bảo lãnh, bán cho NNN, mã văn bản gốc (`.../SXD-QLN`, GCN QSDĐ).
  2. **Nhược điểm & chi phí ẩn:** phí quản lý chưa gồm tiện ích gì, quyền mở tiện ích cho khách ngoài, điều khoản cọc/48h, thiếu gói HTLS 0%, tuyến đường chưa thông xe.
  3. **Tiến độ thực tế theo tháng:** ảnh flycam/thực địa mới nhất kèm ngày chụp (`dd/mm/yyyy` hoặc `Txx/yyyy`).
  4. **Mặt bằng, mật độ & dòng tiền đặc thù:** mật độ căn/sàn, thang máy, tỷ lệ chỗ đỗ ô tô, trục nào áp dụng giãn tiến độ.
  5. **So sánh quyết định:** dự án kế cận cùng CĐT, cùng phân khu hoặc cùng tầm giá.

### Bước 2 — Soạn Metadata theo Ngân sách độ dài cứng

| Trường dữ liệu | Giới hạn cứng | Nguyên tắc viết |
| :--- | :--- | :--- |
| `name` (`<h1>` công khai) | Ngắn gọn, **≤ 28 ký tự** (`AGENTS.md`) | Tên chuẩn + mã phân khu (ví dụ `Starlake K8CT1` hoặc tên gốc đã khóa nếu dài vừa đủ). |
| `seoTitle` | **≤ 42 ký tự** *(tổng ≤ 60 ký tự sau template)* | Đưa thực thể dự án + 2 góc Vùng Xanh (Pháp lý / Nhược điểm / Rủi ro / Tiến độ). |
| `seoDescription` | **135–155 ký tự** | Bắt buộc có **≥ 1 chứng cứ định lượng/văn bản gốc trong 100 ký tự đầu** + 1 chi phí ẩn hoặc tiến độ thực địa để tăng CTR. |
| `description` | **2 câu đầu ≤ 220 ký tự**; tổng 350–650 ký tự | Kim tự tháp ngược: câu 1–2 chốt loại hình, pháp lý cốt lõi, quy mô/điểm khác biệt nhất; câu 3–4 bổ sung chi tiết kỹ thuật. |
| `notSuitableFor[0]` | **≤ 120 ký tự** | Rào cản tài chính/vận hành thật sự (hiển thị ngay dải *Lưu ý nhanh* trên Hero). |
| `analysis.cons` | **≥ 3 điểm trừ** (lý tưởng 4–6) | Mỗi điểm gắn số liệu hoặc điều khoản thật; không viết nhược điểm giả kiểu "giá hơi cao nhưng xứng đáng". |
| `expectedYield` / `yieldAssumptions` | Trung thực, rõ biên giới | Nếu chưa có khảo sát thuê: ghi rõ trạng thái chờ bàn giao / chờ khảo sát và nêu rõ lý do không giả định lợi suất. |
| `analysis.faq` | Khuyến nghị **4–6 câu** *(tối đa 8; Q `5–240`, A `10–1.500` ký tự)* | Đánh thẳng 6 góc vùng Xanh (pháp lý/thế chấp, chi phí ẩn, HTLS/giãn tiến độ, điều khoản giao dịch, thông số/điểm trừ, lợi suất thuê); không trùng câu hỏi hoa/thường, không dùng `#` heading đầu dòng trong câu trả lời. |

*(Tham khảo ví dụ Đạt vs. Không đạt đã đếm ký tự tại [references/blue-ocean-templates.md](./references/blue-ocean-templates.md).)*

### Bước 3 — Biên tập tiêu đề `<h2>` & nội dung cho 9 Project Blocks

Áp dụng công thức cho mọi `<h2>` trong `blocks[]`:

> **`<Tên ngắn dự án / mã phân khu>` + `<Truy vấn ngách / câu hỏi thực của người mua>`**

- Giữ đúng 9 loại block hợp lệ (8 singleton + `IMAGE_GALLERY` được lặp lại; không dùng `HERO`, `RICH_TEXT`, `RELATED_PROJECTS`).
- `FLOOR_PLAN`: ghi rõ `Loại căn · Diện tích thông thủy · Trục/Tháp` trong `plans[].title` và đánh dấu trục có chính sách đặc thù (ví dụ giãn tiến độ) trong `highlights[]`.
- `TIMELINE_PROGRESS`: chỉ lưu tiến độ xây dựng & nhật ký thực địa (`kind: "field_log"`), đặt mốc thời gian thực ở đầu tiêu đề; không nhét lịch `%` thanh toán vào đây.
- `SALES_POLICY` & `FINANCIAL_LAB`: nêu rõ giới hạn áp dụng (chưa có HTLS, đối tượng áp dụng, 2% KPBT tính trước VAT).

Xem bảng đầy đủ `Trước ❌ / Sau ✅` cho đủ 9 blocks tại [references/blue-ocean-templates.md](./references/blue-ocean-templates.md).

### Bước 4 — Chuẩn hóa Media SEO & Tín hiệu E-E-A-T

- **Tên file ảnh trước khi upload R2:** Đổi tên rác (`179617...jpg`, `z542...jpg`) sang slug không dấu `<project-slug>-<chu-de>-<yyyy-mm>-<stt>.webp` (ví dụ `starlake-k8ct1-thuc-dia-flycam-2026-12-01.webp`). Với ảnh đã lỡ upload giữ nguyên tên cũ, không bắt buộc re-upload nhưng phải bù bằng `title`, `altText`, `caption` chuẩn.
- **`altText` (≤ 140 ký tự):** Mô tả chính xác nội dung nhìn thấy trong ảnh + tên dự án/mã tòa + ngày chụp nếu là ảnh thực địa. Không nhồi chuỗi từ khóa.
- **Minh bạch nguồn ảnh:** Gắn đúng `sourceType: "actual"` (kèm `capturedAt`) cho ảnh thực địa và `sourceType: "render"` cho phối cảnh 3D.

### Bước 5 — Đề xuất cụm Hub & Spoke (`/expert-insights`)

Một trang dự án `/projects/[slug]` chỉ gánh 1 Search Intent chính (**Hub hồ sơ kiểm chứng**). Mọi bài Spoke có link nội bộ `/projects/<slug>` trong `content` sẽ được `rankRelatedArticlesForProject` tự động kéo vào khối *Phân tích liên quan* ở cuối trang dự án (SPEC P0). Khi hoàn tất biên tập dự án, luôn xuất kèm đề xuất **2–3 bài vệ tinh Spoke** đánh trọn vùng Xanh và trỏ link nội bộ về `/projects/<slug>` (tuân thủ `CONTENT_GUIDELINES.md`):

1. **Bài phản biện / soi chi phí ẩn:** Có nên mua với mức giá X? N điểm cần kiểm tra trước khi cọc.
2. **Bài so sánh quyết định:** So sánh dự án với 1–2 phân khu/dự án kế cận cùng tầm giá.
3. **Bài pháp lý & dòng tiền thực chiến:** Phân tích văn bản gốc + mô phỏng lợi ích tiến độ thanh toán / stress-test lãi suất.

---

## Cổng kiểm chứng bắt buộc (Verification Gate)

Trước khi chốt bản nháp để trình người kiểm duyệt, bắt buộc thực hiện:

1. **Kiểm đếm tự động độ dài chuỗi** (bằng Node hoặc script kiểm tra trước khi gọi `update_project_draft`):
   - `seoTitle.length <= 42`
   - `seoDescription.length >= 135 && seoDescription.length <= 155`
   - Hai câu đầu `description` ≤ 220 ký tự
   - `notSuitableFor[0].length <= 120`
   - `analysis.faq` (nếu có): 4–8 mục, Q `5–240` ký tự, A `10–1.500` ký tự, không trùng câu hỏi (không phân biệt hoa/thường, chuẩn NFC), không chứa `#` heading đầu dòng trong `answer`, và **giữ nguyên `faq` hiện có** khi gọi `update_project_draft` có truyền `metadata.analysis`.
   - Không chứa từ trong danh sách Anti-Hype và không mở đầu `seoTitle` bằng từ khóa vùng Đỏ (`Bảng giá`, `Chính sách bán hàng`, `Mở bán`, `Ưu đãi`).
2. **Gọi `check_project_completeness(projectId)`** qua Internal MCP (`hosochungcu-internal`) và ghi nhận rõ danh sách các mục còn thiếu cần người duyệt (`imageRightsConfirmed`, `analystName`, `reviewerName`, `commercialDisclosure`, `yieldAssumptions`, duyệt ảnh `ANALYZED → VERIFIED` tại `/admin/media`, và kích hoạt `ProjectSalesPolicy` sang `ACTIVE` để xuất vào `RealEstateListing` JSON-LD).
3. **Ghi chú bàn giao:** Trình bày ngắn gọn bảng so sánh `Trước / Sau` của `seoTitle`, `seoDescription`, `<h2>` các block đã chỉnh, cùng 2–3 đề bài Spoke gợi ý.
