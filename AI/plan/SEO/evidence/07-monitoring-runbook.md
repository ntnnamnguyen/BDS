# Evidence 07 — Dashboard và alert runbook

## Dashboard đề xuất

| Nhóm | Metric | Cadence | Owner đề xuất |
|---|---|---|---|
| Index | submitted/indexed, excluded reason | Tuần | SEO owner |
| Search | non-brand query, CTR, position theo page type | Tuần/tháng | SEO/content |
| CWV | LCP, INP, CLS mobile/desktop | Tuần | Web owner |
| Funnel | organic landing → project/insight → calculator → lead | Tuần/tháng | Growth owner |
| Reliability | 404/5xx, lead failures, sitemap fetch | Ngày/tuần | Engineering |
| Freshness | project legal/price date và article overdue | Tuần | Editorial owner |

Owner thực tế và dashboard URL còn chờ phê duyệt.

## Alert và xử lý

| Alert | Ngưỡng khởi điểm | Hành động đầu tiên |
|---|---|---|
| Sitemap fetch/parse fail | 1 lần sau deploy hoặc 2 lần liên tiếp | Fetch trực tiếp, validate XML, kiểm tra deploy |
| Indexable URL giảm | >20% so với median 28 ngày | Kiểm tra robots/canonical/noindex/sitemap |
| Canonical mismatch | Tăng >10 URL/tuần | So sánh metadata, redirect và URL parameters |
| Structured data error | Có error mới | So visible content với JSON-LD, disable schema sai nếu cần |
| Public 5xx | >1% trong 5 phút | Rollback/disable feature, kiểm tra API/database |
| Lead submit failure | >5% trong 15 phút | Tắt analytics nếu nghi PII, kiểm tra Server Action/API |
| Organic conversion giảm | >30% WoW với đủ sample | Kiểm tra tracking, traffic mix, SERP và lead quality |

Không dùng alert traffic thấp khi chưa đủ sample; mọi threshold cần owner hiệu chỉnh sau 28 ngày baseline.
