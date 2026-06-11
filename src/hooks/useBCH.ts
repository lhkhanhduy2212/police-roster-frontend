"use client";

import { useQuery } from "@tanstack/react-query";
import { officersControllerFindBchQueryKey } from "@/lib/api-gen/@tanstack/react-query.gen";
import { bchService } from "@/services/bchService";
import type { BCH } from "@/types";

export const useBCH = () => {
  const query = useQuery<BCH[]>({
    queryKey: officersControllerFindBchQueryKey(),
    queryFn: () => bchService.getBCHList(),
    staleTime: 1000 * 60 * 5,
  });

  return {
    bchList: query.data ?? [],
    loading: query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
};
