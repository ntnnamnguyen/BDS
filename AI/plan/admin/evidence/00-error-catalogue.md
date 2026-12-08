# Phase 00 — Error code catalogue v1

| HTTP | Code | Ý nghĩa | UI bắt buộc |
|---:|---|---|---|
| 400 | `PROJECT_EDITOR_INPUT_INVALID` | Zod/DTO không hợp lệ | Giữ draft, chỉ field cần sửa |
| 400 | `PROJECT_INCOMPLETE` | Candidate không qua publish gate | Hiển thị checklist issues, không đổi version |
| 400 | `PROJECT_TRANSITION_INVALID` | Action không hợp trạng thái hiện tại | Refresh trạng thái; không retry mù |
| 401 | `UNAUTHORIZED` | Thiếu/sai Basic Auth hoặc admin API key | Yêu cầu đăng nhập/cấu hình lại |
| 403 | `FORBIDDEN` | Actor không có quyền | Dừng mutation, hiển thị thông báo quyền |
| 404 | `PROJECT_NOT_FOUND` | Project không tồn tại | Về danh sách/404 |
| 409 | `PROJECT_VERSION_CONFLICT` | Project hoặc page version stale | Giữ draft; cho copy draft hoặc tải dữ liệu mới |
| 409 | `PROJECT_DELETE_REQUIRES_DRAFT` | Hard-delete project không phải DRAFT | Đề nghị archive/restore đúng workflow |
| 409 | `PROJECT_SLUG_CONFLICT` | Slug đã tồn tại | Focus slug |
| 503 | `API_UNAVAILABLE` | Backend không kết nối được | Cho retry, không báo đã lưu |
| 504 | `API_TIMEOUT` | Backend quá thời gian | Giữ draft, cảnh báo kiểm tra lại trước retry |

Lỗi backend mới phải có `code` ổn định và `message` dành cho người vận hành. UI không phân nhánh theo nội dung message.
