# Evidence 05 — Editorial template “Who–How–Why”

## Frontmatter mẫu

```yaml
---
title: "Tiêu đề mô tả quyết định người đọc cần đưa ra"
date: "YYYY-MM-DD"
updated: "YYYY-MM-DD"
category: "Thị trường | Dòng tiền | Pháp lý | Quy hoạch"
author: "Tên thật đã xác minh"
authorUrl: "/about-or-profile"
reviewer: "Tên reviewer" # bắt buộc cho pháp lý/tài chính
reviewerUrl: "/profile-or-verifiable-url"
readTime: "N phút đọc"
excerpt: "Mô tả tự nhiên cho snippet."
summary: "Kết luận ngắn ít nhất 40 ký tự, không che giấu giới hạn quan trọng."
methodology: "Dataset, phạm vi, cách tính, giả định và giới hạn ít nhất 20 ký tự."
sources:
  - title: "Tên tài liệu/nguồn"
    url: "https://..."
    publisher: "Cơ quan/đơn vị phát hành"
    publishedAt: "YYYY-MM-DD"
    accessedAt: "YYYY-MM-DD"
indexable: false
cover: "https://..."
---
```

Chỉ chuyển `indexable: true` sau review. Schema/runtime vẫn fail closed nếu thiếu author profile, updated, summary, methodology, source hoặc reviewer bắt buộc.

## Cấu trúc bài

1. Kết luận ngắn — được render từ `summary`.
2. Key facts/table với đơn vị và thời điểm.
3. Phương pháp, dataset và nguồn.
4. Phân tích chi tiết: tách dữ kiện khỏi diễn giải.
5. Kịch bản bất lợi, điều kiện làm kết luận thay đổi.
6. Ai phù hợp/không phù hợp.
7. Hành động tiếp theo và internal links.
8. Correction note khi sửa claim có ý nghĩa.

## Quy tắc AI

- AI có thể hỗ trợ dàn ý, chuẩn hóa hoặc kiểm tra nhất quán; tác giả/reviewer vẫn chịu trách nhiệm nội dung công khai.
- Không dùng AI để tạo số liệu, nguồn, quote, trải nghiệm khảo sát hoặc credentials.
- Disclosure AI được thêm khi AI tạo phần đáng kể và thông tin đó có ý nghĩa với người đọc.
