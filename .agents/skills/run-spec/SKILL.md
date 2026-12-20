---
name: run-spec
description: Use when executing a structured specification file in specs/<slug>/spec.md for the BDS project. Enforces file ownership (OWNS / MUST NOT TOUCH), primitive selection, cross-model adversarial verification, anti-test-gaming rules, and BDS release checks.
---

# Run SPEC (BDS Spec-Driven Execution Protocol)

## Overview

Execute a reviewed specification file (`specs/<slug>/spec.md`) with strict scope control, verifiable evidence, and zero test-gaming. Never improvise outside the spec; escalate ambiguity before editing files.

**Applies alongside:** root `AGENTS.md`, `web/AGENTS.md`, and `DESIGN_SYSTEM.md`.

## Phase 1: Preflight & Contract Validation (Read-Only)

Before modifying any file:

1. **Require an explicit target path and read `spec.md` completely:** If the user did not specify an exact `specs/<slug>/spec.md` path, stop immediately and ask which file to run (never guess from existing folders). Once read, verify its status is exactly `READY` (if it is missing or any other status such as `DRAFT`, `IN_PROGRESS`, `VERIFIED`, or `DONE`, stop and ask the user for explicit confirmation before modifying any file or re-running the task).
2. **Check workspace state:** Run `git status --short` to make sure you know what is already dirty and do not overwrite unrelated work.
3. **Verify every path in `OWNS`:** Confirm existing files actually exist and symbols match the codebase. If a path in `spec.md` does not exist (and is not explicitly marked as a new file to create), stop and report the mismatch instead of guessing.
4. **Confirm execution primitive (Section 1 of `spec.md`):**
   - Small, tightly coupled 1–3 files → Single Agent (`Helium`).
   - Sequential multi-layer work (DB → Server → UI) → `Orchestrator` (`Neon` planner + `Helium` executor).
   - Single deep bug or race condition → `/boost`.
   - Broad independent lanes with disjoint `OWNS` → `/swarm`.
   - Repeated identical steps across a list → `/run-workflow`.
   - Do **not** force sequential work into parallel `/swarm` lanes.

## Phase 2: Execution Rules (Strict Ownership & Resource Guardrails)

### If running as Single Agent or Orchestrator
- Edit **only** files listed under `OWNS`.
- Respect every item in `MUST NOT TOUCH` and every checked BDS constraint in Section 3 of `spec.md`.
- Activate local skills from `.agents/skills/` as routed in `AGENTS.md` when relevant (`shadcn`, `web-design-guidelines`, `seo-audit`, `schema`, `systematic-debugging`, `test-driven-development`, `vulnerability-scanner`).

### If coordinating `/swarm`
- Post one public brief per lane containing verbatim:
  1. `OWNS` (exact paths)
  2. `MUST NOT TOUCH` (explicit prohibitions)
  3. `DONE MEANS` (concrete check + requirement to report `repo-relative` paths and `1-based` line numbers to `@verifier`)
- **Quota & conflict-aware sizing:** Default to **2–4 coding workers per `@verifier`** (up to **4–6 workers** for read-only audits or truly disjoint migrations when quota allows, adding a second verifier if coding workers exceed 4). Keep briefs and `[done]` reports concise to control output token usage. Use isolated working copies (`git worktree`) whenever overlapping edits or builds could collide, and ensure each worker lands its changes before removal.
- **No parallel full builds on a shared workspace:** Workers may run lightweight checks scoped to their owned files (e.g., `pnpm eslint <owned-file>`), but must **not** run `pnpm build` or `pnpm typecheck` concurrently in the same working tree (prevents artifact overwrite races in `web/src/generated/prisma/`, `.vinext/`, and `dist/`). Reserve the full `pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check` pipeline for the single final verification phase.
- **Cross-model adversarial verifier:** Spawn `@verifier` on a **different model than the coding workers** (e.g., Neon or Carbon verifying Helium workers). `@verifier` is strictly **read-only on product code** — it reads diffs, verifies paths/line numbers, runs gates, and posts `reject` directly to the owning worker if anything fails.

## Phase 3: Mandatory Verification & Anti-Test-Gaming Gate

No task is `DONE` until all applicable checks pass with real command output (run in `cwd: web/`):

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

Additional mandatory checks when triggered by the SPEC:
- **Prisma schema modified:** `pnpm prisma:validate && pnpm prisma:generate` plus SQL migration in `web/prisma/migrations/`.
- **Public UI modified:** Run `cd web && pnpm layout:check` (Playwright headless, 0 LLM tokens, checks 6 physical layout invariants across `393px`, `480px`, `1440px` × **Light Mode** & **Dark Mode (`.dark`)** with zero runtime/hydration errors and auto-screenshot on failure in `web/.layout-failures/`). Reserve `/browser` only for specialized visual or interactive checks explicitly requested by the SPEC.

### Hard Rejection Rules (Anti-Test-Gaming)
Immediately **REJECT** and fix if `git diff` contains any of the following:
- Deleted or weakened test assertions made to force green tests.
- Added `.skip`, `.todo`, commented-out tests, or narrowed test globs.
- Hardcoded mocks/stubs bypassing real domain validation, RBAC, or Turnstile checks.
- Suppressed type/lint checks (`@ts-ignore`, `@ts-expect-error`, `eslint-disable`, unjustified `as any`).
- Modified files outside `OWNS` (except `specs/<slug>/report.md`).
- Claims in reports without verified file paths, 1-based line numbers, or real command output.

## Phase 4: Report & Handoff

1. Before writing `specs/<slug>/report.md`, run `wc -l` on every newly created file and `git diff -U0` (or `grep -n`) on modified files to capture exact 1-based line counts and changed line ranges — **never estimate line numbers from memory**.
2. Copy the structure from `specs/_template/report.md` and write `specs/<slug>/report.md` with:
   - Exact `repo-relative` paths and verified `1-based` line numbers/counts (from `wc -l` and `git diff -U0`) for all changes.
   - Verbatim pass/fail results and exit status for every gate command.
   - `/browser` 3-viewport Light/Dark check table (or `N/A` if non-UI).
   - Completed Anti-Test-Gaming checklist.
   - Any deviations from `spec.md` and top areas for final Architect review.
3. Do **not** run `pnpm deploy` or `git commit` unless explicitly instructed by the user.
4. Return a concise final summary citing `specs/<slug>/report.md` and any unresolved blockers.
