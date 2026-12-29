# Mẫu SEO Đánh Ngách & Chống Văn Brochure (`/projects/[slug]`)

Tài liệu tham chiếu chi tiết cho `.agents/skills/project-seo-editorial/SKILL.md`. Mọi ví dụ `seoTitle` và `seoDescription` đạt chuẩn dưới đây đều tuân thủ nghiêm ngặt giới hạn cứng của mã nguồn `web/`.

---

## 1. Ma trận Từ khóa Vùng Đỏ vs. Vùng Xanh (Chung cư Hà Nội)

| Nhóm | Ví dụ từ khóa | Tình trạng SERP / Ads | Chiến lược |
| :--- | :--- | :--- | :--- |
| **Vùng Đỏ** | `<tên dự án>`, `bảng giá <tên>`, `chính sách bán hàng <tên>`, `mở bán <tên>`, `mua bán căn hộ <khu vực>` | Dày đặc 3–4 Google Ads đại lý F1, site CĐT, sàn rao vặt lớn | **Né** khỏi trọng tâm `seoTitle`; vẫn trình bày số liệu đầy đủ bên trong tab `PRICING_TABLE` / `SALES_POLICY`. |
| **Xanh 1 — Pháp lý** | `pháp lý <tên>`, `<tên> đủ điều kiện bán chưa`, `<tên> có thế chấp không`, `bảo lãnh ngân hàng <tên>`, `<số văn bản SXD>` | Gần như không có Ads; đối thủ viết chung chung | Đưa thẳng vào `seoTitle`, `seoDescription`, 2 câu đầu `description` và `legalDossier`. |
| **Xanh 2 — Phản biện** | `nhược điểm <tên>`, `có nên mua <tên>`, `phí dịch vụ <tên> bao nhiêu`, `chi phí ẩn <tên>`, `chỗ đỗ ô tô <tên>` | Đại lý F1 né viết; tỷ lệ đọc sâu & chuyển đổi rất cao | Làm góc chính của `seoTitle`, `notSuitableFor[0]`, `analysis.cons`, `FACILITIES_GRID`. |
| **Xanh 3 — Thực địa** | `tiến độ <tên> tháng <mm/yyyy>`, `hình ảnh thực tế <tên>` | Sàn lớn hiếm cập nhật ảnh gốc theo tháng | Đưa ngày chụp thực vào `IMAGE_GALLERY` (`sourceType: "actual"`), `TIMELINE_PROGRESS` (`field_log`). |
| **Xanh 4 — Kỹ thuật / Trục căn** | `mặt bằng <x>PN <diện tích> <tên>`, `trục nào giãn tiến độ <tên>`, `đường <quy hoạch> bao giờ thông` | Truy vấn dài, ít cạnh tranh, sát quyết định xuống cọc | Đưa vào `<h2>` của `FLOOR_PLAN` / `LOCATION`, `plans[].title` và `highlights[]`. |
| **Xanh 5 — So sánh** | `so sánh <A> và <B>`, `<A> khác gì <B>` | Ý định mua rõ ràng nhất | Triển khai bài Spoke tại `/expert-insights/[slug]` trỏ về cả 2 Hub dự án. |

---

## 2. Mẫu `seoTitle` (≤ 42 ký tự) & `seoDescription` (135–155 ký tự)

> Hậu tố tự động từ `web/src/app/(public)/layout.tsx`: ` | Hồ Sơ Chung Cư` (+17 ký tự). Giữ `seoTitle` **≤ 42 ký tự** đảm bảo tổng tiêu đề hiển thị luôn ≤ 59–60 ký tự.

| Trường | Không đạt ❌ | Đạt chuẩn ✅ |
| :--- | :--- | :--- |
| `seoTitle` | `Starlake The Prime K8CT1 – Hồ sơ pháp lý, Bảng giá & CSBH 12/2026` *(65 ký tự, đâm vùng Đỏ)* | `Thẩm định Starlake K8CT1: Pháp lý & Rủi ro` *(42 ký tự)* |
| `seoTitle` | `Chung cư Matrix One mở bán, ưu đãi chiết khấu mới nhất` *(54 ký tự, sáo rỗng + vùng Đỏ)* | `Pháp lý & Nhược điểm dự án <Tên ngắn>` *(≤ 42 ký tự)* |
| `seoDescription` | `Hồ sơ thẩm định Starlake The Prime K8CT1 (Tây Hồ Tây): 656 căn hộ 4 tháp 23 tầng của THT & Daewoo E&C, 5/6 mốc pháp lý xác minh, giá tham khảo 179–216 tr/m² và CSBH giãn tiến độ.` *(178 ký tự — bị cắt)* | `Kiểm chứng pháp lý K8CT1 (15461/SXD-QLN, không thế chấp), ảnh thực địa 12/2026, 5 điểm lưu ý (phí QL 29k chưa gồm bể bơi) & dòng tiền thực.` *(139 ký tự)* |

**Công thức `seoDescription` nhanh (135–155 ký tự):**
`Kiểm chứng pháp lý <mã dự án> (<số văn bản / trạng thái thế chấp>), ảnh thực địa <mm/yyyy>, <N> điểm lưu ý (<chi phí ẩn lớn nhất>) & dòng tiền thực.`

---

## 3. Công thức `<h2>` cho đủ 9 Project Blocks

| Block | Giọng brochure (Tránh ❌) | Giọng đánh ngách (Nên dùng ✅) |
| :--- | :--- | :--- |
| `PROJECT_OVERVIEW` | `Tổng quan quy hoạch & định vị dự án` | `Thông số cốt lõi & thực tế quy hoạch <Dự án>` |
| `LOCATION` | `Kết nối đa chiều từ tâm điểm Tây Hồ Tây` | `Vị trí <Dự án> & lưu ý hạ tầng <tên tuyến đường>` |
| `IMAGE_GALLERY` | `Thư viện hình ảnh dự án` | `Ảnh thực địa (<mm/yyyy>) & phối cảnh <Dự án>` |
| `PRICING_TABLE` | `Bảng giá & cơ hội sở hữu` | `Khung giá tham khảo <Dự án> (<mm/yyyy>) & phần chưa gồm` |
| `FACILITIES_GRID` | `Hệ tiện ích đẳng cấp thượng lưu` | `Tiện ích <Dự án> & lưu ý khoản thu phí riêng` |
| `FLOOR_PLAN` | `Cơ cấu tòa tháp & mặt bằng điển hình` | `Mặt bằng <N> tòa <mã tòa> & trục áp dụng chính sách riêng` |
| `TIMELINE_PROGRESS` | `Tiến độ thi công dự án` | `Tiến độ thi công <Dự án> thực tế (<dd/mm/yyyy>)` |
| `FINANCIAL_LAB` | `Công cụ tính dòng tiền` | `Bài toán dòng tiền & áp lực lãi suất thả nổi <Dự án>` |
| `SALES_POLICY` | `Chính sách bán hàng ưu đãi` | `Lịch thanh toán <Dự án> (<mm/yyyy>) & điều kiện áp dụng` |

---

## 4. Quy tắc đặt tên file ảnh SEO theo 5 thư mục DAM

Mẫu chung (chữ thường, không dấu, gạch nối):
`<project-slug>-<noi-dung>-<yyyy-mm>-<stt>.<ext>`

| Thư mục R2 / DAM | `assetKind` | Ví dụ tên file chuẩn |
| :--- | :--- | :--- |
| `projects` | `ACTUAL_PHOTO` | `starlake-k8ct1-thuc-dia-flycam-2026-12-01.webp` |
| `projects` | `RENDER` | `starlake-k8ct1-phoi-canh-tong-the-ho-tay.webp` |
| `floor-plans` | `FLOOR_PLAN` | `starlake-k8ct1-mat-bang-toa-k8a-k8b-t4-20.webp` |
| `facilities` | `FACILITY` | `starlake-k8ct1-be-boi-ngoai-troi-632m2.webp` |
| `documents` | `SALES_DOC` / `LEGAL_DOC` | `starlake-k8ct1-bang-gia-tham-khao-2026-12.pdf` |
| `general` | `CHART_MAP` / `EDITORIAL` | `starlake-k8ct1-so-do-lien-ket-vung-metro.webp` |

---

## 5. Khung 3 bài Spoke (`/expert-insights/[slug]`) liên kết Hub–Spoke

Khi biên tập xong 1 dự án, gợi ý kèm 3 đề bài (soạn thảo theo `CONTENT_GUIDELINES.md`, mỗi bài link ngược về `/projects/<slug>`):

1. **Phản biện / Chi phí ẩn:** `Có nên mua <Dự án> giá <khung giá>? <N> điểm cần kiểm tra trước khi cọc`
2. **So sánh cùng phân khu / tầm giá:** `So sánh <Dự án A> và <Dự án B>: Mật độ, chỗ đỗ xe, phí dịch vụ & pháp lý`
3. **Pháp lý & Dòng tiền:** `Kiểm tra pháp lý <Dự án> (<số văn bản>) & bài toán dòng tiền <điểm đặc thù CSBH>`

---

## 6. Danh sách cụm từ bị cấm (Anti-Hype Blocklist)

| Cụm từ cấm ❌ | Thay thế bằng chứng cứ ✅ |
| :--- | :--- |
| `đẳng cấp thượng lưu`, `xa hoa`, `biểu tượng sống` | Nêu mật độ căn/sàn, số thang máy, chiều cao trần, danh mục thương hiệu bàn giao |
| `kết nối đa chiều`, `vị trí kim cương`, `tâm điểm tinh hoa` | Nêu tên đường, bán kính/phút di chuyển theo `LOCATION` + cảnh báo đoạn đường chưa thông |
| `ưu đãi khủng`, `cơ hội vàng`, `sinh lời bền vững` | Nêu đúng `%` chiết khấu, điều kiện áp dụng, hoặc ghi rõ chưa công bố HTLS / chưa có khảo sát thuê |
| `chủ đầu tư uy tín hàng đầu`, `pháp lý hoàn chỉnh 100%` | Nêu số mốc pháp lý đã xác minh (`5/6 mốc`), số hiệu văn bản gốc và mốc còn `PENDING` |

---

## 7. Khung 6 câu Q&A vùng Xanh (`analysis.faq`)

> Tối đa **8 câu** (khuyến nghị **4–6 câu**); câu hỏi `5–240` ký tự, câu trả lời `10–1.500` ký tự. Tự động hiển thị tại `<ProjectFaqSection />` (`#project-faq`), `/projects/[slug].md`, Public MCP (`faq`) và Schema.org `FAQPage` (semantic markup cho AI Search / Knowledge Graph / PAA; Google đã thu hẹp FAQ rich results từ tháng 08/2023).

| # | Nhóm câu hỏi thực chiến | Gợi ý mẫu câu hỏi | Yêu cầu câu trả lời |
| :---: | :--- | :--- | :--- |
| 1 | **Pháp lý & Thế chấp** | `Pháp lý <Dự án> đã đủ điều kiện ký HĐMB chưa và có đang thế chấp ngân hàng không?` | Nêu rõ số mốc xác minh (`5/6 mốc` hoặc giai đoạn TTKQ), mã văn bản gốc (`.../SXD-QLN`, GCN QSDĐ), ngân hàng bảo lãnh, sở hữu VN/NNN và ngày bàn giao dự kiến. |
| 2 | **Chi phí ẩn & Phí vận hành** | `Phí quản lý <mức phí> tại <Dự án> đã bao gồm bể bơi, gym và tiện ích chưa?` | Ghi rõ khoản chưa gồm (VAT, 2% KPBT trước VAT, phí gửi xe/siêu xe, tiện ích thu phí riêng hoặc cơ chế mở cho khách ngoài). |
| 3 | **CSBH / HTLS & Giãn tiến độ** | `Chính sách bán hàng <Dự án> hiện có gói vay hỗ trợ lãi suất 0% không?` | Nếu có HTLS: nêu rõ LTV tối đa, số tháng 0%, điều kiện CK. Nếu chưa có: nói thẳng và chỉ ra trục/phương án giãn tiến độ thay thế. |
| 4 | **Điều khoản giao dịch / Chuyển nhượng** | `Quy định thanh toán, đặt cọc hoặc chuyển nhượng trước HĐMB tại <Dự án> có lưu ý gì?` | Nêu rõ kênh bán F1, hạn thanh toán (ví dụ 48 giờ), phí bảo lãnh cá nhân, hạn chế chuyển nhượng TTKQ / khoản vay HTLS. |
| 5 | **Thông số kỹ thuật & Điểm trừ** | `Mật độ căn/sàn, thang máy, chỗ đỗ ô tô và các điểm trừ cần kiểm tra tại <Dự án>?` | Đưa con số thật (căn/sàn, thang/tháp, tỷ lệ đỗ xe, khoảng cách tòa, hành lang điều hòa, hướng nhìn nhạy cảm hoặc đường chưa thông). |
| 6 | **Lợi suất thuê vs. Ở thực** | `Mua <Dự án> để cho thuê có đạt lợi suất cao không?` | Nêu ước tính gộp/ròng (hoặc ghi rõ chờ bàn giao/chờ khảo sát) trên đúng nền giá tham khảo và chốt nhóm khách phù hợp nhất. |

**Checklist nhanh trước khi ghi `analysis.faq` qua `update_project_draft`:**
- [ ] Gửi đủ cả 5 khóa `pros`, `cons`, `investmentTarget`, `notSuitableFor`, `faq` (vì `update_project_draft` ghi đè toàn bộ object `metadata.analysis`).
- [ ] Không trùng câu hỏi (khử trùng lặp theo Unicode NFC không phân biệt hoa/thường).
- [ ] Không đặt ký tự heading Markdown (`#`, `##`) ở đầu dòng trong `answer`.
- [ ] Mọi số liệu, ngày tháng, mã văn bản khớp 100% với hồ sơ dự án và `ProjectSalesPolicy`.
