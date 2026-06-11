import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: process.env.OPENAPI_INPUT ?? "./openapi.json",
  output: "./src/lib/api-gen",
  plugins: [
    "@hey-api/typescript",
    {
      name: "@hey-api/client-axios",
      runtimeConfigPath: "./src/lib/api-client.config.ts",
    },
    "@hey-api/sdk",
    {
      name: "@tanstack/react-query",
      queryOptions: true,
      mutationOptions: true,
    },
  ],
});
