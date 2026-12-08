# Phase 04 — Structured data và chất lượng dự án

**Trạng thái:** In progress — quality gate, migration source và local test/build hoàn tất; migration deploy, validator và owner approval còn thiếu  
**Phụ thuộc:** Phase 03 Complete  
**Mục tiêu:** Biến trang dự án thành hồ sơ thẩm định có dữ liệu đủ, minh bạch và schema phản ánh chính xác nội dung hiển thị.

## Phạm vi

- Project completeness policy.
- Project visible facts và methodology.
- Breadcrumb/RealEstateListing/Offer schema.
- Article schema cho insights.
- Validation và data governance.

## Phương pháp

### Bước 1 — Chốt completeness gate cho `PUBLISHED`

Trước khi project được index, yêu cầu tối thiểu:

- Tên và slug ổn định.
- Mô tả nguyên bản.
- Địa điểm đủ chi tiết nhưng không gây hiểu sai.
- Tình trạng pháp lý và nguồn/ngày kiểm tra.
- Giá hoặc trạng thái giá rõ ràng.
- Lợi suất: có phương pháp/giả định hoặc ghi “chưa đủ dữ liệu”; không dùng con số giả lập như fact.
- Ảnh đại diện có quyền sử dụng.
- Pros/cons hoặc risk notes.
- `publishedAt`, `updatedAt`, author/reviewer.
- SEO title/description hoặc fallback đạt chuẩn.

Project thiếu gate phải ở `DRAFT`, `ARCHIVED` hoặc `noindex` tùy chính sách.

**Kết quả bắt buộc:** Không project published/indexable nào thiếu trường bắt buộc.

### Bước 2 — Hiển thị fact sheet

Tạo block dễ đọc cho người dùng và AI:

- Giá/đơn vị và thời điểm.
- Pháp lý và nguồn.
- Trạng thái bán hàng.
- Lợi suất và giả định.
- Vị trí/khả năng kết nối.
- Ngày cập nhật.
- Người phân tích/kiểm duyệt.
- Disclosure về quan hệ thương mại nếu có.

Không để dữ liệu quan trọng chỉ trong carousel, tooltip hoặc client-only chart.

### Bước 3 — Chuẩn hóa RealEstateListing

1. Giữ `@type: RealEstateListing` khi trang thực sự là listing.
2. Thêm `datePosted`/`dateModified` khi visible và chính xác.
3. Dùng `offers: Offer` cho giá có cấu trúc; gồm `price`, `priceCurrency: VND`, availability/businessFunction khi phù hợp.
4. Không đưa chuỗi như “Từ 140 triệu/m²” vào numeric `price`; giữ visible price text hoặc mô hình hóa bằng `UnitPriceSpecification` nếu xác minh validator hỗ trợ.
5. Dùng `address`/`spatialCoverage` phù hợp.
6. Ảnh, description, URL phải khớp visible content.

`RealEstateListing` có giá trị ngữ nghĩa nhưng không được coi là cam kết rich result của Google.

### Bước 4 — Breadcrumb

- Breadcrumb visible và JSON-LD phải mô tả cùng user path.
- URL absolute, position liên tục.
- Không cần ép homepage/page hiện tại nếu hướng dẫn Google không yêu cầu, nhưng phải nhất quán.

### Bước 5 — Insight Article schema

Mỗi bài insight indexable cần:

- `Article` hoặc subtype phù hợp.
- `headline`, `description`, image.
- `datePublished`, `dateModified` thật.
- `author` liên kết Person/ProfilePage.
- `publisher` liên kết Organization.
- `mainEntityOfPage` canonical.

Schema không được thay thế byline, ngày và nguồn hiển thị trên trang.

### Bước 6 — Validation tự động và thủ công

1. Unit test builder/schema với project đủ, thiếu optional và invalid.
2. Parse JSON-LD trong rendered HTML.
3. Chạy Schema Markup Validator.
4. Chạy Google Rich Results Test cho type Google hỗ trợ.
5. Theo dõi Search Console Enhancement sau deploy.

## File dự kiến ảnh hưởng

- `server/prisma/schema.prisma` nếu cần field author/source/reviewer — thay đổi schema cần phase/migration riêng.
- DTO/service/controller dự án nếu contract thay đổi.
- `web/src/features/projects/schemas.ts`.
- `web/src/app/(public)/projects/[slug]/page.tsx`.
- Insight metadata/content components.
- Admin project editor và validation.

## Kiểm tra

```powershell
cd server
pnpm prisma:validate
pnpm typecheck
pnpm lint
pnpm test

cd ../web
pnpm typecheck
pnpm lint
pnpm build
```

Nếu không thay server/schema, chỉ chạy checks đúng phạm vi nhưng phải ghi lý do.

## Gate bắt buộc

- [ ] Completeness policy đã được code enforce trước publish nhưng còn chờ owner phê duyệt và migration deploy.
- [x] Project thiếu gate hoặc dùng mock bị noindex và loại khỏi sitemap theo source policy.
- [ ] Structured data đã đồng bộ visible fact sheet; chưa parse rendered HTML/validator runtime.
- [x] Đã gỡ chuỗi giá khỏi numeric `price`; chưa phát `Offer` khi chưa có giá số có cấu trúc.
- [x] Article schema chỉ xuất khi author/profile/date/method/source đạt editorial gate; ba bài hiện tại đều noindex.
- [ ] Local test/build evidence đã lưu; rendered HTML và external validator evidence còn thiếu.
- [ ] Không có schema warning nghiêm trọng chưa giải trình.

## Kết quả thực hiện

- [Project completeness policy](./evidence/04-project-completeness-policy.md)
- [Structured data implementation](./evidence/04-structured-data-evidence.md)

## Rollback

Nếu migration/contract cần thay đổi, tách deployment server và web theo backward-compatible sequence. Không deploy web schema mới trước khi API cũ/mới tương thích. Structured data có thể tạm gỡ riêng nếu validator phát hiện lỗi mà không ảnh hưởng page content.

