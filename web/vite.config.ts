import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { responseStoreAdapter } from "@vinext/cloudflare/cache/response-store-adapter";

export default defineConfig({
  environments: {
    client: {
      optimizeDeps: {
        include: [
          "@react-pdf/renderer",
          "radix-ui",
          "lucide-react",
          "sonner",
          "next-themes",
          "recharts",
          "framer-motion",
          "mapbox-gl",
          "react-zoom-pan-pinch",
          "react-medium-image-zoom",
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
      cache: responseStoreAdapter({ mode: "self-contained" }),
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
