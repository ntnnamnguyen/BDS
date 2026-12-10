# AGENTS.md — Quy tắc chung cho dự án BDS

Dự án chạy hợp nhất trên `web/` (Next.js App Router qua `vinext` trên Cloudflare Workers, kết hợp Cloudflare D1 qua Prisma, Cloudflare R2 và Cloudflare Turnstile). Mọi thay đổi phải tuân thủ các nguyên tắc cốt lõi sau:

1. **Tiết kiệm token**: Tìm vị trí bằng `rg`/`grep` trước khi đọc; chỉ đọc đúng dải dòng cần thiết, không đọc toàn bộ file lớn. Trả lời ngắn gọn, đi thẳng vào code.
2. **Bảo mật**: Không hardcode secret/API key. Luôn validate input ở server, kiểm tra phân quyền (`ADMIN` / `EDITOR`) ở mọi thao tác quản trị, chống XSS/SQLi/CSRF và xác minh Turnstile cho form công khai.
3. **Thiết kế không bị AI**: Bám sát design tokens của dự án; tránh giao diện rập khuôn (gradient tím-xanh, emoji thừa, card bo tròn quá mức).
4. **Chuẩn SEO**: Trang công khai dùng semantic HTML (`h1` duy nhất), metadata đầy đủ (Open Graph, canonical), ảnh có `alt` và kích thước rõ ràng; bài viết và dự án chỉ `indexable` khi đạt Editorial/Quality Gate.
5. **Dễ bảo trì & Chuẩn Workers**: Tách lớp rõ ràng (UI/Actions ở `src/features/`, domain services & Prisma D1 ở `src/server/`), không dùng `fs` hay runtime `eval` trên Workers, chạy `typecheck`, `lint`, `test`, `build`, `seo:release-check` sau khi sửa.
