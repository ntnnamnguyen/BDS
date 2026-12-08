# Phase 07 — Đo lường, submission và monitoring

**Trạng thái:** In progress — analytics contract, opt-in integration và monitoring runbook hoàn tất; account/property/consent/submission bên ngoài chờ owner  
**Phụ thuộc:** Phase 06 Complete  
**Mục tiêu:** Đo đúng visibility và conversion; phát hiện lỗi index/SEO sau deploy.

## Quyền và xác nhận bắt buộc

Mọi thao tác tạo property, verify domain, submit sitemap, thêm analytics tag hoặc IndexNow key là thay đổi external state và cần chủ sở hữu xác nhận trước.

## Phạm vi

- Google Search Console.
- GA4 hoặc analytics được duyệt.
- Bing Webmaster Tools/IndexNow.
- Conversion events và dashboard.
- Alert/monitoring.

## Phương pháp

### Bước 1 — Search Console

1. Verify domain property bằng phương thức owner chọn.
2. Submit `https://hanoiestate.vn/sitemap.xml`.
3. Inspect URL đại diện từng page type.
4. Theo dõi Pages, Sitemaps, Core Web Vitals, Enhancements, Manual Actions và Security Issues.
5. Gắn annotation ngày release để so sánh.

**Kết quả bắt buộc:** Sitemap `Success`; URL đại diện có canonical/index policy đúng.

### Bước 2 — Analytics event model

Định nghĩa trước khi code:

| Event | Trigger | Thuộc tính cho phép |
|---|---|---|
| `view_project` | Project detail view | project slug/id, không PII |
| `use_calculator` | User thay đổi input có ý nghĩa | scenario bucket, không raw PII |
| `complete_calculation` | Có kết quả hợp lệ | scenario/category |
| `download_report` | Tải PDF | report type/project |
| `start_lead` | Bắt đầu form | source page |
| `submit_lead` | Backend xác nhận thành công | source page/project, không phone/email/name |
| `contact_channel` | Click hotline/Zalo/email | channel/source page |

Không gửi tên, điện thoại, email, message hoặc URL chứa PII vào analytics.

### Bước 3 — Funnel và attribution

Funnel chính:

1. Organic landing.
2. View project/insight.
3. Use calculator/sample report.
4. Start lead.
5. Submit lead thành công.

Chuẩn hóa UTM, source path và deduplication. Conversion chỉ ghi khi backend/Server Action xác nhận, không ghi khi click submit.

### Bước 4 — Bing/IndexNow

1. Verify Bing Webmaster Tools.
2. Submit sitemap.
3. Chỉ tích hợp IndexNow khi workflow publish/update/delete ổn định.
4. Gửi canonical URL thay đổi, không spam URL không đổi.
5. Giữ key an toàn, không hardcode secret ngoài cơ chế công khai của protocol.

### Bước 5 — Dashboard

Dashboard tuần/tháng phải có:

- Indexed vs submitted URLs.
- Crawl/index errors.
- Non-brand queries/pages.
- CTR/position theo page type.
- CWV.
- Organic funnel và lead conversion.
- Top content tăng/giảm.
- Content freshness overdue.

### Bước 6 — Alert

Thiết lập ngưỡng được owner duyệt:

- Sitemap fetch/parse failure.
- Indexable pages giảm bất thường.
- Canonical mismatch tăng.
- Structured data error.
- 404/5xx tăng.
- Lead submit failure.
- Organic traffic/conversion giảm ngoài biên bình thường.

## File dự kiến ảnh hưởng

- Analytics integration module.
- Calculator/project/contact event points.
- Publish workflow nếu có IndexNow.
- Environment examples và deployment configuration.
- Không đặt secret thật trong repo.

## Kiểm tra

- DebugView/realtime xác nhận event một lần đúng trigger.
- Network payload không chứa PII.
- Failed lead không ghi `submit_lead`.
- Internal/admin traffic policy rõ ràng.
- Search Console/Bing screenshot hoặc export lưu trong evidence.
- Consent/cookie behavior phù hợp chính sách đã duyệt.

## Gate bắt buộc

- [ ] Chủ sở hữu phê duyệt account/property/event taxonomy.
- [ ] Sitemap submit thành công trên Google và Bing nếu trong phạm vi.
- [x] Analytics code dùng allowlist, chặn key PII và không gửi query string/raw form data.
- [x] Page/project/start/download events có session dedup; submit lead chỉ phát sau Server Action success.
- [ ] Dashboard có owner và cadence.
- [x] Alert có threshold khởi điểm và runbook xử lý.
- [x] Repo chỉ lưu checklist/template; chưa có external evidence hoặc secret thật.

## Kết quả thực hiện

- [Analytics event contract](./evidence/07-analytics-event-contract.md)
- [External submission checklist](./evidence/07-external-submission-checklist.md)
- [Dashboard và alert runbook](./evidence/07-monitoring-runbook.md)

## Rollback

Analytics/IndexNow phải có feature/config switch để tắt mà không ảnh hưởng lead flow. Nếu phát hiện PII leak, tắt ngay integration, xác định phạm vi dữ liệu, xử lý theo policy và chỉ bật lại sau verification.

