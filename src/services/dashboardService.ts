import { dashboardControllerGetSummary } from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { PatrolAssignment } from "@/types";
import { logger } from "@/utils/logger";

type BackendDashboardResponse = {
  officers?: {
    total?: number;
    active?: number;
    inactive?: number;
  };
  teams?: {
    total?: number;
  };
  wards?: {
    total?: number;
  };
  masterPosts?: {
    total?: number;
  };
  dutyAssignments?: {
    total?: number;
  };
  vehicles?: {
    total?: number;
    active?: number;
  };
};

export type DashboardSummary = {
  totalOfficers: number;
  readyOfficers: number;
  totalVehicles: number;
  activeVehicles: number;
  todayAssignments: PatrolAssignment[];
  systemAlerts: string[];
};

const getSummary = async (): Promise<DashboardSummary> => {
  try {
    const { data } = await dashboardControllerGetSummary({ throwOnError: true });
    const backendData = unwrapApiData(data) as BackendDashboardResponse;
    const officers = backendData?.officers || {};
    const vehicles = backendData?.vehicles || {};

    return {
      totalOfficers: officers.total ?? 0,
      readyOfficers: officers.active ?? 0,
      totalVehicles: vehicles.total ?? 0,
      activeVehicles: vehicles.active ?? 0,
      todayAssignments: [],
      systemAlerts: [],
    };
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
      logger.warn(
        "dashboardService",
        "GET_SUMMARY_404",
        "Endpoint /api/dashboard/summary not found, returning empty summary.",
      );
      return {
        totalOfficers: 0,
        readyOfficers: 0,
        totalVehicles: 0,
        activeVehicles: 0,
        todayAssignments: [],
        systemAlerts: [],
      };
    }
    logger.error("dashboardService", "GET_SUMMARY_FAILED", error);
    throw error;
  }
};

export const dashboardService = {
  getSummary,
};
