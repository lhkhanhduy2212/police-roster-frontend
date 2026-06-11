"use client";

import { useQuery } from "@tanstack/react-query";
import { masterDataControllerFindAllTeamsQueryKey } from "@/lib/api-gen/@tanstack/react-query.gen";
import { teamService } from "@/services/teamService";
import type { Team } from "@/types";

export const useTeams = () => {
  const query = useQuery<Team[]>({
    queryKey: masterDataControllerFindAllTeamsQueryKey(),
    queryFn: () => teamService.getTeams(),
    staleTime: 1000 * 60 * 5,
  });

  return {
    teams: query.data ?? [],
    loading: query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
};
