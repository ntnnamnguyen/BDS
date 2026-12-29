# SPEC: Nâng cấp SEO P1 — Khối Hỏi–Đáp Thực Chiến (Q&A) End-to-End cho Trang Dự án (/projects/[slug])

> **Trạng thái:** `DONE` *(VERIFIED 2026-12-30 — đã hoàn tất 22/22 file `OWNS`, `258/258` tests, `INTERNAL_MCP_TOOLS_LIST_CHARS=16721`, `build`, `seo:release-check` & `60/60` `pnpm layout:check` pass; xem `report.md`)*
> **Ngày tạo:** `2026-12-29`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Leaf Helper → Zod Schema → SEO/GEO/MCP → Public & Admin UI → Mock & Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** 5 hạng mục P1 có phụ thuộc tuần tự chặt chẽ từ tầng Pure Leaf Helper (`faq.ts`) → Zod Schema & Serialization (`schemas.ts`, `projects.serialization.ts`) → SEO/GEO/Dual MCP (`json-ld.ts`, `geo-markdown.ts`, `internal-tool-schemas.ts`, `internal-resources.ts`, `public-tools-discovery.ts`) → Public & Admin UI + Server Action (`ProjectFaqSection.tsx`, `ProjectDetailView.tsx`, `projects/[slug]/page.tsx`, `ProjectFaqEditorSection.tsx`, `ProjectQualityEditor.tsx`, `project-metadata.ts`, `actions.ts`) → Mock & 6 bộ kiểm thử hợp đồng. Chạy 1 luồng **Orchestrator (Neon + Helium)** đảm bảo đồng nhất type/contract và không xảy ra xung đột artifact.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Bổ sung khối **Hỏi–Đáp thực chiến (Q&A)** end-to-end cho trang chi tiết dự án `/projects/[slug]` để phục vụ nhóm truy vấn câu hỏi dài (People Also Ask, pháp lý, phí ẩn, dòng tiền, rủi ro) và tối ưu trích dẫn cho AI Search (`OAI-SearchBot`, `PerplexityBot`) mà **không cần SQL migration** nhờ tái sử dụng cột JSON sẵn có `Project.analysis` trên D1 (`web/src/server/projects/projects.serialization.ts` đã tự động persist toàn bộ `analysis` qua `JSON_NULLABLE_METADATA_KEYS`):

#### P1-1. Mô hình dữ liệu Zero-Migration, Pure SSOT Helper & Chuẩn hóa tầng ghi D1
1. **`web/src/features/projects/faq.ts` *(tạo mới — pure leaf module, không import `zod` hay `server-only`)*:**
   - Export các hằng số SSOT:
     - `MAX_PROJECT_FAQ_ITEMS = 8`
     - `PROJECT_FAQ_QUESTION_MIN_CHARS = 5`
     - `PROJECT_FAQ_QUESTION_MAX_CHARS = 240`
     - `PROJECT_FAQ_ANSWER_MIN_CHARS = 10`
     - `PROJECT_FAQ_ANSWER_MAX_CHARS = 1_500`
   - Export type `ProjectFaqItem = { question: string; answer: string }`.
   - Export `normalizeProjectFaq(items: readonly Partial<ProjectFaqItem>[] | null | undefined): ProjectFaqItem[]`:
     - Chuẩn hóa Unicode NFC, gộp khoảng trắng thừa ở `question` (`trim().replace(/\s+/g, " ")`), `trim()` ở `answer`.
     - Loại bỏ mọi mục thiếu `question` hoặc thiếu `answer`.
     - Khử trùng lặp không phân biệt hoa/thường theo `question` (chuẩn NFC + `toLowerCase()`).
     - Cắt tối đa `MAX_PROJECT_FAQ_ITEMS` (8 mục).
   - Export `cleanDraftFaqRowsForSubmit(items: readonly ProjectFaqItem[]): ProjectFaqItem[]`:
     - Chỉ loại bỏ dòng trống hoàn toàn cả `question` lẫn `answer`.
     - **Giữ nguyên** các dòng đang nhập dở (có Q thiếu A, có A thiếu Q, hoặc chưa đạt độ dài tối thiểu) để Zod trả lỗi tiếng Việt rõ ràng khi Admin bấm Lưu, tuyệt đối không im lặng làm mất chữ người biên tập đã gõ.
2. **`web/src/features/projects/schemas.ts`:**
   - Import hằng số & type từ `@/features/projects/faq` (không tạo dependency vòng).
   - Export `projectFaqItemSchema` (read-compat cho dữ liệu cũ/đã lưu):
     - `question: z.string().trim().min(1).max(PROJECT_FAQ_QUESTION_MAX_CHARS)`
     - `answer: z.string().trim().min(1).max(PROJECT_FAQ_ANSWER_MAX_CHARS)`
   - Export `projectFaqItemInputSchema` (write-strict cho Admin/save):
     - `question: z.string().trim().min(PROJECT_FAQ_QUESTION_MIN_CHARS, "...").max(PROJECT_FAQ_QUESTION_MAX_CHARS, "...")`
     - `answer: z.string().trim().min(PROJECT_FAQ_ANSWER_MIN_CHARS, "...").max(PROJECT_FAQ_ANSWER_MAX_CHARS, "...")`
   - Mở rộng `projectAnalysisSchema` thêm:
     - `faq: z.array(projectFaqItemSchema).max(MAX_PROJECT_FAQ_ITEMS).optional()`
     - Dùng `.optional()`, **không** dùng `.default([])` để giữ tương thích ngược 100% với mọi row D1, fixture và snapshot `ProjectAnalysis` cũ chưa có trường `faq`.
   - Export `projectAnalysisInputSchema = projectAnalysisSchema.extend({ faq: z.array(projectFaqItemInputSchema).max(MAX_PROJECT_FAQ_ITEMS).optional() })`.
   - Trong `updateProjectMetadataInputSchema`, đổi `analysis` sang `projectAnalysisInputSchema.nullable().optional()`.
3. **`web/src/server/projects/projects.serialization.ts`:**
   - Import `normalizeProjectFaq` từ `@/features/projects/faq`.
   - Trong `normalizeEditorMetadata` (khi `metadata.analysis` được truyền và khác `null`): chuẩn hóa `metadata.analysis.faq` qua `normalizeProjectFaq` sau khi Zod input đã pass; nếu kết quả rỗng thì loại bỏ key `faq` khỏi object `analysis` ghi xuống D1 để dữ liệu lưu trữ (từ cả Admin UI lẫn Internal MCP) khớp 100% với dữ liệu hiển thị công khai và không bị lệch số lượng khi trùng câu hỏi.

#### P1-2. SEO Semantic Markup, GEO Markdown & Dual MCP
1. **`web/src/lib/seo/json-ld.ts`:**
   - Export `createProjectFaqSchema(project: ProjectDetail)`:
     - Chuẩn hóa qua `normalizeProjectFaq(project.analysis?.faq)`; trả `null` nếu mảng rỗng.
     - Trả Schema.org `FAQPage` (`@context: "https://schema.org"`, `@type: "FAQPage"`, `url: absoluteUrl(\`/projects/\${project.slug}#project-faq\`)`, `mainEntity` gồm các `Question` có `acceptedAnswer: { "@type": "Answer", text: item.answer }`) khớp nguyên văn với nội dung hiển thị công khai trên trang.
     - Giữ tách biệt hoàn toàn với `createProjectListingSchema` (không nhúng `FAQPage` vào `RealEstateListing` để bảo toàn assertion `!serialized.includes('"FAQPage"')` ở `test-geo-contracts.ts`).
     - Ghi rõ chú thích kỹ thuật: Google đã thu hẹp FAQ rich results xuống chỉ còn các trang chính phủ/y tế uy tín từ **tháng 08/2023**, nên `FAQPage` ở đây phục vụ ngữ nghĩa Schema.org cho AI Search / Knowledge Graph / People Also Ask — **không** kỳ vọng rich result từ Google Search.
2. **`web/src/lib/seo/geo-markdown.ts`:**
   - Thêm helper nội bộ `pushProjectFaqSection(lines: string[], project: ProjectDetail): void`, gọi ngay sau `pushAnalysisAndYieldSection(lines, project)` trong `renderProjectMarkdown`.
   - Khi `normalizeProjectFaq(project.analysis?.faq)` có `>= 1` mục, xuất `## Câu hỏi thường gặp · ${project.name}` kèm từng mục `### ${item.question}` và đoạn trả lời Markdown sạch (ẩn gọn hoàn toàn nếu không có FAQ).
   - Sanitize các dòng bắt đầu bằng `#` trong `item.answer` (escape `\\#` hoặc loại cú pháp heading đầu dòng) để câu trả lời nhiều dòng không làm gãy cấu trúc mục lục Markdown khi `renderLlmsFullMarkdown` chạy `demoteMarkdownHeadings`.
3. **`web/src/lib/mcp/internal-tool-schemas.ts`:**
   - Import các hằng số từ `@/features/projects/faq` (pure leaf, không kéo cả `schemas.ts`).
   - Mở rộng `mcpProjectMetadataWireSchema.shape.analysis` (`analysis` trong `mcpProjectMetadataWireSchema`, hiện tại `L96-L104`) thêm:
     - `faq: z.array(z.object({ question: z.string().trim().min(PROJECT_FAQ_QUESTION_MIN_CHARS).max(PROJECT_FAQ_QUESTION_MAX_CHARS), answer: z.string().trim().min(PROJECT_FAQ_ANSWER_MIN_CHARS).max(PROJECT_FAQ_ANSWER_MAX_CHARS) })).max(MAX_PROJECT_FAQ_ITEMS).optional()`
   - Giữ thuần object/string/array (không `.transform`, không `.superRefine`, **không** thêm `.describe(...)` dài cho từng field con `question`/`answer`) để bảo toàn tương thích `z.toJSONSchema` và giữ nguyên biên độ an toàn `< 18,500` ký tự của `tools/list`.
4. **`web/src/lib/mcp/internal-resources.ts`:**
   - Bổ sung mô tả trường tùy chọn `analysis.faq` vào `PROJECT_COMPLETENESS_SPEC` (`hosochungcu://specs/project-completeness`): không bắt buộc để qua completeness gate; tối đa 8 mục; độ dài câu hỏi 5–240 ký tự, câu trả lời 10–1.500 ký tự; ưu tiên câu hỏi thực chiến vùng Xanh (pháp lý, phí vận hành ẩn, dòng tiền sau ân hạn, tiến độ, rủi ro thanh khoản); **và cảnh báo rõ** `update_project_draft` ghi đè nguyên object `metadata.analysis` nên AI Agent bắt buộc giữ nguyên `analysis.faq` hiện có khi chỉ cập nhật `pros`/`cons`/`notSuitableFor`.
5. **`web/src/server/mcp/public-tools-discovery.ts`:**
   - Trong tool `get_project_dossier`, trả thêm trường top-level `faq: normalizeProjectFaq(project.analysis?.faq)` song song với `analysis: project.analysis ?? null` để AI agent đọc trực tiếp Q&A đã chuẩn hóa.

#### P1-3. Giao diện Public Q&A tối ưu SEO & Copy Minimalism
1. **`web/src/features/projects/components/detail/ProjectFaqSection.tsx` *(tạo mới — pure Server Component, 0 client JS, 0 hydration risk)*:**
   - Props: `{ projectName: string; items: readonly ProjectFaqItem[] }`.
   - Gọi phòng vệ `const normalizedItems = normalizeProjectFaq(items);` (idempotent, đảm bảo không bao giờ trùng React `key={item.question}` kể cả khi caller truyền mảng chưa chuẩn hóa); tự trả `null` nếu `normalizedItems.length === 0`.
   - Render `<section id="project-faq" aria-labelledby="project-faq-heading" data-project-faq="true" className="scroll-mt-24 border-t border-tlc-border bg-tlc-canvas px-4 py-8 sm:px-6 sm:py-10 lg:px-8">` chứa khung `mx-auto max-w-7xl`.
   - `<h2 id="project-faq-heading">` hiển thị `trimmedName ? \`Câu hỏi thực tế · \${trimmedName}\` : "Câu hỏi thực tế về dự án"` kèm `min-w-0 break-words font-heading`.
   - Danh sách các thẻ native `<details key={item.question} open={index === 0} className="group rounded-[4px] border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">`:
     - Mục đầu mở sẵn (`open={index === 0}`) giúp người mua quét nhanh; toàn bộ câu hỏi & trả lời vẫn nằm nguyên trong SSR HTML để Googlebot/AI đọc sạch, đồng thời gọn trên Mobile `393px`.
     - `<summary>` bắt buộc ẩn disclosure marker native của Chromium/Safari bằng `flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden`, chứa `<h3>` (`min-w-0 break-words`) + icon `ChevronDown` từ `lucide-react` (`shrink-0 transition-transform group-open:rotate-180`, `aria-hidden="true"`).
     - Nội dung trả lời dùng `break-words leading-relaxed whitespace-pre-line text-tlc-body` để đạt tương phản AA/AAA trên cả Light & Dark Mode (tuyệt đối không dùng `.metric-value` cho đoạn văn tự do).
   - Tuân thủ 100% Editorial v4: chỉ token `--tlc-*`, bo góc `rounded-[4px]` (cấm `rounded-full`, cấm `bg-white`, cấm `text-white` cứng).
2. **`web/src/features/projects/components/ProjectDetailView.tsx`:**
   - Tính `const faqItems = normalizeProjectFaq(project.analysis?.faq);`.
   - Bổ sung `{ href: "#project-faq", label: "Hỏi đáp", highlight: false }` vào `quickNavItems` **ngay sau `#project-detail-tabs`** (khớp thứ tự cuộn thực tế `Tabs → FAQ → Related Resources`) khi `faqItems.length > 0`.
   - Render `<ProjectFaqSection projectName={project.name} items={faqItems} />` ngay giữa `<ProjectDetailTabs />` và `<ProjectRelatedResourcesSection />`.
3. **`web/src/app/(public)/projects/[slug]/page.tsx`:**
   - Gọi `const faqSchema = createProjectFaqSchema(project);`.
   - Xuất thêm thẻ `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }} />` khi `!isApiMockFallbackEnabled() && isProjectComplete(project) && faqSchema !== null`.

#### P1-4. Giao diện Admin Editor & Server Action cho Q&A
1. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/ProjectFaqEditorSection.tsx` *(tạo mới — `"use client"`)*:**
   - Tái sử dụng `ProjectQualitySection` với tiêu đề **`"4. Hỏi – Đáp thực chiến (Q&A)"`**, `adminCompactLabelClass`, `adminSubtleInputClass`.
   - Props: `{ value: ProjectFaqItem[]; open: boolean; onToggle: () => void; onChange: (faq: ProjectFaqItem[]) => void }`.
   - Hỗ trợ: thêm câu hỏi (khóa nút khi đạt `MAX_PROJECT_FAQ_ITEMS = 8`), chỉnh `question` và `answer`, di chuyển lên/xuống, xóa dòng, hiển thị bộ đếm `X/8 câu hỏi`.
   - Hiển thị cảnh báo inline cho từng dòng nhập dở, chưa đủ độ dài tối thiểu (`PROJECT_FAQ_QUESTION_MIN_CHARS = 5` / `PROJECT_FAQ_ANSWER_MIN_CHARS = 10`), hoặc **trùng câu hỏi** (so sánh chuẩn NFC không phân biệt hoa/thường để biên tập viên biết trước khi tầng ghi khử trùng lặp).
2. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx`:**
   - Import `ProjectFaqItem` từ `@/features/projects/faq` và `ProjectFaqEditorSection`.
   - Thêm `faq: ProjectFaqItem[]` vào `ProjectQualityDraft`.
   - Thêm `["faq", "Hỏi – Đáp"]` vào `SECTION_NAV` (giữa `assessment` và `seoAndDisplay`).
   - Thêm `faq: value.faq.length > 0` vào state `sections`.
   - Render `<ProjectFaqEditorSection value={value.faq} open={sections.faq} onToggle={() => toggleSection("faq")} onChange={(faq) => onChange({ faq })} />` ngay sau `<RiskAndDisclosureSection />`.
   - Đổi số thứ tự tiêu đề mục SEO ngay bên dưới từ `"4. SEO, Thứ tự hiển thị & Giá trị độc bản"` sang **`"5. SEO, Thứ tự hiển thị & Giá trị độc bản"`** để giữ mạch đánh số 1 → 5 nhất quán.
3. **`web/src/app/(admin)/admin/projects/[id]/edit/_components/project-metadata.ts`:**
   - Import `cleanDraftFaqRowsForSubmit`, `normalizeProjectFaq` từ `@/features/projects/faq`.
   - Trong `createInitialQualityDraft`: khởi tạo `faq: normalizeProjectFaq(project.analysis?.faq)`.
   - Trong `buildProjectMetadataPayload`: tính `const submittedFaq = cleanDraftFaqRowsForSubmit(quality.faq);` và gán `...(submittedFaq.length > 0 ? { faq: submittedFaq } : {})` bên trong `analysis`.
4. **`web/src/features/projects/actions.ts`:**
   - Trong `saveProjectPageAction`: khi `parseUpdateProjectEditorInput(input)` ném `ZodError` (import `ZodError` từ `"zod"`), trích xuất thông báo lỗi cụ thể `error.issues[0]?.message` (nếu có) thay vì nuốt lỗi bằng `catch {}` và trả chuỗi chung chung — đảm bảo lỗi tiếng Việt của `projectFaqItemInputSchema` hiển thị rõ trên toast Admin.

#### P1-5. Dữ liệu Mock & 6 Bộ Kiểm Thử Hành Vi / Hợp Đồng
1. **`web/src/lib/mocks/projects.ts`:**
   - Thêm 3 mục Q&A thực chiến (pháp lý 6 mốc, chi phí ẩn & vận hành, áp lực dòng tiền sau ân hạn) vào `analysis.faq` của dự án mock `starlake-the-prime-k8ct1` để `pnpm layout:check` kiểm chứng vật lý `<ProjectFaqSection />` trên đủ 6 tổ hợp viewport/theme.
2. **`web/scripts/test-domain-services.ts`:**
   - Import `cleanDraftFaqRowsForSubmit`, `MAX_PROJECT_FAQ_ITEMS`, `normalizeProjectFaq` từ `@/features/projects/faq` và `updateProjectMetadataInputSchema` từ `@/features/projects/schemas`.
   - Kiểm chứng: `normalizeProjectFaq` (chuẩn hóa khoảng trắng, NFC, bỏ dòng rỗng, khử trùng lặp không phân biệt hoa/thường, cắt tối đa 8 mục); `cleanDraftFaqRowsForSubmit` (chỉ bỏ dòng trống hoàn toàn, giữ dòng nhập dở để Zod báo lỗi); `projectAnalysisSchema` vẫn parse thành công dữ liệu cũ không có `faq`; `updateProjectMetadataInputSchema` từ chối câu hỏi `< 5` ký tự, câu trả lời `< 10` ký tự hoặc `> 8` mục.
3. **`web/scripts/test-geo-contracts.ts`:**
   - Import `createProjectFaqSchema` từ `@/lib/seo/json-ld`.
   - Kiểm chứng: `createProjectFaqSchema` trả `null` khi không có FAQ và trả `FAQPage` đúng `url` (`#project-faq`) + `mainEntity` khi có FAQ (giữ nguyên assertion `!serialized.includes('"FAQPage"')` trên `RealEstateListing`); `renderProjectMarkdown` xuất `## Câu hỏi thường gặp · ...` khi có FAQ, sanitize dòng bắt đầu bằng `#` trong câu trả lời, và ẩn gọn khi không có.
4. **`web/scripts/test-layout-contracts.mjs`:**
   - Kiểm tra static contract Editorial v4 cho `ProjectFaqSection.tsx` (`data-project-faq`, `project-faq-heading`, `<details`, `list-none`, `text-tlc-body`, `break-words`, `normalizeProjectFaq`, cấm `rounded-full`, cấm `bg-white`, cấm `text-white`, cấm `.metric-value`).
   - Kiểm tra `ProjectDetailView.tsx` nối `#project-faq` sau `#project-detail-tabs` và render `<ProjectFaqSection`.
5. **`web/scripts/test-admin-contracts.mjs`:**
   - Kiểm tra `ProjectQualityEditor.tsx` gắn `ProjectFaqEditorSection` / `faq` và đánh số mục 5 cho SEO; `project-metadata.ts` xử lý `normalizeProjectFaq` + `cleanDraftFaqRowsForSubmit`; `actions.ts` trích xuất message từ `ZodError`; và `projects.serialization.ts` gọi `normalizeProjectFaq` trong `normalizeEditorMetadata`.
6. **`web/scripts/test-internal-mcp-contracts.ts`:**
   - Kiểm tra `updateProjectDraftInputSchema` chấp nhận `metadata.analysis.faq` hợp lệ, từ chối câu hỏi/trả lời quá ngắn hoặc `> 8` mục; `tools/list` (`z.toJSONSchema`) vẫn xuất schema hợp lệ và nằm trong ngân sách `< 18,500` ký tự; `hosochungcu://specs/project-completeness` chứa tài liệu `analysis.faq` và cảnh báo giữ nguyên `faq` khi patch `metadata.analysis`.
7. **`web/scripts/test-public-mcp-contracts.ts`:**
   - Kiểm tra static contract (đọc file nguồn qua `readWebFile`, không runtime-import module `server-only`) xác nhận `src/server/mcp/public-tools-discovery.ts` import `normalizeProjectFaq` và trả về trường top-level `faq: normalizeProjectFaq(project.analysis?.faq)` trong handler `get_project_dossier`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không tạo trang đích khu vực `/areas/[areaKey]` (**Đợt P2** — chỉ mở khi mỗi khu vực đạt tối thiểu `>= 3` dự án `PUBLISHED` kèm bài phân tích khu vực để tránh Thin Content).
- Không sửa `web/prisma/schema.prisma`, không thêm SQL migration, không cài package mới vào `web/package.json`.
- Không sửa `ProjectPageEditorClient.tsx` (state `quality` giữ nguyên hành vi đồng bộ hiện hữu của editor sau khi lưu).
- Không đưa `analysis.faq` thành điều kiện bắt buộc trong `isProjectComplete` (tránh làm noindex hoặc rớt gate các dự án đang `PUBLISHED` chưa có FAQ; Q&A là nâng cấp khuyến nghị).
- Không sửa dữ liệu dự án thật trên D1/MCP (K8CT1, Maison Privée) trong lượt code này — việc biên tập Q&A thực hiện sau khi SPEC được nghiệm thu.
- Không sửa `.agents/skills/` trong lượt code này.
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`; `params`/`searchParams` Next.js 16 luôn `await`.
- [x] **D1 & Prisma 7:** Không sửa `web/prisma/schema.prisma` hay thêm migration; lưu `analysis.faq` đã chuẩn hóa (`normalizeProjectFaq`) trong cột JSON `Project.analysis` sẵn có (0 thay đổi truy vấn DB).
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng auth, RBAC, Turnstile hay upload media.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; cấm `text-white` cứng, cấm `bg-white`; bo góc `rounded-[4px]` (cấm `rounded-full` trên nút/tem chữ); `Copy Minimalism` (native `<details>` mở sẵn mục 1, ẩn marker native `list-none [&::-webkit-details-marker]:hidden`, gọn trên `393px`); dùng `text-tlc-body` cho câu trả lời để đảm bảo tương phản AA/AAA; `min-w-0 break-words` cho câu hỏi/trả lời dài, không gắn `.metric-value` vào đoạn văn tự do; không sửa `<h1>` công khai.
- [x] **SEO & Editorial Gate:** Giữ nguyên `isProjectComplete`, `isPostIndexable`, `serializeJsonLd`, SSR `ProjectDetailTabs`, và `robots: { index: false }` ở `/admin/*`, `/projects/compare`; tách `FAQPage` riêng khỏi `RealEstateListing`; ghi nhận rõ Google đã thu hẹp FAQ rich results từ tháng 08/2023 nên `FAQPage` phục vụ semantic markup cho AI Search / Knowledge Graph / People Also Ask.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi tuần tự 1 luồng qua **Orchestrator (Neon + Helium)**. Chỉ được sửa/tạo đúng **22 file** liệt kê dưới đây.

### Lane 1 — `@orchestrator` (Planner Neon + Executor Helium)
- **OWNS (chỉ được sửa/tạo đúng 22 file sau):**
  1. `web/src/features/projects/faq.ts` *(tạo mới — pure leaf helper)*
  2. `web/src/features/projects/schemas.ts`
  3. `web/src/server/projects/projects.serialization.ts`
  4. `web/src/lib/seo/json-ld.ts`
  5. `web/src/lib/seo/geo-markdown.ts`
  6. `web/src/lib/mcp/internal-tool-schemas.ts`
  7. `web/src/lib/mcp/internal-resources.ts`
  8. `web/src/server/mcp/public-tools-discovery.ts`
  9. `web/src/features/projects/components/detail/ProjectFaqSection.tsx` *(tạo mới — pure Server Component)*
  10. `web/src/features/projects/components/ProjectDetailView.tsx`
  11. `web/src/app/(public)/projects/[slug]/page.tsx`
  12. `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/ProjectFaqEditorSection.tsx` *(tạo mới — Client Component)*
  13. `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx`
  14. `web/src/app/(admin)/admin/projects/[id]/edit/_components/project-metadata.ts`
  15. `web/src/features/projects/actions.ts`
  16. `web/src/lib/mocks/projects.ts`
  17. `web/scripts/test-domain-services.ts`
  18. `web/scripts/test-geo-contracts.ts`
  19. `web/scripts/test-layout-contracts.mjs`
  20. `web/scripts/test-admin-contracts.mjs`
  21. `web/scripts/test-internal-mcp-contracts.ts`
  22. `web/scripts/test-public-mcp-contracts.ts`
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách 22 file `OWNS`.
  - `web/prisma/schema.prisma`, `web/package.json`, `web/pnpm-lock.yaml`, `.agents/skills/**`.
  - Các assertion test hiện có *(chỉ được thêm test mới, không sửa yếu hoặc xóa test cũ)*.
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Hoàn tất đầy đủ P1-1 đến P1-5 bám sát contract ở Mục 2.1.
  - Chạy xanh trọn bộ lệnh nghiệm thu ở Mục 5 (kể cả `pnpm layout:check` trên đủ 6 tổ hợp viewport/theme).
  - Ghi báo cáo kết quả đầy đủ (kèm `repo-relative paths`, `1-based line numbers`, đầu ra lệnh thật) vào `specs/2026-12-29-project-seo-p1-faq/report.md`.

### Verifier Gate (Bước kiểm chứng cuối trước khi ký `VERIFIED`)
- Kiểm chéo 100% file path và số dòng trong `report.md` với `git diff` thực tế.
- Đối chiếu trọn vẹn Checklist chống gian lận test tại Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Ưu tiên `grep -rn` (hoặc `git grep -n`), **không dùng `rg`** vì `ripgrep` chưa được cài sẵn trên `PATH` WSL2 hiện tại.
- [ ] **Prisma schema đổi:** Không áp dụng (SPEC này là zero-migration, tái sử dụng cột JSON `Project.analysis`).
- [x] **UI Public đổi (`pnpm layout:check`):** Chạy `cd web && pnpm layout:check` (Playwright headless, 0 token LLM; nếu môi trường thiếu `msedge`, truyền `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`) đo các bất biến vật lý + 0 lỗi runtime/hydration trên cả 6 tổ hợp viewport/theme (`393px / 480px / 1440px` × Light & Dark), đặc biệt kiểm tra `<ProjectFaqSection />` trên `/projects/starlake-the-prime-k8ct1`.
- [x] **Test mới cho tính năng này:**
  - `web/scripts/test-domain-services.ts`: `normalizeProjectFaq`, `cleanDraftFaqRowsForSubmit`, tương thích ngược `projectAnalysisSchema`, và validation `updateProjectMetadataInputSchema`.
  - `web/scripts/test-geo-contracts.ts`: `createProjectFaqSchema` (`null` / `FAQPage` kèm `#project-faq`) và `renderProjectMarkdown` (`## Câu hỏi thường gặp · ...` + sanitize dòng bắt đầu bằng `#`).
  - `web/scripts/test-layout-contracts.mjs`: Editorial v4 (`list-none`, `text-tlc-body`, `normalizeProjectFaq`, cấm token cấm) & wiring của `ProjectFaqSection.tsx` và `ProjectDetailView.tsx` (`#project-faq` sau `#project-detail-tabs`).
  - `web/scripts/test-admin-contracts.mjs`: wiring `ProjectFaqEditorSection` / `faq` & đánh số mục 5 trong `ProjectQualityEditor.tsx`, `project-metadata.ts`, trích lỗi `ZodError` trong `actions.ts`, và `normalizeProjectFaq` trong `projects.serialization.ts`.
  - `web/scripts/test-internal-mcp-contracts.ts`: validation `metadata.analysis.faq`, JSON Schema `tools/list` (`z.toJSONSchema`, `< 18,500` ký tự), và tài liệu `hosochungcu://specs/project-completeness` kèm cảnh báo ghi đè `metadata.analysis`.
  - `web/scripts/test-public-mcp-contracts.ts`: static contract xác nhận `public-tools-discovery.ts` trả về `faq: normalizeProjectFaq(project.analysis?.faq)` trong `get_project_dossier`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ để qua `pnpm typecheck` / `pnpm lint`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` do tác vụ này tạo/sửa đều thuộc 22 file `OWNS` (hoặc `specs/2026-12-29-project-seo-p1-faq/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật (không có kết luận định tính không kèm bằng chứng).

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-29-project-seo-p1-faq/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC (Orchestrator Neon + Helium). Tuân thủ tuyệt đối 22 file OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (bao gồm pnpm layout:check) và ghi đầy đủ kết quả vào specs/2026-12-29-project-seo-p1-faq/report.md.
```
