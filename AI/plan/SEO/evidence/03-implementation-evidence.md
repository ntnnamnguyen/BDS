# Evidence 03 — Metadata, social và entity

**Ngày triển khai:** 29/11/2026  
**Trạng thái:** Source complete; runtime preview, build và owner approval pending.

Phase 02 chưa đạt runtime/build gate. Source Phase 03 được triển khai theo yêu cầu trực tiếp, còn trạng thái phase vẫn là `In progress` cho đến khi kiểm tra được output thực tế.

## Nguồn dữ liệu dùng chung

- `web/src/config/site.ts` quản lý name, URL, locale, language, description và area served.
- `NEXT_PUBLIC_SITE_URL` được kiểm tra HTTP(S); production bắt buộc HTTPS.
- `web/src/lib/seo/metadata.ts` tạo title, description, canonical, Open Graph, Twitter và robots nhất quán.
- Header/footer/root/public metadata dùng cùng brand config.

## Social preview

- Tạo `opengraph-image.tsx` và `twitter-image.tsx` kích thước 1200×630.
- Visual dùng màu/tone sẵn có của website, không dùng ảnh hoặc logo chưa có quyền.
- Project và insight ưu tiên thumbnail/cover thật; thiếu ảnh sẽ dùng fallback brand.
- Alt mô tả nội dung, không nhồi từ khóa.

## Entity

- Homepage xuất một graph gồm `Organization` và `WebSite` với `@id` ổn định.
- Entity chỉ công bố name, URL, Hà Nội, description và các chủ đề thực sự thể hiện trên website.
- Chưa xuất `Person`, `ProfilePage`, email, telephone, address, `sameAs`, rating hoặc credentials vì owner chưa xác minh.
- JSON-LD được serialize với ký tự `<` chuyển thành `\\u003c` để giảm rủi ro XSS từ dữ liệu động.

## Chất lượng bổ sung

- `/analysis` và `/disclaimer` đã có đúng một H1 qua `SectionHeading as="h1"`.
- Gỡ claim phản hồi “trong vòng 30 phút” chưa được xác minh khỏi project detail.
- Không còn canonical hardcode ngoài fallback domain tập trung.
- `git diff --check` pass tại thời điểm ghi evidence.

## Gate còn mở

- Chưa chạy được `typecheck`, `lint`, `build` do Node/pnpm không có trong `PATH`.
- Chưa xác nhận HTTP 200 của ảnh social hoặc chụp preview Facebook/LinkedIn.
- Chưa chạy Rich Results Test/Schema Validator trên production.
- Domain, brand và hồ sơ cá nhân vẫn cần owner xác nhận bằng checklist Phase 01.
