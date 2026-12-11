# Phase 03 — Công cụ So sánh 2–3 Dự án & Định vị giá khu vực

**Ưu tiên:** P1 (Kế tiếp)  
**Trạng thái:** Complete  
**Phụ thuộc:** Khuyến nghị triển khai sau Phase 01 & Phase 02 để bảng so sánh có đủ chiều sâu về pháp lý 6 mốc và mật độ tòa

---

## 1. Mục tiêu & Bài toán thị trường

Ở phân khúc trung - cao cấp tại Hà Nội, khách hàng gần như không bao giờ xem 1 dự án rồi mua ngay mà luôn đặt 2–3 dự án cùng quận hoặc cùng ngân sách cạnh nhau để cân nhắc. Hiện tại `ProjectsExplorer.tsx` chỉ hỗ trợ lọc danh sách; chưa có công cụ đối chiếu trực diện.

Phase 03 bổ sung:
1. **Thanh chọn so sánh (Compare Tray)** ngay trên `/projects` cho phép chọn tối đa 3 dự án.
2. **Trang So sánh `/projects/compare?slugs=a,b,c`** đối chiếu song song các chỉ số khách quan lấy trực tiếp từ D1.
3. **Khung tham chiếu đơn giá khu vực** (tính từ chính dữ liệu các dự án đang có + ngưỡng tham chiếu được biên tập viên kiểm duyệt, tuyệt đối không bịa số liệu).

---

## 2. Thiết kế dữ liệu & Trích xuất chỉ số so sánh

### 2.1. Chuẩn hóa dữ liệu so sánh (`web/src/features/projects/compare.ts`)
Xây dựng hàm thuần trích xuất bảng chỉ số chuẩn từ `ProjectDetail` để mọi dự án đều so sánh được đồng nhất:
- **Thông tin cơ bản:** Vị trí (quận/huyện), Trạng thái bán hàng (`salesStatus`), Ngày cập nhật giá (`priceAsOf`).
- **Định giá & Lợi suất:** Khoảng giá (`priceRange`), Đơn giá tham chiếu (`referencePricePerSqm?: number` — có thể cấu hình trên `Project` hoặc trích từ các căn trong `FLOOR_PLAN`), Lợi suất thuê dự kiến (`expectedYield`), Giả định lợi suất (`yieldAssumptions`).
- **Pháp lý & Độ tin cậy:** Số mốc pháp lý đã xác minh (ví dụ `5/6 mốc` từ Phase 02) hoặc `legalStatus`, Ngày kiểm tra pháp lý (`legalCheckedAt`).
- **Quy mô & Mật độ vận hành (trích tự động từ `FLOOR_PLAN`):**
  - Số phân khu / số tòa tháp.
  - Mật độ căn/sàn & hệ thống thang máy tiêu biểu của tòa chính (VD: *6–9 căn/sàn · 6 thang khách*).
  - Dải diện tích sản phẩm (min–max m²).
- **Nhận định cố vấn:** Ưu điểm nổi bật (`pros`), Lưu ý rủi ro (`cons`), Không phù hợp với (`notSuitableFor`).

### 2.2. Nguồn dữ liệu Server (`web/src/features/projects/api.server.ts`)
- Thêm hàm `getProjectsBySlugsForComparison(slugs: string[])` chỉ truy vấn tối đa 3 dự án `PUBLISHED` (hoặc mock fallback khi dev) và trả kèm `page.blocks` đã parse an toàn.
- Gắn `no-index` / `robots: { index: false, follow: true }` cho route query `/projects/compare?slugs=...` để tránh sinh hàng loạt tổ hợp URL mỏng gây loãng SEO (tuân thủ nguyên tắc Phase 02 SEO).

---

## 3. Giao diện người dùng

### 3.1. Tích hợp trên `/projects` (`ProjectsExplorer.tsx` & `ProjectCard.tsx`)
- Thêm nút chọn **"So sánh"** (checkbox/toggle gọn ở góc card) quản lý trạng thái tối đa 3 dự án ở thanh bar nổi phía dưới màn hình (floating compare bar).
- Khi đã chọn ≥ 2 dự án, bấm **"Đối chiếu ngay (N/3)"** để điều hướng sang `/projects/compare?slugs=...`.

### 3.2. Trang So sánh `/projects/compare` (`web/src/app/(public)/projects/compare/page.tsx`)
- Bố cục bảng kiến trúc **sticky header** tên dự án + ảnh + nút xem chi tiết / yêu cầu tư vấn riêng.
- Các nhóm hàng có thể thu gọn hoặc nhảy nhanh:
  1. *Định giá & Lợi suất* (kèm thanh đối chiếu đơn giá tương đối giữa các dự án đang so).
  2. *Pháp lý & Kiểm chứng* (hiển thị tỷ lệ hoàn thành 6 cột mốc).
  3. *Quy hoạch Tòa & Mật độ sống* (tự động đọc từ `FLOOR_PLAN` mới).
  4. *Ưu điểm, Rủi ro & Nhóm khách không phù hợp*.
- Nút **“Nhờ cố vấn phân tích chọn 1 trong N dự án này”** -> gửi `interestData` chứa danh sách slug/tên các dự án đang đặt lên bàn cân.
- Hỗ trợ hiển thị tốt trên mobile (chọn cặp 2 dự án cuộn ngang mượt, giữ cột tiêu chí).

---

## 4. File dự kiến tạo mới & chỉnh sửa

- `web/src/features/projects/compare.ts` (tạo mới)
- `web/src/features/projects/components/CompareTrayContext.tsx` & `CompareTrayBar.tsx` (tạo mới)
- `web/src/features/projects/components/ProjectComparisonMatrix.tsx` (tạo mới)
- `web/src/app/(public)/projects/compare/page.tsx` (tạo mới)
- `web/src/features/projects/components/ProjectsExplorer.tsx`
- `web/src/features/projects/components/ProjectCard.tsx`
- `web/src/features/projects/api.server.ts`
- `web/src/server/projects/projects.service.ts`
- `web/scripts/test-domain-services.ts` & `web/scripts/verify-seo-release.mjs`

---

## 5. Tiêu chí nghiệm thu (Verification Gate)

1. Chọn tối đa 3 dự án trên `/projects`, sang `/projects/compare` thấy đầy đủ thông số, không lỗi khi thiếu block `FLOOR_PLAN` hoặc dự án chỉ có dữ liệu tối thiểu.
2. Trang `/projects/compare` khai báo `noindex, follow` (không vào sitemap.xml) để bảo vệ ngân sách crawl.
3. Unit test kiểm tra logic trích xuất dải diện tích, số tòa và số mốc pháp lý từ `ProjectDetail` chuẩn xác với cả dữ liệu mới và dữ liệu legacy.
4. Pass `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm seo:release-check` và refresh `.codex/local-code-map/`.
