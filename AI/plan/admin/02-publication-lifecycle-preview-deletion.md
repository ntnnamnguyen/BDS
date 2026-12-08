# Phase 02 — Publication lifecycle, preview và deletion

**Trạng thái:** Complete — 2026-11-30  
**Ưu tiên:** P0  
**Phụ thuộc:** Phase 01 Complete  
**Mục tiêu:** Trạng thái project trên UI luôn khớp backend/public; archive, restore và delete có ý nghĩa riêng.

## Bước triển khai

### Bước 1 — Enforce state machine ở backend

- Dùng action enum từ Phase 01 hoặc endpoint riêng cho publish/archive/restore.
- Reject transition không hợp lệ bằng `PROJECT_TRANSITION_INVALID`.
- Publish chạy completeness gate trên candidate data.
- Archive đặt `publishedAt = null` hoặc giữ lịch sử ở audit theo policy đã duyệt.

### Bước 2 — Sửa publication UI

Không dùng select cho phép chọn mọi trạng thái. Hiển thị action theo state:

- Draft: `Xuất bản`, `Xóa bản nháp`.
- Published: `Lưu thay đổi`, `Lưu trữ`.
- Archived: `Khôi phục về bản nháp`.

Action phá hủy cần dialog có tên project và consequence; hard delete yêu cầu gõ slug/tên.

### Bước 3 — Preview protected

- Thêm `/admin/projects/:id/preview` hoặc signed preview route.
- Preview dùng admin API theo ID, không phụ thuộc public slug/status.
- Response noindex/no-store và vẫn qua admin authentication.
- Dùng cùng public renderer để tránh preview/public drift.

### Bước 4 — Remove misleading actions

- Đổi `DeleteButton` hiện tại thành `ArchiveButton` với icon/label đúng.
- Chỉ hiện public “Xem” cho Published.
- Draft/Archived dùng protected preview.
- Implement API wrapper cho hard-delete draft; không dùng archive thay delete.

### Bước 5 — Mock parity

- Mock publish phải chạy completeness gate.
- Mock transition phải dùng cùng state machine.
- Mock delete chỉ xóa Draft.

## Kết quả đầu ra bắt buộc

- Không còn trường hợp UI Draft nhưng backend Published.
- Draft/Archived preview được mà không public index.
- Archive không bị gọi nhầm là delete.
- Hard delete chỉ áp dụng Draft và có confirmation mạnh.
- Public cache/sitemap được invalidate đúng sau mỗi transition.

## Kiểm thử

- Transition table unit test.
- Controller/service tests cho 400/409/404.
- E2E từng action theo trạng thái.
- Preview authentication/noindex/no-store.
- Public route 404 sau archive và xuất hiện lại sau publish hợp lệ.

## Gate hoàn tất

- [x] Tất cả transition hợp lệ/không hợp lệ có test.
- [x] UI không thể gửi action ngoài state machine.
- [x] Protected preview pass.
- [x] Draft delete pass; Published/Archived delete bị chặn.
- [x] Cache/sitemap verification pass.

## Rollback

Nếu preview route có nguy cơ lộ dữ liệu, disable route bằng feature flag. Nếu restore/delete workflow chưa ổn, ẩn action nhưng giữ archive/publish backend policy; không quay lại select tự do.

