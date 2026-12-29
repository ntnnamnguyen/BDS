# EXECUTION REPORT: Nâng cấp SEO P1 — Khối Hỏi–Đáp Thực Chiến (Q&A) End-to-End cho Trang Dự án (/projects/[slug])

> **SPEC nguồn:** `specs/2026-12-29-project-seo-p1-faq/spec.md`
> **Ngày hoàn tất:** `2026-12-29 17:16`
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon planner + Execution executor)`
> - Verifier (`@verifier`): `VERIFIED — Gemini Hands audit độc lập trên git diff, 22/22 file OWNS, checklist Mục 6 & tái chạy pnpm typecheck/lint/test/seo:release-check (2026-12-30)`
> **Kết luận tổng thể:** `PASS (VERIFIED)`

---

## 1. Danh sách file đã thay đổi (đối chiếu với 22 file `OWNS`)

*(Mọi đường dẫn tương đối từ gốc repo `BDS`, số dòng `1-based` lấy trực tiếp từ `wc -l` và `git diff -U0`; tổng cộng `3` file tạo mới `374` dòng + `19` file sửa `+609 / -7` dòng.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/faq.ts` | `@orchestrator` | `L1-L72` *(file mới, 72 dòng)* | Pure leaf SSOT: hằng số (`MAX_PROJECT_FAQ_ITEMS = 8`, Q `5–240`, A `10–1500`), `ProjectFaqItem`, `normalizeProjectFaqKey`, `normalizeProjectFaq` (NFC + trim + collapse space + dedupe + cap 8), `cleanDraftFaqRowsForSubmit` | `Có` |
| `web/src/features/projects/schemas.ts` | `@orchestrator` | `L16-L23`, `L741-L772`, `L778-L788`, `L1045` | Thêm `projectFaqItemSchema`, `projectFaqItemInputSchema`, mở rộng `projectAnalysisSchema` (`.optional()`, giữ backward-compat), export `projectAnalysisInputSchema` và nối vào `updateProjectMetadataInputSchema` | `Có` |
| `web/src/server/projects/projects.serialization.ts` | `@orchestrator` | `L5`, `L292-L304` | Import `normalizeProjectFaq`, chuẩn hóa `metadata.analysis.faq` trong `normalizeEditorMetadata` (bỏ key `faq` khi rỗng, giữ nguyên `Prisma.DbNull` khi `null`) | `Có` |
| `web/src/lib/seo/json-ld.ts` | `@orchestrator` | `L8`, `L450-L474` | Export `createProjectFaqSchema(project)` tách biệt khỏi `RealEstateListing`, xuất `FAQPage` kèm `#project-faq` và chú thích Google thu hẹp FAQ rich results từ 08/2023 | `Có` |
| `web/src/lib/seo/geo-markdown.ts` | `@orchestrator` | `L18`, `L656-L673`, `L864` | Thêm `sanitizeFaqAnswerForMarkdown` (escape `#` đầu dòng) và `pushProjectFaqSection`, gọi trong `renderProjectMarkdown` ngay sau `pushAnalysisAndYieldSection` | `Có` |
| `web/src/lib/mcp/internal-tool-schemas.ts` | `@orchestrator` | `L19-L25`, `L109-L125` | Bổ sung `faq` (thuần object/string/array, không `.describe()` con) vào `mcpProjectMetadataWireSchema.shape.analysis` | `Có` |
| `web/src/lib/mcp/internal-resources.ts` | `@orchestrator` | `L16-L22`, `L160-L176` | Bổ sung `analysisFaqSpec` vào `PROJECT_COMPLETENESS_SPEC` kèm `overwriteWarning` nhắc AI giữ nguyên `analysis.faq` khi patch `metadata.analysis` | `Có` |
| `web/src/server/mcp/public-tools-discovery.ts` | `@orchestrator` | `L24`, `L299` | Trả thêm trường top-level `faq: normalizeProjectFaq(project.analysis?.faq)` trong `get_project_dossier` | `Có` |
| `web/src/features/projects/components/detail/ProjectFaqSection.tsx` | `@orchestrator` | `L1-L68` *(file mới, 68 dòng)* | Pure Server Component, native `<details>` (mục đầu mở sẵn, `list-none [&::-webkit-details-marker]:hidden`), `text-tlc-body`, `break-words`, token Editorial v4 | `Có` |
| `web/src/features/projects/components/ProjectDetailView.tsx` | `@orchestrator` | `L18`, `L24`, `L107`, `L132-L134`, `L246-L247` | Gắn `#project-faq` sau `#project-detail-tabs` trong `quickNavItems` và render `<ProjectFaqSection>` giữa `<ProjectDetailTabs>` và `<ProjectRelatedResourcesSection>` | `Có` |
| `web/src/app/(public)/projects/[slug]/page.tsx` | `@orchestrator` | `L22`, `L147-L149`, `L157`, `L163-L168` | Xuất thêm thẻ `<script type="application/ld+json">` cho `createProjectFaqSchema(project)` khi đủ điều kiện `shouldEmitStructuredListing && faqSchema` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/ProjectFaqEditorSection.tsx` | `@orchestrator` | `L1-L234` *(file mới, 234 dòng)* | Client Component `"4. Hỏi – Đáp thực chiến (Q&A)"`: thêm/sửa/di chuyển lên-xuống/xóa, đếm `X/8`, cảnh báo inline nhập dở / quá ngắn / trùng câu hỏi | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx` | `@orchestrator` | `L8`, `L23`, `L51`, `L75`, `L88`, `L186-L192`, `L194` | Gắn `faq: ProjectFaqItem[]` vào `ProjectQualityDraft`, `SECTION_NAV`, `sections`, render `<ProjectFaqEditorSection>`, đổi mục SEO sang `"5. SEO, Thứ tự hiển thị & Giá trị độc bản"` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/project-metadata.ts` | `@orchestrator` | `L2-L5`, `L77`, `L100-L101`, `L134` | Khởi tạo `faq: normalizeProjectFaq(...)` và build payload bằng `cleanDraftFaqRowsForSubmit(quality.faq)` | `Có` |
| `web/src/features/projects/actions.ts` | `@orchestrator` | `L4`, `L82-L84`, `L89` | Import `ZodError` từ `"zod"` và trả `error.issues[0]?.message` trong `saveProjectPageAction` thay vì nuốt lỗi | `Có` |
| `web/src/lib/mocks/projects.ts` | `@orchestrator` | `L121-L137` | Bổ sung 3 câu Q&A thực chiến vào `analysis.faq` của mock `starlake-the-prime-k8ct1` | `Có` |
| `web/scripts/test-domain-services.ts` | `@orchestrator` | `L31-L35`, `L7955-L8063` | Unit tests cho `normalizeProjectFaq`, `cleanDraftFaqRowsForSubmit`, backward-compat `projectAnalysisSchema` và bounds của `updateProjectMetadataInputSchema` | `Có` |
| `web/scripts/test-geo-contracts.ts` | `@orchestrator` | `L27`, `L1092-L1157` | Test #12 cho `createProjectFaqSchema` (`null` / `FAQPage` kèm `#project-faq`, tách khỏi `RealEstateListing`) và `renderProjectMarkdown` (sanitize `#` đầu dòng) | `Có` |
| `web/scripts/test-layout-contracts.mjs` | `@orchestrator` | `L792-L846` | Static contracts cho `ProjectFaqSection.tsx` (Editorial v4, pure Server Component, cấm token cấm) và thứ tự `#project-faq` trong `ProjectDetailView.tsx` | `Có` |
| `web/scripts/test-admin-contracts.mjs` | `@orchestrator` | `L1604-L1657` | Static contracts cho `ProjectQualityEditor.tsx`, `project-metadata.ts`, `actions.ts` (`ZodError`) và `projects.serialization.ts` | `Có` |
| `web/scripts/test-internal-mcp-contracts.ts` | `@orchestrator` | `L38-L41`, `L45`, `L1198-L1275` | Tests cho `updateProjectDraftInputSchema` (`analysis.faq`), ngân sách `tools/list` (`zodToMcpInputSchema`, `< 18,500` ký tự), và `overwriteWarning` trong `project-completeness` | `Có` |
| `web/scripts/test-public-mcp-contracts.ts` | `@orchestrator` | `L842-L853` | Static contract kiểm tra `public-tools-discovery.ts` import `normalizeProjectFaq` và trả `faq` top-level trong `get_project_dossier` | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(toàn bộ 22/22 file trong `git status --short` khớp danh sách `OWNS`, cộng thư mục báo cáo `specs/2026-12-29-project-seo-p1-faq/`).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0`, `Generated Prisma Client (7.10.1)`, `cf workers types`, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0`, `eslint` 0 errors |
| `pnpm test` | `PASS` | `Exit code 0`, **258/258 tests passed** trên **18 suite** (`fail: 0`, `skipped: 0`, tăng +6 test mới từ 252); `INTERNAL_MCP_TOOLS_LIST_CHARS=16721` (`< 18500`) |
| `pnpm build` | `PASS` | `Exit code 0`, `Build complete.` (`✓ built in 1.85s` / `2.51s` / `2.42s` / `3.42s` / `1.75s`) |
| `pnpm seo:release-check` | `PASS` | `Exit code 0`, `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(Playwright Chromium)* | `PASS` | `Exit code 0`, `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)`, `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Zero-migration (tái sử dụng cột JSON `Project.analysis`) |

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Lệnh:** `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check`
- **Trang đã kiểm tra:** 10 route mặc định gồm `/`, `/projects`, `/projects/starlake-the-prime-k8ct1` (đã có `<ProjectFaqSection />` với 3 câu Q&A mẫu), `?tab=financial-lab`, `?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`.
- **Console errors / hydration errors:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | 10/10 route đạt toàn bộ bất biến vật lý, không tràn ngang |
| `480px` | `PASS` | `PASS` | 10/10 route đạt toàn bộ bất biến vật lý |
| `1440px` | `PASS` | `PASS` | 10/10 route đạt toàn bộ bất biến vật lý |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (chỉ thêm 6 test mới, 0 test bị xóa hoặc nới lỏng).
- [x] Không thêm `.skip` / `.todo` / tắt check (`git diff | grep -E "^\+.*(skip|todo|@ts-ignore|@ts-expect-error|eslint-disable|as any)"` → `ANTI_GAMING_DIFF_CLEAN`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Đã đối chiếu trực tiếp 22/22 file path + số dòng ở Mục 1 với `wc -l` và `git diff -U0`.

**Ghi chú các lỗi gặp & đã khắc phục trong quá trình thực thi:**
1. `edit_file` lần đầu trên `web/src/lib/seo/json-ld.ts` khớp 2 vị trí `provider: { "@id": ... }` nên chèn thừa 1 bản `createProjectFaqSchema` ở `L183` → đã gỡ bản trùng ngay trước khi chạy test.
2. `pnpm typecheck` lượt 1 báo 3 lỗi nhỏ (`ProjectFaqEditorSection.tsx:56` thiếu `if (!moved) return;` sau `splice`; `test-geo-contracts.ts:1101,1145` truyền 2 tham số thay vì object `{ project, activeSalesPolicy: null }` cho `renderProjectMarkdown`) → đã sửa và `typecheck` xanh ngay lượt 2.
3. Test mới trong `web/scripts/test-internal-mcp-contracts.ts` lượt 1 gọi `z.toJSONSchema(spec.inputSchema)` thô (chứa `$schema` thừa × 18 tools → `18,896` chars) thay vì `zodToMcpInputSchema` của pipeline `tools/list` thật → đã chuyển sang dùng `zodToMcpInputSchema` đúng contract; kết quả thật `INTERNAL_MCP_TOOLS_LIST_CHARS=16721 < 18500`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (thực thi đủ P1-1 đến P1-5 trên đúng 22 file `OWNS`).
- **Việc cần lưu ý / review thêm:**
  - Chưa nạp dữ liệu Q&A thực tế cho `Starlake The Prime - K8CT1` và `Maison Privée` trên D1/MCP thật (theo đúng mục Out-of-Scope của SPEC).
  - Trong `ProjectFaqEditorSection.tsx` dòng `key={\`faq-row-\${index}\`}` dùng chỉ số hàng; an toàn cho thao tác sửa/thêm/di chuyển đơn giản nhưng nếu về sau muốn giữ focus khi đổi chỗ nhanh có thể thêm client-side ephemeral key (không gửi xuống D1).
  - Không chạy `git commit` hay `pnpm deploy`.
