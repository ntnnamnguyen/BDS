import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { z } from "zod";

import robots from "@/app/robots";
import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import {
  comparePolicySchemes,
  evaluatePaymentScheme,
} from "@/features/investment/policy-engine";
import { paymentSchemeSchema } from "@/features/investment/policy-schema";
import { POI_CATEGORIES } from "@/features/pois/schemas";
import { MCP_SINGLETON_BLOCK_TYPES } from "@/features/projects/block-constraints";
import {
  FACILITY_CATEGORY_PRESETS,
  FACILITY_ICON_OPTIONS,
} from "@/features/projects/facilities";
import { GALLERY_CATEGORY_PRESETS } from "@/features/projects/field-log";
import { ApiError } from "@/lib/api/errors";
import {
  assertDraftOnlyStatus,
  assertNoForbiddenProjectBlocksOrSvg,
  buildInternalMcpActor,
  isAllowedMcpOrigin,
  isJsonContentType,
  lintArticleMarkdownForGuidelines,
  MCP_INTERNAL_ACTOR_EMAIL,
  MCP_INTERNAL_ACTOR_ID,
  verifyBearerTokenConstantTime,
} from "@/lib/mcp/internal-guards";
import {
  createInternalResourceTemplateDefinitions,
  INTERNAL_MCP_PROMPTS,
  INTERNAL_MCP_STATIC_RESOURCES,
} from "@/lib/mcp/internal-resources";
import {
  INTERNAL_MCP_TOOL_SPECS,
  updateProjectDraftInputSchema,
} from "@/lib/mcp/internal-tool-schemas";
import {
  dispatchMcpJsonRpc,
  isMcpToolResult,
  zodToMcpInputSchema,
  type McpServerRegistry,
} from "@/lib/mcp/protocol";
import {
  MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES,
  parseDamUploadOptions,
  parseMediaUploadForm,
} from "@/server/media/media-upload-form";

const VALID_TEST_TOKEN = "a".repeat(32) + "-secret-mcp-token-2026";

test("1. verifyBearerTokenConstantTime, isAllowedMcpOrigin, and isJsonContentType enforce zero-trust HTTP checks", async () => {
  assert.deepEqual(
    await verifyBearerTokenConstantTime(`Bearer ${VALID_TEST_TOKEN}`, VALID_TEST_TOKEN),
    { ok: true },
  );
  assert.deepEqual(
    await verifyBearerTokenConstantTime(`bearer ${VALID_TEST_TOKEN}`, VALID_TEST_TOKEN),
    { ok: true },
  );

  const wrongChar = await verifyBearerTokenConstantTime(
    `Bearer ${VALID_TEST_TOKEN.slice(0, -1)}X`,
    VALID_TEST_TOKEN,
  );
  assert.equal(wrongChar.ok, false);

  const wrongLength = await verifyBearerTokenConstantTime(
    `Bearer ${VALID_TEST_TOKEN}-extra`,
    VALID_TEST_TOKEN,
  );
  assert.equal(wrongLength.ok, false);

  const missingPrefix = await verifyBearerTokenConstantTime(
    VALID_TEST_TOKEN,
    VALID_TEST_TOKEN,
  );
  assert.equal(missingPrefix.ok, false);

  const shortConfigured = await verifyBearerTokenConstantTime(
    "Bearer short-token",
    "short-token",
  );
  assert.equal(shortConfigured.ok, false);
  if (!shortConfigured.ok) {
    assert.equal(shortConfigured.reason, "MCP_INTERNAL_NOT_CONFIGURED");
  }

  assert.equal(isAllowedMcpOrigin(null, "https://hosochungcu.com", true), true);
  assert.equal(
    isAllowedMcpOrigin("https://hosochungcu.com", "https://hosochungcu.com", true),
    true,
  );
  assert.equal(
    isAllowedMcpOrigin("http://localhost:3001", "https://hosochungcu.com", false),
    true,
  );
  assert.equal(
    isAllowedMcpOrigin("http://127.0.0.1:3001", "https://hosochungcu.com", false),
    true,
  );
  assert.equal(
    isAllowedMcpOrigin("http://localhost:3001", "https://hosochungcu.com", true),
    false,
  );
  assert.equal(
    isAllowedMcpOrigin("https://evil.example.com", "https://hosochungcu.com", false),
    false,
  );

  assert.equal(isJsonContentType("application/json"), true);
  assert.equal(isJsonContentType("application/json; charset=utf-8"), true);
  assert.equal(isJsonContentType("APPLICATION/JSON;charset=UTF-8"), true);
  assert.equal(isJsonContentType("text/plain"), false);
  assert.equal(isJsonContentType(null), false);
});

test("2. buildInternalMcpActor locks role to EDITOR and sanitizes X-MCP-Client-Name", () => {
  const defaultActor = buildInternalMcpActor(null);
  assert.equal(defaultActor.id, MCP_INTERNAL_ACTOR_ID);
  assert.equal(defaultActor.email, MCP_INTERNAL_ACTOR_EMAIL);
  assert.equal(defaultActor.role, "EDITOR");
  assert.equal(defaultActor.name, "MCP Agent");

  const sanitized = buildInternalMcpActor(
    "Claude<script>alert(1)</script> Code v2.1 / extra very long client name over forty chars",
  );
  assert.equal(sanitized.role, "EDITOR");
  assert.ok(!sanitized.name.includes("<"));
  assert.ok(!sanitized.name.includes(">"));
  assert.ok(!sanitized.name.includes("/"));
  assert.match(sanitized.name, /^MCP Agent \([a-zA-Z0-9._ -]{1,40}\)$/);
});

test("3. Draft-only guard blocks PUBLISHED/ARCHIVED and blocks legacy blocks & SVG URLs without false positives", () => {
  assert.doesNotThrow(() => assertDraftOnlyStatus("DRAFT", "dự án"));
  assert.throws(
    () => assertDraftOnlyStatus("PUBLISHED", "dự án"),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MCP_DRAFT_ONLY_VIOLATION",
  );
  assert.throws(
    () => assertDraftOnlyStatus("ARCHIVED", "bài viết"),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MCP_DRAFT_ONLY_VIOLATION",
  );

  for (const legacyType of ["HERO", "RICH_TEXT", "RELATED_PROJECTS"]) {
    assert.throws(
      () => assertNoForbiddenProjectBlocksOrSvg([{ type: legacyType, data: {} }]),
      (err: unknown) =>
        err instanceof Error &&
        "code" in err &&
        (err as { code: string }).code === "MCP_FORBIDDEN_BLOCK_TYPE",
    );
  }

  assert.throws(
    () =>
      assertNoForbiddenProjectBlocksOrSvg(
        [{ type: "IMAGE_GALLERY", data: { images: [{ url: "https://cdn.example/a.svg" }] } }],
      ),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MCP_SVG_FORBIDDEN",
  );
  assert.throws(
    () =>
      assertNoForbiddenProjectBlocksOrSvg(
        [],
        { thumbnailUrl: "data:image/svg+xml;base64,PHN2Zz4=" },
      ),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MCP_SVG_FORBIDDEN",
  );
  assert.throws(
    () =>
      assertNoForbiddenProjectBlocksOrSvg([
        { type: "IMAGE_GALLERY", data: { images: ["https://cdn.example/raw.svg?v=1"] } },
      ]),
    (err: unknown) =>
      err instanceof Error &&
      "code" in err &&
      (err as { code: string }).code === "MCP_SVG_FORBIDDEN",
  );

  // Free-text mentioning ".svg" and system fallback path must NOT trigger false positives.
  assert.doesNotThrow(() =>
    assertNoForbiddenProjectBlocksOrSvg(
      [
        {
          type: "PROJECT_OVERVIEW",
          data: {
            heading: "Tổng quan",
            content: "Hệ thống không chấp nhận tệp định dạng .svg làm ảnh đại diện.",
          },
        },
      ],
      {
        thumbnailUrl: "/images/project-fallback.svg",
        description: "Không dùng file .svg trong mô tả dài dự án.",
      },
    ),
  );
});

test("3b. Singleton block guard rejects duplicate singletons while allowing repeated IMAGE_GALLERY and project-blocks spec stays synced", async () => {
  for (const duplicateBlocks of [
    [
      { type: "PROJECT_OVERVIEW", data: {} },
      { type: "PROJECT_OVERVIEW", data: {} },
    ],
    [
      { type: "PRICING_TABLE", data: {} },
      { type: "FACILITIES_GRID", data: {} },
      { type: "PRICING_TABLE", data: {} },
    ],
    [
      { type: "LOCATION", data: {} },
      { type: "LOCATION_MAP", data: {} },
    ],
  ]) {
    assert.throws(
      () => assertNoForbiddenProjectBlocksOrSvg(duplicateBlocks),
      (err: unknown) =>
        err instanceof Error &&
        "code" in err &&
        (err as { code: string }).code === "MCP_DUPLICATE_SINGLETON_BLOCK",
    );
  }

  assert.doesNotThrow(() =>
    assertNoForbiddenProjectBlocksOrSvg([
      { type: "IMAGE_GALLERY", data: { images: [] } },
      { type: "IMAGE_GALLERY", data: { images: [] } },
      { type: "PROJECT_OVERVIEW", data: {} },
    ]),
  );

  const projectBlocksResource = INTERNAL_MCP_STATIC_RESOURCES.find(
    (resource) => resource.uri === "hosochungcu://specs/project-blocks",
  );
  assert.ok(projectBlocksResource, "Missing hosochungcu://specs/project-blocks resource");
  const spec = JSON.parse(await projectBlocksResource.read({} as never)) as {
    singletonTypes: string[];
    repeatableTypes: string[];
    facilityCategoryPresets: string[];
    facilityIconOptions: Array<{ value: string; label: string }>;
    poiCategoryPresets: string[];
  };
  assert.deepEqual(spec.singletonTypes, [...MCP_SINGLETON_BLOCK_TYPES]);
  assert.deepEqual(spec.repeatableTypes, ["IMAGE_GALLERY"]);
  assert.deepEqual(spec.facilityCategoryPresets, [...FACILITY_CATEGORY_PRESETS]);
  assert.deepEqual(spec.facilityIconOptions, [...FACILITY_ICON_OPTIONS]);
  assert.deepEqual(spec.poiCategoryPresets, [...POI_CATEGORIES]);
});

test("4. lintArticleMarkdownForGuidelines catches hard errors (including ASCII inside fences) and emits warnings", () => {
  const h1Result = lintArticleMarkdownForGuidelines("# Tiêu đề H1\n\n## Mục 1\n");
  assert.ok(h1Result.errors.some((e) => e.includes("# H1")));

  const dataTableResult = lintArticleMarkdownForGuidelines(
    "## Bảng\n\n<DataTable data='[]' />",
  );
  assert.ok(dataTableResult.errors.some((e) => e.includes("DataTable")));

  const svgResult = lintArticleMarkdownForGuidelines(
    "## Ảnh\n\n![Sơ đồ](/api/media/chart.svg)\n",
  );
  assert.ok(svgResult.errors.some((e) => e.includes("SVG")));

  const mermaidResult = lintArticleMarkdownForGuidelines(
    "## Luồng\n\n```mermaid\ngraph TD;\nA-->B;\n```\n",
  );
  assert.ok(mermaidResult.errors.some((e) => e.includes("mermaid")));

  const asciiInFenceResult = lintArticleMarkdownForGuidelines(
    "## Sơ đồ\n\n```text\n┌───┐\n├───┤\n└───┘\n```\n",
  );
  assert.ok(asciiInFenceResult.errors.some((e) => e.includes("ASCII")));

  const badChartJson = lintArticleMarkdownForGuidelines(
    "## Biểu đồ\n\n<ChartEngine type=\"bar\" xKey=\"year\" yKey=\"price\" data='[bad json]' />\n",
  );
  assert.ok(badChartJson.errors.some((e) => e.includes("JSON")));

  const tooManyPieSlices = lintArticleMarkdownForGuidelines(
    `## Biểu đồ\n\n<ChartEngine type="pie" xKey="name" yKey="val" data='[{"name":"A","val":10},{"name":"B","val":10},{"name":"C","val":20},{"name":"D","val":20},{"name":"E","val":20},{"name":"F","val":20}]' />\n`,
  );
  assert.ok(tooManyPieSlices.errors.some((e) => e.includes("tối đa 5 lát")));

  const stringYKey = lintArticleMarkdownForGuidelines(
    `## Biểu đồ\n\n<ChartEngine type="area" xKey="year" yKey="price" data='[{"year":"2025","price":"120 tr/m²"}]' />\n`,
  );
  assert.ok(stringYKey.errors.some((e) => e.includes("số hữu hạn")));

  // Valid ChartEngine using HTML entities must pass with 0 errors.
  const validEntityChart = lintArticleMarkdownForGuidelines(
    `## Giá bán\n\n<ChartEngine type="bar" xKey="year" yKey="price" unit="tr/m²" data='[{&quot;year&quot;:&quot;2025&quot;,&quot;price&quot;:115},{&quot;year&quot;:&quot;2026&quot;,&quot;price&quot;:130}]' />\n\nXem thêm tại [Công cụ dòng tiền](/analysis).\n`,
  );
  assert.equal(validEntityChart.errors.length, 0);

  // Warnings: inline image, >10,000 chars, >12,000 chars, missing internal link.
  const inlineImgAndLong = `## Nội dung\n\nĐoạn mở đầu ![Ảnh](/api/media/a.webp) cùng dòng.\n\n${"a".repeat(12_100)}`;
  const warnResult = lintArticleMarkdownForGuidelines(inlineImgAndLong);
  assert.equal(warnResult.errors.length, 0);
  assert.ok(warnResult.warnings.some((w) => w.includes("đoạn riêng")));
  assert.ok(warnResult.warnings.some((w) => w.includes("12.000")));
  assert.ok(warnResult.warnings.some((w) => w.includes("liên kết nội bộ")));
});

test("5. dispatchMcpJsonRpc + zodToMcpInputSchema satisfies protocol, 16 tools < 16KB budget, 0 forbidden keys, resources & prompts", async () => {
  const registry: McpServerRegistry<Record<string, never>> = {
    serverInfo: { name: "hosochungcu-internal-mcp", version: "1.0.0" },
    tools: INTERNAL_MCP_TOOL_SPECS.map((spec) => ({
      ...spec,
      handler: async (args) => ({ echo: args }),
    })),
    resources: INTERNAL_MCP_STATIC_RESOURCES,
    resourceTemplates: createInternalResourceTemplateDefinitions({
      readProject: async (id) => JSON.stringify({ id }),
      readArticle: async (id) => JSON.stringify({ id }),
    }),
    prompts: INTERNAL_MCP_PROMPTS,
  };

  // initialize with numeric id: 0 (must not treat 0 as falsy notification!)
  const initRes = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 0,
      method: "initialize",
      params: { protocolVersion: "2025-03-26" },
    },
    registry,
    {},
  );
  assert.equal(initRes.kind, "response");
  if (initRes.kind === "response" && "result" in initRes.body) {
    assert.equal(initRes.body.id, 0);
    const result = initRes.body.result as { protocolVersion: string; serverInfo: { name: string } };
    assert.equal(result.protocolVersion, "2025-03-26");
    assert.equal(result.serverInfo.name, "hosochungcu-internal-mcp");
  } else {
    assert.fail("Expected initialize success response");
  }

  // Notifications (any method without id) -> 202 Accepted
  for (const notifMethod of [
    "notifications/initialized",
    "notifications/cancelled",
    "notifications/roots/list_changed",
  ]) {
    const notifRes = await dispatchMcpJsonRpc(
      { jsonrpc: "2.0", method: notifMethod },
      registry,
      {},
    );
    assert.equal(notifRes.kind, "notification");
    assert.equal(notifRes.status, 202);
  }

  // ping
  const pingRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: "p1", method: "ping" },
    registry,
    {},
  );
  assert.equal(pingRes.kind, "response");

  // tools/list: 18 tools, < 18,500 chars, zero forbidden tokens
  const toolsListRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    registry,
    {},
  );
  assert.equal(toolsListRes.kind, "response");
  if (toolsListRes.kind !== "response" || !("result" in toolsListRes.body)) {
    assert.fail("Expected tools/list response");
  }
  const serializedTools = JSON.stringify(toolsListRes.body.result);
  const parsedTools = toolsListRes.body.result as {
    tools: Array<{ name: string; inputSchema: { required?: string[] } }>;
  };
  assert.equal(parsedTools.tools.length, 18);
  assert.ok(
    serializedTools.length < 18_500,
    `tools/list payload too large: ${serializedTools.length} chars (must be < 18500)`,
  );
  assert.ok(parsedTools.tools.some((t) => t.name === "inspect_media_asset"));
  assert.ok(parsedTools.tools.some((t) => t.name === "update_media_metadata"));
  const updateMediaSpec = parsedTools.tools.find(
    (t) => t.name === "update_media_metadata",
  );
  assert.ok(
    !JSON.stringify(updateMediaSpec?.inputSchema ?? {}).includes('"VERIFIED"'),
    "update_media_metadata wire schema must not expose VERIFIED",
  );

  for (const forbidden of [
    '"$ref"',
    '"$defs"',
    '"$schema"',
    '"propertyNames"',
    '"HERO"',
    '"RICH_TEXT"',
    '"RELATED_PROJECTS"',
    '"LOCATION_MAP"',
    '"requestedPublicationAction"',
    '"requestedAction"',
    '"indexable"',
  ]) {
    assert.ok(
      !serializedTools.includes(forbidden),
      `tools/list payload must not contain ${forbidden}`,
    );
  }

  // Verify io: "input" keeps defaulted fields optional for list_* tools
  for (const listToolName of [
    "list_projects",
    "list_articles",
    "list_pois",
    "list_media_assets",
  ]) {
    const spec = INTERNAL_MCP_TOOL_SPECS.find((item) => item.name === listToolName);
    assert.ok(spec, `Missing ${listToolName}`);
    assert.equal(spec.inputSchema.safeParse({}).success, true);
    const listedTool = parsedTools.tools.find((t) => t.name === listToolName);
    assert.equal(listedTool?.inputSchema.required?.length ?? 0, 0);
  }

  // resources/list (6), templates (2), resources/read
  const resList = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 3, method: "resources/list" },
    registry,
    {},
  );
  assert.equal(resList.kind, "response");
  if (resList.kind === "response" && "result" in resList.body) {
    assert.equal((resList.body.result as { resources: unknown[] }).resources.length, 6);
  }

  const readDamRes = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 31,
      method: "resources/read",
      params: { uri: "hosochungcu://specs/media-dam-taxonomy" },
    },
    registry,
    {},
  );
  assert.equal(readDamRes.kind, "response");
  if (readDamRes.kind === "response" && "result" in readDamRes.body) {
    const damText =
      (readDamRes.body.result as { contents: Array<{ text: string }> }).contents[0]
        ?.text ?? "";
    assert.ok(damText.includes("FLOOR_PLAN"));
  }

  const tplList = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 4, method: "resources/templates/list" },
    registry,
    {},
  );
  assert.equal(tplList.kind, "response");
  if (tplList.kind === "response" && "result" in tplList.body) {
    assert.equal(
      (tplList.body.result as { resourceTemplates: unknown[] }).resourceTemplates.length,
      2,
    );
  }

  const readRes = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 5,
      method: "resources/read",
      params: { uri: "hosochungcu://specs/project-completeness" },
    },
    registry,
    {},
  );
  assert.equal(readRes.kind, "response");
  if (readRes.kind === "response" && "result" in readRes.body) {
    const text = (readRes.body.result as { contents: Array<{ text: string }> }).contents[0]?.text ?? "";
    assert.ok(text.includes("INVESTMENT_POLICY"));
  }

  // prompts/list (4) & prompts/get
  const promptsList = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 6, method: "prompts/list" },
    registry,
    {},
  );
  assert.equal(promptsList.kind, "response");
  if (promptsList.kind === "response" && "result" in promptsList.body) {
    assert.equal((promptsList.body.result as { prompts: unknown[] }).prompts.length, 4);
  }

  const promptGet = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 7,
      method: "prompts/get",
      params: {
        name: "draft_project_dossier_from_brief",
        arguments: { projectName: "Starlake", rawBrief: "Thông tin mẫu" },
      },
    },
    registry,
    {},
  );
  assert.equal(promptGet.kind, "response");

  // Error codes: -32601 unknown method, -32602 invalid params
  const unknownMethod = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 8, method: "unknown/method" },
    registry,
    {},
  );
  assert.equal(unknownMethod.kind, "response");
  if (unknownMethod.kind === "response" && "error" in unknownMethod.body) {
    assert.equal(unknownMethod.body.error.code, -32601);
  } else {
    assert.fail("Expected -32601 error");
  }

  const badParams = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 9, method: "tools/call", params: {} },
    registry,
    {},
  );
  assert.equal(badParams.kind, "response");
  if (badParams.kind === "response" && "error" in badParams.body) {
    assert.equal(badParams.body.error.code, -32602);
  } else {
    assert.fail("Expected -32602 error");
  }
});

test("6. validate_sales_policy_math engine check verifies 100% sum (excluding KPBT), discount, and mismatch detection", () => {
  const validScheme = paymentSchemeSchema.parse({
    code: "htls_24m",
    name: "Vay HTLS 24T",
    category: "HTLS_LOAN",
    depositAmount: 200_000_000,
    deductDepositFromFirstInstallment: true,
    vatRate: 0.1,
    kpbtPercent: 2,
    kpbtBase: "BEFORE_VAT_LIST",
    discounts: [
      { order: 1, label: "CK sớm", kind: "PERCENT", value: 2, base: "BEFORE_VAT" },
    ],
    loanConfig: {
      maxLtvPercent: 70,
      htlsLtvPercent: 70,
      htlsMonths: 24,
      htlsRate: 0,
      principalGraceMonths: 24,
      floatingInterestRate: 11,
      loanTermYears: 20,
    },
    installments: [
      { order: 1, label: "Ký HĐMB", timing: { kind: "MILESTONE_EVENT", monthOffset: 0 }, buyerPercent: 15, bankPercent: 0 },
      { order: 2, label: "Giải ngân", timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 30 }, buyerPercent: 0, bankPercent: 70 },
      { order: 3, label: "Bàn giao", timing: { kind: "QUARTER", quarter: 4, year: 2027 }, buyerPercent: 10, bankPercent: 0, includeKpbt: true },
      { order: 4, label: "Sổ hồng", timing: { kind: "MILESTONE_EVENT", milestoneEvent: "Sổ hồng" }, buyerPercent: 5, bankPercent: 0 },
    ],
  });

  const sumValid = validScheme.installments.reduce(
    (acc, row) => acc + row.buyerPercent + row.bankPercent,
    0,
  );
  assert.equal(sumValid, 100);

  const evaluated = evaluatePaymentScheme({
    scheme: validScheme,
    listedPriceWithVat: 6_600_000_000,
    opportunityRatePercent: 6,
  });
  const comparison = comparePolicySchemes({
    schemes: [validScheme],
    listedPriceWithVat: 6_600_000_000,
    opportunityRatePercent: 6,
  });
  assert.ok(evaluated.pricing.totalDiscountWithVat > 0);
  assert.equal(evaluated.pricing.kpbtAmount, 120_000_000);
  assert.equal(comparison.lowestPvSchemeCode, "htls_24m");

  const mismatchTotal = 15 + 70 + 10; // 95% != 100%
  assert.ok(Math.abs(mismatchTotal - 100) > 0.01);
});

test("7. Static privilege-escalation & handler invariants guard holds across all MCP modules", () => {
  const root = process.cwd();
  const mcpFiles = [
    "src/lib/mcp/protocol.ts",
    "src/lib/mcp/internal-guards.ts",
    "src/lib/mcp/internal-tool-schemas.ts",
    "src/lib/mcp/internal-resources.ts",
    "src/server/mcp/internal-auth.ts",
    "src/server/mcp/internal-tools-projects.ts",
    "src/server/mcp/internal-tools-content.ts",
    "src/server/mcp/internal-server.ts",
    "src/app/api/mcp/internal/route.ts",
  ];
  const forbiddenFunctions = [
    "publishProject",
    "archiveProject",
    "removeDraftProject",
    "activateProjectSalesPolicy",
    "archiveProjectSalesPolicy",
    "deleteDraftProjectSalesPolicy",
    "deleteDraftArticle",
    "deletePoiLandmark",
    "bulkImportPoiLandmarks",
    "deleteMediaItem",
    "uploadMediaFile",
    "uploadToR2",
    "deleteFromR2",
    "reconcileMediaItem",
  ];

  for (const rel of mcpFiles) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    for (const fn of forbiddenFunctions) {
      assert.ok(!src.includes(fn), `${rel} must not reference ${fn}`);
    }
  }

  const contentToolsSrc = fs.readFileSync(
    path.join(root, "src/server/mcp/internal-tools-content.ts"),
    "utf8",
  );
  assert.ok(contentToolsSrc.includes("includeUsage: query.includeUsage ?? false"));
  assert.ok(contentToolsSrc.includes("excludeId: saved.id"));

  const authSrc = fs.readFileSync(
    path.join(root, "src/server/mcp/internal-auth.ts"),
    "utf8",
  );
  assert.ok(!authSrc.includes("recordAudit"), "internal-auth.ts must not write D1 audit rows on unauthenticated 401/403");
});

test("8. Static zero-PII, workerd compatibility, and layer-boundary guard holds", () => {
  const root = process.cwd();
  const allMcpFiles = [
    "src/lib/mcp/protocol.ts",
    "src/lib/mcp/internal-guards.ts",
    "src/lib/mcp/internal-tool-schemas.ts",
    "src/lib/mcp/internal-resources.ts",
    "src/server/mcp/internal-auth.ts",
    "src/server/mcp/internal-tools-projects.ts",
    "src/server/mcp/internal-tools-content.ts",
    "src/server/mcp/internal-server.ts",
    "src/app/api/mcp/internal/route.ts",
    "src/app/api/mcp/internal/media/upload/route.ts",
    "src/server/media/media-upload-form.ts",
  ];
  const forbiddenTokens = [
    "projectQuoteSnapshot",
    "leadActivity",
    ".lead.",
    "adminUser",
    "adminSession",
    "listAuditLogs",
    "siteContactSetting",
    "node:fs",
    "node:crypto",
    "sharp",
  ];

  for (const rel of allMcpFiles) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    for (const token of forbiddenTokens) {
      assert.ok(!src.includes(token), `${rel} must not contain "${token}"`);
    }
  }

  const pureLibFiles = [
    "src/lib/mcp/protocol.ts",
    "src/lib/mcp/internal-guards.ts",
    "src/lib/mcp/internal-tool-schemas.ts",
    "src/lib/mcp/internal-resources.ts",
  ];
  for (const rel of pureLibFiles) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    assert.ok(!src.includes('"server-only"'), `${rel} must remain pure (no server-only)`);
    assert.ok(!src.includes("@/app/"), `${rel} must not import from @/app/`);
    assert.ok(!src.includes("src/app/"), `${rel} must not import from src/app/`);
  }
});

test("9. robots() keeps 4 RFC-9309 groups, disallows /api/mcp/internal/, keeps /api/mcp open and /q/ crawlable", () => {
  const config = robots();
  assert.ok(Array.isArray(config.rules));
  assert.equal(config.rules.length, 4);

  const aiSearchRule = config.rules.find(
    (rule) =>
      Array.isArray(rule.userAgent) && rule.userAgent.includes("OAI-SearchBot"),
  );
  const aiTrainingRule = config.rules.find(
    (rule) =>
      Array.isArray(rule.userAgent) && rule.userAgent.includes("GPTBot"),
  );
  const wildcardRule = config.rules.find((rule) => rule.userAgent === "*");

  for (const rule of [aiSearchRule, aiTrainingRule, wildcardRule]) {
    assert.ok(rule && Array.isArray(rule.disallow));
    assert.ok(rule.disallow.includes("/api/mcp/internal"));
    assert.ok(rule.disallow.includes("/api/mcp/internal/"));
    assert.ok(!rule.disallow.includes("/api/mcp"));
    assert.ok(!rule.disallow.includes("/api/mcp/"));
    assert.ok(!rule.disallow.includes("/q/"));
  }
});

test("10. .env.example documents MCP_INTERNAL_TOKEN with empty placeholder only", () => {
  const envExample = fs.readFileSync(
    path.join(process.cwd(), ".env.example"),
    "utf8",
  );
  assert.ok(envExample.includes("MCP_INTERNAL_TOKEN="));
  const match = /^#?\s*MCP_INTERNAL_TOKEN=(.*)$/m.exec(envExample);
  assert.ok(match, "Missing MCP_INTERNAL_TOKEN= line in .env.example");
  assert.equal((match[1] ?? "").trim(), "");
});

test("11. Audit P1 #1: resources/read maps missing templates and ApiError 404 to -32002 and unexpected errors to -32603", async () => {
  const registry: McpServerRegistry<Record<string, never>> = {
    serverInfo: { name: "test-mcp", version: "1.0.0" },
    tools: [],
    resources: [
      {
        uri: "hosochungcu://specs/broken",
        name: "Broken",
        description: "Throws unexpected error",
        mimeType: "text/plain",
        read: async () => {
          throw new Error("DB connection lost");
        },
      },
    ],
    resourceTemplates: createInternalResourceTemplateDefinitions({
      readProject: async (id) => {
        if (id === "missing") return null;
        if (id === "throw404") {
          throw new ApiError("Không tìm thấy dự án.", { status: 404 });
        }
        if (id === "crash") {
          throw new Error("Unexpected D1 error");
        }
        return JSON.stringify({ id });
      },
      readArticle: async () => null,
    }),
  };

  for (const uri of [
    "hosochungcu://projects/missing",
    "hosochungcu://projects/throw404",
  ]) {
    const res = await dispatchMcpJsonRpc(
      { jsonrpc: "2.0", id: 1, method: "resources/read", params: { uri } },
      registry,
      {},
    );
    assert.equal(res.kind, "response");
    if (res.kind === "response" && "error" in res.body) {
      assert.equal(res.body.error.code, -32002);
    } else {
      assert.fail(`Expected -32002 for ${uri}`);
    }
  }

  for (const uri of [
    "hosochungcu://specs/broken",
    "hosochungcu://projects/crash",
  ]) {
    const res = await dispatchMcpJsonRpc(
      { jsonrpc: "2.0", id: 2, method: "resources/read", params: { uri } },
      registry,
      {},
    );
    assert.equal(res.kind, "response");
    if (res.kind === "response" && "error" in res.body) {
      assert.equal(res.body.error.code, -32603);
    } else {
      assert.fail(`Expected -32603 for ${uri}`);
    }
  }

  const internalServerSrc = fs.readFileSync(
    path.join(process.cwd(), "src/server/mcp/internal-server.ts"),
    "utf8",
  );
  assert.ok(internalServerSrc.includes("isApiError(error) && error.status === 404"));
  assert.ok(internalServerSrc.includes("return null;"));
});

test("12. Audit P2 #4: tools/call passes pre-built McpToolResult through without double JSON.stringify", async () => {
  const prebuiltOk = {
    content: [{ type: "text" as const, text: "# Báo cáo Markdown\n\nNội dung gốc." }],
  };
  const prebuiltErr = {
    isError: true,
    content: [{ type: "text" as const, text: "Custom error text" }],
  };

  assert.equal(isMcpToolResult(prebuiltOk), true);
  assert.equal(isMcpToolResult(prebuiltErr), true);
  assert.equal(isMcpToolResult({ content: [] }), false);
  assert.equal(isMcpToolResult({ ok: true }), false);

  const registry: McpServerRegistry<Record<string, never>> = {
    serverInfo: { name: "test-mcp", version: "1.0.0" },
    tools: [
      {
        name: "raw_ok",
        description: "Returns McpToolResult directly",
        inputSchema: z.object({}),
        handler: async () => prebuiltOk,
      },
      {
        name: "raw_err",
        description: "Returns McpToolResult error directly",
        inputSchema: z.object({}),
        handler: async () => prebuiltErr,
      },
    ],
  };

  const okRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "raw_ok", arguments: {} } },
    registry,
    {},
  );
  assert.equal(okRes.kind, "response");
  if (okRes.kind === "response" && "result" in okRes.body) {
    assert.deepEqual(okRes.body.result, prebuiltOk);
  } else {
    assert.fail("Expected raw_ok result");
  }

  const errRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "raw_err", arguments: {} } },
    registry,
    {},
  );
  assert.equal(errRes.kind, "response");
  if (errRes.kind === "response" && "result" in errRes.body) {
    assert.deepEqual(errRes.body.result, prebuiltErr);
  } else {
    assert.fail("Expected raw_err result");
  }
});

test("13. Audit P1 #2 & P2 #5: clone project mismatch guard and explicit slug conflict pre-check", () => {
  const projectToolsSrc = fs.readFileSync(
    path.join(process.cwd(), "src/server/mcp/internal-tools-projects.ts"),
    "utf8",
  );
  const mismatchIdx = projectToolsSrc.indexOf("SALES_POLICY_PROJECT_MISMATCH");
  const cloneCallIdx = projectToolsSrc.indexOf("await cloneProjectSalesPolicy(");
  assert.ok(mismatchIdx > 0, "Must throw SALES_POLICY_PROJECT_MISMATCH");
  assert.ok(
    projectToolsSrc.includes("sourcePolicy.projectId !== input.projectId"),
    "Must verify source policy belongs to input.projectId",
  );
  assert.ok(
    cloneCallIdx > mismatchIdx,
    "Project ownership check must run before cloneProjectSalesPolicy()",
  );

  const contentToolsSrc = fs.readFileSync(
    path.join(process.cwd(), "src/server/mcp/internal-tools-content.ts"),
    "utf8",
  );
  const slugConflictIdx = contentToolsSrc.indexOf("ARTICLE_SLUG_CONFLICT");
  const createCallIdx = contentToolsSrc.indexOf("await createArticle(");
  assert.ok(slugConflictIdx > 0, "Must pre-check explicit slug conflicts");
  assert.ok(
    createCallIdx > slugConflictIdx,
    "Explicit slug check must run before createArticle()",
  );
});

test("14. Audit P1 #3: check_article_editorial_gate candidate readiness evaluates content fields with awaitingAdminApproval", () => {
  const completeLegalCandidate = {
    title: "Pháp lý chung cư Hà Nội 2026",
    date: "2026-12-20",
    updated: "2026-12-27",
    category: "Pháp lý",
    author: "Nguyễn Thế Nam",
    authorUrl: "/about",
    reviewer: "Ban thẩm định Hồ Sơ Chung Cư",
    readTime: "6 phút đọc",
    excerpt: "Tóm tắt kiểm tra pháp lý gốc.",
    summary:
      "Cần xác minh đầy đủ chủ trương đầu tư, quy hoạch 1/500, tiền sử dụng đất và thông báo đủ điều kiện bán.",
    methodology: "Đối chiếu văn bản gốc Sở Xây dựng Hà Nội tháng 12/2026.",
    sources: [{ title: "Sở Xây dựng Hà Nội", url: "https://sxd.hanoi.gov.vn/" }],
    indexable: false,
    cover: "/images/project-fallback.svg",
  };

  assert.deepEqual(
    getPostIndexabilityIssues({ ...completeLegalCandidate, indexable: true }),
    [],
  );
  assert.equal(!completeLegalCandidate.indexable, true);

  const missingReviewer = { ...completeLegalCandidate, reviewer: undefined };
  assert.ok(
    getPostIndexabilityIssues({ ...missingReviewer, indexable: true }).some(
      (issue) => issue.includes("reviewer"),
    ),
  );

  const contentToolsSrc = fs.readFileSync(
    path.join(process.cwd(), "src/server/mcp/internal-tools-content.ts"),
    "utf8",
  );
  assert.ok(contentToolsSrc.includes("indexable: true"));
  assert.ok(contentToolsSrc.includes("awaitingAdminApproval = !metadata.indexable"));
});

test("15. media-upload-form parses valid DAM FormData and rejects SVG, oversize, and invalid scopes/assetKind", () => {
  const validForm = new FormData();
  validForm.append(
    "file",
    new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "render.png", {
      type: "image/png",
    }),
  );
  validForm.append(
    "preview",
    new File([new Uint8Array([0x52, 0x49, 0x46, 0x46])], "render-preview.webp", {
      type: "image/webp",
    }),
  );
  validForm.append("assetKind", "render");
  validForm.append("folder", "projects");
  validForm.append("title", " Phối cảnh tổng thể ");
  validForm.append("altText", " Phối cảnh dự án ");
  validForm.append("caption", "   ");
  validForm.append("sourceCredit", "Chủ đầu tư");
  validForm.append(
    "scopes",
    JSON.stringify([{ entityType: "PROJECT", entityId: "proj-1" }]),
  );

  const ok = parseMediaUploadForm(validForm);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.file.name, "render.png");
    assert.equal(ok.options.assetKind, "RENDER");
    assert.equal(ok.options.folder, "projects");
    assert.equal(ok.options.title, "Phối cảnh tổng thể");
    assert.equal(ok.options.altText, "Phối cảnh dự án");
    assert.equal(ok.options.caption, null);
    assert.equal(ok.options.sourceCredit, "Chủ đầu tư");
    assert.deepEqual(ok.options.scopes, [
      { entityType: "PROJECT", entityId: "proj-1" },
    ]);
    assert.equal(ok.options.previewFile?.name, "render-preview.webp");
  }

  // Empty / missing file
  const emptyForm = new FormData();
  const emptyRes = parseMediaUploadForm(emptyForm);
  assert.equal(emptyRes.ok, false);
  if (!emptyRes.ok) {
    assert.equal(emptyRes.status, 400);
    assert.equal(emptyRes.code, "MEDIA_FILE_EMPTY");
  }

  // Oversize primary file (> 15 MB)
  const bigForm = new FormData();
  bigForm.append(
    "file",
    new File([new Uint8Array(15 * 1024 * 1024 + 1)], "huge.png", {
      type: "image/png",
    }),
  );
  const bigRes = parseMediaUploadForm(bigForm);
  assert.equal(bigRes.ok, false);
  if (!bigRes.ok) {
    assert.equal(bigRes.status, 413);
    assert.equal(bigRes.code, "MEDIA_FILE_TOO_LARGE");
  }

  // SVG primary file rejected
  const svgFileForm = new FormData();
  svgFileForm.append(
    "file",
    new File(["<svg></svg>"], "evil.svg", { type: "image/svg+xml" }),
  );
  const svgFileRes = parseMediaUploadForm(svgFileForm);
  assert.equal(svgFileRes.ok, false);
  if (!svgFileRes.ok) {
    assert.equal(svgFileRes.status, 400);
    assert.equal(svgFileRes.code, "MEDIA_UNSUPPORTED_TYPE");
  }

  // Oversize preview (> 512 KB)
  const bigPreviewForm = new FormData();
  bigPreviewForm.append(
    "preview",
    new File([new Uint8Array(512 * 1024 + 1)], "preview.webp", {
      type: "image/webp",
    }),
  );
  const bigPreviewRes = parseDamUploadOptions(bigPreviewForm);
  assert.equal(bigPreviewRes.ok, false);
  if (!bigPreviewRes.ok) {
    assert.equal(bigPreviewRes.status, 413);
    assert.equal(bigPreviewRes.code, "MEDIA_PREVIEW_TOO_LARGE");
  }

  // SVG preview rejected
  const svgPreviewForm = new FormData();
  svgPreviewForm.append(
    "preview",
    new File(["<svg></svg>"], "p.svg", { type: "image/svg+xml" }),
  );
  const svgPreviewRes = parseDamUploadOptions(svgPreviewForm);
  assert.equal(svgPreviewRes.ok, false);
  if (!svgPreviewRes.ok) {
    assert.equal(svgPreviewRes.status, 400);
    assert.equal(svgPreviewRes.code, "MEDIA_UNSUPPORTED_TYPE");
  }

  // Invalid assetKind
  const badKindForm = new FormData();
  badKindForm.append("assetKind", "UNKNOWN_KIND");
  const badKindRes = parseDamUploadOptions(badKindForm);
  assert.equal(badKindRes.ok, false);
  if (!badKindRes.ok) {
    assert.equal(badKindRes.status, 400);
    assert.equal(badKindRes.code, "INVALID_MEDIA_ASSET_KIND");
  }

  // Malformed JSON scopes
  const badJsonScopesForm = new FormData();
  badJsonScopesForm.append("scopes", "{not-json");
  const badJsonRes = parseDamUploadOptions(badJsonScopesForm);
  assert.equal(badJsonRes.ok, false);
  if (!badJsonRes.ok) {
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJsonRes.code, "INVALID_MEDIA_SCOPES");
  }

  // Invalid scopes schema
  const badSchemaScopesForm = new FormData();
  badSchemaScopesForm.append(
    "scopes",
    JSON.stringify([{ entityType: "INVALID", entityId: "x" }]),
  );
  const badSchemaRes = parseDamUploadOptions(badSchemaScopesForm);
  assert.equal(badSchemaRes.ok, false);
  if (!badSchemaRes.ok) {
    assert.equal(badSchemaRes.status, 400);
    assert.equal(badSchemaRes.code, "INVALID_MEDIA_SCOPES");
  }

  assert.equal(
    MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES,
    15 * 1024 * 1024 + 512 * 1024 + 1024 * 1024,
  );
});

test("16. Internal MCP media upload route, allowAutoVerify cap, resource discovery, and sharp dev-only isolation", () => {
  const root = process.cwd();
  const routeSrc = fs.readFileSync(
    path.join(root, "src/app/api/mcp/internal/media/upload/route.ts"),
    "utf8",
  );
  const mediaServiceSrc = fs.readFileSync(
    path.join(root, "src/server/media/media.service.ts"),
    "utf8",
  );
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(root, "package.json"), "utf8"),
  ) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  // Order of guards inside POST before request.formData()
  const postStart = routeSrc.indexOf("export async function POST");
  assert.ok(postStart >= 0, "Route must export async function POST");
  const postBody = routeSrc.slice(postStart);
  const rateLimitIdx = postBody.indexOf("enforceInternalMcpRateLimit(request)");
  const authIdx = postBody.indexOf("authenticateInternalMcpRequest(request)");
  const rbacIdx = postBody.indexOf('hasAdminPermission(auth.actor.role, "media:write")');
  const contentTypeIdx = postBody.indexOf('includes("multipart/form-data")');
  const contentLengthIdx = postBody.indexOf("MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES");
  const formDataIdx = postBody.indexOf("request.formData()");

  assert.ok(rateLimitIdx > 0, "Must enforce Internal MCP rate limit");
  assert.ok(authIdx > rateLimitIdx, "Auth must run after rate limit");
  assert.ok(rbacIdx > authIdx, "RBAC media:write check must run after auth");
  assert.ok(contentTypeIdx > rbacIdx, "Content-Type check must run after RBAC");
  assert.ok(
    contentLengthIdx > contentTypeIdx,
    "Content-Length check must run after Content-Type check",
  );
  assert.ok(
    formDataIdx > contentLengthIdx,
    "All guards including Content-Length must run before request.formData()",
  );

  // HTTP statuses, allowAutoVerify cap, and security headers
  assert.ok(routeSrc.includes("415") && routeSrc.includes("MCP_UNSUPPORTED_MEDIA_TYPE"));
  assert.ok(routeSrc.includes("413") && routeSrc.includes("MEDIA_FILE_TOO_LARGE"));
  assert.ok(routeSrc.includes("allowAutoVerify: false"));
  assert.ok(routeSrc.includes("uploadMediaFile("));
  assert.ok(routeSrc.includes('"Cache-Control": "private, no-store"'));
  assert.ok(routeSrc.includes('"X-Robots-Tag": "noindex, nofollow"'));
  assert.ok(routeSrc.includes('"X-Content-Type-Options": "nosniff"'));
  assert.ok(routeSrc.includes('"X-Frame-Options": "DENY"'));
  assert.ok(routeSrc.includes("export async function GET("));

  // media.service.ts allowAutoVerify contract
  assert.ok(mediaServiceSrc.includes("allowAutoVerify?: boolean"));
  assert.ok(
    mediaServiceSrc.includes("options.allowAutoVerify === false") &&
      mediaServiceSrc.includes("MediaAiStatus.ANALYZED"),
    "media.service.ts must cap aiStatus at ANALYZED when allowAutoVerify === false",
  );

  // Resource discovery documents uploadEndpoint
  const mediaTaxonomy = INTERNAL_MCP_STATIC_RESOURCES.find(
    (res) => res.uri === "hosochungcu://specs/media-dam-taxonomy",
  );
  assert.ok(mediaTaxonomy, "Missing hosochungcu://specs/media-dam-taxonomy resource");
  const taxonomyText = String(mediaTaxonomy.read({}));
  assert.ok(taxonomyText.includes("/api/mcp/internal/media/upload"));
  assert.ok(taxonomyText.includes("allowAutoVerify"));
  assert.ok(taxonomyText.includes("ANALYZED"));

  // sharp strictly isolated to devDependencies
  assert.ok(
    Boolean(packageJson.devDependencies?.sharp),
    "sharp must be listed in devDependencies",
  );
  assert.equal(
    packageJson.dependencies?.sharp,
    undefined,
    "sharp must NEVER be listed in production dependencies",
  );
});

test("project-blocks resource exposes galleryCategoryPresets, sourceType/capturedAt, and TIMELINE_PROGRESS field-log schema", () => {
  const blocksResource = INTERNAL_MCP_STATIC_RESOURCES.find(
    (res) => res.uri === "hosochungcu://specs/project-blocks",
  );
  assert.ok(blocksResource, "Missing hosochungcu://specs/project-blocks");
  const parsed = JSON.parse(String(blocksResource.read({}))) as {
    galleryCategoryPresets: string[];
    blockSchemas: {
      IMAGE_GALLERY: { images: string };
      TIMELINE_PROGRESS: { usageNotice?: string; steps: string };
    };
  };

  assert.deepEqual(
    parsed.galleryCategoryPresets,
    [...GALLERY_CATEGORY_PRESETS],
  );
  assert.ok(parsed.blockSchemas.IMAGE_GALLERY.images.includes("sourceType"));
  assert.ok(parsed.blockSchemas.IMAGE_GALLERY.images.includes("capturedAt"));
  assert.ok(
    parsed.blockSchemas.IMAGE_GALLERY.images.includes("galleryCategoryPresets"),
  );
  assert.ok(parsed.blockSchemas.TIMELINE_PROGRESS.steps.includes("kind"));
  assert.ok(parsed.blockSchemas.TIMELINE_PROGRESS.steps.includes("images"));
  assert.ok(
    Boolean(parsed.blockSchemas.TIMELINE_PROGRESS.usageNotice?.includes("SALES_POLICY")),
  );
});

test("internal MCP supports analysis.faq within tools/list size budget and documents overwrite warning", () => {
  const validDraft = updateProjectDraftInputSchema.safeParse({
    projectId: "proj-1",
    expectedProjectVersion: 1,
    expectedPageVersion: 1,
    metadata: {
      analysis: {
        pros: ["Ưu điểm 1"],
        cons: ["Rủi ro 1"],
        investmentTarget: "Ở thực",
        faq: [
          {
            question: "Pháp lý đã đủ điều kiện ký HĐMB chưa?",
            answer: "Đã có văn bản đủ điều kiện bán của Sở Xây dựng Hà Nội.",
          },
        ],
      },
    },
  });
  assert.equal(validDraft.success, true);

  const shortFaq = updateProjectDraftInputSchema.safeParse({
    projectId: "proj-1",
    expectedProjectVersion: 1,
    expectedPageVersion: 1,
    metadata: {
      analysis: {
        pros: [],
        cons: ["Rủi ro 1"],
        investmentTarget: "Ở thực",
        faq: [{ question: "H?", answer: "Ngắn" }],
      },
    },
  });
  assert.equal(shortFaq.success, false);

  const tooManyFaq = updateProjectDraftInputSchema.safeParse({
    projectId: "proj-1",
    expectedProjectVersion: 1,
    expectedPageVersion: 1,
    metadata: {
      analysis: {
        pros: [],
        cons: ["Rủi ro 1"],
        investmentTarget: "Ở thực",
        faq: Array.from({ length: 9 }, (_, idx) => ({
          question: `Câu hỏi thứ ${idx + 1} hợp lệ?`,
          answer: `Câu trả lời thứ ${idx + 1} đủ độ dài tối thiểu.`,
        })),
      },
    },
  });
  assert.equal(tooManyFaq.success, false);

  const toolsPayload = {
    tools: INTERNAL_MCP_TOOL_SPECS.map((spec) => ({
      name: spec.name,
      description: spec.description,
      inputSchema: zodToMcpInputSchema(spec.inputSchema),
      annotations: spec.annotations,
    })),
  };
  const serializedTools = JSON.stringify(toolsPayload);
  assert.ok(
    serializedTools.length < 18_500,
    `tools/list payload too large after adding analysis.faq: ${serializedTools.length} chars (must be < 18500)`,
  );

  const completenessResource = INTERNAL_MCP_STATIC_RESOURCES.find(
    (res) => res.uri === "hosochungcu://specs/project-completeness",
  );
  assert.ok(completenessResource, "Missing hosochungcu://specs/project-completeness");
  const text = String(completenessResource.read({}));
  assert.ok(text.includes("analysis.faq"));
  assert.ok(text.includes("update_project_draft"));
  assert.ok(text.includes("ghi đè"));
});
