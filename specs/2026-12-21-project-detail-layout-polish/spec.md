# SPEC: P4 — Tái cấu trúc Trang Chi tiết Dự án (Hero tinh gọn, Xóa khoảng trống 2/3–1/3 & Thẻ Căn hộ nổi bật kèm ảnh)

> **Trạng thái:** `DONE` *(Report PASS 2026-12-21 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-21`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 worker độc lập + 1 `@verifier` khác model)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark + kiểm tra trang chi tiết K8CT1 & dự án khác kèm --include-360)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | — |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | — |
| 3 | **Nhiều file/module tách biệt hoàn toàn, không sửa chung file?** → **CÓ** | **`/swarm`** | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | — |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (DB → Server → UI)? | **Orchestrator** | — |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | — |

**Lý do chọn chế độ cho SPEC này:** Nhóm Hero + Thẻ Căn hộ nổi bật + đồng bộ giá mock K8CT1 (`Lane 1`) và nhóm Tái cấu trúc thân trang 2/3–1/3 + hạ tông Điểm nổi bật + thu gọn Watchlist Sidebar (`Lane 2`) không có bất kỳ file dùng chung nào, hoàn toàn phù hợp chạy `/swarm` 2 worker song song + 1 `@verifier` khác model.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

#### Hạng mục A — Tinh gọn Hero & Đồng bộ số liệu giá K8CT1 (`ProjectHeaderSection.tsx` + `mocks/projects.ts`)
- **Xóa lặp thông điệp ở Hero:** Bỏ 2 hộp lớn `Phù hợp nếu…` và `Cân nhắc / Tránh nếu…` trong `ProjectHeaderSection.tsx` (vì nội dung này đã được trình bày đầy đủ trong `AdvisorAssessmentSection` ngay bên dưới).
- **Thay bằng 1 dòng lưu ý nhanh mỏng (Thin Editorial Note Strip):**
  - Đặt ngay dưới khung 3 KPI (`Giá thực tế` / `Pháp lý` / `Khai thác`).
  - Hiển thị 1 dòng gọn gàng (tối đa 1–2 dòng trên mobile), gồm icon cảnh báo mảnh (`AlertCircle` hoặc `Info` 14px, màu `text-tlc-bronze` hoặc `text-tlc-risk`), nhãn ngắn `Lưu ý nhanh:` kèm câu cảnh báo trọng tâm nhất (`notSuitableFor[0] ?? cons[0]`), và liên kết neo gọn ở cuối dòng `Thẩm định 2 chiều ↓` trỏ tới `#advisor-assessment`.
  - Dùng nền dịu (`bg-tlc-surface` hoặc `bg-tlc-warn-bg/60`), viền mảnh `border border-tlc-border border-l-2 border-l-tlc-bronze`, bo `rounded-[4px]`, đảm bảo tương phản sạch trên cả Light & Dark Mode.
  - Chỉ render dòng này khi có nội dung `cautionSummary` thực (từ `notSuitableFor[0]` hoặc `cons[0]`).
- **Đồng bộ giá K8CT1 trong mock (`web/src/lib/mocks/projects.ts`):**
  - Cập nhật bản ghi `starlake-the-prime-k8ct1` từ `priceRange: "21,2 – 27,4 tỷ (187 – 245 tr/m²)"`, `minPriceBillion: 21.2`, `maxPriceBillion: 27.4` thành `priceRange: "16,8 – 37,5 tỷ (187 – 245 tr/m²)"`, `minPriceBillion: 16.8`, `maxPriceBillion: 37.5` để khớp 100% với Bảng giá (`16,8 – 37,5 tỷ`) và Căn hộ nổi bật `K8A-02` (`17,8 tỷ`).

#### Hạng mục B — Nâng cấp Thẻ `Phương án căn hộ nổi bật` (Lưới tự co giãn + Ảnh sạch `0px`) (`FeaturedUnitsSection.tsx`)
- **Lưới tự co giãn theo số lượng thẻ (xóa khoảng hổng 1/3 bên phải khi chỉ có 2 căn):**
  - `featured.length === 1`: `grid-cols-1 md:max-w-xl`
  - `featured.length === 2`: `grid-cols-1 md:grid-cols-2`
  - `featured.length >= 3`: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`
- **Bổ sung ảnh mặt bằng / không gian ở đầu mỗi thẻ:**
  - Khi `unit.thumbnailSrc` tồn tại, hiển thị ảnh thực tế/mặt bằng ở đầu thẻ dùng `next/image` + `getProjectImageSource(unit.thumbnailSrc)`, tỷ lệ `aspect-[16/10]`, bo góc **`rounded-none` (`0px`)** đúng chuẩn Editorial v4 (**tuyệt đối không dán tem/badge chồng lên góc ảnh**).
  - Bọc ảnh trong `<button type="button">` bấm vào nhảy thẳng tới tab `floor-plan` của đúng `unit.id` (`selectProjectTab("floor-plan", unit.id)`), có `aria-label` rõ ràng và hiệu ứng zoom nhẹ `group-hover:scale-[1.02]`.
  - Giữ gọn phần thông tin bên dưới: nhãn mục tiêu (`featuredLabel`) + mã căn (`unitCode`), tên căn, `MetaList`, giá tham khảo (`.metric-value font-sans`), 1 câu lý do, và 2 nút `Xem mặt bằng` / `Tính dòng tiền`.

#### Hạng mục C — Tái cấu trúc thân trang 2/3 – 1/3, Hạ tông Điểm nổi bật & Thu gọn Watchlist Sidebar
- **Xóa triệt để "hố trắng chết ~500px" (`ProjectDetailView.tsx`):**
  - Thay lưới 5 track cũ (chỉ đặt `AdvisorAssessmentSection` đối diện `ConsultationSidebar`) bằng một khối container chuẩn `mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-8 sm:pb-10 lg:px-8`:
    - Trên cùng: Thanh điều hướng nhanh `Đi tới` (bổ sung mục `Căn hộ nổi bật` trỏ tới `#featured-units` khi `featuredUnits.length > 0`).
    - Bên dưới: Lưới 2 cột cân bằng `grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8`:
      - **Cột trái (`lg:col-span-8 min-w-0 space-y-6 sm:space-y-8`):** Xếp liền mạch 3 khối:
        1. `<ProjectHighlightsSection features={features} />`
        2. `<LegalDossierSection ... />`
        3. `<AdvisorAssessmentSection project={project} />`
      - **Cột phải (`lg:col-span-4 min-w-0 lg:sticky lg:top-24`):** `<ConsultationSidebar ... />`
  - Sau khối 2 cột trên, render full-width `<FeaturedUnitsSection />` rồi tới `<ProjectDetailTabs />`.
  - Thứ tự DOM trên Mobile (`< lg`) tự nhiên 100%: Hero → Quick Nav → Điểm nổi bật → Hồ sơ pháp lý → Thẩm định 2 chiều → Tư vấn/Theo dõi → Căn hộ nổi bật → Tabs chi tiết.
- **Hạ tông `ProjectHighlightsSection.tsx` (sửa lỗi đảo ngược thứ bậc thị giác):**
  - Bỏ mảng nền xanh đậm `bg-tlc-brand-panel` nặng nề đang lấn át cả H1 và Hồ sơ pháp lý.
  - Chuyển sang phong cách Editorial nhẹ, đồng bộ với `LegalDossierSection` và `AdvisorAssessmentSection`: khung `rounded-[4px] border border-tlc-border border-t-2 border-t-tlc-pine bg-tlc-surface p-4 sm:p-6`, tiêu đề `font-heading text-lg font-medium text-tlc-ink sm:text-xl` (không dùng icon lấp lánh `Sparkles` mang cảm giác AI; dùng bố cục chữ sạch hoặc chấm/đường kẻ đồng mảnh), danh sách các điểm nổi bật gọn 1–2 cột trên nền `bg-tlc-elevated` / `dark:bg-tlc-canvas` với icon `CheckCircle2` màu `text-tlc-pine`.
  - Gỡ `mb-6 sm:mb-8` ngoài cùng (để `space-y-6 sm:space-y-8` của cột trái điều phối nhịp đều).
- **Làm sạch lớp bọc ngoài của `LegalDossierSection.tsx` và `AdvisorAssessmentSection.tsx`:**
  - `LegalDossierSection.tsx`: gỡ `mb-8` ngoài cùng để khớp nhịp `space-y-6 sm:space-y-8` của cột trái.
  - `AdvisorAssessmentSection.tsx`: gỡ wrapper `mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6 lg:col-start-2 lg:row-start-1 ...` để `<section id="advisor-assessment">` nằm gọn trực tiếp trong cột `lg:col-span-8`.
- **Thu gọn `ConsultationSidebar.tsx` (giảm áp lực form & cân chiều cao 2 cột):**
  - Gỡ wrapper định vị lưới cũ (`mx-auto max-w-7xl px-4 py-10 lg:col-start-4 lg:row-start-1 ...`) và `lg:sticky lg:top-24` thừa nếu cha `lg:col-span-4` đã sticky (hoặc giữ sticky ở đúng 1 tầng để tránh lồng sticky).
  - **Bắt buộc giữ `<CtaPanel>`** (để vượt qua contract test tại `web/scripts/test-layout-contracts.mjs` L177).
  - Chuyển `<ProjectWatchlistWidget>` từ `variant="card"` (form dài 6 trường bung sẵn) sang một thẻ phụ gọn (`rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:p-5`) gồm tiêu đề `Theo dõi biến động dự án`, 1 dòng mô tả ngắn (≤ 12 từ), và `<ProjectWatchlistWidget variant="dialog" triggerLabel="Đăng ký nhận biến động giá & pháp lý" />` (giữ trọn vẹn luồng đăng ký + Cloudflare Turnstile trong Dialog khi khách chủ động bấm).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không sửa `ProjectWatchlistWidget.tsx` (đã hỗ trợ sẵn `variant="dialog"` và `triggerLabel`).
- Không sửa `ProjectDetailTabs.tsx`, `FloorPlanBlock.tsx`, `PricingBlock.tsx`, `TimelineBlock.tsx`, `FinancialLabBlock.tsx`.
- Không sửa `web/prisma/schema.prisma`, `web/package.json`, `web/pnpm-lock.yaml`, hoặc bất kỳ file test nào trong `web/scripts/`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/`; giữ đúng Server/Client boundary.
- [ ] **D1 & Prisma 7:** Không thay đổi Prisma schema.
- [x] **Bảo mật & RBAC:** Giữ nguyên `ProjectWatchlistWidget` (Turnstile `expectedAction="watchlist"` + `/privacy` link) và `PrivateContactForm` trong `ConsultationSidebar`.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):**
  - Tuân thủ `DESIGN_SYSTEM.md` §1–§6 và token `--tlc-*` (Light `:root` & Dark `.dark`).
  - Cấm `text-white`, `bg-white`, `rounded-full` trên nút/nhãn chữ; dùng `text-tlc-pine-on` trên `bg-tlc-pine`.
  - Ảnh trong `FeaturedUnitsSection` bắt buộc `rounded-none` (`0px`) và **không dán tem chồng lên góc ảnh**.
  - `ConsultationSidebar.tsx` bắt buộc dùng `<CtaPanel>` (`test-layout-contracts.mjs`).
  - Không đặt `@container` trên phần tử `sticky`.
- [x] **SEO & Editorial Gate:** Giữ đúng 1 thẻ `<h1>` duy nhất trong `ProjectHeaderSection`, không làm gãy `isProjectComplete`, `serializeJsonLd`, hay `seo:release-check`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (`pnpm exec eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ build/test/Playwright về `@verifier` ở bước cuối.

### Lane 1 — `@hero-and-featured-units`
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`
  - `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx`
  - `web/src/lib/mocks/projects.ts` *(chỉ bản ghi `starlake-the-prime-k8ct1`)*
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 2, `ProjectWatchlistWidget.tsx`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test trong `web/scripts/`.
- **DONE MEANS:**
  - `ProjectHeaderSection.tsx`: bỏ 2 hộp `Phù hợp nếu…` / `Cân nhắc / Tránh nếu…`; thay bằng 1 dòng lưu ý nhanh mỏng (khi có `notSuitableFor[0]` hoặc `cons[0]`) kèm neo `Thẩm định 2 chiều ↓` tới `#advisor-assessment`; không còn import thừa (`CheckCircle2`, `XCircle` nếu không dùng).
  - `FeaturedUnitsSection.tsx`: lưới tự co giãn `1 / 2 / 3` cột theo `featured.length`; hiển thị ảnh thumbnail sạch `aspect-[16/10] rounded-none` (không dán tem lên góc ảnh) bằng `next/image` + `getProjectImageSource(unit.thumbnailSrc)` bấm được để nhảy tới `floor-plan` của đúng `unit.id`; giữ 0 `text-white`/`bg-white`/`rounded-full`/`font-mono`.
  - `web/src/lib/mocks/projects.ts`: đồng bộ giá K8CT1 thành `priceRange: "16,8 – 37,5 tỷ (187 – 245 tr/m²)"`, `minPriceBillion: 16.8`, `maxPriceBillion: 37.5`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Lane 2 — `@editorial-body-and-sidebar`
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/features/projects/components/ProjectDetailView.tsx`
  - `web/src/features/projects/components/detail/ProjectHighlightsSection.tsx`
  - `web/src/features/projects/components/detail/LegalDossierSection.tsx`
  - `web/src/features/projects/components/detail/AdvisorAssessmentSection.tsx`
  - `web/src/features/projects/components/detail/ConsultationSidebar.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, `ProjectWatchlistWidget.tsx`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test trong `web/scripts/`.
- **DONE MEANS:**
  - `ProjectDetailView.tsx`: chuyển thân trang sang lưới 12 cột chuẩn (`lg:col-span-8` xếp liền `ProjectHighlightsSection` + `LegalDossierSection` + `AdvisorAssessmentSection`; `lg:col-span-4` đặt `ConsultationSidebar` sticky), xóa hoàn toàn khoảng trống chết; bổ sung mục `Căn hộ nổi bật` (`#featured-units`) vào thanh Quick Nav khi `featuredUnits.length > 0`.
  - `ProjectHighlightsSection.tsx`: hạ tông khỏi băng xanh đậm `bg-tlc-brand-panel` sang khung Editorial gọn (`bg-tlc-surface`, viền `border-tlc-border border-t-2 border-t-tlc-pine`), bỏ icon `Sparkles`, bỏ margin đáy ngoài cùng.
  - `LegalDossierSection.tsx` & `AdvisorAssessmentSection.tsx`: bỏ margin/wrapper lưới cũ để khớp nhịp `space-y-6 sm:space-y-8` trong cột `lg:col-span-8`.
  - `ConsultationSidebar.tsx`: giữ `<CtaPanel>`, bỏ wrapper lưới cũ, chuyển `ProjectWatchlistWidget` sang `variant="dialog"` trong 1 thẻ phụ gọn (chiều cao toàn sidebar gọn ~260–320px).
  - 0 `text-white`/`bg-white`/`rounded-full` trên nút/nhãn chữ (giữ chấm `h-1.5 w-1.5` 6px hợp lệ trong `AdvisorAssessmentSection` nếu có), không đặt `@container` trên phần tử `sticky`.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với workers, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-21-project-detail-layout-polish/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của 2 worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 (bao gồm `pnpm layout:check` chuẩn 60 combos và kiểm tra riêng trang chi tiết K8CT1 + 1 dự án mẫu khác kèm `--include-360`).
  - Đối chiếu Mục 6 chống gian lận test; chỉ ký `PASS` khi mọi gate xanh 100%.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc (UI Public & Layout Invariants)
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n` (không dùng `rg`).
- [x] **Cổng bất biến bố cục chuẩn (`pnpm layout:check` — 10 routes × 3 viewports × 2 themes = 60 combos):**
  ```bash
  cd web && pnpm layout:check
  ```
- [x] **Kiểm tra riêng trang chi tiết K8CT1 ở đủ 4 viewport (gồm `360px`) × Light & Dark:**
  ```bash
  cd web && pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=pricing --include-360
  ```
- [x] **Xác minh hợp đồng tĩnh & cấu trúc mới:**
  - `test-layout-contracts.mjs` pass `5/5` (bao gồm `ConsultationSidebar.tsx` dùng `CtaPanel`).
  - `test-admin-contracts.mjs` pass `22/22` (bao gồm `ProjectWatchlistWidget`).
  - `ProjectHeaderSection.tsx` không còn 2 hộp `Phù hợp nếu` / `Cân nhắc / Tránh nếu`, có neo `#advisor-assessment`.
  - `ProjectHighlightsSection.tsx` không còn `bg-tlc-brand-panel` và `Sparkles`.
  - `ConsultationSidebar.tsx` dùng `variant="dialog"` cho `ProjectWatchlistWidget`.
  - `FeaturedUnitsSection.tsx` dùng `rounded-none` cho ảnh, co lưới `md:grid-cols-2` khi có 2 thẻ, không có `text-white`/`bg-white`/`rounded-full`/`font-mono`.
  - `web/src/lib/mocks/projects.ts` K8CT1 có `minPriceBillion: 16.8`, `maxPriceBillion: 37.5`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách `OWNS` của Lane 1 / Lane 2 hoặc `specs/2026-12-21-project-detail-layout-polish/report.md`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn và số dòng trong `report.md` đều khớp với `git diff` và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-21-project-detail-layout-polish/spec.md theo quy trình của skill run-spec.
Chia đúng 2 lane độc lập theo Mục 4 (`@hero-and-featured-units` và `@editorial-body-and-sidebar` chạy bằng Helium, giữ báo cáo [done] ngắn gọn kèm repo-relative paths & 1-based line numbers).
Pin `@verifier` chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong `web/` ở bước cuối (không để worker chạy `pnpm build` song song), chạy cả `pnpm layout:check` chuẩn lẫn `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=pricing --include-360`, kiểm tra Mục 6 chống gian lận test, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-21-project-detail-layout-polish/report.md.
```
