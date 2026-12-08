# Kế hoạch SEO & AI Discoverability — Hanoi Estate

## Mục tiêu

Biến Hanoi Estate từ một website giới thiệu dự án thành một nền tảng cố vấn đầu tư bất động sản Hà Nội có thể được người dùng, công cụ tìm kiếm và hệ thống AI tin cậy, hiểu và trích dẫn.

Định vị cốt lõi cần xuyên suốt:

> Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu — phân tích pháp lý, dòng tiền và rủi ro trước khi giới thiệu tài sản.

Kế hoạch này chỉ mô tả công việc. Mỗi phase phải được phê duyệt và triển khai riêng; không coi file kế hoạch là bằng chứng công việc đã hoàn thành.

## Hiện trạng đã xác nhận từ source local

### Điểm mạnh

- Next.js App Router có metadata động cho dự án và bài viết.
- Trang dự án đã có `BreadcrumbList` và `RealEstateListing` JSON-LD cơ bản.
- Có công cụ tính dòng tiền và xuất báo cáo PDF — tài sản nội dung nguyên bản có khả năng thu hút lead.
- Mô hình dữ liệu dự án có pháp lý, giá, lợi suất dự kiến, phân tích ưu/nhược điểm và ngày cập nhật.
- Thông điệp “tư vấn dựa trên dữ liệu” và “tích sản bền vững” đã xuất hiện trong giao diện.

### Khoảng trống ưu tiên cao

- Chưa có `robots.ts`, `sitemap.ts`, manifest và OG image mặc định.
- `/admin` chưa khai báo `noindex, nofollow`.
- Canonical `/` ở public layout có nguy cơ được kế thừa bởi trang chưa có canonical riêng.
- `/analysis`, `/disclaimer` và bài insight chi tiết chưa có bộ metadata/canonical đầy đủ.
- Homepage và insight title có nguy cơ lặp thương hiệu do metadata template.
- Hero còn placeholder; social link là `#`; hotline là số mẫu; email `.com` không đồng nhất domain `.vn`.
- Chưa có trang hồ sơ chuyên gia, phương pháp thẩm định, chính sách bảo mật đầy đủ và bằng chứng xã hội có thể kiểm chứng.
- Nội dung hiện ít, ngắn, chưa thể hiện nguồn dữ liệu/phương pháp/ngày cập nhật rõ ràng.
- Một số dự án xuất bản thiếu mô tả, giá, pháp lý và lợi suất.

## Nguyên tắc bắt buộc

1. Không bịa số liệu, thành tích, chứng chỉ, đánh giá khách hàng, giao dịch hoặc quan hệ đối tác.
2. Chỉ index nội dung có giá trị thật, dữ liệu đủ và chủ sở hữu xác nhận được.
3. Mọi structured data phải khớp nội dung người dùng nhìn thấy.
4. Không tạo hàng loạt trang mỏng theo biến thể từ khóa; ưu tiên nội dung nguyên bản, có trải nghiệm và dữ liệu.
5. Không dùng `llms.txt`, FAQ spam hoặc schema không liên quan như một “mẹo GEO”.
6. Trang tài chính/bất động sản phải ghi nguồn, giả định, phương pháp, ngày cập nhật và giới hạn trách nhiệm.
7. Mỗi phase chỉ hoàn tất khi đạt toàn bộ kết quả bắt buộc và lưu bằng chứng kiểm tra.
8. Trước và sau mỗi phase code, refresh `$local-code-map` theo `AGENTS.md`.

## Trình tự thực hiện

| Phase | Tên | Phụ thuộc | Kết quả chính |
|---|---|---|---|
| 00 | Baseline và KPI | Không | Có baseline kỹ thuật, nội dung, conversion và KPI đích |
| 01 | Định vị, trust và lead foundation | 00 | Không còn placeholder công khai; có danh tính, phương pháp và privacy |
| 02 | Crawl, index và canonical | 01 | Sitemap/robots đúng; admin noindex; canonical độc lập |
| 03 | Metadata, social và entity | 02 | Title/description/OG/Twitter/entity nhất quán |
| 04 | Structured data và chất lượng dự án | 03 | Schema hợp lệ, project template đủ dữ liệu và minh bạch |
| 05 | Content architecture và AI discoverability | 04 | Topic clusters, nguồn, tác giả, internal link và nội dung nguyên bản |
| 06 | Performance, accessibility và UX | 05 | Core Web Vitals, semantic HTML, ảnh và calculator được tối ưu |
| 07 | Đo lường, submission và monitoring | 06 | Search Console, analytics, Bing/IndexNow và dashboard hoạt động |
| 08 | Release gates và vận hành | 00–07 | QA cuối, rollout có kiểm soát và lịch bảo trì |

Không bỏ qua gate. Nếu phase trước chưa đạt, phase sau chỉ được discovery/read-only, không triển khai.

## KPI cấp chương trình

Baseline thật được thiết lập ở Phase 00. Không đặt số tuyệt đối khi chưa có dữ liệu. Sau baseline, chủ sở hữu phải phê duyệt mục tiêu 90 ngày cho:

- Tỷ lệ URL public hợp lệ được index.
- Số lỗi canonical, sitemap, structured data và mobile usability.
- Non-brand impressions/clicks cho nhóm truy vấn dự án, khu vực, pháp lý và dòng tiền.
- Organic CTR theo page type.
- Core Web Vitals: tỷ lệ URL “Good”.
- Tỷ lệ dùng calculator → tải báo cáo → gửi lead.
- Conversion rate theo landing page và source/medium.
- Tỷ lệ bài viết có tác giả, nguồn, ngày cập nhật và liên kết nội bộ đạt chuẩn.
- Tỷ lệ dự án published đạt completeness gate.

## Definition of Done toàn chương trình

- Tất cả phase có trạng thái `Complete` và bằng chứng được liên kết.
- Không còn dữ liệu mẫu/placeholder trên URL indexable.
- Search Console không báo lỗi nghiêm trọng về index, canonical hoặc structured data.
- Sitemap chỉ chứa canonical URL công khai và đã submit thành công.
- `/admin` và URL nội bộ không xuất hiện trong index.
- Mọi dự án published đạt data completeness và schema validation.
- Nội dung tài chính có nguồn, phương pháp, tác giả và ngày cập nhật.
- Sự kiện conversion hoạt động và không thu thập PII ngoài phạm vi đã công bố.
- Có owner và cadence bảo trì sau launch.

## Tài liệu phase

- [00 — Baseline và KPI](./00-baseline-and-kpis.md)
- [01 — Định vị, trust và lead foundation](./01-positioning-trust-and-lead-foundation.md)
- [02 — Crawl, index và canonical](./02-crawl-index-canonical.md)
- [03 — Metadata, social và entity](./03-metadata-social-entities.md)
- [04 — Structured data và chất lượng dự án](./04-structured-data-project-quality.md)
- [05 — Content architecture và AI discoverability](./05-content-ai-discoverability.md)
- [06 — Performance, accessibility và UX](./06-performance-accessibility-ux.md)
- [07 — Đo lường, submission và monitoring](./07-measurement-submission-monitoring.md)
- [08 — Release gates và vận hành](./08-release-gates-operations.md)

## Nguồn chuẩn

- Google AI features: https://developers.google.com/search/docs/appearance/ai-features
- Google generative AI optimization: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Helpful people-first content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Sitemap: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Organization structured data: https://developers.google.com/search/docs/appearance/structured-data/organization
- Breadcrumb structured data: https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
- Schema.org RealEstateListing: https://schema.org/RealEstateListing
- Bing URL submission/IndexNow: https://www.bing.com/webmasters/help/URL-Submission-62f2860b

