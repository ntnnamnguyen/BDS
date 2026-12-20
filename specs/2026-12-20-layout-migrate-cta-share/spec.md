# SPEC L2: Di trú Toàn bộ CTA, Thanh Chia sẻ Zalo & Điều hướng Công khai (Editorial Layout System v5)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 workers độc lập `Gemini Helium Medium` + 1 `@verifier` khác model `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
> **Mức độ ảnh hưởng UI Public:** `Có (di trú trực tiếp 10 bề mặt CTA / Share / Nav công khai — bắt buộc /browser 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | **Nhiều module tách biệt hoàn toàn, không sửa chung file (`/swarm`)?** | **Có (`/swarm`)** |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (`Orchestrator`)? | Không |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Toàn bộ nền tảng SPEC L1 (`button.tsx` `fit`, `luxury-button.tsx` `LuxuryButtonFit`, `ActionBar` v2, `CtaPanel`, `RelatedLinksGrid`, `ScenarioShareBar` với `heading`/`bordered`/`@container/share`) đã `DONE`. SPEC L2 tách hoàn toàn thành **2 làn độc lập (`0` file dùng chung, `0` phụ thuộc chéo lúc chạy)**:
- **Lane 1 (`@cta-nav` — 7 file):** Bổ sung `headingAs?: "h2" | "h3"` cho `CtaPanel` rồi di trú toàn bộ 6 bề mặt CTA & Nav công khai (`ConsultationSidebar`, `FooterCtaBanner`, `ProjectComparisonMatrix`, `ContactCta`, `about/page.tsx`, `ProjectDetailView`).
- **Lane 2 (`@share-strips` — 7 file):** Bổ sung `triggerSize`/`triggerFit` cho `PrivateContactFormClient`, chuẩn hóa `LazyReportDownloadButton` dùng `LuxuryButton`, rồi xử lý dứt điểm 4 thanh chia sẻ & cụm nút (`ForwardCalculatorPanel`, `ReverseBudgetPanel`, `FinancialLabResultsPanel`, `QuoteExportActions`) + nối Test 21 trong `test-admin-contracts.mjs`.
- **Verifier (`@verifier`):** Chạy trên model **khác workers**, chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong `web/` + `/browser` 3 khung hình × Light/Dark.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Mục tiêu (In-Scope)

#### Phần A — Di trú toàn bộ CTA & Điều hướng công khai (Lane 1: `@cta-nav`)
1. **`web/src/components/ui/layout-compositions.tsx`:**
   - Thêm prop tùy chọn `headingAs?: "h2" | "h3"` (mặc định `"h3"`) vào `CtaPanelProps`, tạo `const Heading = headingAs;` và thay 3 thẻ `<h3>` cứng trong `CtaPanel` bằng `<Heading>` để bảo toàn thứ tự phân cấp heading SEO/a11y (`<h2>` cho banner/sidebar cấp mục, `<h3>` cho callout trong bài viết).
   - Giữ nguyên 100% tính Server-Component-safe (không `"use client"`), 4 exports (`CtaPanel`, `SplitPane`, `SpecGrid`, `RelatedLinksGrid`), quy tắc `@container` không `sticky`, và `0` hit `text-white` / `bg-white` / `rounded-full`.

2. **`web/src/features/projects/components/detail/ConsultationSidebar.tsx`:**
   - Thay card CTA thủ công (`L29–L45`, nơi `h2` đang `text-center` còn nút `Trao đổi 1-1` co ngắn lệch trái) bằng `<CtaPanel headingAs="h2" align="auto" tone="elevated" title="Nhận bảng giá & dòng tiền dự án này" ... />`.
   - **Quy tắc chống vỡ sticky:** Giữ nguyên wrapper `<div className="space-y-6 lg:sticky lg:top-24">` bên ngoài — đặt `<CtaPanel>` nằm **bên trong** wrapper này (tuyệt đối không đặt `@container` lên phần tử `sticky`).
   - Khi `preview === true`, hiển thị thông báo tắt biểu mẫu ở `description` (hoặc `actions` dạng `<p className="text-sm text-tlc-muted">`); khi `preview === false`, truyền `<PrivateContactForm projectId={projectId} sourcePath={sourcePath} triggerClassName="w-full" />` vào `actions`. Nhờ `@container/cta`, card sẽ tự xếp 2 hàng căn trái + nút `w-full` cả trên mobile `393px` lẫn cột sidebar hẹp desktop, và tự chuyển 1 hàng ngang trên tablet rộng (`>= 34rem`, `< lg`).

3. **`web/src/components/layout/FooterCtaBanner.tsx`:**
   - Thay `div` flex thủ công bằng `<CtaPanel headingAs="h2" align="auto" tone="elevated" className="mb-10 sm:mb-12 dark:bg-tlc-surface" ... />`, giữ nguyên guard `if (pathname === "/contact") return null;`, nguyên văn tiêu đề/mô tả và `<Link href="/contact">` nút `"Trao đổi 1-1 ngay"` (`h-11`, `bg-tlc-pine text-tlc-pine-on`, căn giữa nội dung nút, `w-full` khi 2 hàng và tự co `w-auto` khi 1 hàng).

4. **`web/src/features/projects/components/ProjectComparisonMatrix.tsx`:**
   - Thay card CTA `flex flex-wrap` cuối trang (`L380–L399`) bằng `<CtaPanel headingAs="h2" align="auto" tone="surface" ... />`.
   - Rút gọn `triggerLabel` về đúng Copy Budget (`≤ 32` ký tự): `` `Nhờ cố vấn chọn 1 trong ${items.length} dự án` `` và truyền `triggerClassName="w-full"`; giữ nguyên `defaultMessage`, `interestData`, `scenarioSummary`, `sourcePath="/projects/compare"`.

5. **`web/src/features/insights/mdx/components/ContactCta.tsx`:**
   - Thay `div` `p-8 text-center` bằng `<CtaPanel headingAs="h3" align="center" tone="pine-tint" className="my-12" title={title} description={description} actions={...} />`, giữ nguyên nút `<Button asChild ...><Link href="/contact">Trao đổi 1-1 &amp; Nhận tài liệu</Link></Button>`.

6. **`web/src/app/(public)/about/page.tsx`:**
   - Tách rõ khối nút điều hướng chính và `<SocialLinks variant="buttons" />` ở `L62–L77` (không trộn chung 1 `flex-wrap`): đặt 2 nút `"Xem phương pháp 5 tiêu chí"` (`≤ 32` ký tự) và `"Trao đổi 1-1"` trong `<ActionBar mobileLayout="stack">` rồi đặt `<SocialLinks variant="buttons" />` ở tầng riêng ngay bên dưới (`mt-4`).

7. **`web/src/features/projects/components/ProjectDetailView.tsx`:**
   - Thay thanh `<nav className="mx-auto flex max-w-7xl flex-wrap gap-6 ...">` ở cuối trang (`L202–L230`) bằng `<RelatedLinksGrid ariaLabel="Nội dung liên quan" className="mx-auto max-w-7xl" links={[...]} />` với đúng 4 đích `/expert-insights`, `/analysis`, `/projects/compare`, `/methodology` (bỏ ký tự `→` dư cuối `label` vì `RelatedLinksGrid` tự render mũi tên).
   - **Bắt buộc giữ nguyên** toàn bộ phần Hero, lifestyle tags, `ProjectDetailTabs`, `ConsultationSidebar`, `MobileProjectCtaBar` để không chạm bất kỳ test cũ nào (`test-admin-contracts.mjs` L522–528).

#### Phần B — Xử lý dứt điểm 4 thanh Share & cụm nút Calculator/Quote (Lane 2: `@share-strips`)
1. **`web/src/features/leads/components/PrivateContactFormClient.tsx`:**
   - Import `type LuxuryButtonFit, type LuxuryButtonSize` từ `@/components/ui/luxury-button`.
   - Thêm 2 prop tùy chọn tương thích ngược 100% vào `PrivateContactFormClientProps`:
     - `triggerSize?: LuxuryButtonSize` *(mặc định `"lg"`)*
     - `triggerFit?: LuxuryButtonFit` *(mặc định `"nowrap"`)*
   - Forward xuống `<LuxuryButton variant={triggerVariant} size={triggerSize} fit={triggerFit} className={triggerClassName}>`.

2. **`web/src/features/investment/components/LazyReportDownloadButton.tsx`:**
   - Thay thẻ `<button>` thô (`h-11`) bằng `<LuxuryButton type="button" variant="primary" size={size} fit={fit} ...>` với 3 prop tùy chọn mới (`size?: LuxuryButtonSize` default `"lg"`, `fit?: LuxuryButtonFit` default `"nowrap"`, `className?: string`) để đồng bộ chiều cao & `data-fit` trong `ActionBar`.
   - **Bắt buộc giữ nguyên** `downloadReactPdfDocument`, dynamic `import("@/features/investment/components/InvestmentReport")`, không dùng `PDFDownloadLink` (bảo toàn `test-admin-contracts.mjs` L444–455).

3. **`web/src/features/investment/components/ForwardCalculatorPanel.tsx`:**
   - Sửa triệt để lỗi đo được trong L1 `/browser` (`L638–L671`):
     - Trong `<ActionBar mobileLayout="grid-2" fullWidthFirst>`: đồng bộ **cả 3 nút về cùng kích thước `size="md"` (`h-10` = `40px`)** (vì `SummaryImageButton` hỗ trợ `"sm" | "md"`):
       - `<LazyReportDownloadButton data={reportData} fileName={...} size="md" fit="truncate" className="w-full" />`
       - `<SummaryImageButton ... label="Lưu ảnh PNG" variant="subtle" size="md" className="w-full" />` *(11 ký tự ≤ 16)*
       - `<PrivateContactFormClient ... triggerLabel="Gửi cố vấn" triggerVariant="outline" triggerSize="md" triggerFit="truncate" triggerClassName="w-full" />` *(10 ký tự ≤ 16 — giữ nguyên `defaultMessage`, `interestData`, `scenarioSummary`)*
     - Thay cụm `div` + `<span>Chia sẻ kịch bản qua Zalo</span>` + `<ScenarioShareBar ... />` (`L662–L671`) bằng một thẻ `<ScenarioShareBar heading="Chia sẻ kịch bản qua Zalo" bordered sharePath={sharePath} zaloText={buildZaloText} copyVariant="subtle" />` duy nhất. Giữ nguyên việc không dùng `<ZaloShareButton` trực tiếp (bảo toàn `test-admin-contracts.mjs` L757–759).

4. **`web/src/features/investment/components/ReverseBudgetPanel.tsx`:**
   - Sửa triệt để lỗi rớt dòng `"Copy lời nhắn"` ở `1440px` (`L471–L499`) bằng cách tách rạch ròi **2 tầng độc lập** thay vì ép `ScenarioShareBar` đứng chung `sm:flex-row` với `PrivateContactFormClient`:
     - Tầng 1: `<ScenarioShareBar heading="Chia sẻ bài toán qua Zalo" bordered sharePath={sharePath} zaloText={buildZaloText} copyVariant="outline" copyToastMessage="..." zaloToastMessage="..." fullWidthFirst leadingAction={<SummaryImageButton buildPayload={buildSummaryPayload} fileName={...} label="Lưu ảnh PNG" variant="subtle" size="sm" />} />`
     - Tầng 2: `<div className="flex flex-col items-stretch border-t border-tlc-border pt-3 sm:flex-row sm:items-center sm:justify-end">` bọc `<PrivateContactFormClient ... triggerLabel="Nhờ cố vấn lọc dự án" triggerVariant="outline" triggerSize="md" triggerFit="truncate" triggerClassName="w-full sm:w-auto" />` (`20` ký tự ≤ `32`). Giữ nguyên việc không dùng `<ZaloShareButton` trực tiếp (`test-admin-contracts.mjs` L762–764).

5. **`web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`:**
   - Sửa triệt để lỗi chữ L & tràn chữ nút ở `L308–L330` (khớp Ảnh 3 & 4):
     - Gỡ wrapper `flex-wrap` rời bên ngoài; gom `SummaryImageButton` (`label="Tải ảnh PNG"`, `variant="outline"`, `size="sm"`) vào đúng prop `leadingAction` của `<ScenarioShareBar>` kèm `heading="Chia sẻ kịch bản qua Zalo"`, `bordered`, `fullWidthFirst`, `className="mt-6"`.
     - Giữ nguyên `<ScenarioShareBar` (`test-admin-contracts.mjs` L766–769) và toàn bộ bảng so sánh (bảng sẽ di trú ở SPEC L3).

6. **`web/src/features/quotes/components/QuoteExportActions.tsx`:**
   - Thay thẻ `<button>` `"Tải PDF A4"` (`L62–L82`) bằng `<LuxuryButton type="button" variant="primary" size="sm" fit="truncate" disabled={isGenerating} onClick={handleDownloadPdf} className="w-full justify-center">` để đồng bộ `h-9` + `data-fit` với `SummaryImageButton size="sm"`.
   - Rút gọn `zaloLabel` từ `"Copy lời nhắn Zalo"` (`18` ký tự) → `"Copy lời nhắn"` (`13` ký tự ≤ `16`), giữ `copyLabel="Copy link phiếu"` (`15` ký tự ≤ `16`).
   - **Bắt buộc giữ nguyên** `"use client"`, `downloadReactPdfDocument`, `import("./QuoteSheetPdf")`, `SummaryImageButton`, `ScenarioShareBar`, `0` hit `text-white` / `bg-white` / `rounded-full` / `@/server/` (bảo toàn `test-quotes.ts` Fixture 6).

7. **`web/scripts/test-admin-contracts.mjs`:**
   - Giữ nguyên **100% 20 test cũ (`L1–L976`)**, chỉ nối thêm **Test 21** ở cuối file xác minh hợp đồng Lane 2:
     - `PrivateContactFormClient.tsx` hỗ trợ `triggerSize` & `triggerFit`.
     - `LazyReportDownloadButton.tsx` dùng `LuxuryButton` và giữ `downloadReactPdfDocument`.
     - `ForwardCalculatorPanel.tsx` đồng bộ `size="md"`, `triggerSize="md"`, nhãn `<= 16` ký tự (`"Lưu ảnh PNG"`, `"Gửi cố vấn"`), và dùng `ScenarioShareBar` có `heading=`.
     - `ReverseBudgetPanel.tsx` dùng `ScenarioShareBar` có `heading=` + `leadingAction=` và tách khỏi `PrivateContactFormClient` (không còn `sm:flex-row sm:items-center sm:justify-between` ép chung 2 khối).
     - `FinancialLabResultsPanel.tsx` gom `SummaryImageButton` vào `leadingAction=` của `ScenarioShareBar` kèm `heading=`.
     - `QuoteExportActions.tsx` dùng `LuxuryButton` cho nút PDF và `zaloLabel`/`copyLabel` đều `<= 16` ký tự.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG sửa các bảng dữ liệu & SplitPane/SpecGrid** (`FinancialLabBlock.tsx`, `FinancialLabPolicyScheduleCard.tsx`, `FloorPlanViews.tsx`, `ComparisonTableGroups.tsx`, `PublicQuoteView.tsx`, `markdown-blocks.tsx`) — thuộc **SPEC L3**.
- **KHÔNG chạm `button.tsx`, `luxury-button.tsx`, `layout-primitives.tsx`, `scenario-share-bar.tsx`, `data-table-shell.tsx`, `zalo-share-button.tsx`, `summary-image-button.tsx`, `globals.css`, `DESIGN_SYSTEM.md`, `AGENTS.md`, `package.json`, `pnpm-lock.yaml`, `test-quotes.ts`** hay các file `/admin/*`.
- **KHÔNG đổi `hanoiestate.vn`** (thuộc Mốc R0 sau khi chốt tên miền chính thức).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** `layout-compositions.tsx` giữ Server-Component-safe; không thêm import `@/server/` vào bất kỳ Client Component nào.
- [x] **UI Editorial v4 & Layout v5 (`DESIGN_SYSTEM.md` §1–§6):** Chỉ dùng token `--tlc-*`, bo góc `0px`/`4px`, cấm `text-white` / `bg-white` / `rounded-full` trên nút/nhãn chữ; cấm đặt `@container` lên phần tử `sticky`; tuân thủ Copy Budget (`≤ 16` ký tự cho nút ngang `grid-2` ở `393px`, `≤ 32` ký tự cho nút `w-full`).
- [x] **Bảo toàn hợp đồng cũ:** Toàn bộ `80` test hiện có giữ nguyên pass, cộng thêm Test 21 thành **`81/81`**.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc `/swarm` bắt buộc:** 2 làn hoàn toàn độc lập (`0` file dùng chung, `0` phụ thuộc chéo lúc chạy). Workers chỉ chạy check nhẹ cục bộ (`pnpm eslint <file-của-mình>` và file test của làn mình nếu có); **TUYỆT ĐỐI KHÔNG chạy `pnpm build` hay `pnpm typecheck` song song giữa các worker**. Dồn toàn bộ chuỗi kiểm tra + `/browser` về `@verifier` ở bước cuối.
> **Tối ưu Quota:** Giữ báo cáo `[done]` của mỗi worker ngắn gọn (`<= 250` từ), kèm đường dẫn `repo-relative` và số dòng `1-based` đo bằng `wc -l` / `git diff -U0`.

### Lane 1 — `@cta-nav` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được chỉnh sửa đúng 7 file này):**
  1. `web/src/components/ui/layout-compositions.tsx` *(thêm `headingAs?: "h2" | "h3"` cho `CtaPanel`, mặc định `"h3"`)*
  2. `web/src/features/projects/components/detail/ConsultationSidebar.tsx` *(di trú sang `CtaPanel headingAs="h2"`, giữ `sticky` trên wrapper ngoài)*
  3. `web/src/components/layout/FooterCtaBanner.tsx` *(di trú sang `CtaPanel headingAs="h2"`)*
  4. `web/src/features/projects/components/ProjectComparisonMatrix.tsx` *(di trú CTA cuối trang sang `CtaPanel headingAs="h2"`, rút `triggerLabel` ≤ 32 ký tự)*
  5. `web/src/features/insights/mdx/components/ContactCta.tsx` *(di trú sang `CtaPanel headingAs="h3" align="center" tone="pine-tint"`)*
  6. `web/src/app/(public)/about/page.tsx` *(tách nút CTA vào `ActionBar mobileLayout="stack"` và đặt `SocialLinks` ở tầng riêng)*
  7. `web/src/features/projects/components/ProjectDetailView.tsx` *(di trú thanh link cuối trang sang `RelatedLinksGrid`)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 2 (`PrivateContactFormClient.tsx`, `LazyReportDownloadButton.tsx`, `ForwardCalculatorPanel.tsx`, `ReverseBudgetPanel.tsx`, `FinancialLabResultsPanel.tsx`, `QuoteExportActions.tsx`, `test-admin-contracts.mjs`).
  - Mọi file khác ngoài 7 file `OWNS`.
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint src/components/ui/layout-compositions.tsx src/features/projects/components/detail/ConsultationSidebar.tsx src/components/layout/FooterCtaBanner.tsx src/features/projects/components/ProjectComparisonMatrix.tsx src/features/insights/mdx/components/ContactCta.tsx src/app/\(public\)/about/page.tsx src/features/projects/components/ProjectDetailView.tsx` đạt `0` lỗi.
  - Grep xác nhận `ConsultationSidebar.tsx` không còn `text-center` ở tiêu đề CTA, `layout-compositions.tsx` không có `"use client"` / `text-white` / `bg-white` / `rounded-full`.
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `git diff -U0`.

### Lane 2 — `@share-strips` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được chỉnh sửa đúng 7 file này):**
  1. `web/src/features/leads/components/PrivateContactFormClient.tsx` *(thêm `triggerSize` & `triggerFit`)*
  2. `web/src/features/investment/components/LazyReportDownloadButton.tsx` *(dùng `LuxuryButton`, giữ `downloadReactPdfDocument`)*
  3. `web/src/features/investment/components/ForwardCalculatorPanel.tsx` *(đồng bộ 3 nút `size="md"`, rút nhãn ≤ 16 ký tự, dùng `ScenarioShareBar` có `heading` + `bordered`)*
  4. `web/src/features/investment/components/ReverseBudgetPanel.tsx` *(tách `ScenarioShareBar` và `PrivateContactFormClient` thành 2 tầng riêng, rút nhãn PNG & CTA)*
  5. `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` *(gom `SummaryImageButton` vào `leadingAction` của `ScenarioShareBar` kèm `heading` + `bordered` + `fullWidthFirst`)*
  6. `web/src/features/quotes/components/QuoteExportActions.tsx` *(dùng `LuxuryButton size="sm"` cho nút PDF, rút `zaloLabel="Copy lời nhắn"` ≤ 16 ký tự)*
  7. `web/scripts/test-admin-contracts.mjs` *(chỉ nối thêm Test 21 ở cuối file; giữ nguyên 20 test cũ)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 1 (`layout-compositions.tsx`, `ConsultationSidebar.tsx`, `FooterCtaBanner.tsx`, `ProjectComparisonMatrix.tsx`, `ContactCta.tsx`, `about/page.tsx`, `ProjectDetailView.tsx`).
  - Mọi file khác ngoài 7 file `OWNS` (`test-quotes.ts`, `scenario-share-bar.tsx`, `button.tsx`, `luxury-button.tsx`, `package.json`, ...).
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint src/features/leads/components/PrivateContactFormClient.tsx src/features/investment/components/LazyReportDownloadButton.tsx src/features/investment/components/ForwardCalculatorPanel.tsx src/features/investment/components/ReverseBudgetPanel.tsx src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx src/features/quotes/components/QuoteExportActions.tsx` đạt `0` lỗi.
  - Chạy `cd web && node --test scripts/test-admin-contracts.mjs` pass **`21/21`** và `cd web && npx tsx --test scripts/test-quotes.ts` pass **`8/8`**.
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `git diff -U0`.

### Verifier Lane — `@verifier` (Bắt buộc pin model KHÁC workers: `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
- **OWNS:** Chỉ ghi duy nhất `specs/2026-12-20-layout-migrate-cta-share/report.md`. **Tuyệt đối không tự sửa bất kỳ file code nào trong `web/`.**
- **DONE MEANS:**
  - Kiểm chéo 100% `git status --short` và `git diff --stat`: xác nhận 2 làn chỉ chạm đúng `7 + 7 = 14` file trong `OWNS`, không đụng file nào khác (giữ nguyên các file SPEC L1 đã hoàn tất nếu chưa commit, hoặc chỉ thấy 14 file của L2 nếu đã commit L1).
  - Đo thực tế bằng `git diff -U0` và `wc -l`.
  - Chạy duy nhất 1 lần chuỗi kiểm tra Mục 5.1 tại `cwd: web/` và chạy kiểm tra `/browser` theo Mục 5.2.
  - Đối chiếu Checklist Mục 6; nếu phát hiện lỗi tràn chữ nút, lệch chiều cao `> 2px` cùng hàng, hoặc sai `OWNS` → gửi `reject` trực tiếp cho đúng worker phụ trách sửa, chỉ ký `PASS` khi mọi gate xanh hoàn toàn và đã ghi đầy đủ báo cáo vào `specs/2026-12-20-layout-migrate-cta-share/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

### 5.1. Chuỗi lệnh kiểm tra bắt buộc (chạy 1 lần bởi `@verifier` tại `cwd: web/`)
```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn`, `wc -l`, `git diff -U0` — **không dùng `rg`**.
- **Số lượng test kỳ vọng:** **`81/81` pass** (`21/21` `test-admin-contracts.mjs` + `43/43` `test-domain-services.ts` + `9/9` `test-sales-policy-engine.ts` + `8/8` `test-quotes.ts`), `0 fail`, `0 skipped`.
- **`pnpm seo:release-check`:** `Exit code 0` (`SEO_RELEASE_CHECK_OK`).

### 5.2. Kiểm tra UI `/browser` (6 tổ hợp: `393px` / `480px` / `1440px` × Light & Dark)
Kiểm tra trực quan và đo thực tế trên `localhost:3001` cho **4 bề mặt trọng điểm đã sửa**:
1. **`/analysis` (cả tab Tính xuôi & Tính ngược):**
   - Tab Tính xuôi (`393px`, `480px`, `1440px`): 3 nút trong `ActionBar` (`Tải báo cáo PDF dòng tiền`, `Lưu ảnh PNG`, `Gửi cố vấn`) có **chiều cao bằng nhau (`40px`)** và **0 tràn chữ ra ngoài viền nút**; cụm `ScenarioShareBar` có heading tách tầng gọn, `0` tràn chữ.
   - Tab Tính ngược (`1440px` & `393px`): `ScenarioShareBar` đứng trên tầng riêng, `"Copy lời nhắn"` **không rớt xuống hàng 2** ở `1440px`; nút `"Nhờ cố vấn lọc dự án"` nằm gọn trên tầng dưới.
2. **Chi tiết 1 dự án (`/projects/<slug-dau-tien>`):**
   - `ConsultationSidebar` (`"Nhận bảng giá & dòng tiền dự án này"`): tiêu đề căn trái, nút `"Trao đổi 1-1"` `w-full` ở `393px` và ở sidebar `1440px`, không lệch tâm/lệch trái.
   - Tab **Financial Lab**: cụm `"Chia sẻ kịch bản qua Zalo"` gom `Tải ảnh PNG` + `Copy link Zalo` + `Copy lời nhắn` trong cùng lưới đều chiều cao (`36px`), **không tạo bậc thang hình chữ L**, **0 tràn chữ**.
   - Thanh điều hướng cuối trang (`RelatedLinksGrid`) + `FooterCtaBanner`: xếp lưới/hàng chỉnh chu ở cả `393px`, `480px`, `1440px`.
3. **`/projects/compare`:** Card CTA cuối trang (`CtaPanel`) xếp 2 hàng `w-full` ở `393px` và 1 hàng ngang cân đối ở `1440px`.
4. **`/about`:** 2 nút CTA chính và hàng `SocialLinks` tách rõ 2 tầng, `0` tràn ngang, `<h1>` 1 dòng.

*(Ghi nhận tương tự L1 nếu D1 local chưa chạy `pnpm d1:init:local`: ghi rõ `D1_ERROR` mock fallback nếu có, đảm bảo `0` lỗi React/hydration và `0` 404 asset.)*

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc **`REJECT`** nếu phát hiện bất kỳ hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ `20` test cũ `test-admin-contracts.mjs`, `43` test `test-domain-services.ts`, `9` test `test-sales-policy-engine.ts`, `8` test `test-quotes.ts` giữ nguyên pass + Test 21 mới (`81/81`).
- [ ] **Không skip/tắt test:** Không có `.skip(`, `.todo(`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không vi phạm Editorial v4 & Copy Budget:** `0` hit `text-white`, `bg-white`, `rounded-full` trong code mới thêm; mọi nút `grid-2` trong `ForwardCalculatorPanel`, `ReverseBudgetPanel`, `FinancialLabResultsPanel`, `QuoteExportActions` có nhãn `<= 16` ký tự; `layout-compositions.tsx` không có `"use client"`; `ConsultationSidebar.tsx` không đặt `@container` lên phần tử `sticky`.
- [ ] **Không sửa ngoài 14 file `OWNS`** (và `report.md`).
- [ ] **Số liệu trong `report.md` đo thực tế bằng `wc -l` và `git diff -U0`.**

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** rồi dán nguyên khối sau:

```text
/swarm Đọc và thực thi SPEC L2 tại specs/2026-12-20-layout-migrate-cta-share/spec.md (áp dụng skill run-spec).
Tạo đúng 2 worker độc lập trên Gemini Helium Medium (@cta-nav cho Lane 1 với 7 file OWNS và @share-strips cho Lane 2 với 7 file OWNS — 0 file dùng chung, 0 phụ thuộc chéo).
Giữ nguyên 100% mọi diff sẵn có (SPEC L1) trong workspace và KHÔNG sửa bất kỳ file nào ngoài 14 file OWNS ở Mục 4 (không chạm package.json, button.tsx, luxury-button.tsx, scenario-share-bar.tsx, test-quotes.ts).
Workers chỉ chạy eslint cục bộ trên file của mình (Lane 2 chạy thêm test-admin-contracts.mjs 21/21 và test-quotes.ts 8/8), KHÔNG chạy pnpm build hay pnpm typecheck song song; giữ báo cáo [done] ngắn gọn (<= 250 từ) kèm số dòng đo bằng wc -l / git diff -U0.
Pin @verifier chạy trên model KHÁC với workers (Claude Sonnet 5.5 hoặc Gemini Neon Medium), chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check — kỳ vọng 81/81 tests), kiểm tra /browser 393px/480px/1440px Light + Dark trên /analysis, /projects/<slug>, /projects/compare và /about theo Mục 5.2, kiểm tra Anti-Test-Gaming Mục 6, rồi ghi báo cáo đầy đủ vào specs/2026-12-20-layout-migrate-cta-share/report.md. Không commit, không deploy.
```
