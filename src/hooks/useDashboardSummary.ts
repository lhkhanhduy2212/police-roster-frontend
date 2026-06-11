import { useQuery } from "@tanstack/react-query";
import { dashboardControllerGetSummaryQueryKey } from "@/lib/api-gen/@tanstack/react-query.gen";
import {
  dashboardService,
  type DashboardSummary,
} from "@/services/dashboardService";
import { logger } from "@/utils/logger";

export const useDashboardSummary = () => {
  const query = useQuery<DashboardSummary>({
    queryKey: dashboardControllerGetSummaryQueryKey(),
    queryFn: () => dashboardService.getSummary(),
  });

  if (query.isError) {
    logger.error("useDashboardSummary", "LOAD_FAILED", query.error);
  }

  return {
    summary: query.data ?? null,
    loading: query.isPending,
    error: query.isError ? "Không thể tải số liệu tổng quan." : null,
    refresh: query.refetch,
  };
};
