# Phase 03 — Media integrity và upload security

**Trạng thái:** Code complete & local QA pass — 2026-12-10 (Pending live DB migration & Cloudinary staging smoke)  
**Ưu tiên:** P0  
**Phụ thuộc:** Phase 00 Complete; có thể triển khai song song Phase 01–02  
**Mục tiêu:** Không tạo orphan asset, broken image hoặc upload nguy hiểm; delete luôn biết asset đang được dùng ở đâu.

## Bước triển khai

### Bước 1 — Chặn upload trước khi vào memory quá mức

- Cấu hình Multer `limits.fileSize = 15 MB`, `files = 1` tại interceptor.
- Giới hạn request body ở reverse proxy/deployment.
- Map lỗi quá dung lượng thành 413 có message ổn định.

### Bước 2 — Xác minh nội dung file

- Kiểm tra magic bytes/signature thay vì chỉ tin `file.mimetype`.
- Allowlist JPEG, PNG, WebP, AVIF, GIF và PDF theo nhu cầu thật.
- Tạm bỏ SVG; chỉ bật lại nếu có sanitizer, CSP và cách serve an toàn.
- Chuẩn hóa filename; không dùng filename làm storage path hoặc HTML.

### Bước 3 — Upload compensation

Flow đề xuất:

1. Upload storage.
2. Ghi database.
3. Nếu DB fail, gọi storage delete compensation.
4. Nếu compensation fail, ghi reconciliation job/error record.

Cloudinary delete phải kiểm tra HTTP response/result, không swallow toàn bộ lỗi.

### Bước 4 — Media usage tracking

MVP:

- Kiểm tra `Project.thumbnailUrl` và URL/media ID trong `ProjectPage.blocks` trước delete.
- API trả danh sách nơi đang sử dụng.

Thiết kế dài hạn:

- Block schema lưu `mediaId` cùng URL snapshot.
- Tạo `MediaReference` hoặc index usage được cập nhật trong atomic project save.

### Bước 5 — Soft delete/two-phase delete

- Media đang dùng: reject `MEDIA_IN_USE`.
- Media không dùng: đánh dấu pending/deleted, xóa storage, sau đó finalize DB.
- Có retry/reconciliation cho external failure.
- Force delete chỉ dành role phù hợp, yêu cầu replace/confirmation và audit.

### Bước 6 — Admin UX

- Hiển thị file type, size, dimensions/page count nếu có.
- Hiển thị “đang được dùng tại” trước delete.
- Disable delete trong lúc pending.
- Pagination và retry upload không tạo duplicate.

## Kết quả đầu ra bắt buộc

- File vượt 15 MB bị chặn trước khi đọc đầy đủ vào memory.
- MIME spoof bị reject.
- SVG không được nhận khi chưa sanitize.
- DB failure sau upload không để orphan không theo dõi.
- Asset đang dùng không thể xóa.
- Cloudinary/DB failure có trạng thái retry/reconcile, không giả success.

## Kiểm thử

- Upload đúng/sai signature, oversize, zero-byte, multiple file.
- DB create fail sau storage success.
- Storage delete timeout/error.
- Delete media đang dùng/không dùng.
- Concurrent replace/delete.
- Mock storage có cùng error contract.

## File dự kiến ảnh hưởng

- `server/src/modules/media/admin-media.controller.ts`.
- `server/src/modules/media/media.service.ts` và adapter/port.
- Prisma Media/MediaReference migration nếu chọn thiết kế dài hạn.
- Web media schemas/actions/library/picker.
- Project block media fields.

## Gate hoàn tất

- [x] Upload security tests pass.
- [x] Compensation/reconciliation tests pass.
- [x] Media usage guard pass.
- [x] Không có destructive force delete mặc định.
- [x] UI hiển thị dependency và lỗi rõ.
- [x] Typecheck/lint/test/build pass.

## Rollback

Có thể tắt delete media hoàn toàn trong production nếu usage index/reconciliation lỗi. Upload mới có thể chuyển read-only bằng feature flag; không rollback về MIME-only SVG upload.

