import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "weiber",
    compatibilityDate: "2026-12-08",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true },
    },
  },
});
