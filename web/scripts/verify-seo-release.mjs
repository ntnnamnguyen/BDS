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

await requireFile("src/app/robots.ts", [["robots policy", /robots/i]]);
await requireFile("src/app/sitemap.ts", [
  ["completeness filter", /isProjectComplete/],
  ["editorial indexable gate", /isPostIndexable/],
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
