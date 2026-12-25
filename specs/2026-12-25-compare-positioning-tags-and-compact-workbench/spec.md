# SPEC D: Hàng Định vị & Đặc trưng (`project.tags`) & Nén gọn Khung điều khiển trên `/projects/compare`

> **Trạng thái:** `DONE` *(Đã hoàn tất, verify PASS — xem `report.md`)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 42/42 targeted compare/budget/landing/living · 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Domain → Table Row → Unified Control Deck → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Hai hạng mục gắn chặt trên cùng khung trang `ProjectComparisonMatrix.tsx` và phụ thuộc tuần tự từ Domain (`compare-benchmark.ts`, `compare.ts`, `compare-tags.ts`) → Bảng so sánh (`ComparisonTagsRow.tsx`, `ComparisonTableGroups.tsx`) → Khung điều khiển gọn (`ComparisonSelectorBar.tsx`, `ComparisonUnitFilterBar.tsx`, `ComparisonPaymentModeBar.tsx`, `ComparisonBudgetBar.tsx`, `ComparisonHighlightsStrip.tsx`, `ProjectComparisonMatrix.tsx`) → Unit Tests (`test-domain-services.ts`). Chạy **Orchestrator (Neon + Helium)** đảm bảo đồng bộ props `embedded`, chuẩn khoảng cách & không phát sinh lỗi `height-drift`.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Giải quyết đồng thời 2 bài toán cốt lõi trên `/projects/compare`:
- **Hiển thị bộ nhãn định vị đắt giá (`project.tags`):** Hiện `project.tags` (*Hạng sang*, *Siêu sang*, *Ven hồ Tây*, *Mật độ thấp*, *Cộng đồng Expat*, *Gần tuyến Metro*...) chưa được trích xuất vào `ProjectComparisonItem` nên hoàn toàn vắng mặt trên bảng so sánh. Đưa chúng lên làm hàng **`Định vị & Đặc trưng`** ngay đầu `<tbody>` với cơ chế tự tách màu **Khác biệt riêng (Bronze)** vs **Điểm chung (Trung tính)** và kết nối trực tiếp bộ lọc `Chỉ hiện tiêu chí có điểm khác biệt`.
- **Nén gọn phần đầu trang & 4 thanh phía trên bảng (~280–340px):** Khắc phục tình trạng đóng hộp lặp và khoảng hở dày khiến màn hình laptop chỉ kịp ló đúng 1 dòng bảng giá. Gộp các thanh lọc thành **1 Khung điều khiển hợp nhất (`Unified Control Deck`)**, biến thanh công cụ bảng thành **utility strip mảnh không đóng hộp**, thu gọn `ComparisonHighlightsStrip` thành 1 dòng khi chỉ có 1 điểm nổi bật, và nén nhịp header khi đã có `>= 2` dự án đối chiếu.

Chi tiết từng phần:

1. **Bổ sung `tags` vào mô hình so sánh & tạo module thuần `web/src/features/projects/compare-tags.ts` *(NEW)*:**
   - `web/src/features/projects/compare-benchmark.ts`:
     - Thêm trường optional **`tags?: string[]`** vào `ProjectComparisonItem` *(đánh dấu optional `?:` để tương thích ngược 100% với các fixture mock cũ trong `web/scripts/test-domain-services.ts` mà không phải sửa dòng test cũ)*.
   - `web/src/features/projects/compare.ts`:
     - Import `normalizeProjectTags` từ `@/features/projects/tags` và luôn gán `tags: normalizeProjectTags(project.tags)` trong `extractProjectComparisonMetrics(...)`.
     - Re-export `computeComparisonTagsDiff`, `type ProjectComparisonTagPartition`, `type ComparisonTagsDiffResult` từ `@/features/projects/compare-tags` nếu tiện dùng chung.
   - `web/src/features/projects/compare-tags.ts` *(NEW — domain thuần, không phụ thuộc React)*:
     - Import `normalizeProjectTagKey`, `normalizeProjectTags` từ `@/features/projects/tags` và `type ProjectComparisonItem` từ `@/features/projects/compare-benchmark`.
     - Export:
       - `export interface ProjectComparisonTagPartition { distinctive: string[]; shared: string[]; allOrdered: string[]; }`
       - `export interface ComparisonTagsDiffResult { hasAnyTags: boolean; hasDifference: boolean; sharedKeys: string[]; bySlug: Record<string, ProjectComparisonTagPartition>; }`
       - `export function computeComparisonTagsDiff(items: readonly Pick<ProjectComparisonItem, "slug" | "tags">[]): ComparisonTagsDiffResult`:
         - Chuẩn hóa mảng `tags` của từng dự án bằng `normalizeProjectTags(item.tags)`.
         - `hasAnyTags`: `true` nếu có ít nhất 1 dự án có `tags.length > 0`.
         - Khi `items.length >= 2`: một khóa chuẩn hóa (`normalizeProjectTagKey`) thuộc `sharedKeys` **khi và chỉ khi MỌI dự án** trong `items` đều chứa khóa đó *(nếu 2/3 dự án có còn 1 dự án không có thì vẫn là điểm tạo khác biệt → xếp vào `distinctive`)*. Khi `items.length < 2`, `sharedKeys = []`.
         - Với mỗi dự án: `distinctive` giữ các nhãn không thuộc `sharedKeys` (giữ nguyên thứ tự gốc), `shared` giữ các nhãn thuộc `sharedKeys`, và `allOrdered = [...distinctive, ...shared]`.
         - `hasDifference`: `true` khi `items.length >= 2` và có ít nhất 1 dự án có `distinctive.length > 0`.

2. **Tạo hàng bảng `web/src/features/projects/components/compare/ComparisonTagsRow.tsx` *(NEW)* & gắn đầu `<tbody>` tại `ComparisonTableGroups.tsx`:**
   - `ComparisonTagsRow.tsx` *(NEW)*:
     - Props: `items: readonly ProjectComparisonItem[]`, `onlyDifferences: boolean`, `isColumnHiddenOnMobile: (index: number) => boolean`.
     - Gọi `computeComparisonTagsDiff(items)`:
       - Nếu `!diff.hasAnyTags` → trả `null`.
       - Nếu `onlyDifferences && !diff.hasDifference` → trả `null`.
     - Render 1 `<ComparisonDataRow />` với:
       - `label="Định vị & Đặc trưng"`, `labelClassName="md:font-medium text-tlc-muted"`, `cellClassName="align-top bg-tlc-canvas/40"`.
       - Trong `renderCell(item)`:
         - Nếu `onlyDifferences`: chỉ render `partition.distinctive`. Nếu rỗng: hiện `<span className="italic text-tlc-muted">Cùng đặc trưng chung</span>` khi `partition.shared.length > 0`, hoặc `<span className="italic text-tlc-muted">Đang cập nhật</span>` khi dự án không có nhãn nào.
         - Nếu `!onlyDifferences`:
           - Nếu `partition.allOrdered.length === 0`: hiện `<span className="italic text-tlc-muted">Đang cập nhật</span>`.
           - Nếu có nhãn: render trong `<div className="flex flex-wrap gap-1.5">` bằng thẻ `<span>` tĩnh *(không làm `<Link>` rời trang tránh mất trạng thái so sánh; không chèn icon trang trí; không `rounded-full`; không `text-white`)*:
             - Nhãn thuộc `distinctive` *(đứng trước)*: `rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-2 py-0.5 text-[11px] font-medium leading-4 text-tlc-bronze`.
             - Nhãn thuộc `shared` *(đứng sau)*: `rounded-[4px] border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[11px] font-medium leading-4 text-tlc-muted`.
             - **Chống phình chiều cao trên Mobile `393px`:** Với nhãn có chỉ số `index >= 4` trong `allOrdered`, đặt `hidden md:inline-flex` (Desktop hiển thị đủ tối đa 6 nhãn; Mobile hiện tối đa 4 nhãn ưu tiên khác biệt trước), và nếu `allOrdered.length > 4` gắn thêm 1 nhãn tĩnh `+{allOrdered.length - 4}` chỉ hiện trên Mobile (`inline-flex md:hidden rounded-[4px] border border-tlc-border bg-tlc-canvas px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-tlc-muted`).
   - `web/src/features/projects/components/compare/ComparisonTableGroups.tsx`:
     - Render `<ComparisonTagsRow items={items} onlyDifferences={onlyDifferences} isColumnHiddenOnMobile={isColumnHiddenOnMobile} />` tại **đầu `<tbody>`**, ngay phía trên `<ComparisonGroupHeaderRow id="compare-pricing" ... />` *(luôn hiển thị bất kể trạng thái đóng/mở 4 nhóm accordion, không đặt vào `<thead>` sticky)*.
     - **Bắt buộc bảo toàn nguyên vẹn static contracts:** giữ nguyên `overflow-x-clip`, `sticky top-[68px]`, **không** import/dùng `DataTableShell` (`test-admin-contracts.mjs` Test 22 & `test-layout-contracts.mjs`).

3. **Hỗ trợ chế độ `embedded?: boolean` cho 4 thanh điều khiển để gộp thành 1 `Unified Control Deck`:**
   - `web/src/features/projects/components/compare/ComparisonSelectorBar.tsx`:
     - Thêm prop optional `embedded?: boolean`.
     - Khi `embedded={true}` (dùng khi `items.length >= 2`): bỏ `mt-6 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:p-5`, dùng `flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4`; nén nhẹ chip dự án (`px-2.5 py-1 text-xs`), hạ select xuống `min-h-8 py-1.5` và nút `+ Thêm` xuống `h-8 px-3` *(chú ý đồng bộ chiều cao giữa select và nút trên cùng 1 hàng)*.
     - Khi `embedded` là `false`/không truyền (màn hình rỗng `items.length < 2`): giữ nguyên hiển thị độc lập + khối cặp đối chiếu gợi ý như hiện tại.
   - `web/src/features/projects/components/compare/ComparisonUnitFilterBar.tsx`:
     - Thêm prop optional `embedded?: boolean`. Khi `embedded={true}`: bỏ `rounded-[4px] border border-tlc-border bg-tlc-surface`, dùng `px-3.5 py-2.5 sm:px-4` *(vẫn giữ nguyên `<ScrollRail wrapFrom="md" fadeBgClassName="from-tlc-surface">`)*.
   - `web/src/features/projects/components/compare/ComparisonPaymentModeBar.tsx`:
     - Thêm prop optional `embedded?: boolean`. Khi `embedded={true}`: bỏ `rounded-[4px] border border-tlc-border bg-tlc-surface`, dùng `px-3.5 py-2.5 sm:px-4` *(giữ nguyên `<ScrollRail>`)*.
   - `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx`:
     - Thêm prop optional `embedded?: boolean`. Khi `embedded={true}`: bỏ `rounded-[4px] border border-tlc-border bg-tlc-surface`, dùng `px-3.5 py-2.5 sm:px-4` *(giữ nguyên toàn bộ logic draft, preset dưới từng ô, thanh 1 dòng Mobile, và **0 chuỗi `zalo`**)*.

4. **Thu gọn `web/src/features/projects/components/compare/ComparisonHighlightsStrip.tsx`:**
   - Khi `highlights.length === 1`: thay thẻ 2 dòng cao ~68px thành **1 thanh ngang mảnh gọn** (`px-3.5 py-2`):
     - Nếu có `onSelectHighlight`: `<button type="button" onClick={...} className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 py-2 text-left transition-colors hover:border-tlc-pine dark:bg-tlc-surface">`.
     - Bên trái (`min-w-0 flex-1 truncate text-xs`): `<span className="text-tlc-muted">{highlight.label}: </span><span className="font-heading font-medium text-tlc-ink">{highlight.projectName}</span>`.
     - Bên phải: `<span className="metric-value shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-tlc-pine">{highlight.metric}</span>`.
     - Đảm bảo ở `393px` có `overflow-hidden` + `min-w-0 flex-1 truncate` để đạt `0` lỗi `no-button-text-overflow`.
   - Khi `highlights.length >= 2`: giữ lưới `grid gap-2.5` (`sm:grid-cols-2`, `lg:grid-cols-3`), nén padding thẻ xuống `px-3.5 py-2.5`.

5. **Nén gọn bố cục tổng thể tại `web/src/features/projects/components/ProjectComparisonMatrix.tsx`:**
   - **Nén nhịp đầu trang (Workbench density):**
     - `<main className="min-h-screen overflow-x-clip bg-tlc-canvas py-6 text-tlc-ink sm:py-8">` (thay `py-10 sm:py-14`).
     - Breadcrumb `mb-3` (thay `mb-6`), `<header className="border-b border-tlc-border pb-4">` (thay `pb-6`).
     - Giữ `<h1>` đứng độc lập 1 dòng toàn chiều rộng trong `<SectionHeading as="h1" title="So sánh Dự án & Định vị Giá" ... />`.
     - Khi `items.length >= 2`: áp dụng *Copy Minimalism* — truyền `description={undefined}` (chỉ hiện câu mô tả giới thiệu khi `items.length < 2`).
     - Đồng bộ chiều cao 2 nút hành động đầu trang xuống `h-9` (khớp chính xác `ShareButton size="sm"` của `LuxuryButton` để không bị `height-drift` > 2.5px): `<Link href="/projects" className="... h-9 ...">` + `<ShareButton {...shareConfig} variant="outline" size="sm" />`.
   - **Gộp thành 1 `Unified Control Deck` khi `items.length >= 2`:**
     - Khối chính đổi nhịp từ `mt-8 space-y-6` sang `mt-4 space-y-3`.
     - Gói `<ComparisonSelectorBar embedded />`, `<ComparisonUnitFilterBar embedded />`, `<ComparisonPaymentModeBar embedded />` (khi `effectiveUnitCategory !== "all"`), `budgetContextBanner` dạng embedded (nếu đang hiện), và `<ComparisonBudgetBar embedded />` (khi `effectiveUnitCategory !== "all" && activePaymentMode !== "none"`) vào **1 khung duy nhất**:
       ```tsx
       <div className="divide-y divide-tlc-border rounded-[4px] border border-tlc-border bg-tlc-surface">
         ...
       </div>
       ```
     - Khi `items.length < 2`: giữ `budgetContextBanner` (nếu có) và `<ComparisonSelectorBar />` độc lập như cũ.
   - **Gỡ đóng hộp thanh công cụ bảng thành Utility Strip mảnh dính sát mép trên bảng:**
     - Bỏ `rounded-[4px] border border-tlc-border bg-tlc-surface p-4` ở thanh chứa `Chỉ hiện tiêu chí có điểm khác biệt` + nút `Thu gọn`/`Mở tất cả` + `Đơn giá tham chiếu TB nhóm`.
     - Bọc chung utility strip và `<ComparisonTableGroups />` trong 1 khối `<div className="space-y-2">` (utility strip dùng `flex flex-col gap-2 py-0.5 md:flex-row md:items-center md:justify-between` — tách rõ hàng tương tác với dòng số liệu trên Mobile để tuân thủ Intrinsic Web Design; giữ `mobilePairOptions` trên hàng riêng `md:hidden`).
   - Giữ nguyên `ExportShareBar`, `CtaPanel`, và **0 chuỗi `zalo` (case-insensitive)**.

6. **Append Unit Tests tại `web/scripts/test-domain-services.ts` *(chỉ append cuối file)*:**
   - Suite `SPEC D (compare-tags diff & extractProjectComparisonMetrics tags)`:
     1. Kiểm chứng `extractProjectComparisonMetrics` chuẩn hóa và truyền đúng `tags` (cắt khoảng trắng thừa, bỏ trùng không phân biệt hoa thường, giới hạn tối đa 6 nhãn).
     2. Kiểm chứng `computeComparisonTagsDiff` với 2 dự án có cả nhãn chung lẫn nhãn riêng (VD Starlake vs Heritage West Lake): `sharedKeys` chứa đúng các nhãn chung (`Mật độ thấp`, `Cộng đồng Expat`), `distinctive` chứa đúng nhãn phân hóa (`Hạng sang`, `Gần tuyến Metro` vs `Siêu sang`, `Ven hồ Tây`), `allOrdered` đặt `distinctive` trước `shared`, `hasDifference === true`.
     3. Kiểm chứng 3 dự án trong đó 2/3 dự án có cùng 1 nhãn nhưng dự án thứ 3 không có → nhãn đó vẫn là `distinctive` (không bị tính nhầm là `shared`).
     4. Kiểm chứng 2 dự án có tập nhãn giống nhau 100% (kể cả khác thứ tự/hoa thường) → `distinctive` rỗng ở cả 2, `hasDifference === false`.
     5. Kiểm chứng 1 dự án có nhãn & 1 dự án rỗng `[]` → `hasAnyTags === true`, `hasDifference === true`; cả 2 rỗng → `hasAnyTags === false`, `hasDifference === false`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- Không thay đổi `ComparisonPricingRows.tsx`, `ComparisonCashflowRows.tsx`, `ComparisonSecondaryRows.tsx`, `ComparisonAdvisorStrip.tsx`, `useComparisonMatrixState.ts`, `compare-advisor.ts`, `compare-cashflow.ts`, `compare-decision.ts`, `SectionHeading.tsx`.
- Không thay đổi `ComparisonReportPdf.tsx`, `summary-card.ts`, hay Admin UI (`/admin/*`).
- Không xóa/sửa/làm yếu bất kỳ assertion test cũ nào trong `web/scripts/**`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`eval`/`new Function`/`next-mdx-remote`; không value-import `@/server/` trong Client Components.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay query DB.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth/RBAC/Turnstile/media upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Token `--tlc-*`; nhãn khác biệt dùng trục **Bronze** (`border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze`), nhãn chung dùng trục trung tính (`border-tlc-border bg-tlc-surface text-tlc-muted`); bo góc chỉ `0px`/`4px` (cấm `rounded-full` trên nút/badge/tag chữ); cấm `text-white` cứng trên `bg-tlc-pine`; giữ `<h1>` 1 dòng độc lập; không trộn vai trò tương tác và thông tin trạng thái trong `flex-wrap` trên Mobile; giữ `overflow-x-clip` & `sticky top-[68px]` tại `ComparisonTableGroups.tsx`.
- [x] **SEO & Editorial Gate:** Giữ `robots: { index: false }` ở `/projects/compare`; 0 chuỗi `zalo` trong `ProjectComparisonMatrix.tsx`, `ComparisonBudgetBar.tsx`, `ComparisonHighlightsStrip.tsx`, `ComparisonTagsRow.tsx`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** 1 làn tuần tự (`Orchestrator`: Planner `Neon` + Executor `Helium`). Không chạy nhiều `pnpm build` song song.

### Lane 1 — `@compare-tags-and-compact-orchestrator`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/projects/compare-benchmark.ts`
  - `web/src/features/projects/compare.ts`
  - `web/src/features/projects/compare-tags.ts` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonTagsRow.tsx` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonTableGroups.tsx`
  - `web/src/features/projects/components/compare/ComparisonSelectorBar.tsx`
  - `web/src/features/projects/components/compare/ComparisonUnitFilterBar.tsx`
  - `web/src/features/projects/components/compare/ComparisonPaymentModeBar.tsx`
  - `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx`
  - `web/src/features/projects/components/compare/ComparisonHighlightsStrip.tsx`
  - `web/src/features/projects/components/ProjectComparisonMatrix.tsx`
  - `web/scripts/test-domain-services.ts` *(chỉ append test mới)*
- **MUST NOT TOUCH:**
  - Toàn bộ file ngoài danh sách `OWNS` (đặc biệt `SectionHeading.tsx`, `ComparisonPricingRows.tsx`, `ComparisonCashflowRows.tsx`, `ComparisonSecondaryRows.tsx`, `ComparisonAdvisorStrip.tsx`, `useComparisonMatrixState.ts`, `compare-advisor.ts`, `compare-cashflow.ts`, `compare-decision.ts`, `web/prisma/**`, mọi assertion cũ trong `web/scripts/**`).
  - `web/package.json`, `web/pnpm-lock.yaml`.
- **DONE MEANS:**
  - Hoàn tất đầy đủ 6 mục In-Scope tại Mục 2.1, pass toàn bộ cổng kiểm tra Mục 5, ghi báo cáo đầy đủ (`repo-relative` paths + `1-based` line numbers) vào `specs/2026-12-25-compare-positioning-tags-and-compact-workbench/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 7 route targeted (gồm trạng thái mặc định chỉ có 1 highlight + hàng tag, trạng thái 3 dự án, trạng thái có ngân sách, ngoài tầm tài chính & hạ cánh từ `/analysis`):** `42/42` tổ hợp (`7 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`:
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake%2Cbiet-thu-ciputra-khu-k-t`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment&budgetEq=5000000000&budgetPay=80000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=2000000000&budgetPay=50000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=800000000&budgetPay=15000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&budgetEq=3000000000&budgetPay=60000000`
- [ ] **`test-admin-contracts.mjs` & `test-layout-contracts.mjs`:** Pass 100% (xác nhận `ComparisonTableGroups.tsx` giữ nguyên `overflow-x-clip` và `sticky top-[68px]`, không dùng `DataTableShell`).
- [ ] **`test-export-contracts.mjs` `6/6` + kiểm tra thủ công 0 chuỗi `zalo` (case-insensitive):** Chạy `grep -rni "zalo" web/src/features/projects/components/ProjectComparisonMatrix.tsx web/src/features/projects/components/compare/ComparisonBudgetBar.tsx web/src/features/projects/components/compare/ComparisonHighlightsStrip.tsx web/src/features/projects/components/compare/ComparisonTagsRow.tsx` → bắt buộc trả `0` kết quả.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Chỉ append test mới vào cuối `web/scripts/test-domain-services.ts`.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không phá chuẩn Editorial v4:** Không thêm `rounded-full` trên nút/badge/tag chữ, không thêm `text-white` cứng trên `bg-tlc-pine`, không dùng `.metric-value` trên câu văn bản dài.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file thay đổi thuộc SPEC D đều nằm trong danh sách `OWNS` (và `specs/2026-12-25-compare-positioning-tags-and-compact-workbench/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng (`1-based`) và log lệnh trong `report.md` đều trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

```text
/run-spec specs/2026-12-25-compare-positioning-tags-and-compact-workbench/spec.md
Thực thi theo chế độ Orchestrator (Neon planner + Helium executor) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH (giữ nguyên overflow-x-clip và sticky top-[68px] không dùng DataTableShell trong ComparisonTableGroups.tsx, không đụng SectionHeading.tsx hay ComparisonCashflowRows.tsx), checklist chống gian lận test ở Mục 6, chạy đủ bộ lệnh kiểm tra + pnpm layout:check (60/60 mặc định + 42/42 targeted gồm trạng thái 2 dự án, 3 dự án, có ngân sách, ngoài tầm tài chính và hạ cánh từ /analysis) trong web/ và ghi đầy đủ bằng chứng vào specs/2026-12-25-compare-positioning-tags-and-compact-workbench/report.md.
```
