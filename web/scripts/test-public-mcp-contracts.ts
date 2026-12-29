import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { z } from "zod";

import robots from "@/app/robots";
import { absoluteUrl } from "@/config/site";
import {
  calculateInterestStressScenarios,
  calculateInvestment,
} from "@/features/investment/amortization";
import { calculateLivingCostBreakdown } from "@/features/investment/living-cost";
import {
  calculateReverseSafeBudget,
  REVERSE_SAFETY_DEFAULTS,
} from "@/features/investment/reverse-budget";
import { COMPARE_UNIT_CATEGORY_ORDER } from "@/features/projects/compare-unit-buckets";
import { ApiError } from "@/lib/api/errors";
import {
  dispatchMcpJsonRpc,
  type McpServerRegistry,
} from "@/lib/mcp/protocol";
import {
  runLivingCostsTool,
  runMortgageStressTestTool,
  runSafeBudgetTool,
} from "@/lib/mcp/public-calculators";
import {
  guardPublicResourceRead,
  isPublicJsonContentType,
  isPublicMcpEnabledFlag,
  MAX_PUBLIC_MCP_BODY_BYTES,
  PUBLIC_DATA_UNAVAILABLE_MESSAGE,
  PUBLIC_MCP_CORS_HEADERS,
  readPublicBoundedJsonBody,
  sanitizePublicMcpToolError,
} from "@/lib/mcp/public-guards";
import {
  createPublicResourceTemplateDefinitions,
  createPublicStaticResources,
  PUBLIC_MCP_PROMPTS,
} from "@/lib/mcp/public-resources";
import {
  calculateLivingCostsInputSchema,
  calculateMortgageStressTestInputSchema,
  calculateSafeBudgetInputSchema,
  compareProjectsInputSchema,
  PUBLIC_MCP_TOOL_SPECS,
  searchInsightsInputSchema,
  searchProjectsInputSchema,
} from "@/lib/mcp/public-tool-schemas";
import {
  GEO_REFERENCE_DISCLAIMER,
  renderLlmsIndexMarkdown,
} from "@/lib/seo/geo-markdown";

const WEB_ROOT = process.cwd();

function readWebFile(relativePath: string): string {
  return fs.readFileSync(path.join(WEB_ROOT, relativePath), "utf8");
}

function assertNoForbiddenSchemaKeys(node: unknown, pointer = "$"): void {
  if (Array.isArray(node)) {
    node.forEach((item, idx) =>
      assertNoForbiddenSchemaKeys(item, `${pointer}[${idx}]`),
    );
    return;
  }
  if (!node || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    assert.ok(
      key !== "$ref" &&
        key !== "$defs" &&
        key !== "$schema" &&
        key !== "propertyNames",
      `Forbidden JSON Schema key '${key}' found at ${pointer}`,
    );
    assertNoForbiddenSchemaKeys(value, `${pointer}.${key}`);
  }
}

function createTestRegistry(overrides?: Partial<McpServerRegistry<object>>) {
  return {
    serverInfo: {
      name: "hosochungcu-public-mcp",
      title: "Hồ Sơ Chung Cư — Public Read-Only MCP",
      version: "1.0.0",
    },
    tools: PUBLIC_MCP_TOOL_SPECS.map((spec) => ({
      ...spec,
      handler: () => ({ ok: true, tool: spec.name }),
    })),
    resources: createPublicStaticResources({
      readIndex: () => "# Hồ Sơ Chung Cư\n\n- Test index",
    }),
    resourceTemplates: createPublicResourceTemplateDefinitions({
      readProjectMarkdown: async (slug) =>
        slug === "starlake-tay-ho-tay" ? "# Starlake Tây Hồ Tây\n" : null,
      readArticleMarkdown: (slug) =>
        guardPublicResourceRead(
          "article",
          async () => {
            if (slug === "boom-error") {
              throw new Error("SQLITE_ERROR: D1_ERROR synthetic failure");
            }
            return slug === "lai-suat-2026" ? "# Lãi suất 2026\n" : null;
          },
          () => undefined,
        ),
    }),
    prompts: PUBLIC_MCP_PROMPTS,
    ...overrides,
  } satisfies McpServerRegistry<object>;
}

// 1. Guards & bounded JSON body
test("public MCP guards validate kill-switch, content-type, CORS, and body size limit", async () => {
  assert.equal(MAX_PUBLIC_MCP_BODY_BYTES, 65_536);
  assert.equal(PUBLIC_MCP_CORS_HEADERS["Access-Control-Allow-Origin"], "*");
  assert.equal(
    PUBLIC_MCP_CORS_HEADERS["Access-Control-Allow-Credentials"],
    undefined,
  );

  assert.equal(isPublicMcpEnabledFlag(undefined), true);
  assert.equal(isPublicMcpEnabledFlag(null), true);
  assert.equal(isPublicMcpEnabledFlag(""), true);
  assert.equal(isPublicMcpEnabledFlag("true"), true);
  assert.equal(isPublicMcpEnabledFlag("false"), false);
  assert.equal(isPublicMcpEnabledFlag("FALSE"), false);
  assert.equal(isPublicMcpEnabledFlag(" False "), false);

  assert.equal(isPublicJsonContentType("application/json"), true);
  assert.equal(
    isPublicJsonContentType("Application/JSON; charset=utf-8"),
    true,
  );
  assert.equal(isPublicJsonContentType("text/plain"), false);
  assert.equal(isPublicJsonContentType(null), false);

  const okReq = new Request("https://hosochungcu.com/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
  });
  const okBody = await readPublicBoundedJsonBody(okReq);
  assert.equal(okBody.ok, true);

  const invalidJsonReq = new Request("https://hosochungcu.com/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not-json",
  });
  const invalidJsonRes = await readPublicBoundedJsonBody(invalidJsonReq);
  assert.equal(invalidJsonRes.ok, false);
  if (!invalidJsonRes.ok) {
    assert.equal(invalidJsonRes.status, 400);
    assert.equal(invalidJsonRes.code, "MCP_PARSE_ERROR");
  }

  const oversizedReq = new Request("https://hosochungcu.com/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ padding: "x".repeat(MAX_PUBLIC_MCP_BODY_BYTES + 10) }),
  });
  const oversizedRes = await readPublicBoundedJsonBody(oversizedReq);
  assert.equal(oversizedRes.ok, false);
  if (!oversizedRes.ok) {
    assert.equal(oversizedRes.status, 413);
    assert.equal(oversizedRes.code, "MCP_PAYLOAD_TOO_LARGE");
  }
});

// 2. Protocol dispatch & tools/list budget + SSOT enums
test("dispatchMcpJsonRpc serves initialize id:0, notification 202, ping, and 8 compact read-only tools", async () => {
  const registry = createTestRegistry();

  const initRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 0, method: "initialize", params: {} },
    registry,
    {},
  );
  assert.equal(initRes.kind, "response");
  if (initRes.kind === "response") {
    assert.equal(initRes.body.id, 0);
    assert.ok("result" in initRes.body);
    const result = initRes.body.result as Record<string, unknown>;
    assert.deepEqual(result.capabilities, {
      tools: {},
      resources: {},
      prompts: {},
    });
  }

  const notifRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", method: "notifications/initialized" },
    registry,
    {},
  );
  assert.deepEqual(notifRes, { kind: "notification", status: 202 });

  const pingRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: "ping-1", method: "ping" },
    registry,
    {},
  );
  assert.equal(pingRes.kind, "response");
  if (pingRes.kind === "response") {
    assert.ok("result" in pingRes.body);
    assert.deepEqual(pingRes.body.result, {});
  }

  const listRes = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    registry,
    {},
  );
  assert.equal(listRes.kind, "response");
  assert.ok(listRes.kind === "response" && "result" in listRes.body);

  const toolsListResult = listRes.body.result as {
    tools: Array<{
      name: string;
      description: string;
      inputSchema: Record<string, unknown>;
      annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean };
    }>;
  };

  assert.equal(toolsListResult.tools.length, 8);
  const serialized = JSON.stringify(toolsListResult);
  assert.ok(
    serialized.length < 10_000,
    `tools/list exceeded 10,000 chars: got ${serialized.length}`,
  );
  assertNoForbiddenSchemaKeys(toolsListResult);

  for (const tool of toolsListResult.tools) {
    assert.equal(tool.annotations?.readOnlyHint, true, `${tool.name} readOnlyHint`);
    assert.equal(
      tool.annotations?.destructiveHint,
      false,
      `${tool.name} destructiveHint`,
    );
  }

  const compareTool = toolsListResult.tools.find(
    (t) => t.name === "compare_projects",
  );
  assert.ok(compareTool);
  const compareProps = compareTool.inputSchema.properties as Record<
    string,
    { enum?: string[] }
  >;
  const unitEnum = compareProps.unitCategory?.enum ?? [];
  assert.deepEqual(unitEnum, ["all", ...COMPARE_UNIT_CATEGORY_ORDER]);
  assert.ok(!unitEnum.includes("studio"));
  assert.ok(!unitEnum.includes("duplex_penthouse"));

  assert.equal(searchProjectsInputSchema.safeParse({}).success, true);
  assert.equal(searchInsightsInputSchema.safeParse({}).success, true);
  assert.equal(
    compareProjectsInputSchema.safeParse({
      slugs: ["proj-a", "proj-b"],
      unitCategory: "studio",
    }).success,
    false,
  );
});

// 3. runMortgageStressTestTool
test("runMortgageStressTestTool matches domain engine and attaches 3 stress scenarios + deep link", () => {
  const input = calculateMortgageStressTestInputSchema.parse({
    priceVnd: 6_000_000_000,
    loanPercent: 60,
    interestRatePercent: 10.5,
    loanTermYears: 20,
    monthlyRentVnd: 22_000_000,
    opexPercent: 10,
    appreciationPercent: 6,
    forecastYears: 5,
    projectName: "Starlake",
  });

  const expectedCalc = calculateInvestment({
    price: input.priceVnd,
    loanPcnt: input.loanPercent,
    interest: input.interestRatePercent,
    loanTerm: input.loanTermYears,
    rent: input.monthlyRentVnd,
    appreciation: input.appreciationPercent,
    opexPcnt: input.opexPercent,
    forecastYears: input.forecastYears,
  });
  const expectedStress = calculateInterestStressScenarios({
    loanAmount: expectedCalc.loanAmount,
    loanTermYears: input.loanTermYears,
    netMonthlyRent: expectedCalc.netRentMonthly,
  });

  const actual = runMortgageStressTestTool(input);
  assert.equal(actual.summary.loanAmountVnd, Math.round(expectedCalc.loanAmount));
  assert.equal(actual.summary.equityVnd, Math.round(expectedCalc.equity));
  assert.equal(
    actual.summary.totalMonthlyPaymentVnd,
    Math.round(expectedCalc.totalMonthlyPayment),
  );
  assert.deepEqual(
    actual.stressScenarios.map((s) => s.rate),
    [8.5, 11, 12.5],
  );
  assert.deepEqual(actual.stressScenarios, expectedStress);
  assert.equal(actual.disclaimer, GEO_REFERENCE_DISCLAIMER);
  assert.match(actual.deepLinks.analysisUrl, /mode=forward/);
  assert.match(actual.deepLinks.analysisUrl, /price=6000000000/);
  assert.match(actual.deepLinks.analysisUrl, /loan=60/);
});

// 4. runSafeBudgetTool
test("runSafeBudgetTool matches calculateReverseSafeBudget with and without safety buffer", () => {
  for (const includeSafetyBuffer of [true, false]) {
    const input = calculateSafeBudgetInputSchema.parse({
      equityVnd: 2_500_000_000,
      maxMonthlyPaymentVnd: 35_000_000,
      stressInterestRatePercent: 11,
      loanTermYears: 20,
      estimatedRentVnd: 0,
      includeSafetyBuffer,
      maxBankLtvPercent: 70,
    });

    const expected = calculateReverseSafeBudget({
      equity: input.equityVnd,
      maxMonthlyPayment: input.maxMonthlyPaymentVnd,
      stressInterestRate: input.stressInterestRatePercent,
      loanTermYears: input.loanTermYears,
      estimatedRent: input.estimatedRentVnd,
      reserveMonths: includeSafetyBuffer
        ? REVERSE_SAFETY_DEFAULTS.reserveMonths
        : 0,
      hiddenCostPercent: includeSafetyBuffer
        ? REVERSE_SAFETY_DEFAULTS.hiddenCostPercent
        : 0,
      maxBankLtvPercent: input.maxBankLtvPercent,
    });

    const actual = runSafeBudgetTool(input);
    assert.equal(actual.safeBudgetMin, expected.safeBudgetMin);
    assert.equal(actual.safeBudgetMax, expected.safeBudgetMax);
    assert.equal(actual.limitingFactor, expected.limitingFactor);
    assert.equal(actual.reserveAmount, expected.reserveAmount);
    assert.ok(actual.safeBudgetLabel.length > 0);
    assert.equal(actual.disclaimer, GEO_REFERENCE_DISCLAIMER);
    assert.match(actual.deepLinks.analysisUrl, /mode=reverse/);
    assert.match(actual.deepLinks.analysisUrl, /equity=2500000000/);
    assert.match(actual.deepLinks.analysisUrl, /cap=35000000/);
  }
});

// 5. runLivingCostsTool
test("runLivingCostsTool estimates 2% pre-VAT KPBT when omitted and avoids double-counting", () => {
  const input = calculateLivingCostsInputSchema.parse({
    propertyPriceVnd: 5_500_000_000,
    areaSqm: 85,
    equityUntilHandoverVnd: 1_650_000_000,
    postGraceMonthlyPaymentVnd: 28_000_000,
    equityIncludesKpbt: true,
    finishTier: "standard",
  });

  const expectedKpbt = Math.round((5_500_000_000 / 1.1) * 0.02);
  const expected = calculateLivingCostBreakdown({
    propertyPrice: 5_500_000_000,
    areaSqm: 85,
    equityUntilHandover: 1_650_000_000,
    kpbtAmount: expectedKpbt,
    equityIncludesKpbt: true,
    postGraceMonthlyPayment: 28_000_000,
    finishTier: "standard",
  });

  const actual = runLivingCostsTool(input);
  assert.equal(actual.inputs.kpbtEstimated, true);
  assert.equal(actual.inputs.kpbtAmountVnd, expectedKpbt);
  assert.deepEqual(actual.moveInOneTime, expected.moveInOneTime);
  assert.deepEqual(actual.monthlyOngoing, expected.monthlyOngoing);
  assert.equal(
    actual.moveInOneTime.totalAllInCashUntilMoveIn,
    1_650_000_000 +
      expected.moveInOneTime.registrationAndTitleFee +
      expected.moveInOneTime.interiorFinishCost,
  );
  assert.equal(actual.disclaimer, GEO_REFERENCE_DISCLAIMER);
  assert.match(actual.deepLinks.analysisUrl, /price=5500000000/);
});

// 6. McpToolResult pass-through & onToolError sanitization
test("isMcpToolResult passes raw markdown through and sanitizePublicMcpToolError hides 5xx details", async () => {
  const logs: Array<Record<string, unknown>> = [];
  const rawMarkdown = "# Dự án A\n\n- **Giá tham khảo:** 8,5 tỷ";
  const registry = createTestRegistry({
    tools: [
      {
        name: "get_project_dossier",
        description: "Test markdown passthrough",
        inputSchema: z.object({ slug: z.string(), format: z.string() }),
        handler: () => ({ content: [{ type: "text" as const, text: rawMarkdown }] }),
      },
      {
        name: "fail_500",
        description: "Test 5xx sanitization",
        inputSchema: z.object({}),
        handler: () => {
          throw new Error("D1_ERROR: no such table secret_table");
        },
      },
      {
        name: "fail_404",
        description: "Test 4xx passthrough",
        inputSchema: z.object({}),
        handler: () => {
          throw new ApiError("Không tìm thấy dự án.", {
            status: 404,
            code: "PROJECT_NOT_FOUND",
          });
        },
      },
    ],
    onToolError: ({ toolName, error }) =>
      sanitizePublicMcpToolError({
        toolName,
        error,
        logError: (payload) => logs.push(payload),
      }),
  });

  const mdRes = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 10,
      method: "tools/call",
      params: {
        name: "get_project_dossier",
        arguments: { slug: "du-an-a", format: "markdown" },
      },
    },
    registry,
    {},
  );
  assert.ok(mdRes.kind === "response" && "result" in mdRes.body);
  const mdPayload = mdRes.body.result as { content: Array<{ text: string }> };
  assert.equal(mdPayload.content[0]?.text, rawMarkdown);

  const err500Res = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 11,
      method: "tools/call",
      params: { name: "fail_500", arguments: {} },
    },
    registry,
    {},
  );
  assert.ok(err500Res.kind === "response" && "result" in err500Res.body);
  const err500Payload = err500Res.body.result as {
    isError?: boolean;
    content: Array<{ text: string }>;
  };
  assert.equal(err500Payload.isError, true);
  const err500Text = err500Payload.content[0]?.text ?? "";
  assert.match(err500Text, /PUBLIC_DATA_UNAVAILABLE/);
  assert.ok(!err500Text.includes("D1_ERROR"));
  assert.ok(!err500Text.includes("secret_table"));
  assert.equal(logs.length, 1);
  assert.equal(logs[0]?.toolName, "fail_500");

  const err404Res = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 12,
      method: "tools/call",
      params: { name: "fail_404", arguments: {} },
    },
    registry,
    {},
  );
  assert.ok(err404Res.kind === "response" && "result" in err404Res.body);
  const err404Payload = err404Res.body.result as {
    isError?: boolean;
    content: Array<{ text: string }>;
  };
  assert.equal(err404Payload.isError, true);
  assert.match(err404Payload.content[0]?.text ?? "", /PROJECT_NOT_FOUND/);
});

// 7. Resources, templates, and prompts
test("resources/list, templates/list, resources/read, prompts/list and prompts/get behave per contract", async () => {
  const registry = createTestRegistry();

  const resList = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 20, method: "resources/list" },
    registry,
    {},
  );
  assert.ok(resList.kind === "response" && "result" in resList.body);
  const resources = (resList.body.result as { resources: Array<{ uri: string }> })
    .resources;
  assert.equal(resources.length, 4);

  for (const res of resources) {
    const readRes = await dispatchMcpJsonRpc(
      {
        jsonrpc: "2.0",
        id: 21,
        method: "resources/read",
        params: { uri: res.uri },
      },
      registry,
      {},
    );
    assert.ok(readRes.kind === "response" && "result" in readRes.body);
  }

  const tplList = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 22, method: "resources/templates/list" },
    registry,
    {},
  );
  assert.ok(tplList.kind === "response" && "result" in tplList.body);
  const templates = (
    tplList.body.result as { resourceTemplates: Array<{ uriTemplate: string }> }
  ).resourceTemplates;
  assert.equal(templates.length, 2);

  const hitProject = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 23,
      method: "resources/read",
      params: { uri: "hosochungcu://public/projects/starlake-tay-ho-tay" },
    },
    registry,
    {},
  );
  assert.ok(hitProject.kind === "response" && "result" in hitProject.body);

  const missingProject = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 24,
      method: "resources/read",
      params: { uri: "hosochungcu://public/projects/khong-ton-tai" },
    },
    registry,
    {},
  );
  assert.ok(missingProject.kind === "response" && "error" in missingProject.body);
  assert.equal(missingProject.body.error.code, -32002);

  const errArticle = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 25,
      method: "resources/read",
      params: { uri: "hosochungcu://public/articles/boom-error" },
    },
    registry,
    {},
  );
  assert.ok(errArticle.kind === "response" && "error" in errArticle.body);
  assert.equal(errArticle.body.error.code, -32603);
  assert.equal(errArticle.body.error.message, PUBLIC_DATA_UNAVAILABLE_MESSAGE);
  assert.ok(!errArticle.body.error.message.includes("SQLITE_ERROR"));
  assert.ok(!errArticle.body.error.message.includes("D1_ERROR"));

  const promptsList = await dispatchMcpJsonRpc(
    { jsonrpc: "2.0", id: 26, method: "prompts/list" },
    registry,
    {},
  );
  assert.ok(promptsList.kind === "response" && "result" in promptsList.body);
  const prompts = (
    promptsList.body.result as { prompts: Array<{ name: string }> }
  ).prompts;
  assert.equal(prompts.length, 3);

  const promptOk = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 27,
      method: "prompts/get",
      params: {
        name: "recommend_apartments_by_budget",
        arguments: {
          equityVnd: "2500000000",
          maxMonthlyPaymentVnd: "35000000",
        },
      },
    },
    registry,
    {},
  );
  assert.ok(promptOk.kind === "response" && "result" in promptOk.body);

  const promptMissingArg = await dispatchMcpJsonRpc(
    {
      jsonrpc: "2.0",
      id: 28,
      method: "prompts/get",
      params: { name: "compare_two_or_three_projects", arguments: {} },
    },
    registry,
    {},
  );
  assert.ok(
    promptMissingArg.kind === "response" && "error" in promptMissingArg.body,
  );
  assert.equal(promptMissingArg.body.error.code, -32602);
});

// 8. llms.txt discovery section
test("renderLlmsIndexMarkdown advertises /api/mcp and preserves existing headings", () => {
  const md = renderLlmsIndexMarkdown({ projects: [], articles: [] });
  assert.ok(md.includes("## Public MCP Server (Remote Streamable HTTP)"));
  assert.ok(md.includes(absoluteUrl("/api/mcp")));
  for (const heading of [
    "## Công cụ phân tích & So sánh",
    "## Chuẩn thẩm định & Minh bạch",
    "## Hồ sơ dự án đã kiểm chứng (Markdown)",
    "## Bài phân tích chuyên sâu (Markdown)",
    "## Phiên bản đầy đủ",
  ]) {
    assert.ok(md.includes(heading), `Missing heading: ${heading}`);
  }
});

// 9. Static Read-Only / Zero-PII / Zero-Admin / workerd / Layer-Boundary Guard
test("public MCP source files stay strictly read-only, PII-free, workerd-safe, and gated via geo.service", () => {
  const pureFiles = [
    "src/lib/mcp/public-guards.ts",
    "src/lib/mcp/public-tool-schemas.ts",
    "src/lib/mcp/public-calculators.ts",
    "src/lib/mcp/public-resources.ts",
  ];
  const allPublicMcpFiles = [
    ...pureFiles,
    "src/server/mcp/public-tools-discovery.ts",
    "src/server/mcp/public-server.ts",
    "src/app/api/mcp/route.ts",
  ];

  const forbiddenTokens = [
    "projects.mutations",
    "findAdminProjects",
    "findAdminProjectById",
    "findAdminArticles",
    "findAdminArticleById",
    "findPublishedProjectBySlug",
    "findPublishedArticles",
    "findPublishedArticleBySlug",
    "listProjectSalesPolicies",
    "createArticle",
    "updateArticle",
    "recordAudit",
    "projectQuoteSnapshot",
    "leadActivity",
    ".lead.",
    "adminUser",
    "adminSession",
    "auditLog",
    "siteContactSetting",
    "node:fs",
    "node:crypto",
  ];

  for (const file of allPublicMcpFiles) {
    const content = readWebFile(file);
    for (const token of forbiddenTokens) {
      assert.ok(
        !content.includes(token),
        `Forbidden token '${token}' found in ${file}`,
      );
    }
  }

  for (const file of pureFiles) {
    const content = readWebFile(file);
    assert.ok(
      !content.includes("server-only"),
      `Pure module ${file} must not reference server-only`,
    );
    assert.ok(
      !content.includes("@/app/"),
      `Pure module ${file} must not import from @/app/`,
    );
  }

  const discoverySource = readWebFile("src/server/mcp/public-tools-discovery.ts");
  assert.ok(discoverySource.includes("@/server/geo/geo.service"));
});

// 10. robots() & .env.example guard
test("robots.ts keeps /api/mcp and /q/ crawlable while blocking /api/mcp/internal, and .env.example documents PUBLIC_MCP_ENABLED", () => {
  const result = robots();
  const rules = Array.isArray(result.rules) ? result.rules : [result.rules];

  for (const ua of ["OAI-SearchBot", "GPTBot", "*"]) {
    const matchingRule = rules.find((rule) =>
      Array.isArray(rule.userAgent)
        ? rule.userAgent.includes(ua)
        : rule.userAgent === ua,
    );
    assert.ok(matchingRule, `Missing robots rule for ${ua}`);
    const disallow = Array.isArray(matchingRule.disallow)
      ? matchingRule.disallow
      : matchingRule.disallow
        ? [matchingRule.disallow]
        : [];
    assert.ok(!disallow.includes("/api/mcp"), `${ua} must not disallow /api/mcp`);
    assert.ok(
      !disallow.includes("/api/mcp/"),
      `${ua} must not disallow /api/mcp/`,
    );
    assert.ok(
      !disallow.includes("/q/"),
      `${ua} must keep /q/ crawlable for meta noindex`,
    );
    assert.ok(
      disallow.includes("/api/mcp/internal"),
      `${ua} must disallow /api/mcp/internal`,
    );
    assert.ok(
      disallow.includes("/api/mcp/internal/"),
      `${ua} must disallow /api/mcp/internal/`,
    );
  }

  const envExample = readWebFile(".env.example");
  assert.ok(envExample.includes("PUBLIC_MCP_ENABLED"));
});

// 11. guardPublicResourceRead helper
test("guardPublicResourceRead passes through success/404 and sanitizes SQLite/D1 errors", async () => {
  const logs: Array<Record<string, unknown>> = [];
  const logError = (payload: Record<string, unknown>) => logs.push(payload);

  const ok = await guardPublicResourceRead("index", async () => "# OK", logError);
  assert.equal(ok, "# OK");
  assert.equal(logs.length, 0);

  await assert.rejects(
    () =>
      guardPublicResourceRead(
        "project",
        async () => {
          throw new ApiError("Không tìm thấy dự án.", {
            status: 404,
            code: "PROJECT_NOT_FOUND",
          });
        },
        logError,
      ),
    (err: unknown) => err instanceof ApiError && err.status === 404,
  );
  assert.equal(logs.length, 0);

  for (const rawMsg of [
    "SQLITE_ERROR: no such table private_items",
    "D1_ERROR: internal database timeout",
  ]) {
    await assert.rejects(
      () =>
        guardPublicResourceRead(
          "article",
          async () => {
            throw new Error(rawMsg);
          },
          logError,
        ),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.equal(err.message, PUBLIC_DATA_UNAVAILABLE_MESSAGE);
        assert.ok(!err.message.includes("SQLITE_ERROR"));
        assert.ok(!err.message.includes("D1_ERROR"));
        return true;
      },
    );
  }

  assert.equal(logs.length, 2);
  assert.equal(logs[0]?.resourceName, "article");
  assert.equal(logs[1]?.resourceName, "article");
});

// 12. SPEC financial-p0-golive-fixes contracts
test("public MCP tools reflect registration fee cap 500M, owner-occupier stress mode, and FULL_TERM default", async () => {
  const { simulateProjectPaymentOptionsInputSchema } = await import(
    "@/lib/mcp/public-tool-schemas"
  );

  // 1) runLivingCostsTool caps registration fee at 500M
  const cappedLiving = runLivingCostsTool(
    calculateLivingCostsInputSchema.parse({
      propertyPriceVnd: 120_000_000_000,
      areaSqm: 280,
      equityUntilHandoverVnd: 36_000_000_000,
      postGraceMonthlyPaymentVnd: 0,
      finishTier: "premium",
    }),
  );
  assert.equal(cappedLiving.moveInOneTime.registrationAndTitleFee, 500_000_000);
  assert.equal(cappedLiving.moveInOneTime.isRegistrationFeeCapped, true);

  // 2) runMortgageStressTestTool with monthlyRentVnd = 0 sets OWNER_OCCUPIER
  const ownerStress = runMortgageStressTestTool(
    calculateMortgageStressTestInputSchema.parse({
      priceVnd: 6_000_000_000,
      loanPercent: 60,
      interestRatePercent: 10.5,
      loanTermYears: 20,
      monthlyRentVnd: 0,
    }),
  );
  assert.ok(
    ownerStress.stressScenarios.every(
      (s) => s.assessmentMode === "OWNER_OCCUPIER",
    ),
  );
  assert.equal(ownerStress.stressScenarios[0]?.safetyLevel, "SAFE");
  assert.equal(ownerStress.stressScenarios[1]?.safetyLevel, "CAUTION");
  assert.equal(ownerStress.stressScenarios[2]?.safetyLevel, "RISK");

  // 3) simulateProjectPaymentOptionsInputSchema defaults loanEvaluationMode to FULL_TERM
  const parsedSim = simulateProjectPaymentOptionsInputSchema.parse({
    projectSlug: "starlake",
  });
  assert.equal(parsedSim.loanEvaluationMode, "FULL_TERM");
});

test("public MCP get_project_dossier exposes normalized top-level faq", () => {
  const discoverySource = readWebFile("src/server/mcp/public-tools-discovery.ts");
  assert.ok(
    discoverySource.includes("normalizeProjectFaq"),
    "public-tools-discovery.ts must import and reuse normalizeProjectFaq",
  );
  assert.ok(
    discoverySource.includes("faq: normalizeProjectFaq(project.analysis?.faq)"),
    "get_project_dossier must return normalized top-level faq",
  );
});
