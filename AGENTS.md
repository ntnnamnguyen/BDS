# AGENTS.md — Quy tắc chung cho dự án BDS

Dự án gồm `web/` (frontend) và `server/` (backend). Mọi thay đổi phải tuân thủ các nguyên tắc cốt lõi sau:

1. **Tiết kiệm token**: Tìm vị trí bằng `rg`/`grep` trước khi đọc; chỉ đọc đúng dải dòng cần thiết, không đọc toàn bộ file lớn. Trả lời ngắn gọn, đi thẳng vào code.
2. **Bảo mật**: Không hardcode secret/API key. Luôn validate input ở server, kiểm tra phân quyền (ownership/RBAC) ở mọi endpoint, chống XSS/SQLi/CSRF.
3. **Thiết kế không bị AI**: Bám sát design tokens của dự án; tránh giao diện rập khuôn (gradient tím-xanh, emoji thừa, card bo tròn quá mức).
4. **Chuẩn SEO**: Trang công khai dùng semantic HTML (`h1` duy nhất), metadata đầy đủ (Open Graph, canonical), ảnh có `alt` và kích thước rõ ràng.
5. **Dễ bảo trì**: Tách lớp rõ ràng (UI/API ở `web`, Controller/Service/Repo ở `server`), không lặp logic, chạy lint/typecheck/test liên quan sau khi sửa.

## Local code map — bắt buộc cho tác vụ code

- Trước khi phân tích, sửa hoặc tìm luồng code, chạy `$local-code-map` bằng lệnh dưới đây. Lệnh tự so sánh fingerprint và chỉ rebuild khi source đã thay đổi:

  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .agents/skills/local-code-map/scripts/Build-CodeMap.ps1 -Root .
  ```

- Đọc `.codex/local-code-map/summary.md`, sau đó dùng `rg -n` trên các file TSV để chọn đúng source cần đọc. Không đọc toàn bộ index hoặc quét rộng codebase trước khi tra map.
- Sau khi thêm, xóa, đổi tên hoặc sửa source, chạy lại lệnh trước khi tiếp tục phân tích ảnh hưởng và trước khi kết thúc task. Cache-hit là trạng thái bình thường và rẻ.
- Map chỉ dùng để định hướng; source hiện tại vẫn là nguồn sự thật và phải được kiểm tra ở các dòng liên quan.
