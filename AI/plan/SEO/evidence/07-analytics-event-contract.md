# Evidence 07 — Analytics event contract

## Nguyên tắc

- Analytics opt-in qua `NEXT_PUBLIC_ANALYTICS_ENABLED=true`; mặc định `false`.
- Measurement ID phải đúng dạng `G-*`; không có secret hoặc ID thật trong repo.
- Chỉ pathname được gửi cho page view, không gửi query string.
- Allowlist thuộc tính được enforce trong `src/lib/analytics/events.ts`.
- Key có dấu hiệu PII (`email`, `message`, `name`, `phone`, `query`, `search`, `text`) bị loại.
- Analytics không được làm hỏng lead/calculator khi script hoặc storage thất bại.

## Taxonomy đã code

| Event | Trigger code | Thuộc tính cho phép | Dedup |
|---|---|---|---|
| `page_view` | Client route pathname | `page_path` | Chặn Strict Mode duplicate; vẫn ghi khi quay lại path |
| `web_vital` | Next `useReportWebVitals` | metric name/id/value/rating | Theo metric callback |
| `view_project` | Project detail mount | project id/slug | Một lần/project/session |
| `use_calculator` | Input đầu tiên thay đổi | scenario bucket | Một lần/page interaction |
| `complete_calculation` | Kết quả hợp lệ sau interaction đầu tiên | scenario category | Một lần/page interaction |
| `download_report` | Người dùng bấm link tải PDF | report type/project slug | Một lần/session |
| `start_lead` | Focus đầu tiên trong form | source page/project slug | Một lần/form/session |
| `submit_lead` | Server Action trả success | source page/project slug | Chỉ sau backend success |
| `contact_channel` | Dành cho click kênh liên hệ đã xác minh | channel/source page | Chưa gắn vì chưa có kênh thật |

GA4 config tắt Google Signals và ad personalization trong source. Consent/account/property vẫn cần owner/legal duyệt trước khi bật.
