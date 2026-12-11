# DESIGN SYSTEM — Hanoi Estate (Quiet Luxury Real Estate Advisory)

Dùng tài liệu này làm ngữ cảnh hệ thống thiết kế (Design Guidelines) trong **Google Stitch** để mọi màn hình sinh ra giữ đúng bản sắc thương hiệu tư vấn bất động sản độc lập, dựa trên dữ liệu tại Hà Nội.

---

## 1. Brand Voice & Positioning

- **Định vị:** Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu (*"Rủi ro & pháp lý được trình bày trước lợi nhuận kỳ vọng"*).
- **Cảm giác thị giác:** Quiet Luxury / Editorial Advisory — điềm tĩnh, minh bạch, học thuật, có chiều sâu tài chính; **tuyệt đối tránh** cảm giác web môi giới ồn ào (không màu neon chói, không popup giảm giá đếm ngược, không badge nhấp nháy, không bo tròn quá mức kiểu app tiêu dùng).
- **Ngôn ngữ hiển thị:** Tiếng Việt có dấu đầy đủ (`lang="vi"`).

---

## 2. Color Tokens (Trích từ `web/src/app/globals.css`)

| Token | Hex | Vai trò sử dụng |
| :--- | :--- | :--- |
| `luxury-base` (Background) | `#F2EFED` | Nền cát ấm chủ đạo cho toàn bộ các trang công khai |
| `luxury-ink` (Foreground) | `#1A1A1A` | Chữ chính, tiêu đề đậm, nút CTA chính (`bg-[#1A1A1A] text-white`) |
| `luxury-bronze` (Primary Accent) | `#745B40` | Điểm nhấn đồng cổ: active tab, link gạch chân mảnh, chỉ số nhấn mạnh |
| `luxury-stone` (Muted Text) | `#67615B` | Văn bản mô tả phụ, metadata, nhãn trường dữ liệu (đạt chuẩn tương phản AA) |
| `luxury-taupe` (Secondary / Subtle) | `#D9D1C7` | Nền khối nhấn nhẹ, đường viền mềm |
| `border` / `input` | `#D1CDC7` | Viền mảnh (`1px solid`), kẻ bảng, gạch chân input tối giản |
| Elevated Card Surface | `#FFFFFF` / `rgba(255,255,255,0.7)` | Thẻ form nổi, thẻ hồ sơ pháp lý 6 mốc, bảng tính tài chính |
| Warm Dark Accent (Footer / Highlight) | `#1C1B1A` | Nền Footer; chữ nổi `#C7AA88` trên nền tối |
| Semantic Status — Verified | Emerald `#065F46` trên nền `#ECFDF5` | Mốc pháp lý đã xác minh văn bản |
| Semantic Status — Pending / Risk | Amber `#92400E` trên nền `#FFFBEB` / Rose `#9F1239` | Mốc đang hoàn thiện / Lưu ý rủi ro |

---

## 3. Typography & Readability Scale

- **Display / Editorial Headings (`--font-serif`):** `Cormorant Garamond` (weights `400`, `500`, `600`, `700`, hỗ trợ tập ký tự `"vietnamese"`). Dùng cho H1 (`text-4xl md:text-6xl`), H2/H3 tiêu đề section, tên dự án và con số KPI nổi bật.
- **UI Body, Data Tables & Controls (`--font-sans`):** `Inter` (hỗ trợ `"vietnamese"`). Dùng cho thân bài (`14px–16px`, `leading-relaxed`), bảng dữ kiện tài chính, nhãn trường dữ liệu và nút bấm.
- **Quy chuẩn cỡ chữ tối thiểu:**
  - Nhãn dữ liệu quan trọng (giá, pháp lý, lợi suất, label input, nút mobile): tối thiểu **`11px–12px`** (`text-[11px]` hoặc `text-xs`) với tracking vừa phải (`0.12em–0.18em`), tránh chữ quá bé khó đọc trên mobile.
  - Chỉ tiêu đề eyebrow trang trí phụ mới dùng `10px–11px`.

---

## 4. Shape, Elevation & Grid

- **Corner Radius:** Góc sắc kiến trúc (`--radius: 0.15rem` ≈ `2px–4px` hoặc `rounded-none`). Card, nút bấm, khung ảnh dùng cạnh sắc hoặc bo siêu nhẹ.
- **Borders > Heavy Shadows:** Ưu tiên phân tách khối bằng đường viền mảnh `1px` (`border-[#D1CDC7]`) và khoảng thở rộng (whitespace), chỉ dùng `shadow-xl` nhẹ cho thẻ form hoặc floating tray.
- **Image Styling:** Hiển thị ảnh công trình **đủ màu sắc tự nhiên (full-color, sắc nét)**, tỷ lệ `4:3` cho Project Card trong danh mục để quan sát được nhiều dự án và thông số dữ liệu cùng lúc.
- **Container & Breakpoints:**
  - Desktop container: `max-w-7xl` (`1280px`) với padding ngang `24px` (`px-6`).
  - Mobile target viewport: `390px`, đảm bảo mọi bảng rộng đều bọc trong vùng cuộn ngang nội bộ (`overflow-x-auto`) và grid con có `min-w-0` để không bao giờ tràn ngang toàn trang.

---

## 5. Global Shell (Áp dụng thống nhất trên mọi trang công khai)

### Sticky Header (`h-20`, `backdrop-blur-md`, `bg-[#F2EFED]/85`)
- **Trái:** Logo wordmark `HANOI` + italic bronze `ESTATE`
- **Giữa (Desktop):** 4 liên kết gọn: `Dự án` (`/projects`), `Phân tích dòng tiền` (`/analysis`), `Góc nhìn chuyên gia` (`/expert-insights`), `Phương pháp` (`/methodology`)
- **Phải (Desktop):** 1 nút/link CTA duy nhất **`Kết nối riêng tư`** (`/contact`) — không lặp thêm mục "Liên hệ" trong menu giữa.
- **Mobile (`< 1024px`):** Nút hamburger mở menu gồm 4 liên kết trên + vạch ngăn + **`Kết nối riêng tư`**.

### Dark Warm Footer (`bg-[#1A1A1A] text-white`)
- **Cột 1 (5/12):** Brand bio + link `Về người xây dựng Hanoi Estate` (`/about`)
- **Cột 2 (3/12):** `Danh mục` (`Quỹ căn tuyển lựa`, `Công cụ dòng tiền`, `Báo cáo thị trường`, `Phương pháp thẩm định`)
- **Cột 3 (4/12):** Thẻ nhấn nhẹ `bg-white/5` — `Liên kết riêng tư` + link `Bắt đầu cuộc hội thoại` (`/contact`)
- **Chân trang:** Bản quyền + `Chính sách bảo mật` (`/privacy`) + `Miễn trừ trách nhiệm` (`/disclaimer`).
