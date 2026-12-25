# EXECUTION REPORT: Clean Code Đợt 4 — Tách nhỏ Admin UI Editors theo SRP (`SalesPolicyEditorDialog`, `ProjectQualityEditor`, `PoisManagerClient`)

> **SPEC nguồn:** `specs/2026-12-25-clean-code-wave-4-admin-ui-srp/spec.md`
> **Ngày hoàn tất:** `2026-12-25 13:59`
> **Chế độ đã chạy:** `/swarm` *(3 worker code tách biệt hoàn toàn + 1 `@verifier-w4` khác model)*
> **Model thực tế đã dùng:**
> - Coordinator: `Gemini Neon (High)` (`gemini-4-neon-high`)
> - Workers (`@admin-sales-policy-ui`, `@admin-quality-ui`, `@admin-pois-ui`): `Gemini Helium (High)` (`gemini-helium-high`)
> - Verifier (`@verifier-w4`): `Gemini Neon (High)` (`gemini-4-neon-high`)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

### Bảng đối chiếu số dòng trước / sau của 3 file Admin gốc (`wc -l`)

| File gốc (`repo-relative`) | Trước (`HEAD`) | Sau Wave 4 | Chênh lệch | Mục tiêu SPEC | Đạt? |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx` | `1720L` | `370L` | `-1350L` (`-78.5%`) | `< 450L` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx` | `601L` | `262L` | `-339L` (`-56.4%`) | `< 300L` | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoisManagerClient.tsx` | `660L` | `208L` | `-452L` (`-68.5%`) | `< 300L` | `Có` |

### Danh sách đầy đủ 14 file thuộc Wave 4 (+ `report.md`)

| File (`repo-relative`) | Lane sở hữu | Dòng (`1-based` / `wc -l`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx` | `@admin-sales-policy-ui` | `L1-L370` (`370L`, `git diff -U0`: `L3-L339`) | Container quản lý metadata/schemes/validation/submit; giữ nguyên exports `SalesPolicyEditorInitialData` (`L27`), `SalesPolicyEditorSubmitPayload` (`L32`), `SalesPolicyEditorDialog` (`L346`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/PolicyVersionMetadataSection.tsx` | `@admin-sales-policy-ui` | `L1-L159` (`159L`, NEW) | Form thông tin phiên bản chính sách; exports `PolicyVersionMetadata` (`L8`), `PolicyVersionMetadataSection` (`L29`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeDiscountsSection.tsx` | `@admin-sales-policy-ui` | `L1-L144` (`144L`, NEW) | Danh sách chiết khấu (thêm/sửa/xóa); export `SchemeDiscountsSection` (`L22`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeLoanConfigSection.tsx` | `@admin-sales-policy-ui` | `L1-L216` (`216L`, NEW) | Cấu hình vay 2 ngưỡng (HTLS / LTV tối đa); exports `createEmptyLoanConfig` (`L9`), `SchemeLoanConfigSection` (`L32`); chấp nhận `loanConfig: PaymentSchemeLoanConfig \| null \| undefined` (`L28`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeInstallmentsSection.tsx` | `@admin-sales-policy-ui` | `L1-L501` (`501L`, NEW) | Sinh nhanh đợt lặp + bảng lịch đợt (`min-w-[840px]` `L236`), giữ cột checkbox `HĐMB` đơn chọn (`Mốc ký HĐMB đợt ${idx + 1}` `L453`) ngay trước `KPBT` (`L465`) và `BG` (`L477`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeLivePreviewCard.tsx` | `@admin-sales-policy-ui` | `L1-L203` (`203L`, NEW) | Lưới 5 cột `sm:grid-cols-2 lg:grid-cols-5` (`L110`) hiển thị `Vốn TTS cần sẵn (≤ 60 ngày)` (`L156`) cho `EARLY_PAYMENT` hoặc `Vốn đến ký HĐMB` (`L175`) kèm nguồn mốc `EXPLICIT`/`INFERRED_LABEL`/`FIRST_INSTALLMENT` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx` | `@admin-quality-ui` | `L1-L262` (`262L`, `git diff -U0`: `L20-L255`) | Container giữ checklist, quick nav, `handleAddCustomTag` (`L90`), mục 4 SEO/display và đầy đủ 7 chuỗi static-contract (`featured`, `sortOrder`, `features`, `legalDossier`, `notSuitableFor`, `PROJECT_LIFESTYLE_TAG_GROUPS`, `handleAddCustomTag`) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/LegalDossierEditorSection.tsx` | `@admin-quality-ui` | `L1-L92` (`92L`, NEW) | Mục 2 pháp lý tóm tắt, nguồn/ngày đối chiếu và `LegalDossierEditor` 6 cột mốc | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/EditorialAndLifestyleSection.tsx` | `@admin-quality-ui` | `L1-L208` (`208L`, NEW) | Mục 1 mô tả nguyên bản, `LifestyleTagSelector`, vị trí, phân loại, trạng thái bán, bàn giao, khung giá | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/RiskAndDisclosureSection.tsx` | `@admin-quality-ui` | `L1-L190` (`190L`, NEW) | Mục 3 lợi suất, giả định, ưu điểm/rủi ro, `notSuitableFor`, analyst/reviewer, công bố thương mại và checkbox quyền ảnh | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoisManagerClient.tsx` | `@admin-pois-ui` | `L1-L208` (`208L`, `git diff -U0`: `L3-L154`) | Container quản lý state, tìm kiếm/lọc, CRUD handlers và dialog xác nhận xóa; giữ exports `PoisManagerClientProps` (`L41-L44`) và `PoisManagerClient` (`L46-L208`) | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoiFiltersToolbar.tsx` | `@admin-pois-ui` | `L1-L112` (`112L`, NEW) | Thanh tìm kiếm, nút thêm mới có cổng `canWrite` (`L64-L72`), và dải lọc theo danh mục | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoiTableList.tsx` | `@admin-pois-ui` | `L1-L128` (`128L`, NEW) | Bảng POI, badge tiện ích vùng, tọa độ, địa chỉ/ghi chú và cột thao tác sửa/xóa giữ nguyên cổng `canWrite` (`L33-L35`, `L85-L109`, `colSpan` `L115`) | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoiEditorDialog.tsx` | `@admin-pois-ui` | `L1-L325` (`325L`, NEW) | Dialog tạo/sửa POI kèm validation tọa độ/tên và reset form qua `key={editingPoi?.id ?? "new"}` (`L315`) | `Có` |
| `specs/2026-12-25-clean-code-wave-4-admin-ui-srp/report.md` | `@verifier-w4` | NEW | Báo cáo nghiệm thu thực thi Wave 4 | `Có` |

- **Tổng `wc -l` 14 file Wave 4:** `3118 total`
- **`git diff -U0 --stat` cho 3 file gốc Wave 4:** `3 files changed, 155 insertions(+), 2296 deletions(-)`
  - `PoisManagerClient.tsx | 538 +------`
  - `ProjectQualityEditor.tsx | 395 +----`
  - `SalesPolicyEditorDialog.tsx | 1518 ++------------------`
- **Kiểm tra `git status -uall --short`:** Trước khi tạo `report.md` có đúng `53` mục = `14` file Wave 2 + `25` file Wave 3 (không bị chạm) + `14` file Wave 4 (sau khi thêm `report.md` là `54`). **0** file bị chạm trong `web/scripts/**` hay `web/prisma/**`.
- **File ngoài `OWNS` bị chạm (nếu có):** `Không có`

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy tại `cwd: web/` sau vòng sửa cuối cùng (`#39`):

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0` — `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | Exit code `0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | Exit code `0` — **`128/128` passed, 0 failed, 0 skipped** (`test-admin-contracts.mjs` `22/22`, `test-domain-services.ts` `47/47`, `test-sales-policy-engine.ts` `15/15`, `test-quotes.ts` `8/8`, `test-layout-contracts.mjs` `5/5`, `test-export-contracts.mjs` `6/6`, `test-media-pipeline.ts` `8/8`, `test-d1-readiness.mjs` `5/5`, `test-error-diagnostics.ts` `7/7`, `test-image-presentation.ts` `5/5`) |
| `pnpm build` | `PASS` | Exit code `0` — `✓ built in 2.42s`, `Build complete.` (31 routes compiled) |
| `pnpm seo:release-check` | `PASS` | Exit code `0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | SPEC không chạm `web/prisma/**` |

### Kiểm tra bổ sung bắt buộc theo Mục 5

1. **Không value-import `@/server/` trong Client Components:**
   ```text
   $ git grep -n --untracked 'from "@/server/' -- \
       "web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies" \
       "web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx" \
       "web/src/app/(admin)/admin/projects/[id]/edit/_components/quality" \
       "web/src/app/(admin)/admin/pois/_components"
   web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/ProjectSalesPoliciesPanel.tsx:39:} from "@/server/projects/sales-policy.service";
   ```
   - Toàn bộ 14 file Wave 4 có **0** dòng import `@/server/` (kể cả `import type`).
   - Kết quả duy nhất là file có sẵn không thuộc `OWNS` (`ProjectSalesPoliciesPanel.tsx:37-39`), dùng `import type { ProjectSalesPolicyRecord } from "@/server/projects/sales-policy.service";` (chỉ type-only import, không phải value-import).
2. **Kiểm tra vòng phụ thuộc (Circular Imports) trên 14 file Wave 4:**
   - Kết quả phân tích đồ thị import: **`CYCLES: NONE`** (3 cây một chiều hoàn toàn từ 3 container sang các sub-component con).
3. **Đối chiếu ngang bằng DOM controls (`HEAD` vs sau tách):**
   - Lane 1 (`SalesPolicyEditorDialog`): `id` khớp `17/17`, `htmlFor` khớp `17/17`, `aria-label` khớp `18/18`, `<option value>` khớp `11/11`, inputs/selects/textareas khớp `48/48`, buttons khớp `11/11`.
   - Lane 2 (`ProjectQualityEditor`): `id` khớp `27/27`, `htmlFor` khớp `26/26`, `<option value>` khớp `5/5`, inputs/selects/textareas khớp `28/28`, buttons khớp `1/1`.
   - Lane 3 (`PoisManagerClient`): `id` khớp `6/6`, `htmlFor` khớp `6/6`, `aria-label` khớp `1/1`, inputs/selects/textareas khớp `8/8`, buttons khớp `10/10`.
4. **Đối chiếu cổng RBAC (`HEAD` vs sau tách):**
   - `SalesPolicyEditorDialog.tsx` & `ProjectQualityEditor.tsx`: không có prop RBAC trực tiếp trong `HEAD` (RBAC được giữ nguyên ở component cha chưa chạm như `ProjectSalesPoliciesPanel.tsx`).
   - `PoisManagerClient.tsx`: giữ nguyên 100% cổng `canWrite` tại `PoiFiltersToolbar.tsx:64` (nút thêm POI), `PoiTableList.tsx:33,85,115` (cột Thao tác, nút Sửa/Xóa, `colSpan={canWrite ? 5 : 4}`). *(Ghi chú: file gốc không có prop `canDelete`; cả 3 thao tác tạo/sửa/xóa đều dùng `canWrite` như ban đầu).*

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

- **Trạng thái:** `N/A` — SPEC chỉ tách component quản trị `/admin/*`, không thay đổi bất kỳ route hay giao diện Public nào.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `N/A` | `N/A` | Không ảnh hưởng UI Public |
| `480px` | `N/A` | `N/A` | Không ảnh hưởng UI Public |
| `1440px` | `N/A` | `N/A` | Không ảnh hưởng UI Public |

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier-w4`)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** `git status --short -- web/scripts` trống hoàn toàn (`0` file bị chạm).
- [x] **Không thêm `.skip` / `.todo` / `if (false)`:** Grep toàn bộ 14 file Wave 4 trả về `ANTI_GAMING_CLEAN`.
- [x] **Không mock giả logic nghiệp vụ lõi để ép xanh test:** Không sửa bất kỳ file server/domain/schema nào; chỉ tách thuần UI sub-components.
- [x] **Không làm yếu cổng RBAC ở UI:** Toàn bộ điều kiện `canWrite` trong nhánh POIs được bảo toàn nguyên vẹn; các cổng `canPublish`/`canDeleteDraft` ở component cha không bị chạm.
- [x] **Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` / `node:fs` / `eval(` / `new Function`:** Grep trên toàn bộ 14 file Wave 4 trả về `ANTI_GAMING_CLEAN`.
- [x] **Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l`, `git status -uall --short` và `git diff -U0`.**

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- Post `#38`: `@verifier-w4` gửi `[reject]` trực tiếp cho `@admin-sales-policy-ui` do `pnpm typecheck` báo 1 lỗi `TS2719` tại `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx:330:36` (prop `loanConfig` của `SchemeLoanConfigSectionProps` tại `SchemeLoanConfigSection.tsx:28` khai báo `PaymentSchemeLoanConfig | null`, thiếu `| undefined` so với `PaymentScheme["loanConfig"]`).
- Post `#39`: `@admin-sales-policy-ui` cập nhật `SchemeLoanConfigSection.tsx:28` sang `PaymentSchemeLoanConfig | null | undefined` (không dùng `as any`/`@ts-ignore`), giữ nguyên số dòng `216L` / `370L`. Sau đó toàn bộ chuỗi kiểm chứng `typecheck` → `lint` → `test` (`128/128`) → `build` → `seo:release-check` đạt `PASS` 100%.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
  - Lưu ý nhỏ mang tính đối chiếu tài liệu: trong `spec.md` có nhắc `canWrite / canDelete` cho `PoiTableList.tsx`, tuy nhiên mã gốc `PoisManagerClient.tsx` ở `HEAD` chỉ nhận prop `canWrite` (không có prop `canDelete`, dùng `canWrite` để khóa cả nút Thêm, Sửa và Xóa), và bản tách đã bảo toàn chính xác hợp đồng prop này (`PoisManagerClientProps` không bị đổi breaking).
  - `SchemeInstallmentsSection.tsx` hiện ở mức `501L` (chứa trọn bộ sinh nhanh đợt lặp + bảng 10 cột với 4 kiểu mốc thời gian); `spec.md` chỉ đặt ngưỡng `< 450L` cho `SalesPolicyEditorDialog.tsx` (`370L` — đạt).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - Đối chiếu logic nút chọn duy nhất cột checkbox `HĐMB` (`handleToggleContractSigningMilestone` tại `SchemeInstallmentsSection.tsx:74-88`) và phần Live Preview 5 cột (`SchemeLivePreviewCard.tsx:110-195`) để đảm bảo trải nghiệm thao tác tương đương 100% khi chuyển đổi giữa `EARLY_PAYMENT` và các loại phương án khác.
  - Xác nhận cách tách `EditorialAndLifestyleSection.tsx` (Mục 1 gồm mô tả + lifestyle tags + giá/vị trí) và `RiskAndDisclosureSection.tsx` (Mục 3 gồm ưu/nhược điểm + `notSuitableFor` + analyst/reviewer + disclosure) bám sát cấu trúc 4 accordion section thực tế của `ProjectQualityEditor.tsx` trong `HEAD`.
