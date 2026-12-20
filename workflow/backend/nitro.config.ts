import { defineNitroConfig } from "nitropack/config";
export default defineNitroConfig({
  srcDir: "server",
  compatibilityDate: "2025-01-01",
  routeRules: {
    "/api/**": {
      cors: true,
      headers: {
        "Access-Control-Allow-Methods": "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    },
  },
});