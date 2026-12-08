# Phase 03 — Metadata, social và entity

**Trạng thái:** In progress — metadata/entity source hoàn tất; runtime preview, owner verification và build gate còn thiếu  
**Phụ thuộc:** Phase 02 Complete  
**Mục tiêu:** Mỗi URL có title/snippet/social preview đúng intent; thương hiệu và tác giả được mô tả nhất quán.

## Phạm vi

- Title/description/canonical per page.
- Open Graph/Twitter images.
- Site name, Organization/RealEstateAgent và Person/ProfilePage.
- Favicon/manifest nếu asset đã được duyệt.

## Phương pháp

### Bước 1 — Metadata matrix

Tạo template theo page type:

- Homepage: dịch vụ + Hà Nội + brand, không lặp brand.
- Project listing: danh mục được thẩm định + khu vực.
- Project detail: tên dự án + intent phân tích/pháp lý/dòng tiền.
- Calculator: công cụ + outcome cụ thể.
- Insight: title tự nhiên + brand qua template.
- Profile/methodology/privacy/contact: title mô tả chính xác.

Không ép title theo số ký tự nếu làm mất nghĩa; 50–60 và description 140–160 chỉ là guardrail biên tập.

**Kết quả bắt buộc:** Không title trùng, không lặp “Hanoi Estate”, không description rỗng trên URL indexable.

### Bước 2 — Metadata implementation

1. Dùng `metadataBase` duy nhất và cấu hình domain theo environment an toàn.
2. Static page dùng `Metadata` typed export.
3. Dynamic page dùng `generateMetadata`, xử lý 404 rõ ràng.
4. Không lấy metadata từ mock data trên production.
5. OG URL phải bằng canonical.
6. Bổ sung `twitter` nhất quán khi có asset phù hợp.

### Bước 3 — Social image

1. Chốt asset brand 1200×630 và quyền sử dụng.
2. Tạo fallback OG image.
3. Project/insight dùng ảnh thật chất lượng; fallback khi thiếu.
4. Alt mô tả nội dung, không nhồi từ khóa.
5. Kiểm tra ảnh remote có thể crawl và không yêu cầu auth.

**Kết quả bắt buộc:** Mọi URL chính có preview hợp lệ khi chia sẻ.

### Bước 4 — Entity consistency

Tạo nguồn dữ liệu cấu hình duy nhất cho:

- Name/alternateName.
- URL/logo.
- Email/telephone.
- Address/areaServed nếu công khai.
- Social `sameAs` thật.
- Founder/advisor Person.

Visible footer/contact, metadata và JSON-LD phải dùng cùng dữ liệu này.

### Bước 5 — Organization/Person/ProfilePage

- Homepage: Organization hoặc subtype phù hợp, chỉ thêm dữ liệu thật.
- Profile: `ProfilePage` + `Person` nếu có trang hồ sơ thật.
- Link Person ↔ Organization ↔ authored content bằng URL/@id ổn định.
- Không thêm review/rating/chứng chỉ nếu không có bằng chứng và quyền công bố.

## File dự kiến ảnh hưởng

- `web/src/app/layout.tsx`
- `web/src/app/(public)/layout.tsx`
- Các public page/generateMetadata.
- `web/src/components/layout/footer.tsx`
- Module cấu hình brand/entity mới nếu được duyệt.
- OG image/manifest assets.

## Kiểm tra

```powershell
rg -n "title:|description:|alternates:|openGraph:|twitter:" web/src/app
cd web
pnpm typecheck
pnpm lint
pnpm build
```

Kiểm tra deploy:

- View source cho title, description, canonical, og:url, og:image, twitter card.
- Facebook Sharing Debugger/LinkedIn Post Inspector nếu dùng.
- Google Rich Results Test cho entity/schema liên quan.

## Gate bắt buộc

- [x] Metadata matrix local đã review bằng tiếng Việt tự nhiên.
- [x] Template title/description local không trùng ngoài trường hợp có chủ đích; production project data vẫn cần audit sau deploy.
- [x] Helper ngăn lặp brand nếu title đã chứa `Hanoi Estate`.
- [ ] OG URL bằng canonical trong source; ảnh chưa xác nhận HTTP 200/runtime preview.
- [x] Entity chỉ dùng brand, URL, phạm vi và chủ đề đang hiển thị; không đưa contact chưa xác minh vào schema.
- [x] Không thêm rating, chứng chỉ, social, contact hoặc Person/ProfilePage chưa xác minh.
- [ ] Build/typecheck/lint pass.
- [ ] Lưu screenshot social previews đại diện.

## Kết quả thực hiện

- [Metadata matrix](./evidence/03-metadata-matrix.md)
- [Implementation evidence](./evidence/03-implementation-evidence.md)

## Rollback

Metadata/entity refactor phải tách khỏi thay đổi giao diện lớn. Nếu preview hoặc title production sai, revert metadata commit mà không làm mất route/content.

