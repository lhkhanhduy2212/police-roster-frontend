"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { wardsControllerFindAllQueryKey } from "@/lib/api-gen/@tanstack/react-query.gen";
import { wardService } from "@/services/wardService";
import type { Ward } from "@/types";
import { logger } from "@/utils/logger";

export const useWards = () => {
  const query = useQuery<Ward[]>({
    queryKey: wardsControllerFindAllQueryKey(),
    queryFn: () => wardService.getWards(),
  });

  useEffect(() => {
    if (query.error) {
      logger.error("useWards", "FETCH_FAILED", query.error);
    }
  }, [query.error]);

  return {
    wards: query.data ?? [],
    loading: query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
};
