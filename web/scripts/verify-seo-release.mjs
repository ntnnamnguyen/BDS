import { readFile, readdir } from "node:fs/promises";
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
await requireFile("src/app/sitemap.ts", [["completeness filter", /isProjectComplete/]]);
await requireFile("src/app/(admin)/layout.tsx", [["admin noindex", /index:\s*false/]]);
await requireFile("src/lib/analytics/events.ts", [
  ["PII guard", /PII_KEY_PATTERN/],
  ["event allowlist", /ALLOWED_PROPERTIES/],
]);
await requireFile(".env.example", [
  ["analytics disabled by default", /NEXT_PUBLIC_ANALYTICS_ENABLED=false/],
]);

const envExample = await readFile(path.join(root, ".env.example"), "utf8");
if (/pk\.[A-Za-z0-9_-]{20,}/.test(envExample)) {
  failures.push(".env.example: contains a token-like Mapbox value");
}

const contentDirectory = path.join(root, "content");
const contentFiles = (await readdir(contentDirectory)).filter((file) =>
  file.endsWith(".mdx"),
);

for (const file of contentFiles) {
  const content = await readFile(path.join(contentDirectory, file), "utf8");
  for (const field of ["updated:", "summary:", "methodology:", "sources:", "indexable:"]) {
    if (!content.includes(field)) failures.push(`content/${file}: missing ${field}`);
  }
}

if (failures.length > 0) {
  console.error("SEO_RELEASE_CHECK_FAILED");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `SEO_RELEASE_CHECK_OK content=${contentFiles.length} analytics=opt-in admin=noindex sitemap=quality-gated`,
  );
}
