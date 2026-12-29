import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { z } from "zod";

import {
  buildMediaSearchText,
  computeMediaAspectRatio,
  MEDIA_AI_STATUSES,
  MEDIA_ASSET_KINDS,
  MEDIA_ENTITY_TYPES,
  MEDIA_LINK_ROLES,
  mediaItemSchema,
  mediaListQuerySchema,
  resolveAssetKindFromFolder,
  resolveLegacyFolderFromAssetKind,
} from "@/features/media/schemas";
import {
  INTERNAL_MCP_PROMPTS,
  INTERNAL_MCP_STATIC_RESOURCES,
} from "@/lib/mcp/internal-resources";
import {
  INTERNAL_MCP_TOOL_SPECS,
  listMediaAssetsInputSchema,
  updateMediaMetadataInputSchema,
} from "@/lib/mcp/internal-tool-schemas";
import {
  dispatchMcpJsonRpc,
  isMcpToolResult,
  type McpServerRegistry,
} from "@/lib/mcp/protocol";
import {
  extractArticleMediaSlots,
  extractNormalizedMediaPublicIds,
  extractProjectMediaSlots,
  findMediaReferencesInContent,
} from "@/server/media/media-usage";
import {
  computeSha256Hex,
  MAX_MEDIA_PREVIEW_SIZE_BYTES,
  validateMediaPreviewUpload,
} from "@/server/media/media-validation";

const root = process.cwd();

const TINY_PNG_BUFFER = Buffer.from(
  "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
  "hex",
);
const TINY_PDF_BUFFER = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF", "ascii");
const TINY_SVG_BUFFER = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  "utf8",
);

test("1. DAM taxonomy, 2-way folder <-> assetKind mapping, aspectRatio, and buildMediaSearchText", () => {
  assert.equal(MEDIA_ASSET_KINDS.length, 8);
  assert.equal(MEDIA_AI_STATUSES.length, 4);
  assert.equal(MEDIA_ENTITY_TYPES.length, 3);
  assert.equal(MEDIA_LINK_ROLES.length, 2);

  assert.equal(resolveAssetKindFromFolder("projects"), "RENDER");
  assert.equal(resolveAssetKindFromFolder("ho-so-chung-cu/floor-plans"), "FLOOR_PLAN");
  assert.equal(resolveAssetKindFromFolder("facilities"), "FACILITY");
  assert.equal(resolveAssetKindFromFolder("documents"), "SALES_DOC");
  assert.equal(resolveAssetKindFromFolder("legal"), "LEGAL_DOC");
  assert.equal(resolveAssetKindFromFolder("general"), "EDITORIAL");

  for (const kind of MEDIA_ASSET_KINDS) {
    const legacyFolder = resolveLegacyFolderFromAssetKind(kind);
    assert.ok(
      ["projects", "floor-plans", "facilities", "documents", "general"].includes(
        legacyFolder,
      ),
      `Unexpected legacy folder ${legacyFolder} for ${kind}`,
    );
  }
  assert.equal(resolveLegacyFolderFromAssetKind("CHART_MAP"), "general");
  assert.equal(resolveLegacyFolderFromAssetKind("FLOOR_PLAN"), "floor-plans");
  assert.equal(computeMediaAspectRatio(1600, 1000), 1.6);
  assert.equal(computeMediaAspectRatio(null, 1000), null);

  const searchText = buildMediaSearchText({
    fileName: "Starlake-2PN.webp",
    publicId: "ho-so-chung-cu/2026/12/uuid-starlake.webp",
    title: "Mặt bằng 2PN",
    aiSummary: "Layout căn hộ   Tây Hồ Tây",
    aiTags: ["tay-ho-tay", "2PN", "mặt bằng"],
  });
  assert.ok(searchText.includes("starlake-2pn.webp"));
  assert.ok(searchText.includes("mặt bằng 2pn"));
  assert.ok(searchText.includes("layout căn hộ tây hồ tây"));
  assert.ok(searchText.includes("tay-ho-tay"));
  assert.ok(!searchText.includes("   "));
});

test("2. Web Crypto SHA-256 and preview validation (raster <= 512KB, block SVG/PDF/oversize)", async () => {
  const hash = await computeSha256Hex(Buffer.from("hello world", "utf8"));
  assert.equal(
    hash,
    "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
  );

  for (const rel of [
    "src/server/media/media-validation.ts",
    "src/server/media/r2-storage.ts",
    "src/features/media/api.server.ts",
    "src/server/media/media.service.ts",
  ]) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    assert.ok(!src.includes("node:crypto"), `${rel} must not import node:crypto`);
    assert.ok(!src.includes("node:fs"), `${rel} must not import node:fs`);
  }

  const validPreview = validateMediaPreviewUpload({
    originalname: "thumb.png",
    mimetype: "image/png",
    size: TINY_PNG_BUFFER.length,
    buffer: TINY_PNG_BUFFER,
  });
  assert.equal(validPreview.mimeType, "image/png");
  assert.equal(validPreview.resourceType, "image");

  assert.throws(
    () =>
      validateMediaPreviewUpload({
        originalname: "bad.svg",
        mimetype: "image/svg+xml",
        size: TINY_SVG_BUFFER.length,
        buffer: TINY_SVG_BUFFER,
      }),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MEDIA_UNSUPPORTED_TYPE",
  );

  assert.throws(
    () =>
      validateMediaPreviewUpload({
        originalname: "doc.pdf",
        mimetype: "application/pdf",
        size: TINY_PDF_BUFFER.length,
        buffer: TINY_PDF_BUFFER,
      }),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MEDIA_PREVIEW_UNSUPPORTED_TYPE",
  );

  const oversize = Buffer.alloc(MAX_MEDIA_PREVIEW_SIZE_BYTES + 1, 0);
  TINY_PNG_BUFFER.copy(oversize);
  assert.throws(
    () =>
      validateMediaPreviewUpload({
        originalname: "big.png",
        mimetype: "image/png",
        size: oversize.length,
        buffer: oversize,
      }),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MEDIA_PREVIEW_TOO_LARGE",
  );
});

test("3. Pure slot extractors normalize publicIds across /api/media and custom R2 domains", () => {
  const samplePublicId = "ho-so-chung-cu/2026/12/abcd-hero.webp";
  assert.deepEqual(
    extractNormalizedMediaPublicIds(
      `![Ảnh](https://media.hosochungcu.com/${samplePublicId}?v=2) và /api/media/${samplePublicId}#top`,
    ),
    [samplePublicId],
  );

  const projectSlots = extractProjectMediaSlots({
    id: "p1",
    name: "Dự án A",
    slug: "du-an-a",
    publicationStatus: "DRAFT",
    thumbnailUrl: `/api/media/${samplePublicId}`,
    legalSourceUrl: "https://media.hosochungcu.com/ho-so-chung-cu/2026/12/gp-1.pdf",
    legalDossier: {
      milestones: [
        { sourceUrl: "/api/media/ho-so-chung-cu/2026/12/qh-500.pdf" },
      ],
    },
    page: {
      blocks: [
        {
          type: "IMAGE_GALLERY",
          data: { images: [{ url: "/api/media/ho-so-chung-cu/2026/12/gal-1.webp" }] },
        },
      ],
    },
    salesPolicies: [
      {
        versionCode: "v2026.12",
        sourceDocumentUrl: "/api/media/ho-so-chung-cu/2026/12/csbh-1.pdf",
      },
    ],
  });

  const slotNames = projectSlots.map((s) => s.slot);
  assert.ok(slotNames.includes("thumbnailUrl"));
  assert.ok(slotNames.includes("legalSourceUrl"));
  assert.ok(slotNames.includes("legalDossier"));
  assert.ok(slotNames.includes("Block #1 (IMAGE_GALLERY)"));
  assert.ok(slotNames.includes("salesPolicy"));

  const articleSlots = extractArticleMediaSlots({
    id: "a1",
    title: "Phân tích Tây Hồ",
    slug: "phan-tich-tay-ho",
    status: "DRAFT",
    coverUrl: `/api/media/${samplePublicId}`,
    content: "Minh họa ![Bản đồ](https://media.hosochungcu.com/ho-so-chung-cu/2026/12/map.webp)",
  });
  assert.deepEqual(
    articleSlots.map((s) => s.slot),
    ["coverUrl", "article.content"],
  );
  assert.ok(
    articleSlots[1]?.publicIds.includes("ho-so-chung-cu/2026/12/map.webp"),
  );
});

test("4. MCP multimodal ImageContent strict validation and passthrough without double-stringify", async () => {
  const validMulti = {
    content: [
      { type: "text" as const, text: '{"id":"m1","previewAvailable":true}' },
      { type: "image" as const, data: "iVBORw0KGgo=", mimeType: "image/webp" },
    ],
  };
  assert.equal(isMcpToolResult(validMulti), true);
  assert.equal(isMcpToolResult({ content: [{ type: "image", data: "", mimeType: "image/webp" }] }), false);
  assert.equal(isMcpToolResult({ content: [{ type: "image", data: "abc", mimeType: "application/pdf" }] }), false);
  assert.equal(isMcpToolResult({ content: [{ type: "audio", data: "abc", mimeType: "audio/mp3" }] }), false);
  assert.equal(isMcpToolResult({ content: [{ type: "foo" }] }), false);
  assert.equal(
    isMcpToolResult({
      content: [{ type: "text", text: "ok" }],
      structuredContent: "not-an-object",
    }),
    false,
  );

  const registry: McpServerRegistry<Record<string, never>> = {
    serverInfo: { name: "test-dam-mcp", version: "1.0.0" },
    tools: [
      {
        name: "inspect_media_asset",
        description: "Inspect preview",
        inputSchema: z.object({ mediaId: z.string() }),
        handler: async () => validMulti,
      },
    ],
  };

  const rpcRes = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "inspect_media_asset", arguments: { mediaId: "m1" } },
    },
    registry,
    {},
  );
  assert.equal(rpcRes.kind, "response");
  if (rpcRes.kind === "response" && "result" in rpcRes.body) {
    assert.deepEqual(rpcRes.body.result, validMulti);
  } else {
    assert.fail("Expected multimodal MCP tool result");
  }
});

test("5. AI guardrails: block VERIFIED status, enforce list_media_assets refinements, and rate-limit prompt rules", async () => {
  const sampleUuid = "11111111-1111-4111-8111-111111111111";

  for (const allowed of ["PENDING", "ANALYZED", "SKIPPED"] as const) {
    assert.equal(
      updateMediaMetadataInputSchema.safeParse({
        mediaId: sampleUuid,
        aiStatus: allowed,
      }).success,
      true,
    );
  }
  assert.equal(
    updateMediaMetadataInputSchema.safeParse({
      mediaId: sampleUuid,
      aiStatus: "VERIFIED",
    }).success,
    false,
  );

  assert.equal(listMediaAssetsInputSchema.safeParse({}).success, true);
  assert.equal(
    listMediaAssetsInputSchema.safeParse({ entityId: sampleUuid }).success,
    false,
  );
  assert.equal(
    listMediaAssetsInputSchema.safeParse({
      unscoped: true,
      entityType: "PROJECT",
      entityId: sampleUuid,
    }).success,
    false,
  );

  const listSpec = INTERNAL_MCP_TOOL_SPECS.find((t) => t.name === "list_media_assets");
  assert.ok(listSpec);
  const triagePrompt = INTERNAL_MCP_PROMPTS.find(
    (p) => p.name === "triage_and_tag_media_batch",
  );
  assert.ok(triagePrompt);
  const builtText = triagePrompt
    .buildMessages({})
    .messages.map((m) => m.content.text)
    .join("\n");
  assert.ok(builtText.includes("5–10"));
  assert.ok(builtText.includes("429"));
  assert.ok(builtText.includes("Retry-After"));

  const taxonomyRes = INTERNAL_MCP_STATIC_RESOURCES.find(
    (r) => r.uri === "hosochungcu://specs/media-dam-taxonomy",
  );
  assert.ok(taxonomyRes);
  const taxonomyText = await taxonomyRes.read({});
  assert.ok(taxonomyText.includes("CHART_MAP"));
  assert.ok(taxonomyText.includes("LEGAL_DOC"));
  assert.ok(taxonomyText.includes("60 req / 60s"));
});

test("6. SQLite migration 0016 applies cleanly, uses single-quoted JSON default, and enforces UNIQUE with slot=''", () => {
  const migrationsDir = path.join(root, "prisma", "migrations");
  const migration0016 = fs.readFileSync(
    path.join(migrationsDir, "0016_media_dam_and_links.sql"),
    "utf8",
  );
  assert.ok(!/\bDEFAULT\s+(\[\]|\{\})/i.test(migration0016));
  assert.ok(migration0016.includes("DEFAULT '[]'"));

  const sqliteScript = [
    'import assert from "node:assert/strict";',
    'import fs from "node:fs";',
    'import path from "node:path";',
    'import { DatabaseSync } from "node:sqlite";',
    'const migrationsDir = process.argv[1];',
    'const db = new DatabaseSync(":memory:");',
    'try {',
    '  const files = fs.readdirSync(migrationsDir).filter((n) => n.endsWith(".sql")).sort();',
    '  for (const file of files) db.exec(fs.readFileSync(path.join(migrationsDir, file), "utf8"));',
    '  const mediaCols = new Set(db.prepare(\'PRAGMA table_info("Media")\').all().map((c) => String(c.name)));',
    '  for (const col of ["asset_kind","title","alt_text","caption","ai_summary","ai_tags","search_text","ai_status","captured_at","source_credit","sha256","preview_public_id","updated_at"]) {',
    '    assert.ok(mediaCols.has(col), "Missing Media." + col);',
    '  }',
    '  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = \'table\'").all().map((r) => String(r.name)));',
    '  assert.ok(tables.has("media_links"), "Missing table media_links");',
    '  db.prepare(\'INSERT INTO "Media" ("id", "publicId", "url") VALUES (?, ?, ?)\').run("m-1", "ho-so-chung-cu/2026/12/m-1.webp", "/api/media/ho-so-chung-cu/2026/12/m-1.webp");',
    '  db.prepare(\'INSERT INTO "media_links" ("id", "media_id", "entity_type", "entity_id", "link_role", "slot") VALUES (?, ?, ?, ?, ?, ?)\').run("l-1", "m-1", "PROJECT", "p-1", "SCOPE", "");',
    '  assert.throws(() => {',
    '    db.prepare(\'INSERT INTO "media_links" ("id", "media_id", "entity_type", "entity_id", "link_role", "slot") VALUES (?, ?, ?, ?, ?, ?)\').run("l-2", "m-1", "PROJECT", "p-1", "SCOPE", "");',
    '  }, /UNIQUE constraint failed/i);',
    '} finally {',
    '  db.close();',
    '}',
  ].join("\n");

  execFileSync(process.execPath, ["--input-type=module", "-e", sqliteScript, migrationsDir], {
    stdio: "inherit",
  });
});

test("7. Backward compatibility for legacy MediaItem, list query, and findMediaReferencesInContent", () => {
  const parsedLegacy = mediaItemSchema.parse({
    id: "a1111111-1111-4111-8111-111111111111",
    publicId: "ho-so-chung-cu/projects/legacy.webp",
    url: "/api/media/ho-so-chung-cu/projects/legacy.webp",
    folder: "ho-so-chung-cu/projects",
    createdAt: "2026-10-22T09:15:00.000Z",
  });
  assert.equal(parsedLegacy.assetKind, "EDITORIAL");
  assert.equal(parsedLegacy.aiStatus, "PENDING");
  assert.deepEqual(parsedLegacy.aiTags, []);
  assert.deepEqual(parsedLegacy.scopes, []);

  assert.equal(
    mediaListQuerySchema.parse({ folder: "projects", usage: "unused" }).usage,
    "unused",
  );
  assert.equal(
    mediaListQuerySchema.parse({ usage: "used", assetKind: "CHART_MAP" }).usage,
    "used",
  );

  const refs = findMediaReferencesInContent(
    {
      id: "m-1",
      url: "/api/media/ho-so-chung-cu/2026/12/csbh.pdf",
      publicId: "ho-so-chung-cu/2026/12/csbh.pdf",
    },
    [
      {
        id: "p-1",
        name: "Dự án B",
        slug: "du-an-b",
        publicationStatus: "DRAFT",
        thumbnailUrl: null,
        legalSourceUrl: "/api/media/ho-so-chung-cu/2026/12/csbh.pdf",
        salesPolicies: [
          {
            versionCode: "v1",
            sourceDocumentUrl: "/api/media/ho-so-chung-cu/2026/12/csbh.pdf",
          },
        ],
      },
    ],
  );
  assert.equal(refs.length, 1);
  assert.equal(refs[0]?.entityType, "PROJECT");
  assert.ok(refs[0]?.locations.includes("legalSourceUrl"));
  assert.ok(refs[0]?.locations.includes("salesPolicy (v1)"));
});

test("8. Flat R2 date-based keys and MCP 768 KB fallback RAM guard", () => {
  const r2Src = fs.readFileSync(
    path.join(root, "src/server/media/r2-storage.ts"),
    "utf8",
  );
  assert.ok(r2Src.includes("`ho-so-chung-cu/${datePrefix}/${crypto.randomUUID()}-${input.fileName}`"));
  assert.ok(r2Src.includes("`ho-so-chung-cu/previews/${datePrefix}/${crypto.randomUUID()}-preview${ext}`"));
  assert.ok(!r2Src.includes("`${folder}/${"));

  const mediaSvc = fs.readFileSync(
    path.join(root, "src/server/media/media.service.ts"),
    "utf8",
  );
  assert.ok(mediaSvc.includes("MAX_MCP_FALLBACK_IMAGE_BYTES = 786_432"));
  assert.ok(!mediaSvc.includes("loadMediaUsageTargets"));
});

test("9. Two-object R2 leak compensation, preview backfill on dedupe, and usage reconcile exports", () => {
  const mediaSvc = fs.readFileSync(
    path.join(root, "src/server/media/media.service.ts"),
    "utf8",
  );
  assert.ok(mediaSvc.includes("cleanupUploadedR2Object"));
  assert.ok(mediaSvc.includes("uploadedPreview.publicId"));
  assert.ok(mediaSvc.includes("media.previewPublicId"));
  assert.ok(mediaSvc.includes("MEDIA_UPLOAD_DEDUPLICATED"));
  assert.ok(mediaSvc.includes("MEDIA_METADATA_UPDATED"));
  assert.ok(mediaSvc.includes("export async function reconcileAllMediaUsage("));
  assert.ok(mediaSvc.includes("previewBackfilled"));

  const linksSvc = fs.readFileSync(
    path.join(root, "src/server/media/media-links.service.ts"),
    "utf8",
  );
  assert.ok(linksSvc.includes("export async function reconcileAllMediaUsageLinks("));
  assert.ok(!linksSvc.includes("$transaction("));
});

test("10. Audit polish: isolated D1 create compensation, early R2 size/raster allowlist guard, and clean article labels", () => {
  const mediaSvc = fs.readFileSync(
    path.join(root, "src/server/media/media.service.ts"),
    "utf8",
  );

  // [P1] R2 cleanup catch block must end strictly before secondary post-create operations.
  const uploadStart = mediaSvc.indexOf("export async function uploadMediaFile(");
  const uploadEnd = mediaSvc.indexOf("export async function getMediaUsageSummary(");
  assert.ok(uploadStart >= 0 && uploadEnd > uploadStart);
  const uploadBody = mediaSvc.slice(uploadStart, uploadEnd);
  const createIdx = uploadBody.indexOf("created = await prisma.media.create(");
  assert.ok(createIdx > 0, "Missing isolated prisma.media.create assignment");
  const throwDbIdx = uploadBody.indexOf("throw dbError;", createIdx);
  const addScopesAfterCreateIdx = uploadBody.indexOf("addMediaScopeLinks(prisma, created.id", createIdx);
  const loadScopesAfterCreateIdx = uploadBody.indexOf("loadScopesMapByMediaIds(prisma, [created.id])", createIdx);
  const auditUploadedIdx = uploadBody.indexOf('action: "MEDIA_UPLOADED"', createIdx);
  assert.ok(throwDbIdx > createIdx, "Missing throw dbError after prisma.media.create");
  assert.ok(
    addScopesAfterCreateIdx > throwDbIdx,
    "addMediaScopeLinks must run after the R2-cleanup catch block",
  );
  assert.ok(
    loadScopesAfterCreateIdx > throwDbIdx,
    "loadScopesMapByMediaIds must run after the R2-cleanup catch block",
  );
  assert.ok(
    auditUploadedIdx > throwDbIdx,
    "MEDIA_UPLOADED audit must run after the R2-cleanup catch block",
  );

  // [P2] Early R2 size guard + strict raster allowlist (blocks SVG) before arrayBuffer().
  const allowlistMatch = /const ALLOWED_MCP_RASTER_MIME_TYPES = new Set<string>\(\[([\s\S]*?)\]\);/.exec(
    mediaSvc,
  );
  assert.ok(allowlistMatch, "Missing ALLOWED_MCP_RASTER_MIME_TYPES allowlist");
  const allowlistBody = allowlistMatch[1] ?? "";
  for (const allowed of [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
    "image/gif",
  ]) {
    assert.ok(allowlistBody.includes(`"${allowed}"`), `Missing ${allowed} in allowlist`);
  }
  assert.ok(!allowlistBody.includes("svg"), "SVG must never appear in MCP raster allowlist");

  const inspectStart = mediaSvc.indexOf("export async function inspectMediaAssetForMcp(");
  assert.ok(inspectStart > 0);
  const inspectBody = mediaSvc.slice(inspectStart);
  const sizeGuardIdx = inspectBody.indexOf(
    "object.size === 0 || object.size > MAX_MCP_FALLBACK_IMAGE_BYTES",
  );
  const arrayBufferIdx = inspectBody.indexOf("await object.arrayBuffer()");
  assert.ok(sizeGuardIdx > 0 && arrayBufferIdx > sizeGuardIdx);
  assert.ok(inspectBody.includes("object.body?.cancel().catch(() => undefined)"));
  assert.ok(
    !inspectBody.includes('startsWith("image/")'),
    "inspectMediaAssetForMcp must use strict raster allowlist instead of startsWith('image/')",
  );

  // [P2] Clean article label in resolveEntityLabelsMap.
  const linksSvc = fs.readFileSync(
    path.join(root, "src/server/media/media-links.service.ts"),
    "utf8",
  );
  const labelsStart = linksSvc.indexOf("export async function resolveEntityLabelsMap(");
  const labelsEnd = linksSvc.indexOf("export async function runSafeUsageSync(");
  assert.ok(labelsStart >= 0 && labelsEnd > labelsStart);
  const labelsBody = linksSvc.slice(labelsStart, labelsEnd);
  assert.ok(labelsBody.includes("label: article.title,"));
  assert.ok(!labelsBody.includes("[Bài viết]"));
});

test("extractProjectMediaSlots detects TIMELINE_PROGRESS images[] and legacy image URLs", () => {
  const slots = extractProjectMediaSlots({
    id: "p-timeline",
    name: "Dự án Thực địa",
    slug: "du-an-thuc-dia",
    publicationStatus: "DRAFT",
    thumbnailUrl: null,
    legalSourceUrl: null,
    legalDossier: null,
    page: {
      blocks: [
        {
          type: "TIMELINE_PROGRESS",
          data: {
            heading: "Tiến độ",
            subHeading: "Thực tế công trường",
            currentStatus: "Đang thi công",
            steps: [
              {
                id: "s1",
                date: "T11/2026",
                title: "Thi công móng",
                status: "completed",
                image: "/api/media/ho-so-chung-cu/2026/11/legacy-site.webp",
              },
              {
                id: "s2",
                date: "T12/2026",
                title: "Thi công thân",
                status: "ongoing",
                kind: "field_log",
                images: [
                  { src: "/api/media/ho-so-chung-cu/2026/12/site-1.webp" },
                  { src: "/api/media/ho-so-chung-cu/2026/12/site-2.webp" },
                ],
              },
            ],
          },
        },
      ],
    },
    salesPolicies: [],
  });

  const timelineSlot = slots.find((slot) =>
    slot.slot.includes("TIMELINE_PROGRESS"),
  );
  assert.ok(timelineSlot, "Expected TIMELINE_PROGRESS slot to be extracted");
  assert.ok(
    timelineSlot.publicIds.includes(
      "ho-so-chung-cu/2026/11/legacy-site.webp",
    ),
  );
  assert.ok(
    timelineSlot.publicIds.includes("ho-so-chung-cu/2026/12/site-1.webp"),
  );
  assert.ok(
    timelineSlot.publicIds.includes("ho-so-chung-cu/2026/12/site-2.webp"),
  );
});
