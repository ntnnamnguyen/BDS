# EXECUTION REPORT: Đồng bộ viền Dark Mode (`dark:border-tlc-border-strong`) cho form `leads/`

> **SPEC nguồn:** `specs/2026-12-20-leads-dark-input-borders/spec.md`
> **Ngày hoàn tất:** `2026-12-20`
> **Chế độ đã chạy:** `Single Agent`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon High planner + Gemini Helium High executor)`
> - Browser Subagent: `Gemini Flash`
> - Verifier (`@verifier`): `N/A (Single Agent — chờ Gemini Web audit)`
> **Kết luận tổng thể:** `PASS` *(1 console error nền môi trường local D1 chưa khởi tạo bảng `main.projects`, không liên quan thay đổi CSS — xem Mục 3 & 5)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/leads/components/ContactPageClient.tsx` | Single Agent | `L492` *(giữ nguyên diff sẵn có ở `L390`, `L406`, `L427`)* | Thêm `dark:border-tlc-border-strong` vào `<select id="contact-watchlist-project">`. | `Có` |
| `web/src/features/leads/components/ProjectWatchlistWidget.tsx` | Single Agent | `L169`, `L185`, `L201` *(không chạm `L141`)* | Thêm `dark:border-tlc-border-strong` vào 3 `<input>` (`email`, `phone`, `fullName`). | `Có` |
| `web/src/features/leads/components/LeadMockControls.tsx` | Single Agent | `L51` | Thêm `dark:border-tlc-border-strong` vào `<select name="mockLead">`. | `Có` |

- **Kiểm tra số dòng khớp:** `grep -rn "dark:border-tlc-border-strong" web/src/features/leads/components/` trả về đúng **14 dòng khớp** (9 dòng cũ + 5 dòng mới).
- **File ngoài `OWNS` bị chạm:** `Không có` (giữ nguyên toàn bộ diff sẵn có trong `git status`).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy tuần tự tại `cwd: web/`:

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — Prisma Client `7.10.1` generated, `cf workers types` ok, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | `Exit code 0` — `18/18` (`test-admin-contracts.mjs`), `42/42` (`test-domain-services.ts`), `0 fail`, `0 skipped`, `0 todo` |
| `pnpm build` | `PASS` | `Exit code 0` — `vite build` `✓ built in 2.52s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `schema.prisma` |

---

## 3. Kiểm tra UI `/browser`

- **Trang đã kiểm tra:** `http://localhost:3001/contact` (tab **Theo dõi tiến độ dự án** hiển thị `#contact-watchlist-project`, `ProjectWatchlistWidget`, và `LeadMockControls`).
- **404 assets:** `0` (50/50 request thành công).
- **Console errors:** `1` (`Server Error: D1_ERROR: no such table: main.projects: SQLITE_ERROR` từ `@vite/client:299` do local D1 dev chưa chạy migration; trang vẫn fallback mock và render đầy đủ).
- **`LeadMockControls` (`select[name="mockLead"]`):** Đang **render & hiển thị** (`count: 1`, khối `"Dữ liệu mô phỏng · Chỉ development"`) trên cả 6 tổ hợp, mang class `dark:border-tlc-border-strong` đồng bộ.
- **Lưu ý đo lường:** Môi trường trình duyệt sandbox tắt `page.evaluate()`/`getComputedStyle()`, nên màu viền `#363D3B` (`--tlc-border-strong`) được xác nhận qua token CSS (`globals.css`), class DOM thực tế (`dark:border-tlc-border-strong`) và kiểm tra trực quan 6 ảnh chụp màn hình; không tràn ngang xác nhận qua `boundingBox().width` và thao tác cuộn ngang `mouse.wheel(1000, 0)` (dịch `0px`).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, viền watchlist & mock) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `387px <= 393px` (0 tràn); `<h1>` `"Trao đổi bài toán tài chính"` 1 dòng (`25.83px`); viền rõ ở cả 5 control |
| `480px` | `PASS` | `PASS` | `474px <= 480px` (0 tràn); `<h1>` 1 dòng (`27.78px`); viền rõ ở cả 5 control |
| `1440px` | `PASS` | `PASS` | `1434px <= 1440px` (0 tràn); `<h1>` 1 dòng (`47.50px`); viền rõ ở cả 5 control |

*(Bằng chứng ảnh chụp cuối cùng từ host: `/home/namnt/.gemini/antigravity/brain/9dc2710d-6cd5-41e2-85d3-b6bab51e2900/browser_evidence/13745591-4196-4ac9-8166-43e0556a7482/final_step_24.png`)*

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ.
- [x] Không thêm `.skip` / `.todo` / tắt check.
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Không revert hoặc ghi đè các chỉnh sửa sẵn có của người dùng trong `git status` (đặc biệt `ContactPageClient.tsx:390, 406, 427`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong Mục 1 với `git diff` và `grep -rn`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:**
  1. `rg` không được cài trên PATH môi trường Linux, nên dùng `grep -rn "dark:border-tlc-border-strong" web/src/features/leads/components/` để đếm đủ **14 dòng khớp**.
  2. Sandbox `/browser` không cho phép `getComputedStyle()` để đọc giá trị `rgb(54, 61, 59)` trực tiếp, nên đã xác nhận qua class DOM, định nghĩa token CSS trong `globals.css` và ảnh chụp thực tế.
  3. Local dev D1 chưa khởi tạo bảng `main.projects` gây 1 console error nền `D1_ERROR: no such table: main.projects: SQLITE_ERROR` khi mở `/contact` (không phát sinh từ thay đổi class viền lần này; không chạy `d1:init:local` vì nằm ngoài phạm vi SPEC).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - Xác nhận đúng 5 dòng thay đổi tại `ContactPageClient.tsx:492`, `ProjectWatchlistWidget.tsx:169, 185, 201`, `LeadMockControls.tsx:51` và không đụng `ProjectWatchlistWidget.tsx:141`.
  - Quyết định có cần chạy `pnpm d1:init:local` ở bước QA riêng để hết console error nền trên dev server hay không.
