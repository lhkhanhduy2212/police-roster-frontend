import type { CreateClientConfig } from "@/lib/api-gen/client.gen";
import { httpClient } from "@/services/httpClient";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export const createClientConfig: CreateClientConfig = (config = {}) => ({
  ...config,
  baseURL: API_BASE_URL,
  axios: httpClient,
});
