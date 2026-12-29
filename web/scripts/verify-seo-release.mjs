import { readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const failures = [];

async function requireFile(relativePath, patterns = []) {
  const absolutePath = path.join(root, relativePath);
  let content;

  try {
    content = await readFile(absolutePath, "utf8");
  } catch {
    failures.push(`${relativePath}: missing`);
    return;
  }

  for (const [label, pattern] of patterns) {
    if (!pattern.test(content)) {
      failures.push(`${relativePath}: missing ${label}`);
    }
  }
}

await requireFile("src/app/robots.ts", [
  ["robots policy", /robots/i],
  ["admin api robots disallow", /"\/api\/admin\/"/],
  ["internal mcp robots disallow", /"\/api\/mcp\/internal\/"/],
  ["AI search bots rule", /OAI-SearchBot/],
  ["AI training strategic bots rule", /GPTBot/],
  ["Gemini grounding token rule", /Google-Extended/],
  ["blocked scraper Bytespider", /Bytespider/],
  ["blocked scraper CCBot", /CCBot/],
]);
await requireFile("src/app/sitemap.ts", [
  ["completeness filter", /isProjectComplete/],
  ["editorial indexable gate", /isPostIndexable/],
  ["area thin-content gate", /collectIndexableAreas/],
]);
await requireFile("src/app/(public)/areas/[areaSlug]/page.tsx", [
  ["area indexable gate", /isAreaIndexable/],
  ["area collection JSON-LD", /createCollectionPageSchema/],
  ["area breadcrumb JSON-LD", /createBreadcrumbSchema/],
  ["area noindex guard", /noIndex:\s*!isIndexable/],
]);
await requireFile("src/app/(admin)/layout.tsx", [["admin noindex", /index:\s*false/]]);
await requireFile("src/app/(public)/projects/compare/page.tsx", [
  ["compare route noindex", /index:\s*false/],
]);
await requireFile("src/app/(public)/q/[code]/page.tsx", [
  ["quote route noindex", /index:\s*false/],
]);
await requireFile("src/lib/analytics/events.ts", [
  ["PII guard", /PII_KEY_PATTERN/],
  ["event allowlist", /ALLOWED_PROPERTIES/],
]);
await requireFile(".env.example", [
  ["analytics disabled by default", /NEXT_PUBLIC_ANALYTICS_ENABLED=false/],
  ["internal mcp token documented", /MCP_INTERNAL_TOKEN=/],
]);
await requireFile("src/server/articles/articles.service.ts", [
  ["article editorial gate", /getPostIndexabilityIssues/],
  ["editorial gate error code", /ARTICLE_EDITORIAL_GATE_FAILED/],
]);
await requireFile("prisma/migrations/0002_seed_initial_articles.sql", [
  ["seeded articles", /INSERT OR IGNORE INTO "articles"/],
]);
await requireFile("src/app/layout.tsx", [
  ["vietnamese font subset", /"vietnamese"/],
]);
await requireFile("src/features/projects/blocks/ProjectDetailTabs.tsx", [
  ["SSR hidden tab panels", /hidden=\{!selected\}/],
]);
await requireFile("src/app/(public)/projects/page.tsx", [
  ["dynamic filter/pagination metadata", /export async function generateMetadata/],
  ["collection JSON-LD", /createCollectionPageSchema/],
]);
await requireFile("src/app/(public)/expert-insights/[slug]/page.tsx", [
  ["article breadcrumb JSON-LD", /createBreadcrumbSchema/],
]);
await requireFile("src/app/llms.txt/route.ts", [
  ["llms index renderer", /renderLlmsIndexMarkdown/],
  ["force-dynamic runtime", /dynamic\s*=\s*"force-dynamic"/],
  ["503 no-store error handling", /status:\s*503/],
]);
await requireFile("src/app/llms-full.txt/route.ts", [
  ["llms full renderer", /renderLlmsFullMarkdown/],
  ["force-dynamic runtime", /dynamic\s*=\s*"force-dynamic"/],
  ["503 no-store error handling", /status:\s*503/],
]);
await requireFile("src/app/api/llms/projects/[slug]/route.ts", [
  ["project markdown renderer", /renderProjectMarkdown/],
  ["force-dynamic runtime", /dynamic\s*=\s*"force-dynamic"/],
  ["no-store for 404/503", /no-store/],
  ["503 error handling", /status:\s*503/],
]);
await requireFile("src/app/api/llms/articles/[slug]/route.ts", [
  ["article markdown renderer", /renderArticleMarkdown/],
  ["force-dynamic runtime", /dynamic\s*=\s*"force-dynamic"/],
  ["no-store for 404/503", /no-store/],
  ["503 error handling", /status:\s*503/],
]);
await requireFile("src/lib/seo/geo-markdown.ts", [
  ["geo noindex header", /X-Robots-Tag/],
  ["geo canonical link", /rel="canonical"/],
  ["priceAsOf freshness", /priceAsOf/],
  ["article JSX normalizer", /normalizeArticleContentForGeo/],
  ["per-article full cap", /MAX_LLMS_FULL_ARTICLE_CHARS/],
]);
await requireFile("src/server/geo/geo.service.ts", [
  ["project completeness gate", /isProjectComplete/],
  ["article editorial gate", /isPostIndexable/],
  ["sales policy sanitizer", /toPublicProjectSalesPolicy/],
  ["mock isolation", /isApiMockFallbackEnabled/],
]);
await requireFile("src/app/(public)/analysis/page.tsx", [
  ["analysis WebApplication JSON-LD", /createAnalysisToolSchema/],
]);
await requireFile("src/app/(public)/projects/[slug]/page.tsx", [
  ["project RealEstateListing JSON-LD", /createProjectListingSchema/],
  ["mock fallback JSON-LD guard", /!isApiMockFallbackEnabled\(\)\s*&&\s*isProjectComplete/],
]);
await requireFile("next.config.ts", [
  ["beforeFiles markdown rewrites", /beforeFiles/],
  ["project .md rewrite", /\/projects\/:slug\.md/],
  ["article .md rewrite", /\/expert-insights\/:slug\.md/],
]);
await requireFile("src/app/api/mcp/internal/route.ts", [
  ["internal mcp auth guard", /authenticateInternalMcpRequest/],
  ["internal mcp noindex header", /X-Robots-Tag/],
]);
await requireFile("src/server/mcp/internal-auth.ts", [
  ["constant-time bearer verification", /verifyBearerTokenConstantTime/],
  ["internal mcp token env", /MCP_INTERNAL_TOKEN/],
]);
await requireFile("src/app/api/mcp/route.ts", [
  ["public mcp noindex header", /X-Robots-Tag/],
  ["public mcp kill-switch", /PUBLIC_MCP_ENABLED/],
  ["public mcp cors header", /PUBLIC_MCP_CORS_HEADERS|Access-Control-Allow-Origin/],
]);
await requireFile("src/server/mcp/public-tools-discovery.ts", [
  ["geo project gate", /getGeoProjectDataBySlug/],
  ["geo article gate", /getGeoArticleDataBySlug/],
  ["geo index gate", /getLlmsIndexData/],
]);
await requireFile("src/lib/seo/geo-markdown.ts", [
  ["public mcp endpoint discovery", /\/api\/mcp/],
]);
await requireFile(".env.example", [
  ["public mcp kill-switch documented", /PUBLIC_MCP_ENABLED/],
]);
await requireFile("cloudflare.config.ts", [
  ["internal mcp rate limiter binding", /INTERNAL_MCP_LIMITER/],
  ["public mcp rate limiter binding", /PUBLIC_MCP_LIMITER/],
  ["workers rateLimit helper", /bindings\.rateLimit/],
]);
await requireFile("next.config.ts", [
  ["oauth protected resource rewrite", /oauth-protected-resource/],
  ["oauth authorization server rewrite", /oauth-authorization-server/],
]);
await requireFile("prisma/schema.prisma", [
  ["oauth client model", /model\s+McpOAuthClient\b/],
  ["oauth code model", /model\s+McpOAuthCode\b/],
  ["oauth token model", /model\s+McpOAuthToken\b/],
]);
await requireFile("src/app/api/oauth/token/route.ts", [
  ["oauth token cache-control", /Cache-Control/],
  ["oauth token no-store", /no-store/],
]);
await requireFile("src/app/(admin-auth)/admin/oauth/authorize/page.tsx", [
  ["oauth consent noindex", /index:\s*false/],
]);

const envExample = await readFile(path.join(root, ".env.example"), "utf8");
if (/pk\.[A-Za-z0-9_-]{20,}/.test(envExample)) {
  failures.push(".env.example: contains a token-like Mapbox value");
}

const seedSql = await readFile(
  path.join(root, "prisma/migrations/0002_seed_initial_articles.sql"),
  "utf8",
);
const seededCount = (seedSql.match(/INSERT OR IGNORE INTO "articles"/g) ?? []).length;
if (seededCount === 0) {
  failures.push("prisma/migrations/0002_seed_initial_articles.sql: no seeded articles");
}

if (failures.length > 0) {
  console.error("SEO_RELEASE_CHECK_FAILED");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `SEO_RELEASE_CHECK_OK content=${seededCount} analytics=opt-in admin=noindex sitemap=quality-gated`,
  );
}
