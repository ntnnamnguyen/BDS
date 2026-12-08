# Phase 05 — Content architecture và AI discoverability

**Trạng thái:** In progress — editorial gate, topic map, internal linking và local build gate hoàn tất; owner/source review còn thiếu  
**Phụ thuộc:** Phase 04 Complete  
**Mục tiêu:** Xây nội dung nguyên bản, có nguồn và cấu trúc rõ để người dùng ra quyết định và hệ thống AI có thể truy xuất/trích dẫn.

## Chiến lược nội dung

### Trụ cột 1 — Market intelligence Hà Nội

- Báo cáo giá theo quận/khu vực và quý.
- Nguồn cung, thanh khoản, hạ tầng và quy hoạch.
- So sánh giá sơ cấp/thứ cấp khi có dữ liệu.

### Trụ cột 2 — Project due diligence

- Pháp lý, tiến độ, vận hành, phí và thanh khoản.
- Ai nên/không nên mua.
- Kịch bản downside, không chỉ upside.

### Trụ cột 3 — Dòng tiền và tài chính

- Lợi suất thuê, đòn bẩy, lãi suất, vacancy và chi phí sở hữu.
- Case study calculator với giả định có thể thay đổi.

### Trụ cột 4 — Pháp lý/quy trình giao dịch

- Checklist hồ sơ, thuế/phí, đặt cọc và thẩm định.
- Nội dung cần reviewer pháp lý khi đưa ra hướng dẫn có rủi ro.

### Trụ cột 5 — Quyết định theo persona

- Nhà đầu tư dòng tiền.
- Người mua tích sản dài hạn.
- Người Việt ở nước ngoài/người mua từ xa nếu đúng khách hàng thật.
- Người mua cao cấp cần riêng tư.

## Phương pháp

### Bước 1 — Mapping intent, không mapping từ khóa máy móc

Với mỗi chủ đề, ghi:

- Persona và quyết định cần đưa ra.
- Câu hỏi chính/phụ.
- Dữ liệu độc quyền hoặc kinh nghiệm thực tế có thể cung cấp.
- Trang đích và CTA.
- Project/tool liên quan để internal link.

Không tạo một URL cho mỗi biến thể câu hỏi đồng nghĩa.

### Bước 2 — Template biên tập “Who–How–Why”

Mỗi bài phải có:

- Tác giả thật + link profile.
- Reviewer nếu nội dung pháp lý/tài chính.
- Ngày xuất bản/cập nhật.
- Tóm tắt kết luận ở đầu.
- Dữ liệu và nguồn có link.
- Phương pháp/giả định.
- Phân tích nguyên bản và giới hạn.
- CTA phù hợp intent.
- Disclosure dùng AI nếu AI tạo phần đáng kể và người đọc có lý do cần biết.

### Bước 3 — Answer-first structure

Cấu trúc đề xuất:

1. Kết luận ngắn.
2. Key facts/table.
3. Phương pháp và nguồn.
4. Phân tích chi tiết.
5. Kịch bản/rủi ro.
6. Hành động tiếp theo.

Không “chunk” cực nhỏ chỉ để phục vụ AI; heading phải giúp người đọc.

### Bước 4 — Nâng chất lượng nội dung hiện tại

Audit ba bài MDX hiện có:

- Xác minh tác giả.
- Thêm nguồn thật.
- Kiểm tra claim/dự báo theo ngày hiện tại.
- Bổ sung dateModified.
- Thay ảnh stock bằng chart/ảnh thực địa khi có thể.
- Thêm internal link tới dự án, calculator và profile.
- Noindex hoặc gỡ bài nếu không thể xác minh.

### Bước 5 — Internal linking

Mỗi URL indexable cần:

- Một hub/parent link tới nó.
- 2–5 contextual links có liên quan thật.
- Anchor text mô tả, không lặp từ khóa máy móc.
- Project → báo cáo khu vực → calculator → contact.
- Insight → project/fact source phù hợp.

### Bước 6 — Editorial cadence

Ưu tiên chất lượng:

- 1 báo cáo dữ liệu chuyên sâu/tháng.
- 1–2 project due diligence/tháng khi có data thật.
- Cập nhật bài cũ khi dữ liệu thay đổi.
- Review quý để archive/merge nội dung lỗi thời.

Cadence chỉ kích hoạt khi có owner và nguồn; không mass-generate.

## Kết quả bắt buộc

- Content brief cho từng bài trước khi viết.
- Không bài nào chỉ tổng hợp lại nội dung phổ biến mà thiếu góc nhìn/dữ liệu riêng.
- Bài pháp lý/tài chính có reviewer/source phù hợp.
- Mỗi content cluster có hub, spokes và conversion path.
- Nội dung quan trọng tồn tại dạng HTML text có thể crawl.

## File dự kiến ảnh hưởng

- `web/content/*.mdx`
- `web/src/features/insights/content.server.ts`
- Insight metadata/layout/components.
- Navigation và contextual links trong project/calculator.
- Profile/methodology pages.

## Kiểm tra

```powershell
rg -n "^(title|date|updated|author|reviewer|excerpt|cover):" web/content
rg -n "Nguồn|Phương pháp|Giả định|Cập nhật|Rủi ro" web/content
cd web
pnpm typecheck
pnpm lint
pnpm build
```

Review thủ công bắt buộc cho accuracy, source quality và disclosure; automated check không thay thế được.

## Gate bắt buộc

- [ ] Topic map và brief đã tạo nhưng còn chờ owner duyệt trước khi viết.
- [x] Editorial gate chỉ cho index bài có author/profile/date/source/phương pháp; hiện chưa có bài nào vượt gate.
- [x] Ba bài có claim chưa xác minh đã được đặt `indexable: false`, gỡ byline giả và loại khỏi production hub/sitemap.
- [x] Project, insight và calculator đã có contextual links tới hub/tool/methodology/contact; không tạo URL keyword đồng nghĩa.
- [x] Summary, phương pháp, nguồn và fact sheet được render thành HTML text; chart không phải nơi duy nhất chứa dữ kiện gate.
- [x] Không mass-generate hoặc tạo nội dung trùng lặp trong phase này.
- [x] Web build/typecheck/lint pass.

## Kết quả thực hiện

- [Topic map và content briefs](./evidence/05-topic-map-and-briefs.md)
- [Editorial template](./evidence/05-editorial-template.md)
- [Content audit và implementation](./evidence/05-content-implementation.md)

## Rollback

Nội dung thay đổi theo file/commit riêng. Nếu phát hiện sai dữ liệu, unpublish/noindex ngay, ghi correction note và sửa nguồn; không âm thầm thay đổi claim tài chính quan trọng.

