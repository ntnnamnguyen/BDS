# Phase 00 — Workflow matrix v1

Ngày chốt: 2026-11-29. Backend là nguồn sự thật cho validation, authorization và state transition. Frontend chỉ hỗ trợ UX.

## Project

| Thao tác | Trạng thái đầu → cuối | Validation bắt buộc | Ghi dữ liệu | Invalidate | Audit mục tiêu | Khi lỗi |
|---|---|---|---|---|---|---|
| Tạo project | Không có → DRAFT | Admin key; tên 2–160 ký tự; slug duy nhất | Project `contentVersion=1`, page `version=1` | admin list | `PROJECT_CREATED` | Không tạo bản ghi một phần |
| Lưu editor | Bất kỳ → giữ nguyên | Admin key; project/page version khớp; DTO strict | Metadata, blocks và tăng cả hai version trong một transaction | admin list/edit/preview, public detail/list, sitemap | `PROJECT_EDITOR_SAVED` | Rollback toàn bộ; stale trả 409 |
| Xuất bản | DRAFT → PUBLISHED | Lưu editor + completeness gate | Candidate editor + `publishedAt`, tăng version | public list/detail, sitemap | `PROJECT_PUBLISHED` | Rollback toàn bộ, trả `PROJECT_INCOMPLETE` hoặc transition invalid |
| Lưu trữ | PUBLISHED → ARCHIVED | Version khớp | Candidate editor + `publishedAt=null` | public list/detail, sitemap | `PROJECT_ARCHIVED` | Rollback toàn bộ |
| Khôi phục | ARCHIVED → DRAFT | Version khớp | Candidate editor + status DRAFT | admin/preview, public/sitemap | `PROJECT_RESTORED_DRAFT` | Rollback toàn bộ |
| Xóa vĩnh viễn | DRAFT → deleted | Admin key; UI nhập đúng slug; backend xác nhận status DRAFT | Cascade page; lead giữ theo quan hệ hiện tại | admin list, public/sitemap | `PROJECT_DRAFT_DELETED` | Published/Archived trả 409, không xóa |
| Xem trước | DRAFT/PUBLISHED/ARCHIVED → giữ nguyên | Admin UI auth; fetch admin API theo ID | Không ghi | Không có | Không bắt buộc | 404 nếu không tồn tại; luôn noindex/no-store |

## Media

| Thao tác | Validation | Kết quả đúng | Chính sách lỗi |
|---|---|---|---|
| Upload | Admin key; size/MIME/magic bytes; folder allowlist | Storage object và DB row cùng tồn tại | Storage thành công nhưng DB lỗi phải xóa bù |
| Xóa | Admin key; không còn tham chiếu; typed confirmation khi cần | Đánh dấu/xóa theo chính sách hai pha | Không xóa DB trước khi storage/reconcile được xác nhận |

Media integrity được triển khai ở Phase 03; matrix này là contract bắt buộc.

## Lead

| Action | Transition hợp lệ |
|---|---|
| Liên hệ | NEW → CONTACTED |
| Theo dõi | CONTACTED → FOLLOWING |
| Đóng | FOLLOWING → CLOSED |
| Hủy | NEW/CONTACTED/FOLLOWING → CANCELLED |
| Mở lại | CLOSED/CANCELLED → trạng thái được chọn qua action riêng, bắt buộc lý do |

Lead state machine và audit activity được triển khai ở Phase 05. Endpoint hiện tại không được coi là contract cuối.

## Quy tắc mock parity

- Mock dùng cùng action enum: `NONE | PUBLISH | ARCHIVE | RESTORE_DRAFT`.
- Mock kiểm tra cả hai version, completeness và state transition trước khi commit override.
- Mock delete chỉ xóa DRAFT.
- Cùng input nghiệp vụ phải cho cùng `code/status` như backend, ngoại trừ lỗi storage/network.

## Quyết định đã chốt

- Không gửi trực tiếp `publicationStatus` từ editor.
- Archive khác delete; Published/Archived không hard-delete.
- Preview theo ID, nằm dưới `/admin`, không dùng public slug/status.
- Mọi mutation admin phải qua backend guard; Server Action không phải biên authorization cuối.
