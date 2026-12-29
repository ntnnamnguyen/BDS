import "server-only";

import { z } from "zod";

import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import {
  getProjectCompletenessIssues,
  getProjectPublishReadinessIssues,
} from "@/features/projects/completeness";
import { ApiError, isApiError } from "@/lib/api/errors";
import { lintArticleMarkdownForGuidelines } from "@/lib/mcp/internal-guards";
import {
  createInternalResourceTemplateDefinitions,
  INTERNAL_MCP_PROMPTS,
  INTERNAL_MCP_STATIC_RESOURCES,
} from "@/lib/mcp/internal-resources";
import { INTERNAL_MCP_TOOL_SPECS } from "@/lib/mcp/internal-tool-schemas";
import {
  dispatchMcpJsonRpc,
  type McpDispatchResult,
  type McpServerRegistry,
} from "@/lib/mcp/protocol";
import { findAdminArticleById } from "@/server/articles/articles.service";
import { recordAudit } from "@/server/audit/audit.service";
import { createContentToolHandlers } from "@/server/mcp/internal-tools-content";
import {
  createProjectToolHandlers,
  type InternalMcpContext,
} from "@/server/mcp/internal-tools-projects";
import { findAdminProjectById } from "@/server/projects/projects.queries";
import { listProjectSalesPolicies } from "@/server/projects/sales-policy.service";

const AUDITED_REJECTION_CODES: ReadonlySet<string> = new Set([
  "MCP_DRAFT_ONLY_VIOLATION",
  "MCP_CONTENT_GUIDELINE_VIOLATION",
  "MCP_FORBIDDEN_BLOCK_TYPE",
  "MCP_DUPLICATE_SINGLETON_BLOCK",
  "MCP_SVG_FORBIDDEN",
]);

function formatZodIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "(root)",
    message: issue.message,
  }));
}

let cachedRegistry: McpServerRegistry<InternalMcpContext> | null = null;

function getInternalMcpRegistry(): McpServerRegistry<InternalMcpContext> {
  if (cachedRegistry) return cachedRegistry;

  const handlers = {
    ...createProjectToolHandlers(),
    ...createContentToolHandlers(),
  };

  const tools = INTERNAL_MCP_TOOL_SPECS.map((spec) => {
    const handler = handlers[spec.name];
    if (!handler) {
      throw new Error(`Missing handler for Internal MCP tool '${spec.name}'.`);
    }
    return {
      ...spec,
      handler,
    };
  });

  const resourceTemplates =
    createInternalResourceTemplateDefinitions<InternalMcpContext>({
      readProject: async (id) => {
        try {
          const [project, salesPolicies] = await Promise.all([
            findAdminProjectById(id),
            listProjectSalesPolicies(id),
          ]);
          return JSON.stringify(
            {
              project,
              completenessIssues:
                project.publicationStatus === "PUBLISHED"
                  ? getProjectCompletenessIssues(project)
                  : getProjectPublishReadinessIssues(project),
              salesPolicies,
            },
            null,
            2,
          );
        } catch (error: unknown) {
          if (isApiError(error) && error.status === 404) {
            return null;
          }
          throw error;
        }
      },
      readArticle: async (id) => {
        try {
          const article = await findAdminArticleById(id);
          return JSON.stringify(
            {
              article,
              indexabilityIssues: getPostIndexabilityIssues(article),
              guidelineLint: lintArticleMarkdownForGuidelines(article.content),
            },
            null,
            2,
          );
        } catch (error: unknown) {
          if (isApiError(error) && error.status === 404) {
            return null;
          }
          throw error;
        }
      },
    });

  const registry: McpServerRegistry<InternalMcpContext> = {
    serverInfo: {
      name: "hosochungcu-internal-mcp",
      title: "Hồ Sơ Chung Cư — Internal Draft MCP",
      version: "1.0.0",
    },
    instructions:
      "Internal draft-only MCP server locked to EDITOR role. Read hosochungcu://specs/* resources before creating or updating drafts. Human review on /admin is required to publish.",
    tools,
    resources: INTERNAL_MCP_STATIC_RESOURCES,
    resourceTemplates,
    prompts: INTERNAL_MCP_PROMPTS,
    onToolError: async ({ toolName, error, context }) => {
      if (error instanceof ApiError) {
        const errorCode = error.code ?? "API_ERROR";
        if (AUDITED_REJECTION_CODES.has(errorCode)) {
          await recordAudit({
            actor: context.actor,
            action: "mcp.internal.tool_rejected",
            entityType: "mcp_internal",
            reason: `${toolName}: ${errorCode}`,
            success: false,
          });
        }
        return {
          code: errorCode,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        };
      }
      if (error instanceof z.ZodError) {
        return {
          code: "VALIDATION_ERROR",
          message: "Dữ liệu không vượt qua kiểm tra schema tầng sâu.",
          details: formatZodIssues(error),
        };
      }
      return {
        code: "INTERNAL_TOOL_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "Đã xảy ra lỗi khi thực thi công cụ nội bộ.",
      };
    },
  };

  cachedRegistry = registry;
  return registry;
}

export async function handleInternalMcpRequest(
  rawBody: unknown,
  context: InternalMcpContext,
): Promise<McpDispatchResult> {
  return dispatchMcpJsonRpc(rawBody, getInternalMcpRegistry(), context);
}
