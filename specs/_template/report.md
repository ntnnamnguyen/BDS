# EXECUTION REPORT: <Tên tính năng / tác vụ>

> **SPEC nguồn:** `specs/<YYYY-MM-DD-ten-spec>/spec.md`
> **Ngày hoàn tất:** `YYYY-MM-DD HH:mm`
> **Chế độ đã chạy:** `Single Agent` | `Orchestrator` | `/boost` | `/swarm` | `/run-workflow`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `<ví dụ: Orchestrator (Neon + Helium) hoặc Helium>`
> - Verifier (`@verifier`): `<ví dụ: Gemini Carbon / Neon — ghi rõ N/A nếu chờ Gemini Web audit>`
> **Kết luận tổng thể:** `PASS` | `BLOCKED` | `NEEDS_REVIEW`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng tính từ 1 cho phần thay đổi chính)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/...` | `@lane-1` | `L12-L48` | `<Mô tả ngắn>` | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(nếu có phải giải thích lý do rõ ràng)*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — không tóm tắt mơ hồ, ghi rõ exit code và số lượng pass/fail)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` / `FAIL` | `<Exit code 0, 0 errors>` |
| `pnpm lint` | `PASS` / `FAIL` | `<0 errors, X warnings>` |
| `pnpm test` | `PASS` / `FAIL` | `<X/X tests passed, 0 skipped>` |
| `pnpm build` | `PASS` / `FAIL` | `<Build succeeded in Xs>` |
| `pnpm seo:release-check` | `PASS` / `FAIL` | `<All release checks passed>` |
| `pnpm prisma:validate` *(nếu có)* | `N/A` / `PASS` | `<...>` |

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

- **Trang đã kiểm tra:** `<Ví dụ: /, /projects, /projects/[slug]>`
- **Console errors / 404 assets:** `0` *(nếu > 0 phải liệt kê chi tiết)*

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` / `N/A` | `PASS` / `N/A` | `<...>` |
| `480px` | `PASS` / `N/A` | `PASS` / `N/A` | `<...>` |
| `1440px` | `PASS` / `N/A` | `PASS` / `N/A` | `<...>` |

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier`)

- [ ] Không xóa hay làm yếu assertion/test case cũ.
- [ ] Không thêm `.skip` / `.todo` / tắt check.
- [ ] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [ ] Không chèn `@ts-ignore` / `eslint-disable` / `as any` trái quy chuẩn.
- [ ] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff`.

**Ghi chú các vòng reject/sửa lỗi (nếu chạy `/swarm`):**
- `<Ví dụ: Post #6 @verifier reject @lane-1 do thiếu kiểm tra RBAC tại web/src/...:L42; đã sửa và pass ở post #8>`

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` *(hoặc liệt kê rõ để Architect cập nhật lại SPEC)*
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - `<Liệt kê 1–3 điểm nhạy cảm nhất cần mắt thứ hai kiểm tra>`
