# SPEC: C1 — Chuẩn hóa Phân vai Hệ màu Toàn bộ Public (Color Role Consistency · Light & Dark Mode)

> **Trạng thái:** `DONE` *(Report PASS 2026-12-21 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-21`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 worker độc lập + 1 `@verifier` khác model)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark + kiểm tra /, /projects, K8CT1, /analysis kèm --include-360)`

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

**Lý do chọn chế độ cho SPEC này:** Nhóm Điều hướng + Footer + Danh mục/Chi tiết dự án + Bản đồ Mapbox (`Lane 1`, 10 file) và nhóm Trang chủ + Công cụ `/analysis` + Báo giá `/q/[code]` + Tài liệu `DESIGN_SYSTEM.md` (`Lane 2`, 6 file) tách biệt hoàn toàn về danh sách `OWNS`, phù hợp chạy `/swarm` 2 worker song song + 1 `@verifier` khác model để đồng bộ 100% các trang public trong một lượt duy nhất.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Chuẩn hóa **1 vai trò duy nhất cho từng nhóm màu** trên toàn bộ giao diện công khai (áp dụng đồng nhất cho cả **Light Mode** và **Dark Mode**, giữ nguyên mã màu gốc trong `brand-tokens.css` / `globals.css`):

1. **Trung tính Ink (`text-tlc-ink`) — Độc quyền cho Giá tiền, Số liệu & KPI trung lập:**
   - Gỡ `text-tlc-pine` (và `text-tlc-bronze` ở số liệu KPBT tĩnh) khỏi các con số chỉ để đọc để tách biệt hoàn toàn *số liệu tĩnh* với *hành động bấm được*, đồng thời xóa hiện tượng 2 dải xanh lá đứng sát nhau (giá tiền `#63A68D` sát mốc pháp lý `#57C488` ở Dark Mode).
   - Phạm vi áp dụng toàn public:
     - **Trang chủ (`/`):**
       - `HomeAudienceAndLiveIndex.tsx` (L208): giá bán Live Index chuyển `text-tlc-pine` → `text-tlc-ink`.
       - `HomeBentoTools.tsx` (L116, L125): đơn giá mẫu `118 tr/m²`, `94 tr/m²` chuyển `text-tlc-pine` → `text-tlc-ink`.
     - **Danh mục & Bản đồ (`/projects` & Mapbox):**
       - `ProjectCard.tsx` (L281): giá bán `{price}` chuyển `text-tlc-pine` → `text-tlc-ink`; nhãn loại hình `Căn hộ` (L267) chuyển `text-tlc-pine` → `text-tlc-body` (giữ `text-tlc-bronze` cho `LOW_RISE`).
       - `ProductTypeBadge.tsx` (L31): biến thể `APARTMENT` chuyển sang trung tính (`border-tlc-border bg-tlc-surface text-tlc-body`), giữ nguyên `LOW_RISE` màu Bronze (`border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze`).
       - `MapPreviewCards.tsx` (L84, L158): giá thực tế trên thẻ hover và thẻ dự án đang chọn chuyển `text-tlc-pine` → `text-tlc-ink`.
       - `MapOverlays.tsx` (L394): nhãn `{pricePill}` trên danh sách dự án overlay chuyển từ nền Pine sang trung tính (`border-tlc-border bg-tlc-surface text-tlc-ink`).
     - **Trang chi tiết dự án (`/projects/[slug]`):**
       - `ProjectHeaderSection.tsx` (L302): 3 giá trị KPI tĩnh (`Giá thực tế`, `Pháp lý`, `Khai thác`) chuyển `text-tlc-pine` → `text-tlc-ink`; nhãn `Căn hộ` (L254) chuyển `text-tlc-pine` → `text-tlc-body` (giữ `text-tlc-bronze` cho `LOW_RISE`).
       - `FeaturedUnitsSection.tsx` (L117): `Giá tham khảo` chuyển `text-tlc-pine` → `text-tlc-ink`.
       - `PricingBlock.tsx` (L123): cột `Khoảng tổng giá` chuyển `text-tlc-pine` → `text-tlc-ink` (giữ `font-semibold`).
     - **Công cụ tính dòng tiền (`/analysis`):**
       - `ForwardCalculatorPanel.tsx`: các giá trị số trung lập (`input.price` L140, `input.interest` L193, `input.rent` L243, `Lợi suất thuê` L444) chuyển `text-tlc-pine` → `text-tlc-ink` (giữ nguyên `tlc-safe`/`tlc-warn`/`tlc-risk` cho trạng thái dòng tiền dương/âm, bù tiền sau thuê và stress badge).
       - `ReverseBudgetPanel.tsx`: các giá trị số trung lập (`equity` L96, `stressRate` L170, `reverseRent` L240, `Lãi suất test` L318) chuyển `text-tlc-pine` → `text-tlc-ink` (giữ nguyên `tlc-safe`/`tlc-warn` cho `LTV trần dòng tiền`).
     - **Báo giá công khai (`/q/[code]`):**
       - `PublicQuoteView.tsx`: số tiền tĩnh `Giá thực trả HĐMB` (L247, L302) và `KPBT` (L262, L308) chuyển từ `text-tlc-pine`/`text-tlc-bronze` → `text-tlc-ink`.

2. **Xanh thương hiệu Pine (`bg-tlc-pine` / `text-tlc-pine` / `border-tlc-pine`) — Độc quyền cho Hành động, Điều hướng & Hover tương tác:**
   - `LuxuryNavigation.tsx` (L61, L71): đồng bộ gạch chân menu đang chọn Desktop (`bg-tlc-brand-gold` → `bg-tlc-pine`) và viền trái active Mobile (`border-tlc-brand-gold` → `border-tlc-pine`).
   - `footer.tsx` (L52–L116): đồng bộ hover link điều hướng Footer từ `hover:text-tlc-bronze` → `hover:text-tlc-pine`.
   - `HomeAudienceAndLiveIndex.tsx` (L92, L144): link phụ chuyển từ `hover:text-tlc-bronze` → `hover:text-tlc-pine`.
   - `HomeBentoTools.tsx` (L43, L92, L147, L191): mũi tên hover của thẻ công cụ chuyển từ `group-hover:text-tlc-bronze` → `group-hover:text-tlc-pine`.
   - Giữ nguyên màu Pine cho: nút CTA chính, link hành động (`Đọc hồ sơ thẩm định →`, `Thẩm định 2 chiều ↓`, `Xem diễn giải`, `Xem bảng →`), nút preset/tab đang chọn, Slider, Checkbox, Focus ring.

3. **Vàng đồng Bronze (`tlc-bronze` / `tlc-brand-gold`) — Giữ tinh tế cho Dấu ấn Cố vấn, Biên tập & Thấp tầng:**
   - `ProjectDetailTagList.tsx` (L42): chuyển tag đặc tính (`Hạng sang`, `Mật độ thấp`, `Cộng đồng Expat`, `Gần tuyến Metro`) từ khung vàng đồng đậm (`border-tlc-bronze-active-border bg-tlc-bronze-active-bg text-tlc-bronze`) sang trung tính đồng bộ với `ProjectCard` (`border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine focus-visible:ring-tlc-pine`).
   - Bảo toàn Bronze ở đúng vai trò tinh tế: gạch nhấn `SectionHeading`, đường trích dẫn `ExpertInsight`, định danh Thấp tầng (`LOW_RISE`), mốc thời gian thực địa, và điểm nhấn `Tối ưu chi phí vốn`.

4. **Màu Trạng thái & Cảnh báo (`tlc-safe` / `tlc-warn` / `tlc-risk`) — Nhất quán toàn site & Vá token chết:**
   - `ProjectHeaderSection.tsx` (L340–L353): thanh `Lưu ý nhanh:` chuyển viền trái (`border-l-tlc-bronze` → `border-l-tlc-risk`), icon `AlertCircle` và nhãn `Lưu ý nhanh:` sang `text-tlc-risk` (giữ nền dịu `bg-tlc-surface` và viền khung `border-tlc-border`, đồng nhất 100% với dòng `Lưu ý:` trên `ProjectCard` và `Không phù hợp nếu…` ở `AdvisorAssessmentSection`).
   - `PublicQuoteView.tsx` (L46–L48 và L294): **vá lỗi token không tồn tại** trong `globals.css` (`text-tlc-positive` → `text-tlc-safe`, `text-tlc-warning` → `text-tlc-warn`, `text-tlc-danger` → `text-tlc-risk`) để trạng thái áp lực tài chính và dòng chiết khấu giảm giá hiển thị đúng màu trạng thái ở cả Light & Dark Mode.

5. **Khóa quy chuẩn vào tài liệu nguồn (`DESIGN_SYSTEM.md`):**
   - Bổ sung tiểu mục **Phân vai màu bắt buộc (Color Role Contract)** trong Mục 2 của `DESIGN_SYSTEM.md` chốt rõ ranh giới sử dụng của 4 nhóm màu + quy tắc icon (90% trung tính).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không đổi mã màu hex gốc trong `web/src/app/brand-tokens.css` hoặc `web/src/app/globals.css`.
- Không sửa `FinancialLabBlock`, `FinancialLabControlsPanel`, `FinancialLabResultsPanel` (giữ ổn định bảng so sánh PV vừa chốt ở SPEC P3).
- Không sửa các trang nội dung tĩnh đã đạt chuẩn sẵn (`/about`, `/contact`, `/privacy`, `/disclaimer`, `/methodology`, `/expert-insights`, `/projects/compare`).
- Không sửa `web/prisma/schema.prisma`, `web/package.json`, `web/pnpm-lock.yaml`, hoặc bất kỳ file test nào trong `web/scripts/`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Chỉ chỉnh class UI và tài liệu, không chạm server runtime.
- [ ] **D1 & Prisma 7:** Không thay đổi Prisma schema.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng Auth/RBAC/Lead/Upload; giữ nguyên ranh giới PII của `PublicQuoteView.tsx` (không import `@/server/` hay `internalNote`).
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):**
  - Tuân thủ 100% token `--tlc-*` hợp lệ có trong `globals.css` (tuyệt đối không để sót token không tồn tại như `tlc-positive`/`tlc-warning`/`tlc-danger`).
  - Cấm `text-white`, `bg-white`, `rounded-full` trên nút/nhãn chữ.
  - Bảo toàn mọi contract test trong `test-admin-contracts.mjs`, `test-quotes.ts` (Test 8), và `test-layout-contracts.mjs`.
- [x] **SEO & Editorial Gate:** Không đổi cấu trúc `<h1>` hay metadata.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (`pnpm exec eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ build/test/Playwright về `@verifier` ở bước cuối.

### Lane 1 — `@projects-and-map-color-roles`
- **OWNS (chỉ được sửa 10 file sau):**
  - `web/src/components/layout/LuxuryNavigation.tsx`
  - `web/src/components/layout/footer.tsx`
  - `web/src/features/projects/components/detail/ProjectDetailTagList.tsx`
  - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`
  - `web/src/features/projects/components/ProjectCard.tsx`
  - `web/src/features/projects/components/ProductTypeBadge.tsx`
  - `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx`
  - `web/src/features/projects/blocks/PricingBlock.tsx`
  - `web/src/features/projects/components/map/MapPreviewCards.tsx`
  - `web/src/features/projects/components/map/MapOverlays.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 2, `globals.css`, `brand-tokens.css`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test trong `web/scripts/`.
- **DONE MEANS:**
  - `LuxuryNavigation.tsx`: active indicator Desktop (`bg-tlc-pine`) và Mobile (`border-tlc-pine`) thay cho `tlc-brand-gold`.
  - `footer.tsx`: toàn bộ link điều hướng đổi `hover:text-tlc-bronze` → `hover:text-tlc-pine`.
  - `ProjectDetailTagList.tsx`: tag đặc tính chuyển sang trung tính đồng bộ `ProjectCard`, hover/focus dùng `tlc-pine`.
  - `ProjectHeaderSection.tsx`: 3 giá trị KPI dùng `text-tlc-ink`; `Căn hộ` dùng `text-tlc-body` (giữ `LOW_RISE` Bronze); thanh `Lưu ý nhanh` chuyển viền trái + icon + chữ `Lưu ý nhanh:` sang `tlc-risk` (nền dịu `bg-tlc-surface`).
  - `ProjectCard.tsx` & `ProductTypeBadge.tsx`: giá `{price}` dùng `text-tlc-ink`; `Căn hộ`/`APARTMENT` dùng trung tính (`text-tlc-body` / `border-tlc-border bg-tlc-surface text-tlc-body`), giữ `LOW_RISE` Bronze.
  - `FeaturedUnitsSection.tsx`, `PricingBlock.tsx`, `MapPreviewCards.tsx`, `MapOverlays.tsx`: toàn bộ giá tiền/nhãn `pricePill` chuyển từ Pine sang `text-tlc-ink` (và nền/viền trung tính ở `MapOverlays.tsx`).
  - 0 `text-white`/`bg-white`/`rounded-full` trên nút/nhãn chữ.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Lane 2 — `@home-analysis-quote-and-docs`
- **OWNS (chỉ được sửa 6 file sau):**
  - `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx`
  - `web/src/features/home/components/HomeBentoTools.tsx`
  - `web/src/features/investment/components/ForwardCalculatorPanel.tsx`
  - `web/src/features/investment/components/ReverseBudgetPanel.tsx`
  - `web/src/features/quotes/components/PublicQuoteView.tsx`
  - `DESIGN_SYSTEM.md`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, `globals.css`, `brand-tokens.css`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test trong `web/scripts/`.
- **DONE MEANS:**
  - `HomeAudienceAndLiveIndex.tsx`: giá Live Index (L208) → `text-tlc-ink`; link phụ (L92, L144) → `hover:text-tlc-pine`.
  - `HomeBentoTools.tsx`: đơn giá mẫu `118 tr/m²`, `94 tr/m²` (L116, L125) → `text-tlc-ink`; mũi tên hover (L43, L92, L147, L191) → `group-hover:text-tlc-pine`.
  - `ForwardCalculatorPanel.tsx` & `ReverseBudgetPanel.tsx`: các giá trị số trung lập (`input.price`, `input.interest`, `input.rent`, `Lợi suất thuê`, `equity`, `stressRate`, `reverseRent`, `Lãi suất test`) chuyển từ `text-tlc-pine` → `text-tlc-ink`; giữ nguyên `tlc-safe`/`tlc-warn`/`tlc-risk` cho trạng thái dòng tiền/LTV/stress và `tlc-pine` cho preset/slider/nút hành động.
  - `PublicQuoteView.tsx`: số tiền tĩnh (`Giá thực trả HĐMB`, `KPBT` ở L247, L262, L302, L308) → `text-tlc-ink`; sửa 3 token chết ở L46–L48 và L294 (`text-tlc-positive` → `text-tlc-safe`, `text-tlc-warning` → `text-tlc-warn`, `text-tlc-danger` → `text-tlc-risk`).
  - `DESIGN_SYSTEM.md`: bổ sung quy tắc phân vai màu 4 nhóm (Color Role Contract) + quy tắc icon vào Mục 2.
  - 0 `text-white`/`bg-white`/`rounded-full` trên nút/nhãn chữ.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với workers, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-21-color-role-consistency/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của 2 worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 (gồm `pnpm layout:check` chuẩn 60 combos và lượt riêng kèm `--include-360` cho `/`, `/projects`, K8CT1, `/analysis`).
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
- [x] **Kiểm tra riêng các trang đã chỉnh phân vai màu kèm `360px` × Light & Dark:**
  ```bash
  cd web && pnpm layout:check --routes=/,/projects,/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=pricing,/analysis --include-360
  ```
- [x] **Xác minh hợp đồng tĩnh Mục 2 & Mục 4:**
  - `LuxuryNavigation.tsx` không còn `tlc-brand-gold`; `footer.tsx` không còn `hover:text-tlc-bronze`.
  - `ProjectDetailTagList.tsx` không còn `tlc-bronze-active-bg` / `tlc-bronze-active-border`.
  - `ProjectHeaderSection.tsx` khối `Lưu ý nhanh` dùng `tlc-risk`, 3 KPI value dùng `text-tlc-ink`.
  - `PublicQuoteView.tsx` không còn token chết (`text-tlc-positive`, `text-tlc-warning`, `text-tlc-danger`).
  - `test-admin-contracts.mjs` (22/22), `test-quotes.ts` (8/8, gồm Test 8), `test-layout-contracts.mjs` (5/5) pass 100%, 0 file test bị sửa.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách `OWNS` của Lane 1 / Lane 2 hoặc `specs/2026-12-21-color-role-consistency/report.md`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn và số dòng trong `report.md` đều khớp với `git diff` và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-21-color-role-consistency/spec.md theo quy trình của skill run-spec.
Chia đúng 2 lane độc lập theo Mục 4 (`@projects-and-map-color-roles` và `@home-analysis-quote-and-docs` chạy bằng Helium, giữ báo cáo [done] ngắn gọn kèm repo-relative paths & 1-based line numbers).
Pin `@verifier` chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong `web/` ở bước cuối (không để worker chạy `pnpm build` song song), chạy cả `pnpm layout:check` chuẩn lẫn `pnpm layout:check --routes=/,/projects,/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=pricing,/analysis --include-360`, kiểm tra Mục 6 chống gian lận test, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-21-color-role-consistency/report.md.
```
