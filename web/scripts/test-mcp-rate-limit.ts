import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  buildMcpRateLimitedBody,
  buildMcpRateLimitKey,
  evaluateMcpRateLimiter,
  MCP_RATE_LIMIT_SCOPES,
  MCP_RATE_LIMITED_RPC_CODE,
  normalizeClientIpForRateLimit,
} from "@/lib/mcp/rate-limit";

const WEB_ROOT = process.cwd();

function readWebFile(relativePath: string): string {
  return fs.readFileSync(path.join(WEB_ROOT, relativePath), "utf8");
}

// 1. normalizeClientIpForRateLimit & buildMcpRateLimitKey
test("normalizeClientIpForRateLimit and buildMcpRateLimitKey sanitize IPs and isolate scopes", () => {
  assert.equal(normalizeClientIpForRateLimit("203.0.113.10"), "203.0.113.10");
  assert.equal(
    normalizeClientIpForRateLimit("2001:db8::1"),
    "2001:db8::1",
  );
  assert.equal(
    normalizeClientIpForRateLimit("203.0.113.10, 10.0.0.1, 172.16.0.5"),
    "203.0.113.10",
  );
  assert.equal(normalizeClientIpForRateLimit(undefined), "local");
  assert.equal(normalizeClientIpForRateLimit(null), "local");
  assert.equal(normalizeClientIpForRateLimit("   "), "local");
  assert.equal(normalizeClientIpForRateLimit(", 10.0.0.1"), "local");
  assert.equal(normalizeClientIpForRateLimit("$$$///"), "unknown");
  assert.equal(
    normalizeClientIpForRateLimit("198.51.100.7!@#script"),
    "198.51.100.7script",
  );
  assert.equal(normalizeClientIpForRateLimit("a".repeat(90)).length, 64);

  const internalKey = buildMcpRateLimitKey("internal", "203.0.113.10, 10.0.0.1");
  const publicKey = buildMcpRateLimitKey("public", "203.0.113.10, 10.0.0.1");
  assert.equal(internalKey, "mcp-internal:203.0.113.10");
  assert.equal(publicKey, "mcp-public:203.0.113.10");
  assert.notEqual(internalKey, publicKey);
});

// 2. evaluateMcpRateLimiter allow & 429 JSON-RPC -32029 block
test("evaluateMcpRateLimiter allows valid requests and blocks with JSON-RPC -32029", async () => {
  const seenCalls: Array<{ key: string; delta?: number }> = [];
  const allowLimiter = {
    async limit(options: { key: string; delta?: number }) {
      seenCalls.push(options);
      return { success: true };
    },
  };

  const allowed = await evaluateMcpRateLimiter({
    limiter: allowLimiter,
    scope: "public",
    rawIp: "198.51.100.20, 10.0.0.2",
    delta: 2,
  });
  assert.deepEqual(allowed, { allowed: true });
  assert.deepEqual(seenCalls, [{ key: "mcp-public:198.51.100.20", delta: 2 }]);

  const blockLimiter = {
    async limit() {
      return { success: false };
    },
  };

  for (const scope of ["internal", "public"] as const) {
    const blocked = await evaluateMcpRateLimiter({
      limiter: blockLimiter,
      scope,
      rawIp: "203.0.113.99",
    });
    assert.equal(blocked.allowed, false);
    if (!blocked.allowed) {
      assert.equal(blocked.key, `${MCP_RATE_LIMIT_SCOPES[scope].keyPrefix}:203.0.113.99`);
      assert.equal(blocked.retryAfterSeconds, 60);
      assert.deepEqual(blocked.body, buildMcpRateLimitedBody(scope));
      assert.equal(blocked.body.jsonrpc, "2.0");
      assert.equal(blocked.body.id, null);
      assert.equal(blocked.body.error.code, MCP_RATE_LIMITED_RPC_CODE);
      assert.equal(blocked.body.error.code, -32029);
      assert.equal(blocked.body.error.data.code, "MCP_RATE_LIMITED");
      assert.equal(blocked.body.error.data.scope, scope);
      assert.equal(blocked.body.error.data.retryAfterSeconds, 60);
    }
  }
});

// 3. Graceful degradation (fail-open)
test("evaluateMcpRateLimiter fails open when binding is missing or throws", async () => {
  assert.deepEqual(
    await evaluateMcpRateLimiter({ limiter: undefined, scope: "internal" }),
    { allowed: true, bypassed: true },
  );
  assert.deepEqual(
    await evaluateMcpRateLimiter({ limiter: null, scope: "public" }),
    { allowed: true, bypassed: true },
  );

  const logged: Array<Record<string, unknown>> = [];
  const throwingLimiter = {
    async limit() {
      throw new Error("Rate limit service transient outage");
    },
  };
  const fallback = await evaluateMcpRateLimiter({
    limiter: throwingLimiter,
    scope: "public",
    rawIp: "203.0.113.5",
    onError: (payload) => logged.push(payload),
  });
  assert.deepEqual(fallback, { allowed: true, bypassed: true });
  assert.equal(logged.length, 1);
  assert.equal(logged[0]?.scope, "public");
});

// 4. Static contract for cloudflare.config.ts
test("cloudflare.config.ts defines separate 60/60s rate limit bindings while keeping D1, R2, and observability", () => {
  const config = readWebFile("cloudflare.config.ts");

  assert.match(config, /INTERNAL_MCP_LIMITER:\s*bindings\.rateLimit\(/);
  assert.match(config, /namespace:\s*"1001"/);
  assert.match(config, /PUBLIC_MCP_LIMITER:\s*bindings\.rateLimit\(/);
  assert.match(config, /namespace:\s*"1002"/);
  const limitMatches = config.match(/simple:\s*\{\s*limit:\s*60,\s*period:\s*60\s*\}/g) ?? [];
  assert.equal(limitMatches.length, 2);

  assert.match(config, /bindings\.d1\(/);
  assert.match(config, /bindings\.r2\(/);
  assert.match(config, /observability:\s*\{/);
});

// 5. Static wiring contract for server wrapper & both MCP routes
test("MCP rate limit wrapper and routes wire IP resolution, CORS, and execution order correctly", () => {
  const wrapper = readWebFile("src/server/mcp/rate-limit.ts");
  assert.match(wrapper, /resolveClientIpFromHeaders/);
  assert.match(wrapper, /@\/lib\/request-ip\.server/);
  assert.match(wrapper, /PUBLIC_MCP_CORS_HEADERS/);
  assert.match(wrapper, /"Retry-After":\s*String\(result\.retryAfterSeconds\)/);
  assert.match(wrapper, /"X-Robots-Tag":\s*"noindex, nofollow"/);

  const internalRoute = readWebFile("src/app/api/mcp/internal/route.ts");
  const internalPostStart = internalRoute.indexOf("export async function POST");
  const internalDeleteStart = internalRoute.indexOf("export async function DELETE");
  const internalGetStart = internalRoute.indexOf("export async function GET");
  assert.ok(internalPostStart >= 0 && internalDeleteStart > internalPostStart && internalGetStart > internalDeleteStart);

  const internalPostBody = internalRoute.slice(internalPostStart, internalDeleteStart);
  const internalDeleteBody = internalRoute.slice(internalDeleteStart, internalGetStart);
  assert.ok(
    internalPostBody.indexOf("enforceInternalMcpRateLimit(request)") >= 0 &&
      internalPostBody.indexOf("enforceInternalMcpRateLimit(request)") <
        internalPostBody.indexOf("authenticateInternalMcpRequest(request)"),
    "internal POST must rate-limit before auth",
  );
  assert.ok(
    internalDeleteBody.indexOf("enforceInternalMcpRateLimit(request)") >= 0 &&
      internalDeleteBody.indexOf("enforceInternalMcpRateLimit(request)") <
        internalDeleteBody.indexOf("authenticateInternalMcpRequest(request)"),
    "internal DELETE must rate-limit before auth",
  );

  const publicRoute = readWebFile("src/app/api/mcp/route.ts");
  const publicOptionsStart = publicRoute.indexOf("export async function OPTIONS");
  const publicDeleteStart = publicRoute.indexOf("export async function DELETE");
  const publicGetStart = publicRoute.indexOf("export async function GET");
  const publicPostStart = publicRoute.indexOf("export async function POST");
  assert.ok(
    publicOptionsStart >= 0 &&
      publicDeleteStart > publicOptionsStart &&
      publicGetStart > publicDeleteStart &&
      publicPostStart > publicGetStart,
  );

  const publicOptionsBody = publicRoute.slice(publicOptionsStart, publicDeleteStart);
  const publicDeleteBody = publicRoute.slice(publicDeleteStart, publicGetStart);
  const publicPostBody = publicRoute.slice(publicPostStart);

  assert.ok(
    !publicOptionsBody.includes("enforcePublicMcpRateLimit"),
    "public OPTIONS must not be rate-limited",
  );
  assert.match(publicDeleteBody, /export async function DELETE\(request:\s*Request\)/);
  assert.ok(
    publicDeleteBody.indexOf("disabledResponse()") <
      publicDeleteBody.indexOf("enforcePublicMcpRateLimit(request)"),
    "public DELETE must check kill-switch before rate limit",
  );
  assert.ok(
    publicPostBody.indexOf("disabledResponse()") <
      publicPostBody.indexOf("enforcePublicMcpRateLimit(request)"),
    "public POST must check kill-switch before rate limit",
  );
  assert.ok(
    publicPostBody.indexOf("enforcePublicMcpRateLimit(request)") <
      publicPostBody.indexOf("readPublicBoundedJsonBody(request)"),
    "public POST must rate-limit before reading body",
  );
});

// 6. Static zero-D1 / workerd / layer-boundary guard
test("rate limit modules avoid D1 writes, Node builtins, and layer-boundary leaks", () => {
  const pureFile = "src/lib/mcp/rate-limit.ts";
  const serverFile = "src/server/mcp/rate-limit.ts";
  const forbidden = ["recordAudit", "getPrisma", "node:fs", "node:crypto"];

  for (const file of [pureFile, serverFile]) {
    const content = readWebFile(file);
    for (const token of forbidden) {
      assert.ok(!content.includes(token), `Forbidden token '${token}' in ${file}`);
    }
  }

  const pureContent = readWebFile(pureFile);
  assert.ok(!pureContent.includes("server-only"), `${pureFile} must stay pure`);
  assert.ok(!pureContent.includes("@/app/"), `${pureFile} must not import @/app/`);
});
