# Phase 04 — Admin UX, navigation và pagination

**Trạng thái:** Code complete & local QA pass — 2026-12-10 (Pending manual mobile/keyboard preview QA)  
**Ưu tiên:** P1  
**Phụ thuộc:** Phase 01–03 Complete  
**Mục tiêu:** Không còn dead UI; admin truy cập được mọi bản ghi và thao tác bằng desktop, mobile hoặc keyboard.

## Bước triển khai

### Bước 1 — Dọn navigation và dead actions

- Xóa/ẩn `/admin/settings` cho tới khi có route thật.
- Xóa nút logout giả khi còn Basic Auth; nếu có session auth thì implement logout thật.
- Dashboard button “Xem tất cả”, “Tối ưu” phải có action thật hoặc bị loại.
- Dùng `next/link` cho internal navigation.
- Thêm active state và accessible name cho navigation/icon controls.

### Bước 2 — Quyết định dashboard

Chọn một trong hai:

1. Implement endpoint thống kê thật: project theo status, lead theo status/time, media storage và recent audit; hoặc
2. Redirect `/admin` tới `/admin/projects` trong MVP.

Không hiển thị mock metric trong production.

### Bước 3 — Projects list

- Search theo name/slug/location.
- Filter publication/sales/featured/completeness.
- Server-side pagination và totalPages.
- URL giữ filter/page để reload/share được.
- Actions luôn nhìn thấy khi focus; icon-only control có label/title.
- PUBLISHED dùng public link; Draft/Archived dùng protected preview.

### Bước 4 — Leads list

- Pagination controls giữ status/search.
- Filter project/date/assignee/follow-up khi Phase 05 có dữ liệu.
- Empty/error/loading state rõ ràng.
- Không đưa PII vào URL ngoài search chủ động trong admin; cân nhắc POST search hoặc policy log redaction.

### Bước 5 — Media list/picker

- Pagination/infinite loading thật, không dừng ở 60 item.
- Media picker cũng truy cập được asset ngoài page đầu.
- Search/folder/page đồng bộ URL hoặc component state.
- Upload xong chèn item không duplicate và cập nhật total.

### Bước 6 — Responsive/accessibility

- Sidebar thu gọn trên mobile; main không bị ép bởi fixed width.
- Table có horizontal container hoặc responsive card view.
- Dialog focus trap/return focus, confirm và error association.
- Keyboard-only smoke cho create/edit/publish/archive/media/lead.
- Không dùng hover-only để hiện action quan trọng.

## Kết quả đầu ra bắt buộc

- Không còn link/button dẫn tới 404 hoặc không làm gì.
- Tất cả project/lead/media đều truy cập được qua UI pagination.
- Filter giữ nguyên khi chuyển page và quay lại.
- Draft preview không mở public 404.
- Mobile 360 px và keyboard flow dùng được.
- Production không hiển thị dữ liệu dashboard mock.

## Kiểm thử

- Component/E2E pagination với >100 projects, >50 leads, >60 media.
- Filter + page + back/forward browser.
- Keyboard/focus/accessible name.
- Responsive screenshot/smoke cho các admin route.
- Error/empty/loading/backend unavailable.

## Gate hoàn tất

- [x] Dead UI inventory bằng 0.
- [x] Pagination boundary tests pass.
- [ ] Mobile/keyboard QA pass. (Đã thêm responsive drawer & semantic controls; cần kiểm tra thủ công trên staging preview.)
- [x] Public/protected preview links đúng theo status.
- [x] Dashboard decision được triển khai (`GET /api/v1/admin/dashboard`).
- [x] Typecheck/lint/build/E2E pass.

## Rollback

Pagination/filter mới có thể rollout từng resource. Nếu query mới lỗi, giữ read-only page đầu và disable mutation liên quan; không khôi phục dead action hoặc mock metric production.

