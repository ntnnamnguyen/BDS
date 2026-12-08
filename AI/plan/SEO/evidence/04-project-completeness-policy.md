# Evidence 04 — Project completeness policy

**Ngày triển khai:** 29/11/2026  
**Trạng thái phê duyệt:** Chờ owner; source đã enforce để fail closed.

## Gate bắt buộc trước khi publish

| Nhóm | Yêu cầu |
|---|---|
| Identity | Tên từ 2 ký tự; slug lowercase-kebab hợp lệ |
| Mô tả | Nội dung nguyên bản tối thiểu 80 ký tự |
| Vị trí | Địa điểm không rỗng |
| Giá | Khoảng/trạng thái giá và ngày kiểm tra giá |
| Pháp lý | Tình trạng, URL nguồn HTTP(S), ngày kiểm tra |
| Lợi suất | Có giả định/giới hạn tối thiểu 20 ký tự, kể cả khi kết luận “chưa đủ dữ liệu” |
| Ảnh | URL HTTP(S) và xác nhận quyền sử dụng |
| Rủi ro | Ít nhất một risk note trong `analysis.cons` |
| Trách nhiệm | Người phân tích và người kiểm duyệt |
| Thương mại | Disclosure quan hệ thương mại/xung đột lợi ích tối thiểu 20 ký tự |
| Hệ thống | `publishedAt` và `updatedAt` hợp lệ trước khi được index |

## Enforcement

- Backend `publish()` đọc record hiện tại và trả `400 PROJECT_INCOMPLETE` cùng danh sách issue nếu thiếu gate.
- Admin editor hiển thị checklist còn thiếu và trường nhập tương ứng.
- Web detail đặt `noindex,nofollow` khi record cũ đang Published nhưng chưa đủ gate.
- Sitemap chỉ thêm project `PUBLISHED` đồng thời vượt completeness policy.
- Mock projects không bao giờ được sitemap/index policy coi là production evidence.

## Migration

Migration `20261129090000_add_project_quality_fields` chỉ thêm column nullable và `image_rights_confirmed = false`. Không backfill nguồn, người kiểm duyệt, disclosure hoặc quyền ảnh bằng dữ liệu giả.

## Quyết định cần owner phê duyệt

- Ngưỡng mô tả 80 ký tự.
- Reviewer có được trùng analyst trong trường hợp nào.
- Mẫu disclosure khi có/không có hoa hồng.
- Nguồn pháp lý được chấp nhận và cadence kiểm tra lại.
- Quy trình chứng minh quyền sử dụng ảnh.
