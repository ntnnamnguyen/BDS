# Kế hoạch Tính năng Cạnh tranh Thị trường — Hanoi Estate (`AI/plan/future`)

## 1. Mục tiêu chiến lược

Chuyển hóa định vị **"Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu — Pháp lý · Dòng tiền · Kịch bản rủi ro"** từ thông điệp tĩnh thành **bộ công cụ ra quyết định tương tác** ngay trên từng dự án, từng tòa và từng mã căn.

Thay vì cạnh tranh bằng số lượng tin rao vặt đại trà, Hanoi Estate tập trung giải quyết 5 nỗi đau lớn nhất của người mua ở thật và nhà đầu tư tại thị trường Hà Nội hiện nay:

1. Sợ cú sốc dòng tiền khi hết thời gian hỗ trợ lãi suất 0% (HTLS) và không biết chọn phương án thanh toán tối ưu.
2. Mất niềm tin vì thông tin pháp lý chung chung, thiếu văn bản kiểm chứng và chỉ nói một chiều.
3. Khó đánh giá một dự án là đắt hay hợp lý khi đặt cạnh các dự án cùng tầm giá/quận.
4. Ngại để lại số điện thoại sớm khi chỉ muốn theo dõi tiến độ pháp lý hoặc bảng giá đợt mở bán mới.
5. Thiếu góc nhìn trực quan về quy hoạch hạ tầng tương lai, hướng nắng nóng (Tây/Tây Nam) và nguồn ồn quanh từng tòa.

> **Lưu ý:** Toàn bộ tài liệu trong `AI/plan/future/` là kế hoạch triển khai kỹ thuật. Mỗi phase chỉ được đánh dấu `Complete` khi có source code, migration/test tương ứng và pass kiểm tra (`typecheck`, `lint`, `test`, `build`, `seo:release-check`).

---

## 2. Lộ trình 5 Phase & Thứ tự ưu tiên

| Phase | Tên hạng mục | Ưu tiên | Phụ thuộc | Giá trị cốt lõi cho thị trường & chuyển đổi |
|---|---|---|---|---|
| [01](./01-project-financial-lab-and-stress-test.md) | **Financial Lab & Stress-test hết ân hạn theo Căn/Tòa** | P0 (Làm ngay) | Không | Cho phép bấm từ từng căn trong `FloorPlanBlock` để mô phỏng 3 phương án thanh toán + stress-test lãi suất thả nổi, đẩy thẳng kịch bản vào `interestData` của lead |
| [02](./02-legal-dossier-and-suitability-gate.md) | **Hồ sơ Pháp lý 6 mốc & "Không phù hợp với ai"** | P0 (Làm ngay) | Không | Nâng cấp `legalStatus` từ 1 dòng chữ thành checklist 6 cột mốc pháp lý kèm chứng từ PDF/ảnh trên R2 và tiêu chí loại trừ rõ ràng |
| [03](./03-project-comparison-and-price-benchmark.md) | **So sánh 2–3 Dự án & Định vị giá khu vực** | P1 (Kế tiếp) | 01, 02 (khuyến nghị) | Route `/projects/compare` đối chiếu trực diện giá/m², mật độ tòa/thang máy, pháp lý, lợi suất và ưu/nhược điểm giữa các dự án |
| [04](./04-project-watchlist-and-price-alerts.md) | **Theo dõi biến động Giá & Pháp lý (Watchlist Lead)** | P1 (Kế tiếp) | Không | Thu nhóm khách đang nghiên cứu 1–3 tháng qua nút "Nhận thông báo khi dự án có cập nhật mới" (D1 + Turnstile, không ép gọi sales ngay) |
| [05](./05-location-planning-layers-and-sun-analysis.md) | **Lớp Quy hoạch Hạ tầng & Hướng nắng/ồn trên Bản đồ** | P2 (Mở rộng) | Không | Bật/tắt layer hạ tầng hiện hữu vs quy hoạch có mốc năm và đánh dấu mặt hướng Tây/nguồn ồn gắn với từng Tòa trên `LocationBlock` |

---

## 3. Nguyên tắc kỹ thuật bắt buộc (Cloudflare Workers Unified App)

Mọi phase triển khai trong `web/` phải tuân thủ nghiêm ngặt các quy chuẩn hiện hành của dự án:

1. **Kiến trúc phân lớp:** Giao diện và Server Actions đặt tại `web/src/features/` và `web/src/app/`; business logic, chính sách, Prisma D1 và R2 đặt tại `web/src/server/`.
2. **Tương thích Cloudflare Workers:** Không dùng `node:fs` ở runtime, không dùng thư viện cần runtime `eval`; mọi dữ liệu mới lưu trên Cloudflare D1 (`web/prisma/schema.prisma`) và tệp đính kèm lưu trên Cloudflare R2 (`MEDIA_BUCKET`).
3. **Tương thích ngược JSON Blocks:** Các thay đổi trên `Project.analysis`, `ProjectPage.blocks` (`FLOOR_PLAN`, `FINANCIAL_LAB`, `LOCATION`) phải giữ backward-compatible với bản ghi D1 cũ thông qua Zod `.optional()` / `.default()` và hàm normalize.
4. **Bảo mật & RBAC:** Mọi form công khai thu thập thông tin liên hệ/watchlist đều phải xác minh Cloudflare Turnstile ở server và bảo vệ PII trong `audit_logs` / `analytics`. Mọi chỉnh sửa dữ liệu trong Admin đều đi qua `ADMIN` / `EDITOR` RBAC.
5. **Trung thực dữ liệu & SEO:** Không bịa số liệu lịch sử giá, không tự tạo trang so sánh mỏng bị trùng lặp index (`noindex` cho tổ hợp query so sánh động hoặc chỉ index các cặp đối chiếu được biên tập chủ đích).
6. **Quy trình Code Map & Kiểm tra:** Trước và sau mỗi phase, chạy `Build-CodeMap.ps1` và kiểm tra đủ `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm seo:release-check` trong `web/`.

---

## 4. Danh sách tài liệu chi tiết

- [01 — Financial Lab & Stress-test hết ân hạn theo Căn/Tòa](./01-project-financial-lab-and-stress-test.md)
- [02 — Hồ sơ Pháp lý 6 mốc & Tiêu chí "Không phù hợp với ai"](./02-legal-dossier-and-suitability-gate.md)
- [03 — Công cụ So sánh 2–3 Dự án & Định giá tham chiếu](./03-project-comparison-and-price-benchmark.md)
- [04 — Hệ thống Theo dõi Biến động Giá & Pháp lý (Watchlist Lead)](./04-project-watchlist-and-price-alerts.md)
- [05 — Lớp Quy hoạch Hạ tầng & Phân tích Hướng nắng/Tiếng ồn](./05-location-planning-layers-and-sun-analysis.md)
