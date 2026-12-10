import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersResponseStoreSelfContainedConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersResponseStoreSelfContainedConfig({
  worker: "hanoi-estate-web",
  bucket: "hanoi-estate-web-response-store-cache-bodies",
});

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "hanoi-estate-web",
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
      DB: bindings.d1({ name: "hanoi-estate-db" }),
      MEDIA_BUCKET: bindings.r2({ name: "hanoi-estate-media" }),
    },
  }),
});
