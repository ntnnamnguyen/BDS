# SPEC: <Tên tính năng / tác vụ>

> **Trạng thái:** `DRAFT` | `READY` | `IN_PROGRESS` | `VERIFIED` | `DONE`
> **Ngày tạo:** `YYYY-MM-DD`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Single Agent (Helium)` | `Orchestrator (Neon + Helium)` | `/boost` | `/swarm` | `/run-workflow` | `/teamwork`
> **Mức độ ảnh hưởng UI Public:** `Không` | `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB → Server → UI)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** `<Điền 1–2 câu giải thích vì sao chọn primitive ở trên>`

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)
- `<Mô tả ngắn gọn kết quả kỹ thuật cần đạt, bám sát hiện trạng source code>`
- `<Ghi rõ hành vi mong đợi và edge cases quan trọng>`

### 2.2. Ngoài phạm vi (Out-of-Scope)
- `<Liệt kê rõ những thứ KHÔNG được tự ý refactor, đổi tên hoặc mở rộng>`
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

Đánh dấu `[x]` các ràng buộc từ `AGENTS.md` và `web/AGENTS.md` có liên quan trực tiếp đến SPEC này (bỏ trống nếu không liên quan):

- [ ] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `params`/`searchParams` Next.js 16 luôn `await`.
- [ ] **D1 & Prisma 7:** Truy cập DB qua `getPrisma()` tại `web/src/server/db/prisma.ts`; nếu sửa `web/prisma/schema.prisma` phải tạo SQL migration tại `web/prisma/migrations/` và chạy `pnpm prisma:validate && pnpm prisma:generate`.
- [ ] **Bảo mật & RBAC:** Kiểm tra session + quyền `ADMIN`/`EDITOR` trong `web/src/lib/rbac.ts`; ghi `audit_logs` qua `audit-redaction.ts`; form công khai validate bằng Zod v4 + xác minh Cloudflare Turnstile đúng `expectedAction`; chặn `image/svg+xml` cả UI lẫn server.
- [ ] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white` cứng); bo góc chỉ `0px`/`4px` (cấm `rounded-full` trên nút/tem chữ); `Copy Minimalism` & Copy Budget (`DESIGN_SYSTEM.md` §6); dùng `layout-primitives` (`ScrollRail`, `MetaList`, `ActionBar`, `MetricRow`), `layout-compositions.tsx` (`CtaPanel`, `SplitPane`, `SpecGrid`, `RelatedLinksGrid`), `DataTableShell`, `ScenarioShareBar` và `.metric-value`; `<h1>` công khai đứng riêng 1 dòng `≤ 28` ký tự.
- [ ] **SEO & Editorial Gate:** Không làm gãy `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, hay `robots: { index: false }` ở `/admin/*` và `/projects/compare`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Nếu cần sửa/build song song có nguy cơ va chạm, yêu cầu mỗi worker chạy trên **working copy riêng (`git worktree`)**.
> **Tối ưu Quota & chống xung đột artifact:** Mặc định **2–4 worker code** cho mỗi `@verifier` (có thể mở **4–6 worker** cho read-only audit hoặc migrate tách biệt hoàn toàn khi đủ quota). Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (ví dụ `eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** (tránh race condition ghi đè `web/src/generated/prisma/`, `.vinext/`, `dist/`) — dồn bộ build/release-check toàn cục về bước kiểm chứng cuối duy nhất bởi `@verifier`.

### Lane 1 — `@<tên-lane-1>` (Ví dụ: `@server-logic`)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/...`
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách `OWNS`
  - `web/package.json`, `web/pnpm-lock.yaml` *(trừ khi SPEC cho phép rõ)*
  - Các file test/assertion hiện có *(chỉ được thêm test mới, không sửa yếu test cũ)*
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - `<Mô tả đầu ra đo được, kèm tên hàm/type/endpoint chính xác>`
  - Báo cáo `[done]` gửi `@verifier` kèm danh sách đường dẫn tương đối (`repo-relative`) và số dòng tính từ 1 (`1-based line numbers`).

### Lane 2 — `@<tên-lane-2>` (Ví dụ: `@public-ui`) *(Xóa mục này nếu dùng Single Agent / Orchestrator 1 luồng)*
- **OWNS:**
  - `web/src/...`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1 và mọi file ngoài danh sách `OWNS`.
- **DONE MEANS:**
  - `<Mô tả đầu ra đo được>`
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với worker, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/<tên-spec>/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của từng worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.
  - Nếu có bất kỳ sai lệch nào → gửi `reject` trực tiếp cho worker phụ trách sửa, chỉ ký `PASS` khi mọi gate xanh hoàn toàn.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung (nếu có)
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`** vì `ripgrep` chưa được cài sẵn trên `PATH` WSL2 hiện tại.
- [ ] **Prisma schema đổi:** `cd web && pnpm prisma:validate && pnpm prisma:generate`
- [ ] **UI Public đổi (`pnpm layout:check`):** Chạy `cd web && pnpm layout:check` (Playwright headless, 0 token LLM) đo 6 bất biến vật lý + 0 lỗi runtime/hydration trên cả 6 tổ hợp viewport/theme (`393px / 480px / 1440px` × Light & Dark). Chỉ dùng `/browser` khi SPEC yêu cầu kiểm tra thẩm mỹ/tương tác đặc thù.
- [ ] **Test mới cho tính năng này:** `<Ghi rõ file test và các test case bắt buộc phải có>`

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc danh sách `OWNS` (hoặc `specs/<tên-spec>/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật (không có kết luận định tính không kèm bằng chứng).

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

### Trường hợp dùng Orchestrator / Single Agent
```text
/run-spec specs/<YYYY-MM-DD-ten-spec>/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/<YYYY-MM-DD-ten-spec>/report.md.
```

### Trường hợp dùng `/swarm`
```text
/swarm Đọc và thực thi SPEC tại specs/<YYYY-MM-DD-ten-spec>/spec.md theo quy trình của skill run-spec.
Chia đúng các lane theo Mục 4 (mặc định 2–4 worker Helium cho 1 @verifier, dùng working copy riêng nếu có nguy cơ đụng độ file, giữ báo cáo [done] ngắn gọn để tiết kiệm quota).
Pin @verifier chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong web/ ở bước cuối (không để nhiều worker chạy pnpm build song song), kiểm tra chống xóa/làm yếu assertion theo Mục 6, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/<YYYY-MM-DD-ten-spec>/report.md.
```
