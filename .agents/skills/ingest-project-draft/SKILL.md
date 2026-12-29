---
name: ingest-project-draft
description: Use when ingesting a local folder of Hanoi real estate project documents and images into a DRAFT project via Internal MCP and web/scripts/mcp-upload-media.mjs (--manifest), populating project blocks, optional sales policy draft, and running completeness checks for human approval.
---

# Ingest Project Draft (Local Folder → Internal MCP)

## Overview

End-to-end workflow for turning a local folder of developer materials (brochures, pricing sheets, sales policies, legal docs, renders, floor plans, site photos) into a structured, verifiable `DRAFT` project on **Hồ Sơ Chung Cư** via Internal MCP + `web/scripts/mcp-upload-media.mjs`.

**Applies alongside:** root `AGENTS.md`, `web/AGENTS.md`, and live Internal MCP resources (`hosochungcu://specs/*`).
**Manifest template:** `references/manifest-example.json`
**Editorial & SEO pairing:** Pair with `.agents/skills/project-seo-editorial/SKILL.md` when drafting `seoTitle`, `seoDescription`, `description`, `analysis`, and block `<h2>` headings for Blue Ocean (anti-Ads) positioning.

## Hard Guardrails (Never Violate)

1. **Never fabricate facts:** Do not invent legal document numbers, `legalSourceUrl`, prices, handover dates, rental yields, or POI coordinates. Leave unverified fields empty or unverified and list them in the final handoff report.
2. **Never self-approve media or publication:** MCP uploads always cap `aiStatus` at `ANALYZED` (`allowAutoVerify: false`). Never claim `VERIFIED` or `PUBLISHED`. Keep `imageRightsConfirmed: false` unless the user explicitly confirms image rights in the current prompt.
3. **Never leak confidential internal files to R2:** All objects under `ho-so-chung-cu/*` are served **publicly** (`public, max-age=31536000, immutable`). Exclude commission tables, internal brokerage spreadsheets, or client lists before building the upload manifest.
4. **Keep Git workspace clean:** Never save temporary manifests, copied images, or scratch files inside the `BDS` repo. Write temporary manifests to `os.tmpdir()` or inside the user's external project folder (and remove temporary manifests when done).
5. **Never print secrets:** Never echo or log `MCP_INTERNAL_TOKEN`.

---

## Phase 0: Preflight & Duplicate Prevention

1. **Require an explicit local folder path:** If the user did not provide the exact folder path, stop and ask before doing anything.
2. **Verify environment readiness (without printing values):** Confirm `MCP_INTERNAL_TOKEN` (and `MCP_BASE_URL` if targeting remote Worker instead of `http://localhost:3001`) is set in the shell session.
3. **Check existing records via MCP:** Call `list_projects(search: "<project name>")`:
   - If a matching `PUBLISHED` project exists → **stop immediately** and report to the user (Internal MCP cannot edit published projects). If the user wants the AI Agent to continue editing, instruct them that an `ADMIN` can open `/admin/projects/<projectId>/edit` and click **Chuyển về bản nháp** (confirming that the public page will temporarily return 404 until republished).
   - If a matching `DRAFT` project exists → ask the user whether to resume updating that `projectId` (fetching current versions via `get_project_dossier`) or create a new draft.
   - If none exists → call `create_project_draft(name)` and record `projectId`, `expectedProjectVersion`, and `expectedPageVersion`.

## Phase 1: Local Inventory & Safety Triage

1. Scan the target folder and separate files into:
   - **Source documents:** PDFs, brochures, pricing tables, sales policy (CSBH), legal documents, text notes.
   - **Visual assets:** `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif` (plus `.gif` if any).
2. **Apply mandatory filter gate:**
   - Reject `.svg` / `.svgz` (blocked for security).
   - Flag `.heic` / `.heif` clearly for the user to convert to JPEG/PNG/WebP.
   - Exclude internal/confidential files (commission sheets, private customer lists, internal notes not meant for public buyers).
3. Inspect documents and images to classify each uploadable file into one of the 8 DAM `assetKind` values (`RENDER`, `ACTUAL_PHOTO`, `FLOOR_PLAN`, `FACILITY`, `CHART_MAP`, `LEGAL_DOC`, `SALES_DOC`, `EDITORIAL`), and prepare concise Vietnamese SEO `title`, `altText`, `caption`, `capturedAt` (if known), and `sourceCredit`.

## Phase 2: Batch Media Upload (`mcp-upload-media.mjs --manifest`)

1. Build a manifest JSON following `references/manifest-example.json` (in `os.tmpdir()` or `<project-folder>/_mcp-upload-manifest.json`):
   - Set `defaults.projectId` to the `projectId` from Phase 0.
   - Use paths relative to the manifest directory (or absolute paths).
   - Set `preserveOriginal: false`, `noPreview: false` by default so `sharp` compresses to WebP (`2400px/q88`, `3600px/q94` for `FLOOR_PLAN` & `CHART_MAP`, keeps PNG ≤ 2.5 MB) and generates a ≤ 768px WebP preview for `inspect_media_asset`.
2. Run the CLI from `web/` (or repo root):
   ```bash
   node web/scripts/mcp-upload-media.mjs --manifest "<manifest-path>" --concurrency 1
   ```
   *(Use `--concurrency 2` max for folders > 20 assets. The CLI automatically handles HTTP `429` using `Retry-After` and sends `X-MCP-Client-Name: antigravity-media-cli`.)*
3. Parse the JSON summary from `stdout` into a lookup map: `localFile → { id, url, assetKind, aiStatus, deduplicated }`.
4. If `failed > 0`, report every failed file and error code. **Never invent or guess `/api/media/...` URLs.**

## Phase 3: Populate Metadata & 9 Project Blocks

1. Read the live MCP contract specs before constructing payloads:
   - `hosochungcu://specs/project-blocks`
   - `hosochungcu://specs/project-completeness`
2. Look up nearby Hanoi landmarks via `list_pois` to attach verified `poiId` entries in `LOCATION` (only call `upsert_poi_landmark` when exact coordinates are verified).
3. Build only blocks backed by real source evidence (never use legacy `HERO`, `RICH_TEXT`, or `RELATED_PROJECTS`; only use the 9 valid types: `PROJECT_OVERVIEW`, `LOCATION`, `IMAGE_GALLERY`, `PRICING_TABLE`, `FACILITIES_GRID`, `FLOOR_PLAN`, `TIMELINE_PROGRESS`, `FINANCIAL_LAB`, `SALES_POLICY`). Respect the 8 singleton block types — only `IMAGE_GALLERY` may repeat (duplicates are rejected with `MCP_DUPLICATE_SINGLETON_BLOCK`). For `FACILITIES_GRID`, prefer canonical `facilityCategoryPresets` and `facilityIconOptions`; for `LOCATION`, prefer canonical `poiCategoryPresets` (`POI_CATEGORIES`) and street-first map style (`minimal-light` / `luxury-dark`, avoid defaulting to `satellite`).
4. Attach uploaded `/api/media/...` URLs to `thumbnailUrl` and corresponding blocks (`IMAGE_GALLERY`, `FLOOR_PLAN`, `FACILITIES_GRID`, `TIMELINE_PROGRESS`, `SALES_POLICY.policyFileUrl`, etc.). Attach site photos (`ACTUAL_PHOTO`) to `TIMELINE_PROGRESS.steps[].images[]` with `kind: "field_log"` (never put payment `%` schedules in `TIMELINE_PROGRESS` — manage payment schedules in `SALES_POLICY` / `ProjectSalesPolicy`), and tag `IMAGE_GALLERY.images[]` with `sourceType: "actual" | "render"` (plus `capturedAt` for actual photos) using canonical `galleryCategoryPresets`.
5. **Editorial voice, SEO & risk requirement:** Apply `.agents/skills/project-seo-editorial/SKILL.md` to write grounded, Blue Ocean SEO-aligned Vietnamese prose (`seoTitle <= 42` chars, `seoDescription` `135–155` chars, inverted-pyramid `description` opening `<= 220` chars, `notSuitableFor[0] <= 120` chars, entity + buyer-intent block `<h2>` headings) with zero promotional hype. Always populate `analysis.cons` with at least 1 concrete, evidence-backed risk/trade-off.
6. Save atomically via `update_project_draft` with exact `expectedProjectVersion` and `expectedPageVersion`.

## Phase 4: Sales Policy Draft *(When CSBH Docs Exist)*

1. Read `hosochungcu://specs/sales-policy-schema`.
2. Extract payment schemes (standard schedule, early payment discount, interest-support loan) from the official CSBH document.
3. **Mandatory math gate:** Call `validate_sales_policy_math` first to verify installment milestones sum to `100%` (excluding 2% KPBT) and check PV cost.
4. Only after math validation passes, call `create_sales_policy_draft` (linking `sourceDocumentUrl` to the uploaded `SALES_DOC` PDF URL from Phase 2).

## Phase 5: Completeness Check & Human Handoff

1. Call `check_project_completeness(projectId)` and `get_project_dossier(projectId)`.
2. Remove any temporary manifest file created in `os.tmpdir()` (or notify the user if kept inside the source folder).
3. Present a concise handoff summary with 4 sections:
   - **Draft & Admin Link:** `projectId`, `slug`, and `/admin/projects/<projectId>/edit`.
   - **Media Upload Summary:** `succeeded`, `deduplicated`, `failed` counts; remind the reviewer to verify `ANALYZED → VERIFIED` in `/admin/media`.
   - **Sales Policy Summary:** created `versionCode` + `validate_sales_policy_math` status (or note that no CSBH PDF was found).
   - **Remaining Completeness Blockers:** exact list of missing/unverified fields from `check_project_completeness` that require human verification before publishing (`legalSourceUrl`, `legalDossier` verified evidence, `imageRightsConfirmed`, `reviewerName`, `commercialDisclosure`, etc.).
