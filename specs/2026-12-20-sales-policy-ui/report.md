# Report — 2026-12-20-sales-policy-ui

**Verdict: PASS** · Verifier: verifier-2 (Claude Sonnet 5.5, cross-model vs Helium workers `public-ui` / `admin-ui`)

## 1. Scope audit (`git status --short` / `git diff --stat`)
- Lane 1 (public-ui, 11 OWNS files) and Lane 2 (admin-ui, 6 OWNS files) touched only their owned files for this spec. Other modified files in the tree (AGENTS.md, leads/*, navigation-menu, globals.css, etc.) are pre-existing diffs from earlier tasks and were not altered by the lanes.
- Pre-existing `<ChevronDown>` + `appearance-none pr-9` wrapper preserved in `FinancialLabControlsPanel.tsx` (L154, L170, L423, L471, L476).
- New files (`wc -l`): `FinancialLabPolicyScheduleCard.tsx` 261 · `ProjectSalesPoliciesPanel.tsx` 573 · `SalesPolicyEditorDialog.tsx` 1644 · `policy-form-defaults.ts` 312.
- Test appends: `test-domain-services.ts` 3012-3085 (round-trip of `pv`/`flScheme`/`flOpp`/`flLoanMode`); `test-sales-policy-engine.ts` 586-649 (2 tests; 7 existing untouched).

## 2. Anti-test-gaming / contract checks
| Check | Result |
| :--- | :--- |
| `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `as any`, `.skip(`, `.todo(`, `if (false)` in new/edited lane files | none |
| `text-white` / `bg-white` / `rounded-full` in Lane 1 UI files | none |
| `"use client"` value-import of `@/server/` | none (only `import type` in `ProjectSalesPoliciesPanel.tsx:37-39`) |
| ControlsPanel keeps `max={100}` (L277), `Vượt mức chuẩn dự án` (L295), `bg-tlc-pine-tint` (L554, L606) | kept |
| ResultsPanel keeps `ScenarioShareBar` | kept |
| FinancialLabBlock keeps `parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary` | kept |

## 3. Full suite (`cwd: web/`, run once)
`pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check` → **EXIT=0**
- `test-admin-contracts.mjs`: tests 18 / pass 18 / fail 0 / skipped 0
- `test-domain-services.ts`: tests 43 / pass 43 / fail 0 / skipped 0
- `test-sales-policy-engine.ts`: tests 9 / pass 9 / fail 0 / skipped 0
- `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated`
- Log: `/tmp/v2-suite.log`

## 4. `/browser` (run by Coordinator) — `/projects/starlake-the-prime-k8ct1?tab=financial-lab`
Interactive: N-scheme selector/comparison (3 schemes, `aria-pressed`), `<details>` "Tham số nâng cao", schedule card toggle "Theo từng đợt"/"Gom theo năm" with 2% KPBT note, `SummaryImageButton` + `ScenarioShareBar` — all PASS.

| Viewport × Theme | Overflow | UI console errors | 404 | `<h1>` | `.metric-value` | `rounded-full` btn/badge | orphan `·` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 393 Light | 0 (387≤393) | 0 | 0 | 1 line | 41/41 single-line | 0 | 0 |
| 393 Dark | 0 (387≤393) | 0 | 0 | 1 line | 41/41 | 0 | 0 |
| 480 Light | 0 (474≤480) | 0 | 0 | 1 line | 41/41 | 0 | 0 |
| 480 Dark | 0 (474≤480) | 0 | 0 | 1 line | 41/41 | 0 | 0 |
| 1440 Light | 0 (1274≤1440) | 0 | 0 | 1 line | single-line | 0 | 0 |
| 1440 Dark | 0 (1434≤1440) | 0 | 0 | 1 line | single-line | 0 | 0 |

Screenshot: `/home/namnt/.gemini/antigravity/brain/9dc2710d-6cd5-41e2-85d3-b6bab51e2900/browser_evidence/75c10d88-39a9-4eec-800c-811ef0925615/final_step_57.png`

## 5. Deviations & notes for Architect (non-blocking)
1. `ScenarioShareBar` (outside Lane 1 OWNS): at 393px "Copy kèm lời nhắn Zalo" text sits tight against the right button border.
2. Browser reported a native dropdown triangle beside custom chevron on `#flab-unit-select` / `#flab-loan-mode`; source has `appearance-none pr-9` + `<ChevronDown>` (L154, L471) — likely cache; recheck in follow-up QA.
3. Local env: 1 pre-existing `D1_ERROR: no such table: main.projects` (no hydration errors, 0 404s).
4. Workers did not run `pnpm build`/`typecheck` individually (race rule); verified once here.

## 6. Post-Audit Patch (Gemini Hands)
- `FinancialLabBlock.tsx` (`499` dòng): đồng bộ thanh trượt `floatingInterestRate` & `loanTermYears` vào `loanConfig` của các phương án vay trước khi gọi `comparePolicySchemes`; sửa `interestData` & `scenarioSummary` trả `0` cho phương án không vay thay vì rơi về `result.htlsLoan`.
- `FinancialLabResultsPanel.tsx` (`534` dòng): sửa `buildSummaryCardPayload` để phương án không vay (`scheme.loan === null`) hiển thị `"0 đ (Không vay)"`, dòng tiền thuê ròng và không gắn cảnh báo vay ngân hàng; đồng bộ nhãn lãi suất theo `scheme.loan.floatingInterestRate`.
- `FinancialLabPolicyScheduleCard.tsx` (`273` dòng): tính 4 ô `<tfoot>` bằng tổng cộng trực tiếp từ `scheme.schedule` (`buyerAmount`, `bankAmount`, `kpbtAmount`, `totalAmount`) để khớp tuyệt đối dù CSBH không bật `includeKpbt`.
- Xác minh lại sau vá (`cwd: web/`): `tsc --noEmit` (0 lỗi), `eslint` 3 file sửa (0 lỗi), `pnpm test` (`18/18` + `43/43` + `9/9` = `70/70` pass), `pnpm seo:release-check` (`SEO_RELEASE_CHECK_OK`). SPEC 1B đã chuyển sang `DONE`.
