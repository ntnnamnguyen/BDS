# EXECUTION REPORT: Nâng cấp Hệ thống Nhãn 4 Trục (16 Preset + Thẻ Tùy Chỉnh) & Điểm nhấn Bronze 2 Sắc Độ

> **SPEC nguồn:** `specs/2026-12-25-project-tags-16-axes-and-custom-tags/spec.md`
> **Ngày hoàn tất:** `2026-12-25 16:57`
> **Chế độ đã chạy:** `Orchestrator` (Planner **Neon** + Executor **Helium**)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon + Helium)`
> - Verifier (`@verifier`): `N/A — chờ Gemini Web (Neon) audit diff cuối`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, số dòng `1-based` trích trực tiếp từ `git diff -U0`, `grep -n` và `wc -l`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `specs/2026-12-25-project-tags-16-axes-and-custom-tags/spec.md` | *(Yêu cầu chủ dự án)* | Mục header, Mục 2.1, Mục 4, Mục 5 | Bổ sung `page.tsx` + Phương án 1 Bronze 2 sắc độ cho `ComparisonTagsRow.tsx` + đồng bộ `18/18` targeted routes | `Có` |
| `web/src/features/projects/tags.ts` | `@tags-taxonomy-orchestrator` | `L13-L14`, `L16`, `L18-L19`, `L23-L24`, `L28-L29`, `L33`, `L39-L49`, `L57-L67` | Nâng `PROJECT_LIFESTYLE_TAG_GROUPS` lên 4 trục × 4 = 16 preset; export `QUICK_PROJECT_LIFESTYLE_TAGS` (8 nhãn); giữ nguyên `MAX_PROJECT_TAGS = 6`, `MAX_PROJECT_TAG_LENGTH = 48`, `normalizeProjectTags`, `matchesProjectTag` | `Có` |
| `web/src/features/projects/schemas.ts` | `@tags-taxonomy-orchestrator` | `L11-L14`, `L794` | Import `PRESET_PROJECT_LIFESTYLE_TAGS`; đổi `.max(12)` → `.max(PRESET_PROJECT_LIFESTYLE_TAGS.length)` tại `projectListQuerySchema.tags` | `Có` |
| `web/src/app/(public)/projects/page.tsx` | `@tags-taxonomy-orchestrator` | `L11`, `L72`, `L79`, `L90`, `L97` | Import `PRESET_PROJECT_LIFESTYLE_TAGS`; thêm tham số `maxItems` cho `parseMultiParam` (`12` cho `activeAreas`, `PRESET_PROJECT_LIFESTYLE_TAGS.length` cho `activeTags`) | `Có` |
| `web/src/features/projects/components/ProjectsExplorer.tsx` | `@tags-taxonomy-orchestrator` | `L45-L48`, xóa `QUICK_LIFESTYLE_TAGS` cũ (`11` dòng sau `L148`), `L220` | Thay `QUICK_LIFESTYLE_TAGS` hardcode bằng import `QUICK_PROJECT_LIFESTYLE_TAGS` từ `@/features/projects/tags` | `Có` |
| `web/src/features/projects/components/compare/ComparisonTagsRow.tsx` | `@tags-taxonomy-orchestrator` | `L61`, `L94-L97` | Phương án 1 (Bronze 2 sắc độ): nhãn khác biệt dùng `border-tlc-bronze-active-border bg-tlc-bronze-active-bg font-medium text-tlc-bronze`, nhãn chung dùng `border-tlc-bronze-border bg-tlc-bronze-tint font-normal text-tlc-bronze` | `Có` |
| `web/src/lib/mocks/projects.ts` | `@tags-taxonomy-orchestrator` | `L97`, `L101`, `L217`, `L221-L222`, `L342-L344`, `L462-L463`, `L573`, `L575-L577`, `L626`, `L659` | Thay nhãn cũ trên 7 dự án mock bằng bộ 16 nhãn mới (giữ `<= 6` nhãn/dự án, phủ đủ 8 chip `QUICK_PROJECT_LIFESTYLE_TAGS`); giữ nguyên 2 bản nháp/lưu trữ `tags: []` | `Có` |
| `web/scripts/test-domain-services.ts` | `@tags-taxonomy-orchestrator` | `L49`, `L2794`, `L5606-L5656` | Import `QUICK_PROJECT_LIFESTYLE_TAGS`; cập nhật assertion số lượng preset `12 -> 16` tại `L2794`; append test suite `SPEC E` ở cuối file (`5656` dòng) | `Có` |

- **Lưu ý trạng thái Git:** Working tree hiện giữ đồng thời các thay đổi chưa commit của **SPEC D** (đã PASS trước đó) và **SPEC E**; phần SPEC E chỉ chạm đúng danh sách `OWNS` trên (không revert/sửa file SPEC D ngoài `ComparisonTagsRow.tsx` và append cuối `test-domain-services.ts`).
- **File ngoài `OWNS` bị chạm bởi SPEC E:** `Không có`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — dùng `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0`, Prisma Client generated (`181ms`), `cf workers types`, `tsc --noEmit` 0 lỗi |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` 0 lỗi, 0 warning |
| `pnpm test` | `PASS` | Exit code `0`, **137/137 tests passed, 0 failed, 0 skipped** (`22 + 54 + 16 + 9 + 5 + 6 + 8 + 5 + 7 + 5`), gồm `test-admin-contracts.mjs` (`22/22`), `test-domain-services.ts` (`54/54`), `test-layout-contracts.mjs` (`5/5`), `test-export-contracts.mjs` (`6/6`) |
| `pnpm build` | `PASS` | Exit code `0`, `✓ built in 2.77s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0`, `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | Exit code `0`, `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `node scripts/verify-layout-invariants.mjs --routes="<3 routes>"` | `PASS` | Exit code `0`, `Summary: 18/18 combos passed (3 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `grep` nhãn cũ trên `tags.ts`, `ProjectsExplorer.tsx`, `mocks/projects.ts` | `PASS` | Exit code `0`, `0` kết quả (`OLD_TAGS_CLEAN`) |
| `grep -rni "zalo"` trên `ProjectsExplorer.tsx`, `ComparisonTagsRow.tsx`, `projects/page.tsx` | `PASS` | Exit code `0`, `0` kết quả (`ZALO_CLEAN`) |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi Prisma schema hay migration SQL |

### Danh sách 3 route targeted đã pass (`18/18`)
1. `/projects?tag=%C4%90%E1%BB%A7%20ch%E1%BB%97%20%C4%91%E1%BB%97%20%C3%B4%20t%C3%B4`
2. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake`
3. `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake%2Cbiet-thu-ciputra-khu-k-t`

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Trang đã kiểm tra:** 10 route mặc định (`60/60`) + 3 route targeted (`18/18`). Reused local dev server `http://localhost:3001`.
- **Console errors / hydration errors:** `0` (`LAYOUT_INVARIANTS_OK` ở toàn bộ 78 tổ hợp).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | Dải 8 chip nhanh `Nhu cầu` mới trên `/projects` cuộn ngang gọn; `ComparisonTagsRow` giới hạn 4 nhãn + `+N` không tràn ngang |
| `480px` | `PASS` | `PASS` | Bộ lọc `/projects?tag=Đủ chỗ đỗ ô tô` & bảng so sánh 2–3 dự án hiển thị cân đối |
| `1440px` | `PASS` | `PASS` | Phân cấp 2 sắc độ Bronze (đậm cho khác biệt / dịu cho điểm chung) tương thích cả Light (`#F2E4CE`/`#B58550` vs `#FBF6EE`/`#E5D4BD`) lẫn Dark (`#262018`/`#D4AE76` vs `#262018`/`#55432D`) |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không bỏ/làm yếu test cũ (chỉ đổi đúng `12 -> 16` tại `web/scripts/test-domain-services.ts:L2794` theo SPEC và append test mới ở `L5606-L5656`).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`DIFF_CLEAN` & `TAGS_ROW_CLEAN`).
- [x] Không thêm `rounded-full` / `text-white` / `zalo` vào các file UI thuộc `OWNS` (`DIFF_CLEAN`, `TAGS_ROW_CLEAN`, `ZALO_CLEAN`).
- [x] Đã giữ nguyên 100% cơ chế thẻ tùy chỉnh (`normalizeProjectTags`, `matchesProjectTag`, `MAX_PROJECT_TAGS = 6`, `MAX_PROJECT_TAG_LENGTH = 48`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0`, `grep -n` và `wc -l`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần lưu ý sau khi deploy production:**
  - Rà soát và gắn lại tag theo bộ 16 nhãn mới cho các dự án đang `PUBLISHED` trên Cloudflare D1 trong Admin (các nhãn cũ trên D1 vẫn hiển thị an toàn như custom tag nhưng sẽ không khớp khi khách bấm chip lọc preset mới).
  - Trong **Dark Mode**, `--tlc-bronze-tint` và `--tlc-bronze-active-bg` hiện cùng là `#262018` (`web/src/app/globals.css:L204-L206`), nên điểm khác/chung ở Dark Mode được phân biệt bằng **màu viền** (`#D4AE76` vs `#55432D`) và **độ đậm chữ** (`font-medium` vs `font-normal`) — rất thanh lịch, nhưng nếu muốn phân biệt nền rõ hơn nữa ở Dark Mode thì có thể cân nhắc chỉnh token ở một SPEC design-system riêng.
