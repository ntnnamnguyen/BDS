# SPEC: Clean Code Đợt 4 — Tách nhỏ Admin UI Editors theo SRP (`SalesPolicyEditorDialog`, `ProjectQualityEditor`, `PoisManagerClient`)

> **Trạng thái:** `READY` *(Độc lập với Đợt 2 & Đợt 3; khuyến nghị commit sạch các đợt trước trước khi chạy)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` *(3 worker Helium tách biệt hoàn toàn + 1 `@verifier` model khác: Neon/Carbon)*
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ giao diện quản trị /admin/*)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | **`/swarm`** | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB → Server → UI)? | Orchestrator | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** 3 editor quản trị nằm ở 3 thư mục hoàn toàn độc lập (`sales-policies/`, `edit/_components/`, `admin/pois/_components/`), không đụng chung file nào. Dùng `/swarm` 3 worker `Helium` + 1 `@verifier` khác model (Neon/Carbon).

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Tách 3 component Admin lớn nhất (**đặc biệt `SalesPolicyEditorDialog.tsx` đang `1.720L` — component lớn nhất toàn dự án**) thành các sub-component rõ trách nhiệm, **giữ nguyên 100% hành vi, nhãn tiếng Việt, `aria-label`, validation Zod và cổng RBAC**:

1. **Lane 1 (`@admin-sales-policy-ui`) — `SalesPolicyEditorDialog.tsx` (`1.720L`, `SalesPolicyEditorForm` `1.543L`):**
   - Tách thành các section con cùng thư mục `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/`:
     - `PolicyVersionMetadataSection.tsx` *(NEW)*: mã phiên bản, tiêu đề, chi phí cơ hội, ngày hiệu lực, tài liệu gốc, ghi chú.
     - `SchemeDiscountsSection.tsx` *(NEW)*: danh sách chiết khấu (thêm/sửa/xóa).
     - `SchemeLoanConfigSection.tsx` *(NEW)*: cấu hình vay 2 ngưỡng (HTLS / LTV tối đa / ân hạn gốc / thả nổi / kỳ hạn / phí trả trước).
     - `SchemeInstallmentsSection.tsx` *(NEW)*: bộ sinh nhanh đợt lặp + bảng lịch đợt thanh toán (**bắt buộc giữ nguyên cột checkbox `HĐMB` (`Mốc ký HĐMB đợt ${idx + 1}`) ngay trước `KPBT` và `BG`, giữ `min-w-[840px]`**).
     - `SchemeLivePreviewCard.tsx` *(NEW)*: lưới 5 cột `sm:grid-cols-2 lg:grid-cols-5` hiển thị `Vốn TTS cần sẵn (≤ 60 ngày)` cho `EARLY_PAYMENT` hoặc `Vốn đến ký HĐMB` (kèm nguồn mốc `EXPLICIT` / `INFERRED_LABEL` / `FIRST_INSTALLMENT`) cho các gói khác.
   - Giữ `SalesPolicyEditorDialog.tsx` làm container quản lý state/submit và export nguyên vẹn `SalesPolicyEditorDialog`, `SalesPolicyEditorInitialData`, `SalesPolicyEditorSubmitPayload`.

2. **Lane 2 (`@admin-quality-ui`) — `ProjectQualityEditor.tsx` (`601L`):**
   - Tách vào `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/`:
     - `LegalDossierEditorSection.tsx` *(NEW)*: 6 cột mốc pháp lý & bằng chứng.
     - `EditorialAndLifestyleSection.tsx` *(NEW)*: phân tích ưu/nhược điểm, thông tin người phân tích/kiểm duyệt và tag phong cách sống.
     - `RiskAndDisclosureSection.tsx` *(NEW)*: `notSuitableFor` và công bố thương mại.
   - **Ràng buộc static-contract bắt buộc:** Giữ rõ các từ khóa/handler `legalDossier`, `notSuitableFor`, và preset/custom lifestyle tag tại `ProjectQualityEditor.tsx` (hoặc đảm bảo `test-admin-contracts.mjs:70,162-167,518-525` tiếp tục PASS mà không sửa test).

3. **Lane 3 (`@admin-pois-ui`) — `PoisManagerClient.tsx` (`660L`):**
   - Tách cùng thư mục `web/src/app/(admin)/admin/pois/_components/`:
     - `PoiFiltersToolbar.tsx` *(NEW)*: tìm kiếm & lọc nhóm/khu vực.
     - `PoiTableList.tsx` *(NEW)*: bảng POI và nút sửa/xóa (giữ cổng `canWrite` / `canDelete`).
     - `PoiEditorDialog.tsx` *(NEW)*: form tạo/sửa POI.
   - Giữ nguyên export `PoisManagerClient` và props interface (`test-admin-contracts.mjs:636-637`).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi bất kỳ Server Action, validation Zod, quy tắc RBAC, `audit_logs`, hay `policy-form-defaults.ts`.
- Không thay đổi giao diện Public, không sửa `web/scripts/**`, `web/prisma/**`.
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Mọi file tách ra trong Client Component phải giữ ranh giới client-safe (không value-import `@/server/`).
- [ ] **D1 & Prisma 7:** Không thay đổi DB schema hoặc queries.
- [x] **Bảo mật & RBAC:** Giữ nguyên toàn bộ cổng UI theo quyền (`canWrite`, `canPublish`, `canDeleteDraft`, `canDelete`); không bỏ sót validation client/Zod và giữ nguyên chặn `image/svg+xml` nếu chạm picker.
- [ ] **UI Editorial v4 & Layout v5:** Chỉ chỉnh Admin UI (giữ nguyên style `adminInputClass`, `adminCompactLabelClass`, `adminPrimaryButtonClass`, `adminSecondaryButtonClass` hiện có).
- [ ] **SEO & Editorial Gate:** Không ảnh hưởng route công khai hay sitemap.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** 3 làn hoàn toàn disjoint. Worker chỉ chạy check nhẹ scoped vào file mình sở hữu (`pnpm exec eslint <owned-files>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace**.

### Lane 1 — `@admin-sales-policy-ui`
- **OWNS:**
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/PolicyVersionMetadataSection.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeDiscountsSection.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeLoanConfigSection.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeInstallmentsSection.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SchemeLivePreviewCard.tsx` *(NEW)*
- **MUST NOT TOUCH:** `ProjectSalesPoliciesPanel.tsx`, `policy-form-defaults.ts`, mọi file ngoài `OWNS`.
- **DONE MEANS:** `SalesPolicyEditorDialog.tsx` giảm từ `1.720L` xuống `< 450L`, giữ nguyên 100% logic checkbox `HĐMB` duy nhất & Live Preview 5 cột, gửi `[done]` kèm `repo-relative` paths & `1-based` line counts.

### Lane 2 — `@admin-quality-ui`
- **OWNS:**
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/LegalDossierEditorSection.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/EditorialAndLifestyleSection.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/RiskAndDisclosureSection.tsx` *(NEW)*
- **MUST NOT TOUCH:** Mọi file ngoài `OWNS` (đặc biệt `web/scripts/test-admin-contracts.mjs`).
- **DONE MEANS:** `ProjectQualityEditor.tsx` giảm xuống `< 300L`, giữ nguyên toàn bộ field, validation và contract string, gửi `[done]` kèm `repo-relative` paths & `1-based` line counts.

### Lane 3 — `@admin-pois-ui`
- **OWNS:**
  - `web/src/app/(admin)/admin/pois/_components/PoisManagerClient.tsx`
  - `web/src/app/(admin)/admin/pois/_components/PoiFiltersToolbar.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/pois/_components/PoiTableList.tsx` *(NEW)*
  - `web/src/app/(admin)/admin/pois/_components/PoiEditorDialog.tsx` *(NEW)*
- **MUST NOT TOUCH:** `web/src/app/(admin)/admin/pois/page.tsx`, `web/src/server/pois/**`, mọi file ngoài `OWNS`.
- **DONE MEANS:** `PoisManagerClient.tsx` giảm xuống `< 300L`, giữ nguyên export & cổng quyền `canWrite`/`canDelete`, gửi `[done]` kèm `repo-relative` paths & `1-based` line counts.

### Verifier Lane — `@verifier` *(Bắt buộc model KHÁC với worker: Neon hoặc Carbon)*
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng toàn cục, ghi báo cáo vào `specs/2026-12-25-clean-code-wave-4-admin-ui-srp/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:** Xác nhận xanh 100% lệnh tại Mục 5 + đối chiếu Checklist Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy duy nhất một lần bởi `@verifier` trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [ ] **Không value-import `@/server/` trong Client Components:** Kiểm tra bằng `git grep -n 'from "@/server/'` trên 3 thư mục Admin vừa tách (chỉ cho phép `import type`).
- [ ] **Tất cả contract tests Admin pass nguyên vẹn:** `test-admin-contracts.mjs` (`22/22`) và `test-sales-policy-engine.ts` (`15/15`).
- [ ] **Ghi rõ số dòng trước/sau** của 3 file gốc (`SalesPolicyEditorDialog.tsx`, `ProjectQualityEditor.tsx`, `PoisManagerClient.tsx`) trong `report.md`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không chạm vào bất kỳ file nào trong `web/scripts/**`.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)`.
- [ ] **Không làm yếu cổng RBAC ở UI:** Không xóa các điều kiện `canWrite`, `canPublish`, `canDeleteDraft`, `canDelete`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` (thuộc SPEC này) đều khớp `OWNS`.
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng (`1-based`) và log lệnh trong `report.md` đều trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

*(Khuyến nghị chạy sau khi đã commit sạch các thay đổi trước đó)*

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-25-clean-code-wave-4-admin-ui-srp/spec.md theo quy trình của skill run-spec.
Chia đúng 3 lane code theo Mục 4 (@admin-sales-policy-ui, @admin-quality-ui, @admin-pois-ui) trên worker Helium, giữ báo cáo [done] ngắn gọn để tiết kiệm quota.
Pin @verifier chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong web/ ở bước cuối (không để nhiều worker chạy pnpm build song song), kiểm tra chống gian lận theo Mục 6, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-25-clean-code-wave-4-admin-ui-srp/report.md.
```
