import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersCacheConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersCacheConfig();

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "hosochungcu-web",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-10",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "hosochungcu-db" }),
      MEDIA_BUCKET: bindings.r2({ name: "hosochungcu-media" }),
      INTERNAL_MCP_LIMITER: bindings.rateLimit({
        namespace: "1001",
        simple: { limit: 60, period: 60 },
      }),
      PUBLIC_MCP_LIMITER: bindings.rateLimit({
        namespace: "1002",
        simple: { limit: 60, period: 60 },
      }),
    },
  }),
});
