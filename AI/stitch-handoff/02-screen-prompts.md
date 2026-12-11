# Prompts Tạo Màn Hình Trong Google Stitch (`stitch.withgoogle.com`)

Sử dụng lần lượt các prompt dưới đây trong Google Stitch sau khi đã nạp [`01-design-system.md`](./01-design-system.md) (và upload ảnh chụp tham chiếu nếu bạn muốn Stitch bám bố cục hiện có để nâng cấp).

---

## Màn hình 1 — Trang chủ (`/`) · Desktop `1440px` & Mobile `390px`

```text
Design a Quiet Luxury data-driven real estate investment advisory homepage in Vietnamese for "Hanoi Estate" using background #F2EFED, ink #1A1A1A, antique bronze accent #745B40, serif headings (Cormorant Garamond), sans UI/data (Inter), and sharp architectural edges (2px radius).

Layout from top to bottom:
1. Sticky Header: left wordmark "HANOI ESTATE", center 4 nav links ("Dự án", "Phân tích dòng tiền", "Góc nhìn chuyên gia", "Phương pháp"), right single underlined CTA "Kết nối riêng tư".
2. Editorial Hero (~68vh height, warm sand subtle background):
   - Eyebrow: "PHÁP LÝ · DÒNG TIỀN · KỊCH BẢN RỦI RO"
   - H1 Serif: "Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu"
   - Subtitle: "Phân tích pháp lý, dòng tiền và các kịch bản rủi ro để anh/chị hiểu tài sản trước khi đưa ra quyết định."
   - Primary solid dark button: "Xem dự án đã phân tích" | Secondary outline button: "Xem phương pháp thẩm định"
   - Compact quick-entry link bar directly below buttons: "Khám phá theo quận Hà Nội →", "Mô phỏng bài toán dòng tiền →", "So sánh dự án trực tiếp →"
   - Optional right/bottom visual insight preview widget showing verified legal readiness & cashflow comparison highlight without cluttering the editorial feel.
3. Advisory Philosophy band: Centered editorial statement "Tư vấn dựa trên dữ liệu thực".
4. Risk-First 3-Column Decision Grid ("Rủi ro được trình bày trước lợi nhuận kỳ vọng"):
   - Card 01: "Pháp lý và nguồn"
   - Card 02: "Dòng tiền theo kịch bản"
   - Card 03: "Điểm bất lợi"
   - Link: "Đọc toàn bộ phương pháp"
5. Curated Featured Projects Grid (3 columns on desktop, 1 on mobile):
   - Full-color 4:3 architectural cards with top-left status badge ("Đang mở bán", "Sắp ra mắt", "Đã bàn giao")
   - Card body: district/location eyebrow, Serif project title ("The Heritage West Lake", "Grand Marina Hanoi", "The Metropole Thanh Xuân"), price ("Từ 140 triệu/m²"), plus two compact data pills: "5/6 mốc pháp lý" and "Yield: 5,5%–6,2%/năm".
6. Warm Dark Footer (#1A1A1A) with brand note, quick links, private conversation CTA card, and legal links.
```

---

## Màn hình 2 — Danh mục Dự án (`/projects`) · Desktop `1440px` & Mobile `390px`

```text
Design the Hanoi Estate project catalog page ("Danh mục Quỹ căn Tuyển lựa") in Vietnamese following the Quiet Luxury #F2EFED design system.

Include:
1. Header & Page Intro: Serif H1 "Danh mục Quỹ căn Tuyển lựa" paired on the right with a clean inline search & filter bar:
   - Search input with magnifying glass icon ("Tìm dự án, quận, tuyến đường...")
   - Sales status dropdown ("Tất cả trạng thái", "Đang mở bán", "Sắp ra mắt", "Đã bàn giao")
   - Dark sharp button "Tìm kiếm" + subtle "Xóa lọc" reset link
2. Quick Hanoi District Filter Strip: horizontal border-y bar with "Khu vực:" and clickable filter chips ("Tất cả" active in #1A1A1A, "Tây Hồ", "Hoàn Kiếm", "Ba Đình", "Thanh Xuân", "Cầu Giấy", "Long Biên").
3. 3-Column Project Card Grid (4:3 full-color images, sharp corners):
   - Top-left badge: Sales Status
   - Top-right toggle button on image: "+ So sánh" / "✓ Đã chọn"
   - Below image: Location (11px uppercase), Serif Title (24px), Price range (14px), and crisp bordered data pills ("5/6 mốc pháp lý" + "Yield: 5,5%–6,2%/năm").
4. Pagination footer ("Trang 1 / 2 · 12 dự án", Previous / Next bordered buttons).
5. Sticky Floating Compare Tray at bottom when 1–3 projects are selected ("Đang chọn 2/3 dự án · So sánh ngay →").
```

---

## Màn hình 3 — Chi tiết Dự án (`/projects/[slug]`) · Desktop `1440px` & Mobile `390px`

```text
Design a data-transparent real estate due-diligence project detail page for "The Heritage West Lake" in Vietnamese, Quiet Luxury aesthetic (#F2EFED base, #FFFFFF cards, #745B40 bronze, Cormorant Garamond + Inter).

Structure top to bottom:
1. Compact Full-Width Architectural Hero Cover (46vh height, crisp full-color photo with subtle dark gradient overlay): centered location "LẠC LONG QUÂN, TÂY HỒ, HÀ NỘI" and large Serif H1 "The Heritage West Lake".
2. Breadcrumb ("Trang chủ / Dự án / The Heritage West Lake").
3. Verified Facts Summary Grid ("Dữ kiện thẩm định" — 6 metrics in 3x2 borderless editorial grid):
   - Giá / trạng thái giá ("Từ 140 triệu/m² · Cập nhật 30 thg 7, 2026")
   - Pháp lý ("Sở hữu lâu dài theo quy định · Nguồn")
   - Trạng thái bán hàng ("Đang mở bán")
   - Lợi suất ("5,5%–6,2%/năm")
   - Phân tích / kiểm duyệt & Ngày cập nhật
   - Footer row: "Công bố quan hệ thương mại"
4. Quick-Jump Anchor Strip directly beneath Verified Facts: "Đi tới:" + pills for "Hồ sơ pháp lý 6 mốc", "Đánh giá cố vấn", "Mặt bằng · Giá · Dòng tiền", and dark button "Trao đổi riêng tư".
5. Featured Block — 6-Milestone Legal Dossier ("Hồ sơ Pháp lý theo 6 cột mốc kiểm chứng"):
   - Header showing "5/6 cột mốc đã xác minh văn bản" + green progress bar
   - 2-column grid of 6 milestone cards:
     01 Chấp thuận chủ trương đầu tư (Badge: "ĐÃ XÁC MINH", doc number "QĐ 218/QĐ-UBND", PDF link "Xem văn bản kiểm chứng")
     02 Quy hoạch chi tiết 1/500 ("ĐÃ XÁC MINH")
     03 Giao đất & Thuế đất ("ĐÃ XÁC MINH")
     04 Giấy phép xây dựng ("ĐÃ XÁC MINH")
     05 Đủ điều kiện bán & Bảo lãnh ngân hàng ("ĐÃ XÁC MINH")
     06 Nghiệm thu & Sổ hồng (Badge: "ĐANG HOÀN THIỆN")
6. Two-Column Main Content (8/12 left + 4/12 sticky right sidebar on desktop; stacked on mobile):
   - Left column: Project Editorial Intro, Key Highlights ("Giá trị độc bản"), and Advisor Assessment card ("Đánh giá của cố vấn") with Emerald "Ưu điểm", Rose "Lưu ý", and a highlighted warm-sand callout box "Dự án này KHÔNG phù hợp nếu anh/chị..." with shield icon.
   - Right sticky sidebar:
     a) "Trao đổi về dự án" white card (Private contact mini-form with phone, message, Turnstile shield, submit button).
     b) "Theo dõi cập nhật không gọi sales" card (Watchlist checkboxes: Tiến độ pháp lý, Biến động giá, Ra hàng/Mở bán; Email or Zalo input; no-call guarantee).
7. Sticky 9-Tab Interactive Deep-Dive Section ("Tổng quan", "Vị trí", "Tiện ích", "Hình ảnh", "Mặt bằng", "Tiến độ", "Bảng giá", "Bài toán tài chính", "Chính sách"):
   - Show the "Bài toán tài chính" (Financial Lab) active view as a clean 2-column card: left panel with Unit selector + loan/interest/grace-period sliders & inputs; right panel with Cashflow Jump Stress-test KPI ("Trước & Sau khi hết ân hạn 24 tháng"), 3-column payment option comparison table, and button "Gửi kịch bản căn này cho cố vấn thẩm định".
8. Mobile View (`390px`) requirement: Fixed bottom sticky action bar ("Tính dòng tiền" outline button + "Kết nối riêng tư" solid ink button), zero horizontal overflow.
```

---

## Màn hình 4 — So sánh Dự án (`/projects/compare`) & Công cụ Dòng tiền (`/analysis`)

```text
Design two complementary analytical tool screens in Vietnamese under the Hanoi Estate Quiet Luxury #F2EFED system:

Screen A — Project Comparison Matrix ("So sánh dự án trực tiếp"):
- Sticky comparison header showing 2 to 3 selected project cards side-by-side (thumbnail, title, district, "+ Thêm dự án để so sánh", Remove button) plus a highlighted Benchmark Summary bar ("Mức tham chiếu thấp nhất / Pháp lý cao nhất").
- Expandable accordion comparison table groups:
  1. Giá & Quy mô ("Khoảng giá", "Đơn giá tham khảo/m²", "Diện tích căn")
  2. Pháp lý 6 cột mốc (side-by-side milestone badge pills for each project)
  3. Mật độ & Bàn giao
  4. Nhận định cố vấn ("Ưu điểm", "Lưu ý", "Đối tượng không phù hợp")
- CTA button "Gửi bảng so sánh này để nhận góc nhìn cố vấn".

Screen B — Cashflow & Investment Calculator ("Phân tích dòng tiền"):
- Clean 12-column workbench:
  - Left 5 cols: Preset scenario pills + clean numeric inputs & sliders (Giá trị BĐS, Tỷ lệ vay %, Lãi suất %/năm, Thời hạn vay, Giá thuê dự kiến/tháng, Tăng giá %/năm, Chi phí vận hành %, Số năm nắm giữ).
  - Right 7 cols: 4 large Serif KPI summary cards (Vốn tự có ban đầu, Dòng tiền ròng/tháng, Tỷ suất cho thuê ròng, Tổng IRR / Lợi nhuận dự kiến), multi-year cashflow bar/line chart in muted bronze & ink tones, year-by-year breakdown table, "Tải báo cáo PDF" button, and "Gửi kịch bản này để cố vấn thẩm định".
```

---

## Màn hình 5 — Kết nối riêng tư (`/contact`) & Góc nhìn chuyên gia (`/expert-insights`)

```text
Design two editorial pages in Vietnamese matching the Hanoi Estate #F2EFED light Quiet Luxury theme:

Screen A — Private Connection Page ("/contact"):
- Warm light sand background #F2EFED (NOT dark background), generous top spacing.
- 2-column layout (5 cols left editorial guide + 7 cols right crisp white elevated form card with 1px #D1CDC7 border):
  - Left: Eyebrow "KẾT NỐI RIÊNG TƯ 1:1", Serif H1 "Trao đổi nhu cầu đầu tư", concise explanation, and numbered 3-step guide (01 Gửi bối cảnh, 02 Xác định phạm vi, 03 Phản hồi qua kênh đã cung cấp).
  - Right Form Card:
    * Clickable topic selector chips ("Thẩm định pháp lý dự án", "Tính bài toán dòng tiền", "So sánh 2–3 dự án", "Trao đổi riêng 1:1")
    * Two-column underline inputs: "Danh xưng" and "Số điện thoại (Zalo)"
    * Minimal underline textarea: "Nội dung quan tâm"
    * Privacy shield notice box with link to "chính sách bảo mật"
    * Full-width dark button "Gửi yêu cầu kết nối →"

Screen B — Expert Insights Hub ("/expert-insights"):
- Category filter pills + editorial grid of market/legal research reports (cover image, category tag, publication/updated date, read time, Serif headline, concise excerpt, and "Đọc phân tích →").
```
