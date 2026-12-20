# DESIGN_SYSTEM.md — Thế Nam Advisory (Editorial v4 · Print-Editorial Advisory)

Tài liệu quy chuẩn thiết kế cho toàn bộ giao diện công khai (`web/src/`). Định vị thị giác nằm tại giao điểm giữa **tạp chí kiến trúc** (*The Modern House*, *Inigo*) và **ấn phẩm nghiên cứu thẩm định độc lập** (*Knight Frank Research*): ấm áp, điềm tĩnh, có bàn tay biên tập và tuyệt đối đáng tin.

Tham chiếu trực quan trong Penpot: File **`FE V2`** → Trang **`08 — Design System (Current Baseline)`** → Hàng 3 (**`E1`, `E2`, `E3`**).

---

## 1. Năm nguyên tắc bất biến

1. **Giấy in trước, màn hình sau (Light-First Default):** Mọi tỷ lệ chữ, khoảng trắng và độ đậm đường kẻ duyệt chuẩn trên nền giấy ấm **Warm Alabaster (`#F5F3EE`)** trước, sau đó tinh chỉnh dịu viền cho Dark Mode (**Gallery Obsidian `#101211`**).
2. **Tránh cả hai cực đoan:** Không dùng chip/pill bo tròn mềm đại trà kiểu sàn rao vặt & SaaS, đồng thời không trượt sang giao diện kỹ thuật lạnh kiểu Bloomberg Terminal / Developer Console (nhiều `IBM Plex Mono` IN HOA, góc `2px` gắt, chấm vuông kỹ thuật).
3. **Bỏ bớt hộp thay vì đổi hình dáng hộp:** Phân cấp thông tin bằng **cỡ chữ, trọng lượng chữ, khoảng trắng và đường kẻ mảnh (`hairline 1px`)** thay vì đóng nhiều hộp viền hoặc badge lồng nhau.
4. **Ảnh thực địa sạch `0px`:** Ảnh dự án hiển thị sắc góc `0px`, **không dán chồng tem/badge lên các góc ảnh**; thông tin đi kèm trình bày dưới ảnh như chú thích phòng tranh (*gallery caption*).
5. **Tiết chế màu nhấn:** Mỗi màn hình tối đa **1 nút CTA nền đặc** (`bg-tlc-pine`). Mọi hành động phụ (lọc hồ sơ, so sánh, tải PDF) dùng nút viền mảnh, nền bề mặt hoặc link gạch chân biên tập.

---

## 2. Hệ màu Dual-Theme (Gallery Pine & Bronze)

Nguồn sự thật duy nhất: `web/src/app/brand-tokens.css` ánh xạ vào `--tlc-*` tại `web/src/app/globals.css`.

| Nhóm | Token | Light Mode (`:root` · Warm Alabaster) | Dark Mode (`.dark` · Gallery Obsidian) | Quy tắc sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Canvas / Surface** | `--tlc-canvas` / `--tlc-surface` / `--tlc-elevated` | `#F5F3EE` / `#ECE9E2` / `#FFFFFF` | `#101211` / `#171A19` / `#1E2220` | Không dùng đen thuần `#000000`, không nhuộm xanh toàn nền Dark |
| **Hairline Border** | `--tlc-border` / `--tlc-border-strong` | `#DED9CE` / `#C6C0B4` | `#242927` / `#363D3B` | Viền dịu trên Dark Mode để giữ chất phòng tranh buổi tối |
| **Typography Ink** | `--tlc-ink` / `--tlc-body` / `--tlc-muted` | `#161817` / `#4F4C46` / `#66625B` | `#F3F2EE` / `#A5AAA7` / `#848A87` | Đảm bảo tương phản AA/AAA |
| **Brand Pine** | `--tlc-pine` / `--tlc-pine-on` | `#183930` / `#FFFFFF` | `#63A68D` / `#0D1412` | **Bắt buộc** dùng `text-tlc-pine-on` trên `bg-tlc-pine` (tuyệt đối không `text-white` cứng) |
| **Architectural Bronze** | `--tlc-brand-gold` / `--tlc-bronze` | `#8E6338` / `#6B4723` | `#D4AE76` / `#D4AE76` | Gạch nhấn tiêu đề, vạch dọc trích dẫn, trục Thấp tầng & thẻ Nhu cầu active |
| **Trạng thái** | `--tlc-safe` / `--tlc-warn` / `--tlc-risk` | `#1D6E42` / `#A15C18` / `#A62639` | `#57C488` / `#E2A84B` / `#E67384` | Mốc pháp lý, cảnh báo dòng tiền, điểm trừ (`notSuitableFor`) |

* **PDF & In ấn (`@media print`):** Luôn khóa cứng Light Mode nền `#FFFFFF`.

---

## 3. Phân vai Typography (Nhịp chữ biên tập)

* **`Newsreader` (`--font-heading`) — Giọng biên tập:**
  * Tiêu đề `h1`: trọng lượng **`400` (Regular)** (tối đa `500`), thanh thoát, 1 dòng độc lập `≤ 28` ký tự.
  * Tiêu đề `h2` / `h3` (Card): trọng lượng **`500` (Medium)**.
  * **`Newsreader Italic`**: dùng cho dòng dẫn dưới H1, trích dẫn `ExpertInsight`, ngày khảo sát thực địa và chú thích ảnh.
* **`Hanken Grotesk` (`--font-sans`) — Ngôn ngữ giao diện & giá bán:**
  * Dùng **chữ thường (Sentence case)** cho toàn bộ nhãn lọc (`Khu vực`, `Nhu cầu`), nút bấm, tab, trạng thái và ghim giá bản đồ.
  * Giá bán và số liệu hiển thị dùng `font-sans font-semibold` kèm `.metric-value` (`tabular-nums whitespace-nowrap shrink-0`).
* **`IBM Plex Mono` (`--font-mono`) — Chỉ dành cho số liệu tài chính chuyên sâu:**
  * **Không dùng cho nhãn điều hướng, nút bấm, tiêu đề mục hay badge tiếng Việt.**
  * Chỉ dùng trong cột số liệu bảng Financial Lab, bảng so sánh dòng tiền đa cột và mã/URL kỹ thuật.

---

## 4. Hình học & Bo góc 2 bậc (`0px` / `4px`)

Thay thế thang bo góc cũ (`6px / 10px / 12px / 999px`) bằng đúng 2 bậc kiến trúc:

| Bậc | Class / Token | Thành phần áp dụng |
| :--- | :--- | :--- |
| **`0px`** | `rounded-none` | Ảnh thực địa (Hero, Gallery, Media trong Card), khung bản đồ Mapbox, tab gạch chân (`Khu vực`, `ProjectDetailTabs`, chuyên mục Insights), bảng so sánh/giá, pull-quote `ExpertInsight`, thanh tiến độ pháp lý mảnh (`h-[2px]` / `h-[3px]`), thanh phân cách. |
| **`4px`** | `rounded-[4px]` (`--radius: 0.25rem`) | Nút bấm (`Button`, `LuxuryButton`), ô nhập liệu (`Input`, `Select`, `Textarea`), thẻ lọc `Nhu cầu`, khung `ProjectCard` / `Card` bài viết, ghim giá & nút điều khiển bản đồ, Popover, Dialog, Toast. |
| **`999px` (Giới hạn cực nghiêm)** | `rounded-full` | **Cấm hoàn toàn trên mọi phần tử chứa chữ hoặc nút bấm.** Chỉ cho phép duy nhất: (1) chấm chỉ thị nhỏ `≤ 6px` (`h-1.5 w-1.5`), (2) đầu kéo `Slider`. |

---

## 5. Quy chuẩn Component công khai

1. **Buttons (`LuxuryButton`, `Button`):** `rounded-[4px]`, `font-sans font-medium`, Sentence case. Hỗ trợ biến thể `editorial` (gạch chân mảnh không khung nền) cho liên kết hành động phụ.
2. **Select & Filter Controls:** Mọi `<select>` bắt buộc dùng `appearance-none pr-9` kèm icon Lucide `<ChevronDown>` màu `text-tlc-muted` để đồng bộ 100% với custom multi-select popover.
3. **Khu vực lọc `/projects`:** Dùng bố cục **không hộp** (`border-y border-tlc-border`), chỉ hiển thị 4 trục lọc bổ trợ trên Desktop (`Loại hình`, `Ngân sách`, `Mức pháp lý`, `Trạng thái`) — ẩn 2 dropdown `Khu vực`/`Nhu cầu` trùng lặp trên `lg:` vì đã có 2 dải biên tập chuyên dụng bên dưới (giữ đủ trong modal lọc Mobile).
4. **Dải lọc biên tập:**
   * `Khu vực`: nhãn `Hanken Grotesk` chữ thường + tab gạch chân `0px` (`border-b-[1.5px] border-tlc-pine`).
   * `Nhu cầu`: thẻ thoáng `h-7`/`h-8` bo `4px`, bỏ chấm vuông `5px` kỹ thuật; active dùng nền ấm `bg-tlc-bronze-active-bg` viền `border-tlc-bronze-active-border`.
5. **Bản đồ Mapbox (`MapOverlays`, `map-markers.ts`):** Khung `rounded-none`; ghim giá và toàn bộ nút (`Bản đồ`, `Toàn khu`, `+/-`, bộ đếm, Legend) dùng **`rounded-[4px]`**, chữ `Hanken Grotesk` chữ thường (ghim giá dùng `font-semibold tabular-nums` + chấm nhỏ `5px` phân biệt Căn hộ/Thấp tầng).
6. **`ProjectCard` (Gallery Caption):** Ảnh sạch `0px` không dán tem góc; metadata phẳng 1 dòng qua `<MetaList>` (`Khu vực · Loại hình · Trạng thái`); tên dự án `Newsreader 500`; giá bán `Hanken Grotesk 600 .metric-value`; dòng ngày chụp thực địa bằng `Newsreader Italic`; thanh `LegalProgressBar` 6 mốc mảnh `h-[2px]` sắc góc `0px`; giữ nguyên cảnh báo `notSuitableFor`; nút `+ So sánh` đặt gọn ở chân thẻ.
7. **`ExpertInsight`:** Chuyển sang pull-quote báo in (`border-l-2 border-tlc-brand-gold pl-5 py-1`, chữ `Newsreader Italic`, không hộp viền, không vòng tròn icon `Quote`).
