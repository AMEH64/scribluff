import { defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "scribluff",
    compatibilityDate: "2026-12-17",
    entrypoint,
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    exports: {
      Room: exports.durableObject({ storage: "sqlite" }),
    },
    observability: { enabled: true },
  },
});
