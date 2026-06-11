/**
 * Generate API client from OpenAPI spec.
 * Tries live backend first, falls back to committed openapi.json.
 */

const { execSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
const SPEC_PATH = path.join(process.cwd(), "openapi.json");
const ENDPOINTS = [
  "/api-json",
  "/api/api-json",
  "/api-docs",
  "/api/api-docs",
  "/swagger-json",
  "/v3/api-docs",
];

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, (response) => {
      let data = "";
      response.on("data", (chunk) => {
        data += chunk;
      });
      response.on("end", () => {
        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }
        try {
          resolve(JSON.parse(data));
        } catch (error) {
          reject(error);
        }
      });
    });
    request.on("error", reject);
    request.setTimeout(5000, () => {
      request.destroy();
      reject(new Error("Timeout"));
    });
  });
}

function patchMissingSchemas(spec) {
  const schemas = spec.components?.schemas ?? {};
  if (!schemas.FlatAssignmentDto) {
    schemas.FlatAssignmentDto = {
      type: "object",
      properties: {
        targetId: { type: "string" },
        shiftId: { type: "number" },
        officerIds: { type: "array", items: { type: "string" } },
        leaderId: { type: "string" },
        vehicleId: { type: "string" },
        toolIds: { type: "array", items: { type: "string" } },
      },
      required: ["targetId", "shiftId", "officerIds"],
    };
  }
  if (!schemas.TargetAssignmentDto) {
    schemas.TargetAssignmentDto = {
      type: "object",
      properties: {
        targetType: { type: "string" },
        targetId: { type: "string" },
        shifts: {
          type: "array",
          items: { type: "object", additionalProperties: true },
        },
      },
      required: ["targetType", "targetId", "shifts"],
    };
  }
  spec.components = { ...spec.components, schemas };
  return spec;
}

async function resolveSpec() {
  for (const endpoint of ENDPOINTS) {
    const url = `${BASE_URL}${endpoint}`;
    try {
      console.log(`   Trying: ${url}`);
      const spec = patchMissingSchemas(await fetchJson(url));
      fs.writeFileSync(SPEC_PATH, JSON.stringify(spec));
      console.log(`   Saved OpenAPI spec from ${url}`);
      return SPEC_PATH;
    } catch {
      // try next endpoint
    }
  }

  if (fs.existsSync(SPEC_PATH)) {
    console.log(`   Using committed spec: ${SPEC_PATH}`);
    return SPEC_PATH;
  }

  throw new Error(
    "No OpenAPI spec available. Start backend or commit openapi.json.",
  );
}

async function generate() {
  console.log("Generating API client with @hey-api/openapi-ts...\n");
  const input = await resolveSpec();
  process.env.OPENAPI_INPUT = input;
  execSync("npx openapi-ts", { stdio: "inherit" });

  const helpersPath = path.join(process.cwd(), "src/lib/api-gen/helpers.ts");
  if (!fs.existsSync(helpersPath)) {
    fs.writeFileSync(
      helpersPath,
      `import { unwrapResponse } from "@/services/_shared/unwrapResponse";

type WrappedResponse<T> = T | { data: T; statusCode: number; message: string };

export const unwrapApiData = <T>(responseData: WrappedResponse<T>): T =>
  unwrapResponse(responseData);
`,
      "utf-8",
    );
  }

  console.log("\nAPI client generated successfully.\n");
}

generate().catch((error) => {
  if (fs.existsSync(path.join(process.cwd(), "src/lib/api-gen/sdk.gen.ts"))) {
    console.warn(`\nWarning: ${error.message}`);
    console.warn("Continuing with existing generated client.\n");
    process.exit(0);
  }
  console.error(`\nGeneration failed: ${error.message}\n`);
  process.exit(1);
});
