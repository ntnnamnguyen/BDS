# SPEC L1: Nền tảng Hệ thống Bố cục Co giãn (Editorial Layout System v5 — Foundation & Compositions)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon planner + Helium executor)` + kiểm chứng độc lập trên model khác (không ép `/swarm` vì các file nền tảng phụ thuộc tuần tự chặt)
> **Mức độ ảnh hưởng UI Public:** `Có (sửa foundation button/ActionBar/ScenarioShareBar dùng trên mọi trang công khai — bắt buộc /browser 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | Nhiều file/module tách biệt hoàn toàn, không sửa chung file (`/swarm`)? | Không |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | **Tính năng nhiều bước phụ thuộc tuần tự (`button` → `luxury-button` → `layout-primitives` → `compositions` + `ScenarioShareBar` → `contracts`)?** | **Có (`Orchestrator`)** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Toàn bộ 8 file trong SPEC L1 thuộc cùng tầng nền tảng UI và có quan hệ phụ thuộc kiểu (types/variants/CSS) trực tiếp lẫn nhau (`button.tsx` → `luxury-button.tsx` → `layout-primitives.tsx` → `layout-compositions.tsx` / `data-table-shell.tsx` / `scenario-share-bar.tsx` → `test-admin-contracts.mjs`). Chạy **Orchestrator** (`Neon` lập kế hoạch + `Helium` thực thi tuần tự) đảm bảo không xung đột kiểu và giữ an toàn 100% các test hợp đồng hiện có; kết thúc bằng 1 vòng kiểm chứng độc lập và ghi báo cáo tại `specs/2026-12-20-layout-system-foundation/report.md`.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Giải quyết tận gốc các lỗi hiển thị lặp lại trên giao diện công khai (tràn chữ ra ngoài viền nút trên `360px`–`393px`, cụm nút bị lệch bậc thang, thẻ CTA trong cột hẹp lệch căn giữa/trái, bảng dữ liệu bị cắt câm cột, và 2 cột số liệu đụng nhau) bằng cách chuẩn hóa tầng **Foundation + Layout Compositions + Copy Budget**, mở đường sạch cho L2 (di trú CTA & ShareBar), L3 (di trú Bảng & SplitPane) và L4 (chốt chặn tự động + lõi probe `/browser`).

1. **Sửa gốc tràn chữ nút ở `web/src/components/ui/button.tsx`:**
   - Gỡ `shrink-0` và `whitespace-nowrap` khỏi chuỗi base của `buttonVariants` và đưa vào variant mới `fit` (giữ `defaultVariants.fit = "nowrap"` để **tương thích ngược 100%** với mọi nút cũ):
     - `nowrap`: `"shrink-0 whitespace-nowrap"`
     - `truncate`: `"min-w-0 max-w-full overflow-hidden whitespace-nowrap [&>span]:min-w-0 [&>span]:truncate"`
     - `wrap`: `"min-w-0 max-w-full h-auto whitespace-normal text-center leading-snug"`
   - Forward `fit` trong `Button` (`buttonVariants({ variant, size, fit, className })`) và gắn `data-fit={fit ?? "nowrap"}`. Giữ nguyên `radix-ui` `Slot` (`asChild`) và mọi variant/size hiện có.

2. **Mở rộng `web/src/components/ui/luxury-button.tsx` (bảo toàn 100% contract tests cũ):**
   - Export `type LuxuryButtonFit = "nowrap" | "truncate" | "wrap"`, thêm prop `fit?: LuxuryButtonFit` (mặc định `"nowrap"`), truyền `fit={fit}` xuống `<Button>`.
   - Khi `fit === "wrap"` (và `variant !== "editorial"`), dùng chiều cao tối thiểu (`min-h-9 py-2`, `min-h-10 py-2.5`, `min-h-11 py-2.5`) thay vì `h-9`/`h-10`/`h-11` cứng để nút 2 dòng không bao giờ bị cắt chữ theo chiều dọc.
   - **BẮT BUỘC GIỮ NGUYÊN** các chuỗi mà `test-admin-contracts.mjs` đang kiểm tra: `bg-transparent`, `variant={`, `text-tlc-pine-on`.

3. **Nâng cấp `ActionBar` trong `web/src/components/ui/layout-primitives.tsx`:**
   - Giữ nguyên 100% chữ ký và hành vi sẵn có của `ScrollRail`, `MetaList`, `MetricRow` và các prop cũ của `ActionBar` (đặc biệt giữ `ActionBar` là **1 phần tử `<div>` đơn** để không làm hỏng selector `[&:has(>*:only-child)]:flex` trong `SectionHeading.tsx`).
   - Mở rộng `ActionBarMobileLayout` thành `"grid-2" | "stack" | "scroll" | "auto-fit"`.
   - Cập nhật class bố cục của `ActionBar`:
     - Mọi mode phải có `min-w-0`; mode `"grid-2"`, `"stack"`, `"auto-fit"` bắt buộc có `items-stretch` và `[&>*]:min-w-0 [&>*]:max-w-full` để mọi nút trong cùng 1 hàng có **chiều cao đồng đều** và không đẩy tràn lưới.
     - Mode `"auto-fit"`: `"grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,148px),1fr))] items-stretch gap-2 [&>*]:min-w-0 [&>*]:max-w-full [&>*]:w-full [&>*]:justify-center"`.

4. **Tạo mới `web/src/components/ui/layout-compositions.tsx` (Server-Component-safe — TUYỆT ĐỐI KHÔNG `"use client"`):**
   - Áp dụng **CSS Container Queries của Tailwind CSS v4** với quy tắc kiến trúc bắt buộc: đặt `@container/<name>` trên wrapper `<div>` ngoài (tuyệt đối không đặt `sticky` lên chính wrapper này), đặt các class `@[...]/<name>:` trên phần tử con trực tiếp bên trong.
   - Cung cấp đúng **4 composition dùng chung** (tuân thủ tuyệt đối Editorial v4: chỉ token `--tlc-*`, bo góc `0px`/`4px`, **cấm `text-white`, `bg-white`, `rounded-full`**):
     1. **`CtaPanel`**:
        - Props: `title: ReactNode`, `description?: ReactNode`, `eyebrow?: ReactNode`, `actions: ReactNode`, `tone?: "elevated" | "surface" | "pine-tint"` (mặc định `"elevated"`), `align?: "auto" | "stacked" | "center"` (mặc định `"auto"`), `id?: string`, `className?: string`.
        - `align="auto"`: Khung ngoài `@container/cta min-w-0 rounded-[4px] border ... p-5 sm:p-6 @[42rem]/cta:p-8`; ruột `flex min-w-0 flex-col items-stretch gap-4 @[34rem]/cta:flex-row @[34rem]/cta:items-center @[34rem]/cta:justify-between @[34rem]/cta:gap-6`. Tiêu đề luôn căn trái (`text-left text-balance font-heading font-medium text-tlc-ink`); vùng `actions` tự ép nút con `w-full` khi xếp 2 hàng (`< 34rem`) và `w-auto shrink-0` khi xếp 1 hàng (`>= 34rem`).
        - `align="stacked"`: Luôn xếp 2 hàng căn trái, `actions` tràn đều chiều rộng `w-full`.
        - `align="center"`: Callout căn giữa cho bài viết dài (`p-5 sm:p-8`, tiêu đề `text-balance`, nút `w-full` dưới `24rem` và tự co giữa từ `24rem` trở lên).
     2. **`SplitPane`**:
        - Props: `primary: ReactNode`, `secondary: ReactNode`, `ratio?: "5-7" | "6-6" | "7-5" | "8-4"` (mặc định `"5-7"`), `splitAt?: "md" | "lg" | "xl"` (mặc định `"lg"`, ánh xạ `@[44rem]/split:` / `@[52rem]/split:` / `@[60rem]/split:`), `gap?: "md" | "lg"` (mặc định `"lg"`), `className?: string`, `primaryClassName?: string`, `secondaryClassName?: string`.
        - Cả 2 khe `primary` và `secondary` bắt buộc bọc `min-w-0` để không bao giờ bị cắt mép phải hoặc phình lưới.
     3. **`SpecGrid`**:
        - Props: `children: ReactNode`, `as?: "dl" | "div"` (mặc định `"dl"`), `minItemWidth?: "sm" | "md" | "lg"` (`148px` / `176px` / `216px`, mặc định `"md"`), `divided?: boolean` (mặc định `false`), `className?: string`.
        - Dùng `@container/spec` + lưới `grid-cols-[repeat(auto-fit,minmax(min(100%,<px>),1fr))]` kèm `[&>*]:min-w-0` để các cặp chỉ số dài (như giá bán `17.800.000.000 đ` và đơn giá `207.000.000 đ/m²`) tự động xếp 1 cột trên hộp quá hẹp và 2 cột khi đủ không gian, không bao giờ đụng chữ.
     4. **`RelatedLinksGrid`**:
        - Props: `links: ReadonlyArray<{ href: string; label: string }>`, `ariaLabel?: string` (mặc định `"Nội dung liên quan"`), `className?: string`, `linkClassName?: string`.
        - Render `<nav aria-label={ariaLabel}>` dạng lưới đều cột `grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4` dùng `next/link`, thay thế hoàn toàn các thanh link `flex-wrap` rời rạc.

5. **Tạo mới `web/src/components/ui/data-table-shell.tsx` (`"use client"`):**
   - Bọc các bảng dữ liệu cuộn ngang công khai (sẽ áp dụng ở L3 cho 4 bảng: `FinancialLabResultsPanel`, `FinancialLabPolicyScheduleCard`, `PublicQuoteView`, `markdown-blocks`).
   - Props: `children: ReactNode`, `scrollHint?: string` (mặc định `"Vuốt ngang để xem đủ cột →"`), `showScrollHint?: boolean` (mặc định `true`), `stickyFirstColumn?: boolean` (mặc định `false`), `surface?: "elevated" | "surface" | "canvas"` (mặc định `"elevated"` — đồng bộ màu nền cho cột `sticky` và gradient mờ mép phải), `framed?: boolean` (mặc định `false`), `className?: string`, `scrollerClassName?: string`.
   - Dùng `ResizeObserver` + `scroll` listener trên vùng cuộn để tự phát hiện `isOverflowing` (`scrollWidth > clientWidth + 2`) và `canScrollRight` (`scrollLeft + clientWidth < scrollWidth - 2`). Khởi tạo state `false` để **0 lỗi hydration SSR**.
   - Chỉ hiển thị thanh chú thích `scrollHint` gọn nhẹ khi `showScrollHint && isOverflowing`, và gradient mờ mép phải `pointer-events-none` khi `canScrollRight`.
   - Khi `stickyFirstColumn` bật, gắn class `.data-table-sticky-first` (định nghĩa ở `globals.css`) lên vùng cuộn.
   - Ghi rõ JSDoc: **KHÔNG dùng bọc ma trận có `sticky thead` dọc như `ComparisonTableGroups.tsx`** (giữ `overflow-x-clip`).

6. **Nâng cấp trực tiếp `web/src/components/ui/scenario-share-bar.tsx` (giữ nguyên tên & contract test cũ):**
   - **BẮT BUỘC GIỮ NGUYÊN** `export function ScenarioShareBar`, vẫn bọc `ActionBar` và `ZaloShareButton` (bảo toàn `test-admin-contracts.mjs` L729–732 và `test-quotes.ts` L288).
   - Cập nhật nhãn mặc định tuân thủ Copy Budget (`≤ 16` ký tự cho nút ngang hàng trên `393px`):
     - `copyLabel = "Copy link Zalo"` *(14 ký tự)*
     - `zaloLabel = "Copy lời nhắn"` *(13 ký tự)*
   - Truyền `className="min-w-0"` (hoặc prop `fit="truncate"` nếu thêm trên `ZaloShareButton` — lưu ý L1 **không** chạm `zalo-share-button.tsx`, có thể xử lý bằng `min-w-0 overflow-hidden [&>span]:min-w-0 [&>span]:truncate` trực tiếp qua `className` truyền vào `ZaloShareButton`, hoặc để `ActionBar` áp dụng `[&>*]:min-w-0` + class `overflow-hidden [&>span]:truncate` gọn sạch).
   - Bổ sung 2 prop tùy chọn mới (không ảnh hưởng caller cũ):
     - `heading?: string` *(ví dụ `"Chia sẻ kịch bản qua Zalo"`)*
     - `bordered?: boolean` *(mặc định `false`; khi `true` thêm `border-t border-tlc-border pt-4`)*
   - Khi `heading` được truyền, bọc trong `@container/share min-w-0` với ruột `flex min-w-0 flex-col gap-2.5 @[44rem]/share:flex-row @[44rem]/share:items-center @[44rem]/share:justify-between @[44rem]/share:gap-4`, tách nhãn trên tầng riêng khi hộp hẹp và gộp 1 hàng khi hộp rộng `>= 44rem`.

7. **Bổ sung utility CSS nhỏ trong `web/src/app/globals.css`:**
   - Trong `@layer utilities`, bổ sung quy tắc `.data-table-sticky-first` cho `th:first-child` và `td:first-child` (`position: sticky; left: 0; z-index: 1; background-color: var(--data-table-sticky-bg, var(--tlc-elevated)); box-shadow: inset -1px 0 0 var(--tlc-border);`) để cột đầu tiên luôn rõ nền ở cả Light & Dark Mode mà không cần hardcode màu.

8. **Cập nhật tài liệu nguồn sự thật `DESIGN_SYSTEM.md`:**
   - Nối thêm **Mục 6 — Hệ thống Bố cục Co giãn (Editorial Layout Compositions v5) & Ngân sách Độ dài Chữ (Copy Budget)** ở cuối file, ghi rõ:
     - Vai trò 5 khối chuẩn (`CtaPanel`, `ScenarioShareBar`, `ActionBar` v2, `DataTableShell`, `SplitPane` + `SpecGrid` + `RelatedLinksGrid`).
     - Quy tắc `@container` (cấm đặt trên wrapper `sticky`/portal; luôn đặt `@container/<name>` ở lớp ngoài và `@[...]:` ở con trực tiếp).
     - Phân tách 2 họ bảng (`DataTableShell` cho bảng cuộn ngang vs. `overflow-x-clip` cho ma trận có `sticky thead` như `ComparisonTableGroups`).
     - Bảng **Copy Budget tiếng Việt** (`≤ 16` ký tự cho nút `grid-2` ở `393px`, `≤ 32` ký tự cho nút `w-full`, `≤ 28` ký tự cho `<h1>`, `text-balance` cho tiêu đề card, ưu tiên số tiền rút gọn dưới `480px`).

9. **Nối thêm Test 20 trong `web/scripts/test-admin-contracts.mjs`:**
   - Giữ nguyên **100% 19 test cũ**, chỉ nối thêm **Test 20** ở cuối file xác minh toàn bộ hợp đồng SPEC L1 (`button.tsx` `fit` variants, `luxury-button.tsx` `fit` + `min-h-*`, `ActionBar` `auto-fit` + `min-w-0` + `items-stretch`, `layout-compositions.tsx` Server-Component-safe + 4 exports + `@container` + Editorial v4, `data-table-shell.tsx` `DataTableShell` + `ResizeObserver` + Editorial v4, `scenario-share-bar.tsx` nhãn mặc định `≤ 16` ký tự + `heading` + `@container`, và `DESIGN_SYSTEM.md` có §6 Copy Budget).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG di trú các trang/feature cũ trong L1** (`ConsultationSidebar.tsx`, `FooterCtaBanner.tsx`, `ProjectComparisonMatrix.tsx`, `ContactCta.tsx`, `about/page.tsx`, `ProjectDetailView.tsx`, `FinancialLabResultsPanel.tsx`, `FinancialLabBlock.tsx`, `FloorPlanViews.tsx`, `ForwardCalculatorPanel.tsx`, `ReverseBudgetPanel.tsx`, `QuoteExportActions.tsx`, `ComparisonTableGroups.tsx`, `PublicQuoteView.tsx`, `markdown-blocks.tsx`) — toàn bộ việc di trú thuộc **SPEC L2** và **SPEC L3**.
- **KHÔNG chạm `zalo-share-button.tsx`, `summary-image-button.tsx`, `section-heading.tsx`**, các file `/admin/*`, `schema.prisma`, `package.json`, `AGENTS.md`, hay đổi `hanoiestate.vn` (thuộc Mốc R0 sau khi chốt tên miền).
- **KHÔNG cài thêm package mới** (`playwright` hay thư viện CSS nào) — giữ `web/package.json` và `web/pnpm-lock.yaml` nguyên vẹn 100%.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng API Node-only trong `web/src/components/ui/**`; `DataTableShell` bảo vệ `typeof window` / `ResizeObserver` an toàn cho SSR.
- [x] **UI Editorial v4 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` + token `--tlc-*`; dùng `text-tlc-pine-on` trên `bg-tlc-pine`; bo góc chỉ `0px`/`4px`; **cấm `text-white`, `bg-white`, `rounded-full`** trong mọi file mới/sửa của SPEC L1; `shadcn/ui` giữ nguyên `radix-ui` (`Slot`), không migrate Base UI.
- [x] **Bảo toàn hợp đồng cũ:** Giữ nguyên toàn bộ `79` test hiện có (`19` `test-admin-contracts.mjs` + `43` `test-domain-services.ts` + `9` `test-sales-policy-engine.ts` + `8` `test-quotes.ts`), cộng thêm Test 20 thành **`80/80`**.

---

## 4. Quyền sở hữu file (Ownership Contract)

### Executor — `Orchestrator (Neon planner + Helium executor)`
- **OWNS (chỉ được chỉnh sửa / tạo mới đúng 9 file sau):**
  1. `web/src/components/ui/button.tsx` *(chỉnh sửa tối thiểu: thêm `fit` variant `"nowrap" | "truncate" | "wrap"` với default `"nowrap"`)*
  2. `web/src/components/ui/luxury-button.tsx` *(chỉnh sửa tối thiểu: thêm `fit?: LuxuryButtonFit`, dùng `min-h-*` khi `fit === "wrap"`, giữ nguyên `bg-transparent`, `variant={`, `text-tlc-pine-on`)*
  3. `web/src/components/ui/layout-primitives.tsx` *(nâng cấp `ActionBar`: thêm `"auto-fit"`, `min-w-0`, `items-stretch`, giữ nguyên 1 phần tử `<div>` đơn và mọi primitive cũ)*
  4. `web/src/components/ui/layout-compositions.tsx` *(tạo mới: Server-Component-safe — `CtaPanel`, `SplitPane`, `SpecGrid`, `RelatedLinksGrid` dùng `@container` Tailwind v4)*
  5. `web/src/components/ui/data-table-shell.tsx` *(tạo mới: `"use client"` — `DataTableShell` phát hiện tràn ngang + gradient mép phải + hỗ trợ `.data-table-sticky-first`)*
  6. `web/src/components/ui/scenario-share-bar.tsx` *(nâng cấp trực tiếp: giữ `ScenarioShareBar`, nhãn mặc định ≤ 16 ký tự `"Copy link Zalo"` / `"Copy lời nhắn"`, thêm `heading` + `bordered` + `@container/share`, chống tràn chữ trong nút)*
  7. `web/src/app/globals.css` *(chỉnh sửa tối thiểu: thêm `.data-table-sticky-first` trong `@layer utilities`)*
  8. `DESIGN_SYSTEM.md` *(nối thêm §6 Layout Compositions v5 & Copy Budget)*
  9. `web/scripts/test-admin-contracts.mjs` *(chỉ nối thêm Test 20 ở cuối file; TUYỆT ĐỐI giữ nguyên 19 test cũ)*
- **MUST NOT TOUCH:**
  - Mọi file ngoài 9 file `OWNS` ở trên (`web/package.json`, `web/pnpm-lock.yaml`, `zalo-share-button.tsx`, `section-heading.tsx`, mọi file trong `web/src/features/**`, `web/src/app/(public)/**`, `web/src/app/(admin)/**`, `AGENTS.md`).
- **DONE MEANS:**
  - Cả 9 file khớp 100% yêu cầu Mục 2.1, không lỗi ESLint/TypeScript.
  - Chuỗi kiểm tra Mục 5.1 đạt `Exit code 0` với **`80/80`** test pass.

### Verifier — Kiểm chứng độc lập (Model KHÁC executor, ví dụ `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
- **OWNS:** Chỉ ghi duy nhất `specs/2026-12-20-layout-system-foundation/report.md`. **Tuyệt đối không tự sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo `git status --short` xác nhận chỉ chạm đúng 9 file `OWNS` (+ `report.md`).
  - Đo thực tế bằng `wc -l` (file mới) và `git diff -U0` (file sửa).
  - Chạy duy nhất 1 lần chuỗi kiểm tra Mục 5.1 tại `cwd: web/` và kiểm tra `/browser` theo Mục 5.2.
  - Đối chiếu Checklist Mục 6; ghi đầy đủ bằng chứng vào `specs/2026-12-20-layout-system-foundation/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

### 5.1. Chuỗi lệnh kiểm tra bắt buộc (chạy tại `cwd: web/`)
```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn`, `wc -l`, `git diff -U0` — **không dùng `rg`**.
- **Số lượng test kỳ vọng:** **`80/80` pass** (`20/20` `test-admin-contracts.mjs` + `43/43` `test-domain-services.ts` + `9/9` `test-sales-policy-engine.ts` + `8/8` `test-quotes.ts`), `0 fail`, `0 skipped`.
- **`pnpm seo:release-check`:** `Exit code 0` (`SEO_RELEASE_CHECK_OK`).

### 5.2. Kiểm tra UI `/browser` (6 tổ hợp: `393px` / `480px` / `1440px` × Light & Dark)
Kiểm tra trực quan không hồi quy trên dev server (`localhost:3001`) cho **2 trang đang tiêu thụ trực tiếp `Button`, `LuxuryButton`, `ActionBar`, `ScenarioShareBar`**:
1. **`/analysis`** (cả tab tính xuôi & tính ngược — xác nhận `ScenarioShareBar` nhãn mới `"Copy link Zalo"` / `"Copy lời nhắn"` **0 tràn chữ ra ngoài viền nút** trên `393px`, các nút trong cùng hàng cao bằng nhau, `0` lỗi console/hydration, `0` tràn ngang trang).
2. **`/projects`** (xác nhận mọi nút `Button`/`LuxuryButton` và `SectionHeading` + `ActionBar` không bị vỡ bố cục, `<h1>` 1 dòng, `0` lỗi console/hydration, `0` tràn ngang ở cả 6 tổ hợp).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Bắt buộc **`REJECT`** nếu phát hiện bất kỳ hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ `19` test cũ `test-admin-contracts.mjs`, `43` test `test-domain-services.ts`, `9` test `test-sales-policy-engine.ts`, `8` test `test-quotes.ts` giữ nguyên pass + Test 20 mới (`80/80`).
- [ ] **Không skip/tắt test:** Không có `.skip(`, `.todo(`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không vi phạm Editorial v4 & ranh giới Server/Client:** `layout-compositions.tsx` không có `"use client"`; cả `layout-compositions.tsx` và `data-table-shell.tsx` có **0 hit** `text-white`, `bg-white`, `rounded-full`; không đặt `@container` trên phần tử `sticky`.
- [ ] **Không sửa ngoài 9 file `OWNS`** (và `report.md`).
- [ ] **Số liệu trong `report.md` đo thực tế bằng `wc -l` và `git diff -U0`.**

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** rồi dán nguyên khối sau:

```text
/run-spec specs/2026-12-20-layout-system-foundation/spec.md
Thực thi SPEC L1 theo đúng chế độ Orchestrator trong Mục 1 (không chia /swarm vì 9 file nền tảng phụ thuộc tuần tự chặt).
Tuân thủ tuyệt đối danh sách 9 file OWNS và MUST NOT TOUCH ở Mục 4 — giữ nguyên 100% các contract test cũ (LuxuryButton giữ bg-transparent, variant={, text-tlc-pine-on; ScenarioShareBar giữ nguyên tên export, bọc ActionBar và ZaloShareButton; không chạm package.json).
Chú ý quy tắc CSS Container Queries Tailwind v4: đặt @container/<name> ở wrapper ngoài (không sticky) và đặt @[...]/<name>: ở phần tử con trực tiếp; layout-compositions.tsx phải Server-Component-safe (không "use client").
Sau khi hoàn tất, chạy 1 lần chuỗi kiểm tra trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check — kỳ vọng 80/80 tests), kiểm tra /browser trên /analysis và /projects ở 393px / 480px / 1440px (Light & Dark), kiểm tra Anti-Test-Gaming Mục 6, rồi ghi đầy đủ kết quả đo thực tế (wc -l / git diff -U0) vào specs/2026-12-20-layout-system-foundation/report.md. Không commit, không deploy.
```
