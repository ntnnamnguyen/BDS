# EXECUTION REPORT: SPEC L1 — Nền tảng Hệ thống Bố cục Co giãn (Editorial Layout System v5 — Foundation & Compositions)

> **SPEC nguồn:** `specs/2026-12-20-layout-system-foundation/spec.md`
> **Ngày hoàn tất:** `2026-12-20 15:24 UTC`
> **Chế độ đã chạy:** `Orchestrator` *(không chia `/swarm` theo Mục 1)*
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon High planner + execution turn)`
> - Browser Verifier: `browser` subagent (`flash`)
> - Verifier (`@verifier`): `N/A — chờ Gemini Web (Neon) review git diff`
> **Kết luận tổng thể:** `PASS` *(với 2 ghi chú ngoài phạm vi L1 dành cho SPEC L2 và D1 local — chi tiết ở Mục 3 & Mục 5)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, số dòng đo thực tế bằng `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi / tổng (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/components/ui/button.tsx` | Orchestrator | `L8`, `L36-L41`, `L46`, `L55`, `L69-L70` *(tổng `76` dòng)* | Gỡ `shrink-0`/`whitespace-nowrap` khỏi base; thêm `fit` variant (`nowrap` / `truncate` / `wrap`, default `nowrap`), forward `fit`, gắn `data-fit={fit ?? "nowrap"}`. Giữ nguyên `Slot.Root` (`asChild`) và mọi variant/size cũ. | `Có` |
| `web/src/components/ui/luxury-button.tsx` | Orchestrator | `L11`, `L15`, `L19`, `L41-L46`, `L58`, `L65`, `L68-L69` *(tổng `76` dòng)* | Export `LuxuryButtonFit`, thêm `fit?: LuxuryButtonFit` (default `"nowrap"`), thêm `LUXURY_WRAP_SIZES` (`min-h-9`/`min-h-10`/`min-h-11` kèm padding dọc), truyền `fit={fit}` xuống `<Button>`. Giữ nguyên `bg-transparent`, `variant={`, `text-tlc-pine-on`. | `Có` |
| `web/src/components/ui/layout-primitives.tsx` | Orchestrator | `L198`, `L209`, `L211`, `L213-L215` *(tổng `296` dòng)* | Mở rộng `ActionBarMobileLayout` thêm `"auto-fit"`; thêm `min-w-0`, `items-stretch`, `[&>*]:min-w-0 [&>*]:max-w-full` cho `ActionBar` (giữ là 1 thẻ `<div>` đơn). Giữ nguyên `ScrollRail`, `MetaList`, `MetricRow`. | `Có` |
| `web/src/components/ui/layout-compositions.tsx` | Orchestrator | `L1-L314` *(tạo mới, `314` dòng)* | Server-Component-safe (không `"use client"`). Export 4 composition: `CtaPanel`, `SplitPane`, `SpecGrid`, `RelatedLinksGrid` dùng Tailwind v4 `@container/<name>` trên wrapper ngoài (không `sticky`) và `@[...]/<name>:` trên con trực tiếp. 0 hit `text-white` / `bg-white` / `rounded-full`. | `Có` |
| `web/src/components/ui/data-table-shell.tsx` | Orchestrator | `L1-L165` *(tạo mới, `165` dòng)* | `"use client"`. Export `DataTableShell` dùng `ResizeObserver` + passive `scroll`/`resize` listener, state khởi tạo `false` (0 hydration mismatch), hiển thị gợi ý cuộn & gradient mờ mép phải khi tràn, hỗ trợ `.data-table-sticky-first`. JSDoc cảnh báo không bọc ma trận có `sticky thead` dọc. 0 hit `text-white` / `bg-white` / `rounded-full`. | `Có` |
| `web/src/components/ui/scenario-share-bar.tsx` | Orchestrator | `L13`, `L28-L29`, `L33-L34`, `L43-L44`, `L53-L54`, `L62`, `L66-L68`, `L77`, `L87`, `L91-L111` *(tổng `112` dòng)* | Giữ nguyên `export function ScenarioShareBar`, bọc `ActionBar` và `ZaloShareButton`. Đổi nhãn mặc định thành `"Copy link Zalo"` (`14` ký tự) và `"Copy lời nhắn"` (`13` ký tự); thêm `SHARE_BUTTON_CLASS_NAME` chống tràn chữ; thêm prop tùy chọn `heading?: string`, `bordered?: boolean` và wrapper `@container/share`. | `Có` |
| `web/src/app/globals.css` | Orchestrator | `L475-L483` *(tổng `484` dòng)* | Thêm `.data-table-sticky-first th:first-child` và `td:first-child` trong `@layer utilities` dùng `--data-table-sticky-bg` (fallback `--tlc-elevated`) và `box-shadow: inset -1px 0 0 var(--tlc-border)`. | `Có` |
| `DESIGN_SYSTEM.md` | Orchestrator | `L74-L112` *(tổng `112` dòng)* | Nối thêm Mục 6 (`Editorial Layout Compositions v5` & `Copy Budget`): vai trò 5 khối chuẩn, quy tắc `@container` Tailwind v4, phân tách 2 họ bảng dữ liệu, bảng ngân sách độ dài chữ tiếng Việt. | `Có` |
| `web/scripts/test-admin-contracts.mjs` | Orchestrator | `L853-L976` *(tổng `976` dòng)* | Giữ nguyên 100% 19 test cũ (`L1-L852`); nối thêm Test 20 xác minh toàn bộ hợp đồng SPEC L1 (gồm kiểm tra độ dài nhãn mặc định `<= 16` ký tự). | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(chỉ thêm `specs/2026-12-20-layout-system-foundation/report.md`)*
- **`git status --short` xác nhận:** `M` đúng 7 file (`DESIGN_SYSTEM.md`, `web/scripts/test-admin-contracts.mjs`, `web/src/app/globals.css`, `web/src/components/ui/button.tsx`, `web/src/components/ui/layout-primitives.tsx`, `web/src/components/ui/luxury-button.tsx`, `web/src/components/ui/scenario-share-bar.tsx`) và `??` đúng 2 file mới (`web/src/components/ui/data-table-shell.tsx`, `web/src/components/ui/layout-compositions.tsx`) + thư mục `specs/2026-12-20-layout-system-foundation/`. Không chạm `web/package.json`, `web/pnpm-lock.yaml`, `zalo-share-button.tsx`, `section-heading.tsx`, `web/src/features/**`, `web/src/app/(public)/**`, `web/src/app/(admin)/**`, hay `AGENTS.md`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy 1 lần duy nhất tại `cwd: web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

- **Exit code chung:** `0` (`Duration: 48s`)

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts` updated, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | **`80/80` tests passed, `0` fail, `0` cancelled, `0` skipped, `0` todo** (`test-admin-contracts.mjs`: `20/20`, `test-domain-services.ts`: `43/43`, `test-sales-policy-engine.ts`: `9/9`, `test-quotes.ts`: `8/8`) |
| `pnpm build` | `PASS` | `Exit code 0` — `✓ built in 3.02s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | Không chỉnh sửa `prisma/schema.prisma` |

---

## 3. Kiểm tra UI `/browser` (6 tổ hợp: `393px` / `480px` / `1440px` × Light & Dark)

- **Origin đã kiểm tra (host-verified):** `http://localhost:3001` *(sử dụng `vinext` dev server có sẵn tại PID `174472` cho `/home/namnt/CodeSpace/bds/BDS/web`)*
- **Trang đã kiểm tra:** `/analysis` (cả tab Tính xuôi & Tính ngược) và `/projects`
- **404 / failed assets:** `0` trên toàn bộ 12 lượt kiểm tra
- **Console errors:** `0` trên `/analysis` (mọi tổ hợp); `1` lỗi môi trường D1 local (`D1_ERROR: no such table: main.projects: SQLITE_ERROR` — chưa chạy `pnpm d1:init:local`, trang vẫn hiển thị 7 dự án mock fallback bình thường) trên `/projects`
- **Screenshot cuối (`final_step_41.png`):** `/home/namnt/.gemini/antigravity/brain/0f928613-9f34-4b58-b98d-cdbf45f3c233/browser_evidence/2fc19200-e9e8-423d-a45f-fd58f083a69c/final_step_41.png`

| Trang | Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú đo thực tế (`htmlW/innerWidth`, `<h1>`, `ScenarioShareBar`, nút, console) |
| :--- | :--- | :---: | :---: | :--- |
| `/analysis` (Fwd & Rev) | `393px` | `PASS (L1)`* | `PASS (L1)`* | `387/393`, `wheelShifted: false`; `<h1>` `"Tính dòng tiền & Stress-Test"` `25.8px` (1 dòng); `ScenarioShareBar` **`"Copy link Zalo"` (`156.5×36`) / `"Copy lời nhắn"` (`156.5×36`)** (`data-fit="nowrap"`, **0 tràn chữ**, cao bằng nhau `36px`); Reverse `"Lưu ảnh tóm tắt"` `321×36`; `0` console error. *(\*Lỗi tồn tại sẵn ngoài L1 ở `ForwardCalculatorPanel.tsx`: nút `"Gửi kịch bản này cho cố vấn"` `156.5×44` tràn chữ ngang và lệch cao `44px` so với `"Lưu ảnh tóm tắt"` `40px` — xem Mục 5.)* |
| `/analysis` (Fwd & Rev) | `480px` | `PASS (L1)`* | `PASS (L1)`* | `474/480`, `wheelShifted: false`; `<h1>` `27.8px` (1 dòng); `ScenarioShareBar` `"Copy link Zalo"` (`200×36`) / `"Copy lời nhắn"` (`200×36`) (`data-fit="nowrap"`, 0 tràn); `0` console error. *(\*Fwd ActionBar vẫn lệch cao `40px` vs `44px` do `h-10` vs `h-11` cố định trong `ForwardCalculatorPanel.tsx`.)* |
| `/analysis` (Fwd & Rev) | `1440px` | `PASS (L1)`* | `PASS (L1)`* | `1278/1440`, `wheelShifted: false`; `<h1>` `45.9px` (1 dòng); Fwd `ScenarioShareBar` `"Copy link Zalo"` (`131.7×36`) / `"Copy lời nhắn"` (`129.4×36`), 0 tràn; Rev `"Copy lời nhắn"` xuống hàng 2 trong khung bên cạnh CTA (`36px` height, 0 tràn); `0` console error. |
| `/projects` | `393px` | `PASS` *(env D1 warn)* | `PASS` *(env D1 warn)* | `387/393`, `wheelShifted: false`; `<h1>` `"Dự án đã Kiểm chứng"` `25.8px` (1 dòng); mọi nút (`Lọc` `40px`, `Tìm` `40px`, `Danh sách`/`Bản đồ (7)` `40px`, `+ So sánh` `32px`) 0 tràn, 0 `rounded-full` trên nút/tem chữ. `1` lỗi `D1_ERROR` (chưa init DB local). |
| `/projects` | `480px` | `PASS` *(env D1 warn)* | `PASS` *(env D1 warn)* | `474/480`, `wheelShifted: false`; `<h1>` `27.8px` (1 dòng); nút 0 tràn, 0 `rounded-full` trên nút/tem chữ. `1` lỗi `D1_ERROR` local. |
| `/projects` | `1440px` | `PASS` *(env D1 warn)* | `PASS` *(env D1 warn)* | `1434/1440`, `wheelShifted: false`; `<h1>` `47.5px` (1 dòng); `9` phần tử `.rounded-full` đều là chấm chỉ thị `5–6px` hợp lệ (không trên nút/tem chữ). `1` lỗi `D1_ERROR` local. |

*Lưu ý kỹ thuật nhỏ:* Trên webview subagent, `page.evaluate` không khả dụng nên kiểm tra tràn ngang thực hiện bằng `html`/`body` `boundingBox().width <= innerWidth` kết hợp cuộn ngang `mouse.wheel(400, 0)` (`wheelShifted: false`).

---

## 4. Kết quả kiểm định chống gian lận test (Anti-Test-Gaming Gate)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** Toàn bộ `19` test cũ `test-admin-contracts.mjs` (`L1-L852`), `43` test `test-domain-services.ts`, `9` test `test-sales-policy-engine.ts`, `8` test `test-quotes.ts` giữ nguyên pass + Test 20 mới (`80/80`).
- [x] **Không thêm `.skip` / `.todo` / `if (false)`:** `grep` trên `git diff -U0` trả về `ANTI_GAMING_CLEAN`.
- [x] **Không mock giả logic nghiệp vụ lõi để ép xanh test.**
- [x] **Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`:** `grep` trên `git diff -U0` trả về `ANTI_GAMING_CLEAN`.
- [x] **Tuân thủ Editorial v4 & ranh giới Server/Client:**
  - `grep -rnE "text-white|bg-white|rounded-full" web/src/components/ui/layout-compositions.tsx web/src/components/ui/data-table-shell.tsx` → `CLEAN_EDITORIAL_V4` (`0` hit).
  - `grep -rnE "use client" web/src/components/ui/layout-compositions.tsx` → `SERVER_SAFE_OK` (`0` hit).
  - Không đặt `@container` trên phần tử `sticky`.
- [x] **Không sửa ngoài 9 file `OWNS`** (và `report.md`).
- [x] **Số liệu dòng và độ dài trong báo cáo đo trực tiếp từ `wc -l` và `git diff -U0`.**
- [x] **Không chạy `git commit` và không chạy `pnpm deploy`.**

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Phát hiện thực tế ngoài phạm vi L1 (bàn giao sang SPEC L2 & môi trường local):**
  1. **`ForwardCalculatorPanel.tsx` (thuộc L2, nằm trong `MUST NOT TOUCH` của L1):** Nút `"Gửi kịch bản này cho cố vấn"` trong `ActionBar` tràn chữ ngang ở `393px` (`156.5×44`), và lệch chiều cao `4px` so với nút `"Lưu ảnh tóm tắt"` (`40px` vs `44px`) vì chiều cao cứng `h-10` / `h-11` trên nút con ghi đè hành vi `items-stretch` của CSS grid/flex. Đồng thời nút `"Tải báo cáo PDF dòng tiền"` không dùng `Button`/`LuxuryButton` nên chưa có `data-fit`.
  2. **`ReverseBudgetPanel.tsx` (thuộc L2):** Ở `1440px`, `ScenarioShareBar` đứng cạnh `PrivateContactFormClient` khiến nút `"Copy lời nhắn"` bị rớt xuống hàng 2 trong khung hẹp (vẫn cao `36px`, 0 tràn chữ).
  3. **D1 local chưa init bảng `main.projects`:** Trên dev server PID `174472` hiện có, `/projects` ghi `D1_ERROR: no such table: main.projects: SQLITE_ERROR` và fallback sang 7 dự án mock. Cần chạy `pnpm d1:init:local` khi cần test D1 local sạch console.
- **Điểm cần Architect (Gemini Web / Neon) review kỹ trong `git diff`:**
  1. Các class stacked Tailwind v4 trong `layout-compositions.tsx` (`@[34rem]/cta:[&>*]:w-auto`, `@[24rem]/cta:[&>*]:w-auto`) đã build sạch với `vite build` và giữ đúng quy tắc `@container/<name>` ở wrapper ngoài — xác nhận không bị lồng container ngoài ý muốn khi di trú `CtaPanel` ở L2.
  2. `ActionBar` dùng `items-stretch`, nhưng nút con có class `h-10`/`h-11` cứng sẽ không tự giãn bằng nhau; ở L2 nên đồng bộ `size` hoặc truyền `fit="wrap"` (`min-h-*`) cho các nút nằm chung `ActionBar`.
  3. Xác nhận việc giữ `SHARE_BUTTON_CLASS_NAME` (`min-w-0 max-w-full overflow-hidden [&>span]:min-w-0 [&>span]:truncate`) trong `scenario-share-bar.tsx` thay vì sửa `zalo-share-button.tsx` (đang thuộc `MUST NOT TOUCH` của L1).
