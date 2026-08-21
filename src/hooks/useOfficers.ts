import { useQuery } from "@tanstack/react-query";
import { officersControllerFindAllQueryKey } from "@/lib/api-gen/@tanstack/react-query.gen";
import { officerService } from "@/services/officerService";
import type { Officer } from "@/types";
import { logger } from "@/utils/logger";

type UseOfficersOptions = {
  status?: "ACTIVE" | "INACTIVE";
  enabled?: boolean;
};

export const useOfficers = (options?: UseOfficersOptions) => {
  const query = useQuery<Officer[]>({
    queryKey: officersControllerFindAllQueryKey({
      query: options?.status ? { status: options.status } : undefined,
    }),
    queryFn: () => officerService.getOfficers({ status: options?.status }),
    enabled: options?.enabled ?? true,
  });

  const error =
    query.isError && !query.isPending
      ? "Không thể tải danh sách cán bộ."
      : null;

  if (query.isError) {
    logger.error("useOfficers", "LOAD_FAILED", query.error);
  }

  return {
    officers: query.data ?? [],
    loading: query.isPending,
    error,
    refresh: query.refetch,
  };
};
