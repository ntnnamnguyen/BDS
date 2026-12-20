# SPEC: Read-Only Swarm Smoke Audit (Tiết kiệm Quota)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (Read-Only · Quy mô tối giản 2 workers + 1 verifier)
> **Mức độ ảnh hưởng UI Public:** `Không (Chỉ đọc — không sửa code sản phẩm)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

- **Lệnh chọn:** `/swarm` (Read-Only Audit — đúng Rule #7 *"Read-only first"* trước khi chạy swarm ghi code).
- **Cấu hình tiết kiệm Quota:**
  - **Coordinator:** `Orchestrator` (Neon planner + Helium executor)
  - **Workers (2 người):** `Helium`
  - **Verifier (`@verifier`):** **Neon** *(khác model với Helium để kiểm chứng chéo mà tốn ít quota hơn Carbon)*
- **Lý do:** Tách gọn thành 2 làn kiểm tra hoàn toàn độc lập, mỗi làn chỉ đọc đúng **4 file cố định** (tổng 8 file), cấm quét toàn repo và giới hạn độ dài báo cáo để đo chính xác mức tiêu thụ quota thực tế trên gói của bạn.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Mục tiêu (In-Scope)
1. **Kiểm thử vận hành `/swarm` trên repo `BDS`:** Xác minh Coordinator chia làn đúng, workers chạy song song trên Helium, giao tiếp qua Board, `@verifier` (khác model) kiểm chéo đường dẫn + số dòng tính từ 1, và dọn worker sau khi xong.
2. **Thu kết quả audit thật trên 8 file trọng yếu của `BDS`:**
   - Làn 1 kiểm tra bảo mật cốt lõi (`RBAC`, `CSRF/proxy`, `Turnstile`, `Zod lead forms`).
   - Làn 2 kiểm tra quy chuẩn UI Editorial v4 + SEO/Completeness trên luồng `/projects`.

### 2.2. Ngoài phạm vi & Luật tiết kiệm Quota (Out-of-Scope — Bắt buộc)
- **TUYỆT ĐỐI KHÔNG chỉnh sửa, tạo mới hay xóa bất kỳ file code nào trong `web/`.**
- **KHÔNG chạy** `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm seo:release-check` hay `/browser` trong bài test này.
- **CẤM quét toàn bộ repo** (không chạy `grep`/`find` diện rộng trên toàn `web/src/`). Mỗi worker chỉ đọc đúng 4 file trong danh sách `READS` của mình.
- **Ép output ngắn (tối ưu quota):** Mỗi báo cáo `[done]` dài **tối đa 250 từ**, trình bày dạng bảng, tối đa **5 phát hiện quan trọng nhất** (nếu không có lỗi ghi rõ `0 phát hiện`). Không dán lại đoạn code dài.

---

## 3. Ràng buộc dự án BDS dùng làm chuẩn đối chiếu

- [x] **Bảo mật & RBAC (`AGENTS.md` §3):**
  - `EDITOR` tuyệt đối không có quyền `*:publish`, `projects:delete_draft`, `media:force_delete`, `leads:anonymize`, `audit:read`, `users:manage`.
  - `src/proxy.ts` kiểm tra Same-Origin CSRF và phiên đăng nhập `/admin/*`.
  - `submitContact` và `subscribeProjectWatchlist` validate Zod ở server + xác minh Cloudflare Turnstile đúng `expectedAction` (ví dụ `"watchlist"`).
- [x] **UI Editorial v4 & SEO (`AGENTS.md` §4–5):**
  - Không dùng `rounded-full` trên nút hoặc thành phần chứa chữ; không dùng `text-white` cứng trên `bg-tlc-pine` (phải dùng `text-tlc-pine-on`).
  - `<h1>` công khai đứng độc lập trên 1 dòng riêng, ngắn gọn (`≤ 28` ký tự).
  - `/projects/compare` luôn đặt `robots: { index: false }`.
  - `isProjectComplete` kiểm đủ các điều kiện gate; `serializeJsonLd` escape ký tự `<`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

### Lane 1 — `@security-audit` (Model: `Helium` · Strictly Read-Only)
- **READS (chỉ đọc đúng 4 file này):**
  - `web/src/lib/rbac.ts`
  - `web/src/proxy.ts`
  - `web/src/server/security/turnstile.ts`
  - `web/src/features/leads/actions.ts`
- **MUST NOT TOUCH:** Không sửa/tạo/xóa bất kỳ file nào. Không đọc thêm file ngoài danh sách trừ khi thật sự cần tra 1 import trực tiếp.
- **DONE MEANS:**
  - Đối chiếu 4 file trên với các quy tắc `AGENTS.md` §3 ở Mục 3.
  - Gửi `@verifier [done]` kèm bảng tối đa 5 phát hiện (mỗi dòng gồm: `Mức độ` | `File (repo-relative)` | `Dòng (1-based)` | `Vấn đề ngắn 1 câu`). Không tag `@coordinator` trừ khi bị chặn.

### Lane 2 — `@ui-seo-audit` (Model: `Helium` · Strictly Read-Only)
- **READS (chỉ đọc đúng 4 file này):**
  - `web/src/app/(public)/projects/page.tsx`
  - `web/src/app/(public)/projects/compare/page.tsx`
  - `web/src/features/projects/completeness.ts`
  - `web/src/lib/seo/json-ld.ts`
- **MUST NOT TOUCH:** Không sửa/tạo/xóa bất kỳ file nào. Không chạm 4 file của Lane 1.
- **DONE MEANS:**
  - Đối chiếu 4 file trên với các quy tắc `AGENTS.md` §4–5 ở Mục 3.
  - Gửi `@verifier [done]` kèm bảng tối đa 5 phát hiện (`Mức độ` | `File (repo-relative)` | `Dòng (1-based)` | `Vấn đề ngắn 1 câu`). Không tag `@coordinator` trừ khi bị chặn.

### Verifier Lane — `@verifier` (Bắt buộc pin model KHÁC workers: `Neon`)
- **OWNS:** Chỉ ghi duy nhất 1 file kết quả: `specs/2026-12-20-swarm-smoke-audit/report.md`. **Tuyệt đối không sửa bất kỳ file nào trong `web/`.**
- **DONE MEANS:**
  - Chờ đủ 2 bài `[done]` từ `@security-audit` và `@ui-seo-audit`.
  - Mở kiểm chéo **100% đường dẫn file và số dòng tính từ 1** trong cả hai báo cáo trực tiếp trên file thật.
  - Nếu có bất kỳ số dòng sai, trích dẫn nhầm hoặc nhận định thiếu căn cứ → gửi `reject` trực tiếp cho đúng worker đó sửa lại (tối đa 1 vòng sửa để không đốt quota).
  - Sau khi xác nhận đúng toàn bộ, ghi báo cáo gọn (≤ 400 từ) vào `specs/2026-12-20-swarm-smoke-audit/report.md` (ghi rõ mô hình thực tế từng thành viên, danh sách phát hiện đã kiểm chứng và số lỗi bị reject nếu có), rồi báo `@coordinator` ký `PASS`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

1. `git status --short` xác nhận **0 file trong `web/` bị thay đổi**.
2. File `specs/2026-12-20-swarm-smoke-audit/report.md` được tạo và mọi đường dẫn + số dòng (1-based) đều khớp file thật.
3. Trong tab **Members** của Swarm UI: `@security-audit` và `@ui-seo-audit` chạy trên `Helium`; `@verifier` chạy trên model khác (`Neon`); các worker hoàn thành được dọn gọn.

---

## 6. Prompt bàn giao sang Antigravity App (Copy dán trực tiếp)

> **Trước khi bấm gửi:** Ghi lại % quota hiện tại của bạn để sau khi chạy xong (khoảng 1–3 phút) biết chính xác bài test 2 workers + 1 verifier tốn bao nhiêu % quota.

```text
/swarm Đọc và thực thi bài test Read-Only tại specs/2026-12-20-swarm-smoke-audit/spec.md (áp dụng skill run-spec).
Tạo đúng 2 worker chỉ đọc trên Helium (@security-audit và @ui-seo-audit), mỗi worker CHỈ đọc đúng 4 file trong danh sách READS của mình, cấm quét toàn repo và giữ báo cáo [done] ngắn gọn tối đa 250 từ dạng bảng kèm đường dẫn tương đối và số dòng tính từ 1.
Pin @verifier chạy trên Gemini Neon (khác model với workers) để kiểm chéo 100% file path + số dòng, reject tối đa 1 vòng nếu sai, rồi ghi báo cáo tổng hợp ngắn gọn vào specs/2026-12-20-swarm-smoke-audit/report.md.
TUYỆT ĐỐI KHÔNG sửa bất kỳ file nào trong web/ và KHÔNG chạy pnpm build/test. Xong việc dọn các worker đã hoàn thành.
```
