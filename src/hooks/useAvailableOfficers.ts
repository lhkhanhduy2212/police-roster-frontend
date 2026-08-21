import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/query-keys";
import { userService } from "@/services/userService";
import type { Officer } from "@/types";
import { logger } from "@/utils/logger";

type UseAvailableOfficersOptions = {
  enabled?: boolean;
};

export const useAvailableOfficers = (options?: UseAvailableOfficersOptions) => {
  const query = useQuery<Officer[]>({
    queryKey: QUERY_KEYS.users.availableOfficers,
    queryFn: () => userService.getAvailableOfficers(),
    enabled: options?.enabled ?? true,
  });

  const error =
    query.isError && !query.isPending
      ? "Không thể tải danh sách CBCS chưa có tài khoản."
      : null;

  if (query.isError) {
    logger.error("useAvailableOfficers", "LOAD_FAILED", query.error);
  }

  return {
    officers: query.data ?? [],
    loading: query.isPending,
    error,
    refresh: query.refetch,
  };
};
