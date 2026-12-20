# Quy trình Spec-Driven Handoff (Gemini Web → Antigravity)

Thư mục `specs/` lưu trữ các đặc tả kỹ thuật (`spec.md`) và báo cáo nghiệm thu (`report.md`) cho dự án **BDS (Thế Nam Advisory)**. Mọi quyết định kỹ thuật nằm trong Git thay vì bị trôi trong lịch sử chat.

## Cấu trúc thư mục

```text
specs/
├── README.md
├── _template/
│   ├── spec.md              # Mẫu đặc tả (có sẵn cây chọn lệnh, OWNS/MUST NOT TOUCH, chống gian lận test)
│   └── report.md            # Mẫu báo cáo kết quả & bằng chứng nghiệm thu
└── YYYY-MM-DD-ten-task/     # Tạo mới cho mỗi tính năng vừa/lớn
    ├── spec.md
    └── report.md
```

## Vòng đời 3 bước

1. **Lên SPEC (Gemini Web · Neon + Gemini Hands):**
   - Đọc trực tiếp source thật trong `web/src/` để tránh bịa đường dẫn.
   - Tạo `specs/YYYY-MM-DD-ten-task/spec.md` từ `_template/spec.md`.
   - Chốt chế độ thực thi theo cây quyết định ở Mục 1 (chỉ dùng `/swarm` khi tách được thành các làn file độc lập; tác vụ nhỏ 1–3 file không cần viết SPEC).
2. **Thực thi & Kiểm chứng (Antigravity App trên WSL Ubuntu):**
   - Mở repo tại `/home/namnt/CodeSpace/bds/BDS` (không mở qua `\\wsl.localhost\...`).
   - Dán prompt ở Mục 7 của `spec.md` (kích hoạt skill `/run-spec` hoặc `/swarm`).
   - Với `/swarm`: giữ mặc định **2–4 worker Helium** cho 1 `@verifier` (có thể tăng **4–6 worker** với read-only audit hoặc migrate tách biệt hoàn toàn khi đủ quota để tối ưu chi phí và tránh đụng độ file), pin `@verifier` sang **model khác** (Neon hoặc Carbon), và dồn `pnpm build` toàn cục về bước kiểm chứng cuối (tránh ghi đè artifact sinh tự động trên workspace dùng chung).
3. **Audit độc lập trước khi commit (Gemini Web · Neon):**
   - Đọc `specs/YYYY-MM-DD-ten-task/report.md` và đối chiếu `git diff`.
   - Cập nhật trạng thái `spec.md` sang `DONE` khi đạt chuẩn rồi commit theo `GITHUB.md`.
