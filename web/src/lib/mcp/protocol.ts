import { z } from "zod";

export const MCP_SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
] as const;

export type McpProtocolVersion =
  (typeof MCP_SUPPORTED_PROTOCOL_VERSIONS)[number];

export type JsonRpcId = string | number | null;

export interface JsonRpcErrorObject {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcSuccessResponse {
  jsonrpc: "2.0";
  id: JsonRpcId;
  result: unknown;
}

export interface JsonRpcErrorResponse {
  jsonrpc: "2.0";
  id: JsonRpcId;
  error: JsonRpcErrorObject;
}

export type JsonRpcResponse = JsonRpcSuccessResponse | JsonRpcErrorResponse;

export interface McpToolAnnotations {
  title?: string;
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
}

export type McpToolResultContentItem =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string };

export interface McpToolResult {
  content: McpToolResultContentItem[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

export interface McpToolDefinition<TContext> {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  annotations?: McpToolAnnotations;
  handler: (args: unknown, context: TContext) => Promise<unknown> | unknown;
}

export interface McpResourceDefinition<TContext> {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
  read: (context: TContext) => Promise<string> | string;
}

export interface McpResourceTemplateDefinition<TContext> {
  uriTemplate: string;
  name: string;
  description: string;
  mimeType: string;
  matchAndRead: (
    uri: string,
    context: TContext,
  ) => Promise<{ matched: false } | { matched: true; text: string; mimeType?: string }>;
}

export interface McpPromptArgument {
  name: string;
  description: string;
  required?: boolean;
}

export interface McpPromptMessage {
  role: "user" | "assistant";
  content: { type: "text"; text: string };
}

export interface McpPromptDefinition {
  name: string;
  description: string;
  arguments?: readonly McpPromptArgument[];
  buildMessages: (args: Record<string, string>) => {
    description?: string;
    messages: McpPromptMessage[];
  };
}

export interface McpServerRegistry<TContext> {
  serverInfo: {
    name: string;
    version: string;
    title?: string;
  };
  instructions?: string;
  tools: readonly McpToolDefinition<TContext>[];
  resources?: readonly McpResourceDefinition<TContext>[];
  resourceTemplates?: readonly McpResourceTemplateDefinition<TContext>[];
  prompts?: readonly McpPromptDefinition[];
  onToolError?: (input: {
    toolName: string;
    error: unknown;
    context: TContext;
  }) => Promise<{ code: string; message: string; details?: unknown }> | { code: string; message: string; details?: unknown };
}

export type McpDispatchResult =
  | { kind: "notification"; status: 202 }
  | { kind: "response"; status: 200; body: JsonRpcResponse };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Recursively strips JSON Schema dialect keys (`$schema`, `propertyNames`)
 * and normalizes empty `additionalProperties: {}` to `true` for broad MCP client compatibility.
 */
export function sanitizeJsonSchemaNode(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => sanitizeJsonSchemaNode(item));
  }
  if (!isPlainObject(node)) {
    return node;
  }

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "$schema" || key === "propertyNames") {
      continue;
    }
    if (
      key === "additionalProperties" &&
      isPlainObject(value) &&
      Object.keys(value).length === 0
    ) {
      out[key] = true;
      continue;
    }
    out[key] = sanitizeJsonSchemaNode(value);
  }
  return out;
}

export function zodToMcpInputSchema(
  schema: z.ZodType,
): Record<string, unknown> {
  const generated = z.toJSONSchema(schema, {
    target: "draft-07",
    io: "input",
    unrepresentable: "any",
    cycles: "throw",
    reused: "inline",
  });
  const sanitized = sanitizeJsonSchemaNode(generated);
  if (isPlainObject(sanitized)) {
    if (sanitized.type === undefined) {
      return { type: "object", ...sanitized };
    }
    return sanitized;
  }
  return { type: "object", properties: {} };
}

export function isMcpToolResult(value: unknown): value is McpToolResult {
  if (!isPlainObject(value) || !Array.isArray(value.content)) {
    return false;
  }
  if (value.content.length === 0) {
    return false;
  }
  if (value.isError !== undefined && typeof value.isError !== "boolean") {
    return false;
  }
  if (
    value.structuredContent !== undefined &&
    !isPlainObject(value.structuredContent)
  ) {
    return false;
  }
  return value.content.every((item) => {
    if (!isPlainObject(item) || typeof item.type !== "string") {
      return false;
    }
    if (item.type === "text") {
      return typeof item.text === "string";
    }
    if (item.type === "image") {
      return (
        typeof item.data === "string" &&
        item.data.length > 0 &&
        typeof item.mimeType === "string" &&
        item.mimeType.startsWith("image/")
      );
    }
    return false;
  });
}

export function formatMcpToolJsonResult(payload: unknown): McpToolResult {
  const text = JSON.stringify(payload, null, 2);
  if (isPlainObject(payload)) {
    return {
      content: [{ type: "text", text }],
      structuredContent: payload,
    };
  }
  return {
    content: [{ type: "text", text }],
  };
}

export function formatMcpToolError(error: {
  code: string;
  message: string;
  details?: unknown;
}): McpToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify(error, null, 2) }],
  };
}

function makeRpcError(
  id: JsonRpcId,
  code: number,
  message: string,
  data?: unknown,
): McpDispatchResult {
  return {
    kind: "response",
    status: 200,
    body: {
      jsonrpc: "2.0",
      id,
      error: data !== undefined ? { code, message, data } : { code, message },
    },
  };
}

function makeRpcResult(id: JsonRpcId, result: unknown): McpDispatchResult {
  return {
    kind: "response",
    status: 200,
    body: {
      jsonrpc: "2.0",
      id,
      result,
    },
  };
}

function resolveProtocolVersion(requested: unknown): McpProtocolVersion {
  if (
    typeof requested === "string" &&
    (MCP_SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(requested)
  ) {
    return requested as McpProtocolVersion;
  }
  return MCP_SUPPORTED_PROTOCOL_VERSIONS[0];
}

function isValidJsonRpcId(value: unknown): value is JsonRpcId {
  return (
    value === null ||
    typeof value === "string" ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

function formatZodIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "(root)",
    message: issue.message,
  }));
}

export async function dispatchMcpJsonRpc<TContext>(
  rawBody: unknown,
  registry: McpServerRegistry<TContext>,
  context: TContext,
): Promise<McpDispatchResult> {
  if (!isPlainObject(rawBody)) {
    return makeRpcError(
      null,
      -32600,
      "Invalid Request: expected a single JSON-RPC 2.0 object.",
    );
  }

  if (rawBody.jsonrpc !== "2.0" || typeof rawBody.method !== "string") {
    const id = isValidJsonRpcId(rawBody.id) ? rawBody.id : null;
    return makeRpcError(
      id,
      -32600,
      "Invalid Request: missing jsonrpc '2.0' or string method.",
    );
  }

  const hasId = "id" in rawBody && rawBody.id !== undefined;
  if (!hasId) {
    // Per JSON-RPC 2.0 & MCP Streamable HTTP: every notification receives 202 Accepted with empty body.
    return { kind: "notification", status: 202 };
  }

  if (!isValidJsonRpcId(rawBody.id)) {
    return makeRpcError(null, -32600, "Invalid Request: invalid id type.");
  }

  const id: JsonRpcId = rawBody.id;
  const method = rawBody.method;
  const params = rawBody.params;

  if (method === "initialize") {
    const requestedVersion = isPlainObject(params)
      ? params.protocolVersion
      : undefined;
    return makeRpcResult(id, {
      protocolVersion: resolveProtocolVersion(requestedVersion),
      capabilities: {
        tools: {},
        ...(registry.resources?.length || registry.resourceTemplates?.length
          ? { resources: {} }
          : {}),
        ...(registry.prompts?.length ? { prompts: {} } : {}),
      },
      serverInfo: registry.serverInfo,
      ...(registry.instructions ? { instructions: registry.instructions } : {}),
    });
  }

  if (method === "ping") {
    return makeRpcResult(id, {});
  }

  if (method === "tools/list") {
    return makeRpcResult(id, {
      tools: registry.tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: zodToMcpInputSchema(tool.inputSchema),
        ...(tool.annotations ? { annotations: tool.annotations } : {}),
      })),
    });
  }

  if (method === "tools/call") {
    if (!isPlainObject(params) || typeof params.name !== "string") {
      return makeRpcError(
        id,
        -32602,
        "Invalid params: tools/call requires string 'name'.",
      );
    }

    const tool = registry.tools.find((item) => item.name === params.name);
    if (!tool) {
      return makeRpcError(id, -32601, `Unknown tool: ${params.name}`);
    }

    const rawArgs = params.arguments === undefined ? {} : params.arguments;
    const parsedArgs = tool.inputSchema.safeParse(rawArgs);
    if (!parsedArgs.success) {
      return makeRpcResult(
        id,
        formatMcpToolError({
          code: "MCP_INVALID_ARGUMENTS",
          message: "Tham số đầu vào không hợp lệ.",
          details: formatZodIssues(parsedArgs.error),
        }),
      );
    }

    try {
      const output = await tool.handler(parsedArgs.data, context);
      return makeRpcResult(
        id,
        isMcpToolResult(output) ? output : formatMcpToolJsonResult(output),
      );
    } catch (error: unknown) {
      if (registry.onToolError) {
        const formatted = await registry.onToolError({
          toolName: tool.name,
          error,
          context,
        });
        return makeRpcResult(id, formatMcpToolError(formatted));
      }
      if (error instanceof z.ZodError) {
        return makeRpcResult(
          id,
          formatMcpToolError({
            code: "VALIDATION_ERROR",
            message: "Dữ liệu không đạt ràng buộc schema.",
            details: formatZodIssues(error),
          }),
        );
      }
      return makeRpcResult(
        id,
        formatMcpToolError({
          code: "INTERNAL_TOOL_ERROR",
          message:
            error instanceof Error
              ? error.message
              : "Không thể thực thi công cụ.",
        }),
      );
    }
  }

  if (method === "resources/list") {
    return makeRpcResult(id, {
      resources: (registry.resources ?? []).map((resource) => ({
        uri: resource.uri,
        name: resource.name,
        description: resource.description,
        mimeType: resource.mimeType,
      })),
    });
  }

  if (method === "resources/templates/list") {
    return makeRpcResult(id, {
      resourceTemplates: (registry.resourceTemplates ?? []).map((tpl) => ({
        uriTemplate: tpl.uriTemplate,
        name: tpl.name,
        description: tpl.description,
        mimeType: tpl.mimeType,
      })),
    });
  }

  if (method === "resources/read") {
    if (!isPlainObject(params) || typeof params.uri !== "string") {
      return makeRpcError(
        id,
        -32602,
        "Invalid params: resources/read requires string 'uri'.",
      );
    }

    try {
      const staticResource = (registry.resources ?? []).find(
        (item) => item.uri === params.uri,
      );
      if (staticResource) {
        const text = await staticResource.read(context);
        return makeRpcResult(id, {
          contents: [
            {
              uri: staticResource.uri,
              mimeType: staticResource.mimeType,
              text,
            },
          ],
        });
      }

      for (const template of registry.resourceTemplates ?? []) {
        const result = await template.matchAndRead(params.uri, context);
        if (result.matched) {
          return makeRpcResult(id, {
            contents: [
              {
                uri: params.uri,
                mimeType: result.mimeType ?? template.mimeType,
                text: result.text,
              },
            ],
          });
        }
      }

      return makeRpcError(id, -32002, `Resource not found: ${params.uri}`);
    } catch (error: unknown) {
      if (
        isPlainObject(error) &&
        "status" in error &&
        error.status === 404
      ) {
        return makeRpcError(id, -32002, `Resource not found: ${params.uri}`);
      }
      return makeRpcError(
        id,
        -32603,
        error instanceof Error
          ? error.message
          : "Failed to read resource.",
      );
    }
  }

  if (method === "prompts/list") {
    return makeRpcResult(id, {
      prompts: (registry.prompts ?? []).map((prompt) => ({
        name: prompt.name,
        description: prompt.description,
        ...(prompt.arguments ? { arguments: prompt.arguments } : {}),
      })),
    });
  }

  if (method === "prompts/get") {
    if (!isPlainObject(params) || typeof params.name !== "string") {
      return makeRpcError(
        id,
        -32602,
        "Invalid params: prompts/get requires string 'name'.",
      );
    }

    const prompt = (registry.prompts ?? []).find(
      (item) => item.name === params.name,
    );
    if (!prompt) {
      return makeRpcError(id, -32601, `Unknown prompt: ${params.name}`);
    }

    const rawArgs = isPlainObject(params.arguments) ? params.arguments : {};
    const stringArgs: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawArgs)) {
      if (typeof v === "string") stringArgs[k] = v;
    }

    for (const arg of prompt.arguments ?? []) {
      if (arg.required && !stringArgs[arg.name]?.trim()) {
        return makeRpcError(
          id,
          -32602,
          `Invalid params: prompt '${prompt.name}' requires argument '${arg.name}'.`,
        );
      }
    }

    const built = prompt.buildMessages(stringArgs);
    return makeRpcResult(id, {
      description: built.description ?? prompt.description,
      messages: built.messages,
    });
  }

  return makeRpcError(id, -32601, `Method not found: ${method}`);
}
