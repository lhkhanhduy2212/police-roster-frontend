import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/query-keys";
import { userService } from "@/services/userService";
import type { Account } from "@/types";
import { logger } from "@/utils/logger";

export const useUsers = () => {
  const query = useQuery<Account[]>({
    queryKey: QUERY_KEYS.users.all,
    queryFn: () => userService.getUsers(),
  });

  const error =
    query.isError && !query.isPending
      ? "Không thể tải danh sách tài khoản."
      : null;

  if (query.isError) {
    logger.error("useUsers", "LOAD_FAILED", query.error);
  }

  return {
    users: query.data ?? [],
    loading: query.isPending,
    error,
    refresh: query.refetch,
  };
};
