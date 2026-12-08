# Evidence 05 — Content implementation

**Ngày triển khai:** 29/11/2026  
**Trạng thái:** Source gate complete; editorial approval/content sourcing pending.

## Audit ba bài hiện tại

| Slug | Vấn đề | Xử lý |
|---|---|---|
| `gia-can-ho-tay-ho-2026` | Byline generic, chart/forecast không source | Gỡ byline, thêm warning/method status, `indexable: false` |
| `phong-thuy-nha-o-2026` | Tác giả/chuyên môn và claim chưa xác minh | Gỡ byline, `indexable: false` |
| `quy-hoach-vong-dai-4` | Mốc tiến độ/số liệu thiếu nguồn official | Gỡ byline, `indexable: false` |

Không thay các claim bằng dữ liệu phỏng đoán. Bài chỉ được mở index sau khi bổ sung nguồn thật và review.

## Editorial gate trong code

- Frontmatter hỗ trợ `updated`, author/profile, reviewer/profile, summary, methodology, sources và `indexable`.
- Bài indexable phải có author/profile, updated, summary, methodology, source; category pháp lý/tài chính còn yêu cầu reviewer.
- Bài fail gate nhận `noindex`, không có Article schema, không vào sitemap và không xuất hiện trên production hub.
- Visible layout hiển thị trạng thái review, byline, updated, reviewer, conclusion, methodology và source list.

## Internal linking

- Project → insight hub → calculator → methodology → contact.
- Insight → methodology, calculator, projects và contact.
- Calculator → methodology, projects và contact.
- Static navigation/footer tiếp tục làm parent links cho hubs.

## Gate còn mở

- Owner chưa duyệt topic map/cadence.
- Chưa có tác giả/reviewer/source thật cho ba bài cũ.
- Web `typecheck`, lint và Next.js production build đã pass; kiểm tra thủ công SSR khi tắt JavaScript vẫn chờ môi trường review.
- Không có bài mới được mass-generate trong phase này.
