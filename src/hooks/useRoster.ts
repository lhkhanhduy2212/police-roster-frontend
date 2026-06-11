import { useQuery } from "@tanstack/react-query";
import { rosterService } from "@/services/rosterService";
import { QUERY_KEYS } from "@/constants/query-keys";
import { logger } from "@/utils/logger";

/**
 * Hook to fetch daily roster data for a specific date.
 * Uses placeholderData to prevent UI flashing when switching dates.
 *
 * @param date - Date string in YYYY-MM-DD format
 * @returns Query result with roster data, loading state, and error
 */
export const useRoster = (date: string) => {
  const query = useQuery({
    queryKey: [...QUERY_KEYS.roster.daily, date],
    queryFn: () => rosterService.getDailyRoster(date),
    placeholderData: (previousData) => previousData,
  });

  const error =
    query.isError && !query.isPending
      ? "Không thể tải dữ liệu phân công lực lượng."
      : null;

  if (query.isError) {
    logger.error("useRoster", "LOAD_FAILED", {
      date,
      error: query.error,
    });
  }

  return {
    roster: query.data ?? [],
    loading: query.isPending,
    error,
    refresh: query.refetch,
  };
};

