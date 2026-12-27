import type { MetadataRoute } from "next";

import { absoluteUrl, siteConfig } from "@/config/site";

const DISALLOWED_PATHS = [
  "/admin",
  "/admin/",
  "/api/admin",
  "/api/admin/",
  "/api/mcp/internal",
  "/api/mcp/internal/",
];

const AI_SEARCH_USER_AGENTS = [
  "OAI-SearchBot",
  "PerplexityBot",
  "Claude-SearchBot",
  "ChatGPT-User",
  "Claude-User",
];

const AI_TRAINING_ALLOWED_USER_AGENTS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
];

const BLOCKED_SCRAPER_USER_AGENTS = ["Bytespider", "CCBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: AI_SEARCH_USER_AGENTS,
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: AI_TRAINING_ALLOWED_USER_AGENTS,
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
      {
        userAgent: BLOCKED_SCRAPER_USER_AGENTS,
        disallow: "/",
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: siteConfig.url,
  };
}
