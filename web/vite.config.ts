import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { workersCacheCdnAdapter } from "@vinext/cloudflare/cache/workers-cache-cdn-adapter";

export default defineConfig({
  server: {
    watch: {
      ignored: [
        "**/src/generated/prisma/**",
        "**/.cloudflare/**",
        "**/.vinext/**",
        "**/dist/**",
        "**/.next/**",
      ],
    },
  },
  environments: {
    client: {
      optimizeDeps: {
        entries: [
          "src/app/**/*.{ts,tsx}",
          "src/features/**/*.{ts,tsx}",
          "src/components/**/*.{ts,tsx}",
          "src/lib/**/*.{ts,tsx}",
        ],
        include: [
          "@hello-pangea/dnd",
          "@react-pdf/renderer",
          "class-variance-authority",
          "clsx",
          "date-fns",
          "date-fns/locale",
          "lucide-react",
          "mapbox-gl",
          "marked",
          "next-themes",
          "next > styled-jsx",
          "next > styled-jsx/style",
          "radix-ui",
          "react-server-dom-webpack/client.browser",
          "react-zoom-pan-pinch",
          "recharts",
          "sonner",
          "tailwind-merge",
          "vinext > @unpic/react",
          "vinext > ipaddr.js",
          "vinext > web-vitals",
          "zod",
        ],
      },
    },
    rsc: {
      optimizeDeps: {
        exclude: ["lucide-react"],
      },
    },
  },
  plugins: [
    vinext({
      cache: {
        cdn: workersCacheCdnAdapter(),
      },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
