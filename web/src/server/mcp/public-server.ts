import "server-only";

import {
  runLivingCostsTool,
  runMortgageStressTestTool,
  runSafeBudgetTool,
} from "@/lib/mcp/public-calculators";
import {
  guardPublicResourceRead,
  sanitizePublicMcpToolError,
} from "@/lib/mcp/public-guards";
import {
  createPublicResourceTemplateDefinitions,
  createPublicStaticResources,
  PUBLIC_MCP_PROMPTS,
} from "@/lib/mcp/public-resources";
import {
  PUBLIC_MCP_TOOL_SPECS,
  type CalculateLivingCostsInput,
  type CalculateMortgageStressTestInput,
  type CalculateSafeBudgetInput,
  type PublicMcpToolSpec,
} from "@/lib/mcp/public-tool-schemas";
import {
  dispatchMcpJsonRpc,
  type McpDispatchResult,
  type McpServerRegistry,
} from "@/lib/mcp/protocol";
import {
  renderArticleMarkdown,
  renderLlmsIndexMarkdown,
  renderProjectMarkdown,
} from "@/lib/seo/geo-markdown";
import {
  getGeoArticleDataBySlug,
  getGeoProjectDataBySlug,
  getLlmsIndexData,
} from "@/server/geo/geo.service";
import { createPublicDiscoveryToolHandlers } from "@/server/mcp/public-tools-discovery";

type PublicMcpContext = Record<string, never>;

let cachedRegistry: McpServerRegistry<PublicMcpContext> | null = null;

function getPublicMcpRegistry(): McpServerRegistry<PublicMcpContext> {
  if (cachedRegistry) return cachedRegistry;

  const discoveryHandlers = createPublicDiscoveryToolHandlers();
  const handlers: Record<
    PublicMcpToolSpec["name"],
    (args: unknown) => Promise<unknown> | unknown
  > = {
    ...discoveryHandlers,
    calculate_mortgage_stress_test: (rawArgs) =>
      runMortgageStressTestTool(rawArgs as CalculateMortgageStressTestInput),
    calculate_safe_budget: (rawArgs) =>
      runSafeBudgetTool(rawArgs as CalculateSafeBudgetInput),
    calculate_living_costs: (rawArgs) =>
      runLivingCostsTool(rawArgs as CalculateLivingCostsInput),
  };

  const tools = PUBLIC_MCP_TOOL_SPECS.map((spec) => ({
    ...spec,
    handler: handlers[spec.name],
  }));

  const resources = createPublicStaticResources<PublicMcpContext>({
    readIndex: () =>
      guardPublicResourceRead("index", async () =>
        renderLlmsIndexMarkdown(await getLlmsIndexData()),
      ),
  });

  const resourceTemplates =
    createPublicResourceTemplateDefinitions<PublicMcpContext>({
      readProjectMarkdown: (slug) =>
        guardPublicResourceRead("project", async () => {
          const data = await getGeoProjectDataBySlug(slug);
          return data ? renderProjectMarkdown(data) : null;
        }),
      readArticleMarkdown: (slug) =>
        guardPublicResourceRead("article", async () => {
          const data = await getGeoArticleDataBySlug(slug);
          return data ? renderArticleMarkdown(data) : null;
        }),
    });

  const registry: McpServerRegistry<PublicMcpContext> = {
    serverInfo: {
      name: "hosochungcu-public-mcp",
      title: "Hồ Sơ Chung Cư — Public Read-Only MCP",
      version: "1.0.0",
    },
    instructions:
      "Public read-only MCP server for Hồ Sơ Chung Cư (Hanoi apartments). Always cite canonical URLs with priceAsOf/legalCheckedAt/policyVersionCode, include the reference disclaimer, and pass deepLinks so users can inspect charts, maps, and PDF exports on the web.",
    tools,
    resources,
    resourceTemplates,
    prompts: PUBLIC_MCP_PROMPTS,
    onToolError: ({ toolName, error }) =>
      sanitizePublicMcpToolError({ toolName, error }),
  };

  cachedRegistry = registry;
  return registry;
}

export async function handlePublicMcpRequest(
  rawBody: unknown,
): Promise<McpDispatchResult> {
  return dispatchMcpJsonRpc(rawBody, getPublicMcpRegistry(), {});
}
