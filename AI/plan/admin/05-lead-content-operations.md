# Phase 05 — Lead và content operations

**Trạng thái:** Code complete & local QA pass — 2026-12-10 (Pending live DB migration & owner privacy retention approval)  
**Ưu tiên:** P1  
**Phụ thuộc:** Phase 04 Complete  
**Mục tiêu:** Admin hỗ trợ công việc vận hành thật thay vì chỉ đổi enum; content SEO có owner/source/review workflow rõ.

## Track A — Lead operations

### Bước 1 — Lead transition policy

- Enforce state machine từ Phase 00 ở backend.
- Reopen/cancel cần lý do.
- Không cho UI bypass bằng select tự do nếu transition bị cấm.

### Bước 2 — Lịch sử và ghi chú

Thêm model `LeadActivity`/`LeadNote` tối thiểu:

- Lead ID.
- Actor ID.
- Action/status from/to.
- Note nội bộ.
- Timestamp.

Không ghi raw PII dư thừa vào audit payload.

### Bước 3 — Follow-up workflow

- `assignedTo`, `followUpAt`, priority/tag nếu có nhu cầu thật.
- View overdue/today/upcoming.
- Không gửi email/SMS tự động trước khi có consent/template/owner approval.

### Bước 4 — Privacy và retention

- Chốt retention/delete/anonymize policy cho lead.
- Export cần role, audit và không để file public.
- Search/log/analytics không chứa message, phone hoặc email ngoài phạm vi vận hành.

## Track B — Content operations

### Bước 1 — Quyết định source of truth

Chọn một phương án, không triển khai đồng thời:

- Giữ MDX trong Git: admin chỉ read-only inventory/status; chỉnh sửa qua PR/review.
- Chuyển sang DB/CMS: cần model article, revision, author/reviewer/source và migration/render contract.

Khuyến nghị ngắn hạn: giữ MDX + Git review; không cho runtime admin ghi trực tiếp vào filesystem production.

### Bước 2 — Editorial inventory trong admin

- Hiển thị article, indexable gate issues, author/reviewer/source/update date.
- Link tới workflow chỉnh sửa được duyệt.
- Không cho bật indexable nếu gate fail.

### Bước 3 — Nếu chọn CMS/DB

- Draft/review/approved/published/archived state machine.
- Revision history và scheduled publish nếu thật sự cần.
- Render/sanitize rich text/MDX an toàn.
- Preview protected và sitemap/editorial gate parity.

## Kết quả đầu ra bắt buộc

- Lead status không thể nhảy ngoài policy.
- Mọi thay đổi lead có history và actor.
- Follow-up overdue có thể truy xuất.
- Có retention/privacy decision được owner duyệt.
- Content source of truth được chốt; không tạo hai hệ thống song song.
- Article thiếu author/reviewer/source không thể được index qua admin.

## Kiểm thử

- Lead transition/reopen/cancel/history.
- Concurrent lead update.
- Authorization cho notes/export/delete.
- Content editorial gate ở UI và backend/CMS.
- Sanitization/preview nếu có rich content runtime.

## Gate hoàn tất

- [ ] Lead workflow và privacy policy được duyệt. (Đã code anonymize & policy; chờ owner xác nhận thời hạn lưu trữ.)
- [x] Activity/history tests pass.
- [x] Content source-of-truth decision được lưu (`evidence/05-content-source-decision.md`).
- [x] Editorial inventory/gate pass (`/admin/content`).
- [x] Không có PII leak trong log/event/export URL.

## Rollback

Lead fields mới phải nullable/backward-compatible. Có thể tắt follow-up/export UI riêng. Nếu CMS migration không ổn, giữ MDX/Git là nguồn thật và không đồng bộ hai chiều.

