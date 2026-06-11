"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { httpClient } from "@/services/httpClient";
import { QUERY_KEYS } from "@/constants/query-keys";
import { logger } from "@/utils/logger";

// System setting response type
type SystemSettingResponse = {
  id?: string;
  key: string;
  value: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
};

const SHIFT_TEMPLATE_KEY = "POST_SHIFT_TEMPLATES";

const parseShiftTemplates = (rawValue?: string | null): string[] => {
  if (!rawValue) {
    return [];
  }

  const trimmed = rawValue.trim();
  const normalized =
    trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2
      ? trimmed.slice(1, -1)
      : trimmed;

  const parseJsonArray = (value: string) => {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
    return [];
  };

  try {
    return parseJsonArray(normalized);
  } catch (error) {
    // Attempt a permissive fallback for malformed arrays like [06h00-08h,11h-14h]
    const fallbackContent =
      normalized.startsWith("[") && normalized.endsWith("]")
        ? normalized.slice(1, -1)
        : normalized;
    const fallback = fallbackContent
      .split(",")
      .map((entry) => entry.replace(/["']/g, "").trim())
      .filter((entry) => entry.length > 0);

    if (fallback.length > 0) {
      logger.warn("useSystemSettings", "SHIFT_TEMPLATE_FALLBACK_USED", {
        value: fallback,
      });
      return fallback;
    }

    logger.warn("useSystemSettings", "SHIFT_TEMPLATE_PARSE_FAILED", error);
    return [];
  }
};

const normalizeKey = (value: string) =>
  value.replace(/[\s_-]+/g, "").toUpperCase();
const CANONICAL_SHIFT_KEY = normalizeKey(SHIFT_TEMPLATE_KEY);

type SettingsPayload =
  | Record<string, SystemSettingResponse>
  | SystemSettingResponse[];

const matchesShiftKey = (key?: string | null) =>
  key ? normalizeKey(key) === CANONICAL_SHIFT_KEY : false;

const findShiftTemplateSetting = (
  settings: SettingsPayload,
): SystemSettingResponse | null => {
  if (Array.isArray(settings)) {
    return (
      settings.find((setting) => matchesShiftKey(setting?.key)) ?? null
    );
  }

  for (const [key, setting] of Object.entries(settings)) {
    if (matchesShiftKey(key) || matchesShiftKey(setting?.key)) {
      return setting;
    }
  }
  return null;
};

export const useSystemSettings = () => {
  const query = useQuery<SystemSettingResponse | null>({
    queryKey: QUERY_KEYS.postShiftTemplates,
    queryFn: async () => {
      try {
        const response = await httpClient.get<SettingsPayload | { data: SettingsPayload; statusCode: number; message: string }>(
          "/api/settings"
        );
        
        // Backend wraps response in { data: {...}, statusCode: 200, message: "Success" }
        // Extract the actual data from the wrapper
        const responseData = response.data;
        const settings: SettingsPayload = 
          (responseData && typeof responseData === 'object' && 'data' in responseData)
            ? (responseData as { data: SettingsPayload }).data
            : responseData as SettingsPayload;
        
        return settings ? findShiftTemplateSetting(settings) : null;
      } catch (error) {
        // If endpoint doesn't exist (404), return null gracefully
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          logger.warn("useSystemSettings", "SETTINGS_ENDPOINT_NOT_FOUND", {
            message: "/api/settings endpoint not available in backend",
          });
          return null;
        }
        throw error;
      }
    },
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (query.isError) {
      logger.error("useSystemSettings", "LOAD_FAILED", query.error);
    }
  }, [query.isError, query.error]);

  const shiftTemplates = useMemo(
    () => parseShiftTemplates(query.data?.value),
    [query.data?.value],
  );

  return {
    shiftTemplates,
    loading: query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
};


