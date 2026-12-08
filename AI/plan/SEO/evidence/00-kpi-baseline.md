# Evidence 00 — KPI baseline

**Trạng thái:** Công thức đã xác định; baseline production, mục tiêu và owner approval còn thiếu.

## KPI framework

| KPI | Công thức | Baseline | Owner | Cadence |
|---|---|---|---|---|
| Valid indexed ratio | Valid indexed canonical public URLs / submitted canonical URLs | Pending Search Console | SEO owner TBD | Weekly |
| Sitemap error count | Errors/warnings trong Sitemaps report | Pending | SEO/engineering TBD | Weekly |
| Non-brand organic clicks | Search clicks loại trừ brand terms đã duyệt | Pending | SEO/content TBD | Monthly |
| Organic CTR | Organic clicks / impressions theo page type | Pending | SEO/content TBD | Monthly |
| CWV Good ratio | URLs Good / URLs có field data | Pending | Engineering TBD | Monthly |
| Project completeness | Published projects đạt gate / published projects | Pending production API | Project owner TBD | Weekly |
| Trusted content ratio | Indexable content có author + source + date + method / total indexable content | Local baseline: thấp; cần định lượng sau template | Editorial owner TBD | Monthly |
| Calculator completion | `complete_calculation` / `use_calculator` | Pending analytics | Product TBD | Monthly |
| Report conversion | `download_report` / `complete_calculation` | Pending | Product/marketing TBD | Monthly |
| Lead conversion | Confirmed `submit_lead` / organic landing sessions | Pending | Sales/marketing TBD | Monthly |

## Leading indicators 30 ngày

- Hoàn thành robots/sitemap/canonical/noindex.
- 100% published project áp dụng completeness gate sau khi gate được duyệt.
- 100% bài mới có author/source/date/method fields theo template.
- Không placeholder trên URL indexable.
- Analytics event taxonomy được phê duyệt trước khi triển khai.

Các tỷ lệ trên chỉ trở thành mục tiêu chính thức sau khi owner phê duyệt và production data source tồn tại.

## Lagging indicators 60–90 ngày

- Non-brand impressions/clicks theo topic cluster.
- Organic CTR và indexed coverage.
- Calculator/report/lead conversion.
- Qualified lead feedback.
- CWV field data.

Không đặt target tăng trưởng phần trăm khi chưa có tối thiểu một kỳ baseline đáng tin cậy.

## Blocking inputs

- Search Console property/access.
- Analytics property/access và current implementation.
- Production domain/crawl access.
- Owner cho SEO, content, engineering, project data và lead operations.
- Brand query definition và business conversion definition.

