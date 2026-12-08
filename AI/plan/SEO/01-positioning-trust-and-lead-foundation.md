# Phase 01 — Định vị, trust và lead foundation

**Trạng thái:** In progress — code foundation hoàn tất; owner verification, legal review và visual QA còn thiếu  
**Phụ thuộc:** Phase 00 Complete  
**Mục tiêu:** Loại bỏ tín hiệu thiếu tin cậy và biến định vị “cố vấn dựa trên dữ liệu” thành trải nghiệm có bằng chứng.

## Quyết định cần chủ sở hữu cung cấp trước khi code

- Tên thương hiệu pháp lý/kinh doanh chính xác.
- Domain/email chính thức.
- Hotline, Zalo và social profile thật.
- Tên, ảnh, tiểu sử, kinh nghiệm và chứng chỉ có thể xác minh của cố vấn.
- Địa chỉ/phạm vi phục vụ nếu công khai.
- Quy trình xử lý lead và thời gian phản hồi thực tế.
- Chính sách dữ liệu cá nhân và người chịu trách nhiệm phê duyệt.
- Quy tắc công bố hoa hồng/xung đột lợi ích.

Không triển khai dữ liệu tạm để “điền chỗ trống”.

## Phạm vi

- Hero/value proposition.
- About/Profile/Methodology.
- Contact/footer/social.
- Privacy/consent/disclaimer.
- Proof blocks và sample report.

## Phương pháp

### Bước 1 — Chốt message hierarchy

Thứ tự đề xuất:

1. H1 mô tả dịch vụ: “Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu”.
2. Subheading nêu phương pháp: pháp lý, dòng tiền, lợi suất và kịch bản rủi ro.
3. CTA chính: nhận báo cáo đầu tư mẫu.
4. CTA phụ: phân tích tài sản/dự án đang quan tâm.
5. Slogan thương hiệu giữ ở vai trò hỗ trợ, không thay H1 mô tả.

**Kết quả bắt buộc:** Người dùng mới hiểu ai phục vụ ai, cung cấp gì và khác biệt gì trong 5–10 giây.

### Bước 2 — Xây trust pages

Tạo nội dung và route phù hợp cho:

- Hồ sơ cố vấn/tác giả.
- Phương pháp thẩm định dự án.
- Tiêu chí dự án được chọn/bị loại.
- Nguồn dữ liệu và lịch cập nhật.
- Chính sách biên tập, dùng AI và sửa lỗi.
- Chính sách bảo mật.

**Kết quả bắt buộc:** Mọi claim về chuyên môn có người chịu trách nhiệm và bằng chứng kiểm chứng.

### Bước 3 — Loại bỏ placeholder công khai

Tìm và xử lý:

- `TODO` hero/image.
- Social link `#`.
- Hotline/email mẫu hoặc sai domain.
- Mock data badge và mock project trên production.
- Dự án thiếu dữ liệu nhưng đang `PUBLISHED`.
- CTA hứa “độc quyền”, “bảo mật tuyệt đối” hoặc kết quả đầu tư nếu không chứng minh được.

**Kết quả bắt buộc:** Không URL indexable nào hiển thị dữ liệu giả, link rỗng hoặc claim không được duyệt.

### Bước 4 — Privacy và consent

1. Tạo privacy policy mô tả dữ liệu thu thập, mục đích, thời hạn lưu, chia sẻ, quyền của người dùng và kênh yêu cầu.
2. Link policy từ footer và form.
3. Xác định consent bắt buộc/phù hợp với tư vấn pháp lý.
4. Không đưa PII vào analytics, URL, log client hoặc event payload.
5. Đồng bộ text visible với backend behavior thực tế.

**Kết quả bắt buộc:** Form không chỉ “cam kết” bằng copy; có policy thật và luồng xử lý phù hợp.

### Bước 5 — Proof mà không bịa

Chỉ hiển thị khi có bằng chứng:

- Báo cáo mẫu đã ẩn dữ liệu nhạy cảm.
- Case study có consent.
- Ảnh khảo sát thực tế.
- Screenshot nguồn pháp lý/công khai được phép sử dụng.
- Số liệu hiệu quả có cách tính và thời điểm.

Nếu chưa có, dùng “Phương pháp làm việc” thay cho testimonial hoặc con số giả.

## File dự kiến ảnh hưởng

- `web/src/app/(public)/page.tsx`
- `web/src/app/(public)/contact/page.tsx`
- `web/src/features/leads/components/ContactPageClient.tsx`
- `web/src/components/layout/footer.tsx`
- `web/src/config/navigation.ts`
- Route mới cho profile/methodology/privacy nếu được duyệt.

## Kiểm tra

```powershell
rg -n "TODO|href=['\"]#|090 123 4567|hanoiestate\.com|mock|giả lập" web/src web/content
cd web
pnpm typecheck
pnpm lint
```

Kiểm tra thủ công:

- Tất cả CTA/link hoạt động bằng bàn phím và mobile.
- Contact info khớp Organization data và Google Business Profile.
- Privacy link hiển thị tại mọi form thu lead.
- Không có testimonial/metric chưa xác minh.

## Gate bắt buộc

- [ ] Brand/contact/profile data được chủ sở hữu xác nhận bằng văn bản.
- [x] Placeholder hotline/email/social công khai đã được gỡ; mock mode đã bị chặn trong production bởi source hiện có.
- [x] Có profile, methodology và privacy route; nội dung profile/privacy còn chờ owner/legal review.
- [x] H1 homepage mô tả dịch vụ rõ ràng.
- [x] Lead form đã liên kết policy và bỏ cam kết “an toàn tuyệt đối”.
- [ ] Typecheck/lint liên quan pass. (Toolchain không có trong PATH của agent; dev server compile và trả 200.)
- [ ] Lưu before/after screenshots và danh sách claim đã duyệt.

## Kết quả thực hiện

- [Implementation evidence](./evidence/01-implementation-evidence.md)
- [Owner verification checklist](./evidence/01-owner-verification-checklist.md)

## Rollback

Mọi thay đổi copy/CTA phải có diff riêng để có thể revert mà không ảnh hưởng data/API. Không xuất bản profile/contact chưa được chủ sở hữu xác nhận.

