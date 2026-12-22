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

### 2.1. Phân vai màu bắt buộc (Color Role Contract)

Mỗi nhóm màu đảm nhiệm **duy nhất 1 vai trò ngữ nghĩa** trên toàn bộ giao diện công khai (đồng bộ cả Light Mode và Dark Mode):

| Nhóm màu | Token đại diện | Vai trò độc quyền | Không dùng cho |
| :--- | :--- | :--- | :--- |
| **Trung tính Ink** | `text-tlc-ink` / `text-tlc-body` / `text-tlc-muted` | Giá tiền, đơn giá, số liệu KPI tĩnh, lợi suất/lãi suất đầu vào trung lập, KPBT, tag tóm tắt trên thẻ danh sách (`ProjectCard`), loại hình `Căn hộ` | Nút hành động chính hoặc chỉ báo rủi ro/ưu đãi |
| **Brand Pine** | `bg-tlc-pine` / `text-tlc-pine` / `border-tlc-pine` | **Mảng đặc `bg-tlc-pine`:** chỉ dành cho tối đa 1 CTA chính mỗi màn hình (`Trao đổi 1-1`, `Gửi kịch bản`). **Biến thể tint/viền (`bg-tlc-pine-tint border-tlc-pine-border text-tlc-pine`):** đồng bộ cả Light/Dark cho nút lọc/tìm kiếm phụ (`Tìm hồ sơ`, `Tìm trong vùng này`) và bộ chuyển chế độ xem active (`Chia đôi / Danh sách / Bản đồ`). Ngoài ra dùng cho link hành động, gạch chân điều hướng active, hover, Slider, Checkbox, Focus ring | Giá bán hoặc con số tĩnh chỉ để đọc (tránh gây nhầm với phần tử tương tác và tránh chồng sắc xanh cạnh mốc pháp lý `tlc-safe`) |
| **Architectural Bronze** | `tlc-bronze` / `tlc-brand-gold` | Dấu ấn cố vấn & biên tập tinh tế: gạch nhấn `SectionHeading`, đường trích dẫn `ExpertInsight`, định danh **Thấp tầng (`LOW_RISE`)**, mốc thời gian thực địa, điểm nhấn tối ưu chi phí vốn, thẻ lọc Nhu cầu đang chọn và **cụm tag định vị chân dung khách hàng / phong cách sống trong trang chi tiết dự án (`ProjectDetailTagList`)** | Hover link điều hướng chung, số liệu KPBT tĩnh, hoặc tag trên thẻ lưới danh sách (`ProjectCard`) |
| **Trạng thái & Cảnh báo** | `tlc-safe` / `tlc-warn` / `tlc-risk` | Ngữ nghĩa tài chính & rủi ro: mốc pháp lý, dòng tiền dương/chiết khấu giảm giá (`tlc-safe`), ngưỡng thận trọng/bước nhảy lãi suất (`tlc-warn`), dòng tiền âm/áp lực cao/`Lưu ý nhanh`/`Không phù hợp nếu…` (`tlc-risk`) | Trang trí không mang nghĩa trạng thái; **cấm dùng token không tồn tại** (`tlc-positive`, `tlc-warning`, `tlc-danger`) |

* **Quy tắc icon (90% trung tính):** Ít nhất 90% icon giao diện dùng màu trung tính (`text-tlc-muted` / `text-tlc-body` / `text-tlc-ink`); chỉ tô màu Pine cho icon gắn hành động/tương tác hoặc `tlc-safe` / `tlc-warn` / `tlc-risk` khi biểu thị trạng thái/cảnh báo, và giữ `tlc-bronze` cực tiết chế cho điểm nhấn biên tập/cố vấn.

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

### 3.1. Thang cỡ chữ & Sàn tối thiểu

Do bộ font `Hanken Grotesk` + `Newsreader` có x-height thấp hơn ~6–8%, thang chữ nền được override trong `@theme inline` (`web/src/app/globals.css`) thay vì đổi `html { font-size }` hoặc dùng `zoom`:

| Token / Mức | Giá trị | Cỡ thực tế | Vai trò chuẩn |
| :--- | :--- | :---: | :--- |
| **Sàn tối thiểu** | `text-[12px]` | `12px` | Mức nhỏ nhất cho nhãn phụ, badge và dữ liệu vùng đọc công khai (**không dùng `10px–11px` mới**). |
| `--text-xs` | `0.8125rem` (`leading 1.45`) | `13px` | Metadata, chú thích phụ, nhãn bảng, dòng tiền phụ. |
| `--text-sm` | `0.9375rem` (`leading 1.55`) | `15px` | Chữ giao diện chính, link, giá Live Index, menu `xl:`. |
| `--text-fluid-body` | `clamp(0.9375rem, 0.9rem + 0.15vw, 1rem)` | `15–16px` | Văn bản nội dung đọc chính. |
| **Giá bán / KPI** | `text-base` → `text-lg` / `text-[17px]` | `16–18px` | Giá bán trên thẻ dự án, giá tham khảo căn nổi bật, khoảng tổng giá, KPI đầu trang. |

* Giữ nguyên `--text-base` (`16px`) trở lên và các token `--text-fluid-hero`, `--text-fluid-hero-compact`, `--text-fluid-h2`, `--text-fluid-h3` để bảo toàn nhịp `<h1>` 1 dòng và khung Hero.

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

---

## 6. Hệ thống Bố cục Co giãn (Editorial Layout Compositions v5) & Ngân sách Độ dài Chữ (Copy Budget)

### 6.1. Vai trò 5 khối chuẩn

| Khối / Primitive | Vị trí source | Vai trò chuẩn |
| :--- | :--- | :--- |
| **`CtaPanel`** | `web/src/components/ui/layout-compositions.tsx` | Khung CTA co giãn theo container (`tone`: `elevated` / `surface` / `pine-tint`; `align`: `auto` / `stacked` / `center`), tiêu đề `text-balance`, tự chuyển 2 hàng → 1 hàng ở `@[34rem]/cta`. |
| **`ScenarioShareBar`** | `web/src/components/ui/scenario-share-bar.tsx` | Cụm chia sẻ Link + lời nhắn Zalo dùng chung, nhãn mặc định gọn (`Copy link Zalo` / `Copy lời nhắn`), hỗ trợ `heading`, `bordered` và `@container/share`. |
| **`ActionBar` v2** | `web/src/components/ui/layout-primitives.tsx` | Giữ là 1 thẻ `<div>` đơn; hỗ trợ `grid-2`, `stack`, `scroll` và `auto-fit` (`minmax(min(100%,148px),1fr)`), cưỡng chế `min-w-0` + `items-stretch` để mọi nút trong cùng hàng cao bằng nhau và không tràn lưới. |
| **`DataTableShell`** | `web/src/components/ui/data-table-shell.tsx` | Wrapper cuộn ngang tự phát hiện tràn (`ResizeObserver` + `scroll`), hiện gợi ý `Vuốt ngang để xem đủ cột →`, gradient mờ mép phải và tùy chọn cột đầu cố định (`.data-table-sticky-first`). |
| **`SplitPane` + `SpecGrid` + `RelatedLinksGrid`** | `web/src/components/ui/layout-compositions.tsx` | `SplitPane` chia 2 cột (`5-7` / `6-6` / `7-5` / `8-4`) với `min-w-0` cả hai khe; `SpecGrid` tự rớt 1 cột trong hộp hẹp chống đụng số liệu; `RelatedLinksGrid` chuẩn hóa lưới link liên quan (`1 / 2 / 4` cột) thay `flex-wrap`. |

* **Kiểm soát tràn chữ nút (`Button` / `LuxuryButton`):** Mặc định `fit="nowrap"` để tương thích ngược 100%; dùng `fit="truncate"` cho nút trong khe hẹp 1 dòng và `fit="wrap"` cho nút cho phép xuống dòng (tự đổi sang `min-h-9`/`min-h-10`/`min-h-11` kèm padding dọc để không cắt chữ).

### 6.2. Quy tắc CSS Container Queries (`@container` — Tailwind v4)

1. **Cấm đặt `@container` trên phần tử `sticky` hoặc portal.**
2. **Đặt `@container/<name>` ở wrapper `<div>` ngoài**, và đặt toàn bộ class `@[...]/<name>:` ở **phần tử con trực tiếp bên trong** (phần tử không thể tự truy vấn container của chính nó).
3. **`layout-compositions.tsx` phải luôn Server-Component-safe** (tuyệt đối không gắn `"use client"`).

### 6.3. Phân tách 2 họ bảng dữ liệu

| Họ bảng | Giải pháp chuẩn | Lý do |
| :--- | :--- | :--- |
| **Bảng cuộn ngang thông thường** *(ví dụ: dòng tiền Financial Lab, lịch thanh toán, báo giá công khai, bảng Markdown)* | Bọc bằng **`<DataTableShell>`** | Tự phát hiện tràn ngang, hiện gợi ý cuộn, gradient mép phải và hỗ trợ cột đầu `sticky` (`.data-table-sticky-first`). |
| **Ma trận so sánh có `sticky thead` theo chiều dọc** *(ví dụ: `ComparisonTableGroups.tsx`)* | Giữ **`overflow-x-clip`** (KHÔNG bọc `DataTableShell`) | Đặt `overflow-x-auto` sẽ tạo scroll container cản trở `thead` bám đỉnh viewport khi cuộn dọc. |

### 6.4. Bảng Ngân sách Độ dài Chữ (Copy Budget tiếng Việt)

| Vị trí UI | Giới hạn khuyến nghị | Quy tắc kèm theo |
| :--- | :---: | :--- |
| Nút ngang hàng `grid-2` trên `393px` | **`≤ 16` ký tự** | Ví dụ: `Copy link Zalo` (14), `Copy lời nhắn` (13). Dùng `fit="truncate"` làm lưới an toàn. |
| Nút full-width (`w-full` / `stack`) | **`≤ 32` ký tự** | Nếu dài hơn, bật `fit="wrap"` để xuống dòng tự nhiên với `min-h-*`. |
| Đề mục chính `<h1>` công khai | **`≤ 28` ký tự** | Đứng độc lập 1 dòng toàn chiều rộng ở mọi viewport (`393px`–`1440px`). |
| Tiêu đề card / `CtaPanel` | Ngắn gọn, súc tích | Luôn bật `text-balance` để không treo 1 từ lẻ ở dòng cuối. |
| Số tiền / giá bán dưới `480px` | Ưu tiên **dạng rút gọn** | Ví dụ `17,8 tỷ` thay vì chuỗi đầy đủ `17.800.000.000 đ` trong ô hẹp; luôn kèm `.metric-value`. |
