# Bộ Bàn Giao Thiết Kế Cho Google Stitch (`stitch.withgoogle.com`)

Thư mục này đóng gói toàn bộ quy chuẩn thẩm mỹ, cấu trúc dữ liệu và prompt chuẩn hóa để bạn mang giao diện frontend của **Hanoi Estate** sang **Google Stitch** thiết kế lại miễn phí, rồi đưa bản HTML/Tailwind (hoặc ảnh chụp màn hình) quay lại cho AI ghép vào code Next.js (`web/src/`) mà không làm hỏng logic backend, bảo mật hay SEO.

## Thành phần trong gói bàn giao

1. [`01-design-system.md`](./01-design-system.md) — Bộ Design Tokens (`#F2EFED`, `#1A1A1A`, `#745B40`, `Cormorant Garamond` + `Inter`), quy tắc bố cục, typography, điều hướng và danh sách các thành phần bắt buộc giữ nguyên logic.
2. [`02-screen-prompts.md`](./02-screen-prompts.md) — Bộ prompt soạn sẵn theo từng màn hình (`/`, `/projects`, `/projects/[slug]`, `/projects/compare`, `/analysis`, `/contact`, `/expert-insights`) kèm dữ liệu mẫu thực tế từ `web/src/lib/mocks/`.

---

## Quy trình 4 bước làm việc với Google Stitch

### Bước 1 — Chuẩn bị ảnh tham chiếu từ bản web hiện tại
- Mở trình duyệt tới `http://localhost:3001` (nếu dev server đang chạy; nếu chưa, chạy `pnpm dev` trong `web/`).
- Chụp ảnh màn hình các trang chính ở **Desktop (`1440×900`)** và **Mobile (`390×844`)**:
  - `/` (Trang chủ)
  - `/projects` (Danh mục dự án)
  - `/projects/heritage-west-lake` (Chi tiết dự án + tab `Bài toán tài chính` và `Mặt bằng`)
  - `/projects/compare` (So sánh dự án — chọn sẵn 2 dự án)
  - `/analysis` (Công cụ dòng tiền)
  - `/contact` (Kết nối riêng tư)

### Bước 2 — Nạp Design System vào Stitch
1. Truy cập `https://stitch.withgoogle.com` và tạo một project mới (ví dụ: `Hanoi Estate Advisory Redesign`).
2. Dán nội dung của [`01-design-system.md`](./01-design-system.md) làm ngữ cảnh hệ thống thiết kế (hoặc lưu thành `design.md` trong Stitch).
3. Upload ảnh chụp hiện tại của từng màn hình kèm prompt tương ứng trong [`02-screen-prompts.md`](./02-screen-prompts.md).

### Bước 3 — Tinh chỉnh theo nguyên tắc "Đổi giao diện, giữ nguyên xương sống"
- **Thoải mái thay đổi trên Stitch:** bố cục lưới (grid/columns), khoảng trắng, thẻ bài, tab, hiệu ứng thị giác, độ nhấn tương phản, trải nghiệm di động, thứ tự trình bày thông tin cho trực quan hơn.
- **Không xóa bỏ các khối nghiệp vụ cốt lõi sau** (vì gắn trực tiếp với D1/R2/Turnstile/SEO):
  - Thanh Header thống nhất: 4 mục chính (`Dự án`, `Phân tích dòng tiền`, `Góc nhìn chuyên gia`, `Phương pháp`) + 1 nút CTA duy nhất **`Kết nối riêng tư`** (`/contact`).
  - **Hồ sơ pháp lý 6 cột mốc kiểm chứng** (`VERIFIED` / `PENDING` / `UNAVAILABLE` / `NOT_APPLICABLE` + liên kết văn bản).
  - Khối cảnh báo trung thực ***"Dự án này KHÔNG phù hợp nếu anh/chị..."***.
  - Kênh chuyển đổi kép ở trang dự án: **Trao đổi riêng tư** (`PrivateContactForm` có Turnstile) và **Theo dõi cập nhật không gọi sales** (`ProjectWatchlistWidget`).
  - **9 nhóm tab chi tiết dự án** (`Tổng quan`, `Vị trí`, `Tiện ích`, `Hình ảnh`, `Mặt bằng`, `Tiến độ`, `Bảng giá`, `Bài toán tài chính`, `Chính sách`).

### Bước 4 — Xuất từ Stitch để ghép lại vào code `web/`
Khi đã có phương án ưng ý trong Stitch:
1. Xuất code **HTML + Tailwind CSS** (file `.html` / `.zip` từ Stitch) và lưu kèm ảnh chụp màn hình bản mới vào một thư mục (hoặc bấm *Copy to Figma* nếu bạn muốn tinh chỉnh thêm bằng tay).
2. Quay lại Antigravity và nhắn kèm đường dẫn file HTML/ảnh mới (ví dụ: *"Áp dụng thiết kế mới trong `<đường dẫn>` vào `web/`"*). Mình sẽ chuyển các đoạn Tailwind/layout mới vào đúng component React hiện có mà giữ 100% logic Zod, Prisma D1, R2, Turnstile và kiểm định SEO/tests.
