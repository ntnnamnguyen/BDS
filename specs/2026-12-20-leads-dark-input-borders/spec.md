# SPEC: Đồng bộ viền Dark Mode (`dark:border-tlc-border-strong`) cho form `leads/`

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Single Agent (Helium Medium)`
> **Mức độ ảnh hưởng UI Public:** `Có (chỉ đổi viền Dark Mode — kiểm tra /browser 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | Nhiều module tách biệt hoàn toàn cần chạy song song (`/swarm`)? | Không |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (`Orchestrator`)? | Không |
| 6 | **Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100% (`Single Agent`)?** | **Có** |

**Lý do chọn chế độ:** Chỉ thêm class Tailwind `dark:border-tlc-border-strong` vào **5 control nhập liệu/chọn** nằm trong **3 file** cùng thư mục `web/src/features/leads/components/`. Dùng **Single Agent (`Gemini Helium Medium`)** trực tiếp qua `/run-spec` để hoàn thành nhanh và tiết kiệm quota tối đa (không bật `/swarm`).

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)
Hiện tại trong working tree, 3 file (`BudgetAlertCard.tsx`, `ContactPageClient.tsx` dòng 390/406/427, `PrivateContactFormClient.tsx`) đã được bổ sung `dark:border-tlc-border-strong` (`#363D3B` ở `.dark`, khớp token `--input: var(--tlc-border-strong)` tại `web/src/app/globals.css:186,221`) để viền input rõ nét trên nền `#101211`.

Tuy nhiên, **5 trường `<input>` / `<select>` còn lại** trong cùng thư mục `web/src/features/leads/components/` vẫn bị bỏ sót `dark:border-tlc-border-strong`, gây lệch viền Dark Mode ngay trên cùng trang `/contact`:

1. `web/src/features/leads/components/ContactPageClient.tsx:492` — `<select id="contact-watchlist-project">`
2. `web/src/features/leads/components/ProjectWatchlistWidget.tsx:169` — `<input name="email">`
3. `web/src/features/leads/components/ProjectWatchlistWidget.tsx:185` — `<input name="phone">`
4. `web/src/features/leads/components/ProjectWatchlistWidget.tsx:201` — `<input name="fullName">`
5. `web/src/features/leads/components/LeadMockControls.tsx:51` — `<select name="mockLead">`

**Mục tiêu:** Thêm đúng class `dark:border-tlc-border-strong` vào cuối chuỗi `className` của cả 5 phần tử trên (không thay đổi bất kỳ class nào khác, không đổi Light Mode, không đổi logic form).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không chỉnh sửa `BudgetAlertCard.tsx`, `PrivateContactFormClient.tsx`, hay các dòng đã có diff sẵn (`387-427`) trong `ContactPageClient.tsx`.
- Không sửa khung `<label>` của checkbox tại `ProjectWatchlistWidget.tsx:141` (để giữ phạm vi khớp đúng các control nhập liệu `<input>`/`<select>`).
- Không sửa logic submit, Zod schema, Cloudflare Turnstile, hay các file khác đang modified trong `git status` (`globals.css`, `navigation-menu.tsx`, `segment-parser.ts`, `FinancialLabControlsPanel.tsx`, `ProjectMapLocator.tsx`, `ProjectsExplorer.tsx`, `ProjectsExplorerInteractive.tsx`, `AGENTS.md`).
- Không refactor sang component input dùng chung trong tác vụ nhỏ này.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **UI Editorial v4 (Gallery Pine & Bronze · Dual-Theme):** Giữ nguyên token `--tlc-border` ở Light Mode và dùng đúng `--tlc-border-strong` (`#363D3B`) qua class `dark:border-tlc-border-strong` ở `.dark`; không đụng `rounded-[4px]`, typography hay focus ring.
- [x] **Bảo mật & Form công khai:** Không chạm `submitContact`, `subscribeProjectWatchlist`, Zod validation hay `TurnstileWidget`.
- [ ] Runtime Cloudflare Workers / D1 / Prisma / SEO Gate: Không ảnh hưởng (chỉ thêm class CSS trên 5 phần tử UI có sẵn).

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Lưu ý Preflight (`git status`):** `web/src/features/leads/components/ContactPageClient.tsx` đang có sẵn thay đổi chưa commit ở các dòng `387-427` (thêm `dark:border-tlc-border-strong` cho 3 trường tab "Gửi yêu cầu"). **Tuyệt đối giữ nguyên diff cũ đó, không revert.**

### Single Lane — `@agent` (`Gemini Helium Medium`)
- **OWNS (chỉ được sửa đúng 3 file và đúng các dòng chỉ định):**
  - `web/src/features/leads/components/ContactPageClient.tsx` *(chỉ `L488-L493`, thêm `dark:border-tlc-border-strong` vào `<select id="contact-watchlist-project">` tại `L492`)*
  - `web/src/features/leads/components/ProjectWatchlistWidget.tsx` *(chỉ `L164-L202`, thêm `dark:border-tlc-border-strong` vào 3 `<input>` tại `L169`, `L185`, `L201`)*
  - `web/src/features/leads/components/LeadMockControls.tsx` *(chỉ `L50-L55`, thêm `dark:border-tlc-border-strong` vào `<select name="mockLead">` tại `L51`)*
- **MUST NOT TOUCH:**
  - Mọi file ngoài 3 đường dẫn `OWNS` ở trên (trừ ghi báo cáo `specs/2026-12-20-leads-dark-input-borders/report.md`).
  - Các dòng khác trong 3 file thuộc `OWNS`, đặc biệt `ContactPageClient.tsx:387-427` và `ProjectWatchlistWidget.tsx:141`.
  - `web/package.json`, `web/pnpm-lock.yaml`, mọi file test/script hiện có.
- **DONE MEANS:**
  - Chạy `rg -n "dark:border-tlc-border-strong" web/src/features/leads/components/` trả về **14 dòng khớp** (9 dòng cũ + 5 dòng mới).
  - Mọi kiểm tra ở Mục 5 pass với output thực tế và ghi đầy đủ vào `specs/2026-12-20-leads-dark-input-borders/report.md` (đường dẫn `repo-relative` + số dòng `1-based`).

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

Kiểm tra nhanh phạm vi thay đổi:
```bash
git diff web/src/features/leads/components/ProjectWatchlistWidget.tsx web/src/features/leads/components/LeadMockControls.tsx
rg -n "dark:border-tlc-border-strong" web/src/features/leads/components/
```

### Kiểm tra UI `/browser`
- **Trang kiểm tra:** `/contact` (chuyển sang tab theo dõi quỹ căn để hiển thị cả `#contact-watchlist-project` lẫn `ProjectWatchlistWidget`; `LeadMockControls` chỉ render khi bật mock dev nên ghi rõ trạng thái hiển thị nếu mock đang tắt).
- **Yêu cầu:** **0 console error**, không tràn ngang (`scrollWidth <= clientWidth`), viền `<select>` và `<input>` hiển thị rõ màu `#363D3B` ở Dark Mode trên cả 6 tổ hợp:
  - `393px` (Light & Dark)
  - `480px` (Light & Dark)
  - `1440px` (Light & Dark)

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng

- [ ] Không xóa hay làm yếu assertion/test case cũ.
- [ ] Không thêm `.skip` / `.todo` / tắt check.
- [ ] Không chèn `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hay `as any`.
- [ ] Không revert hoặc ghi đè các chỉnh sửa sẵn có của người dùng trong `git status`.
- [ ] Không tạo thêm thay đổi ngoài 5 dòng class `dark:border-tlc-border-strong` và `report.md`.
- [ ] Mọi số liệu, đường dẫn và số dòng trong `report.md` có bằng chứng lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Chọn model **`Gemini Helium Medium`** (standalone — tiết kiệm quota tối đa, không cần `Orchestrator` hay `/swarm`) rồi dán nguyên khối sau:

```text
/run-spec specs/2026-12-20-leads-dark-input-borders/spec.md
Thực thi đúng theo Single Agent trong Mục 1 và giữ nguyên mọi diff sẵn có trong git status (đặc biệt ContactPageClient.tsx dòng 387-427). Chỉ thêm class dark:border-tlc-border-strong vào đúng 5 vị trí đã liệt kê trong OWNS, chạy đủ bộ lệnh kiểm tra trong web/, kiểm tra UI /contact ở 393px/480px/1440px Light + Dark (nếu chạy dev server được), rồi ghi báo cáo vào specs/2026-12-20-leads-dark-input-borders/report.md. Không commit, không deploy.
```
