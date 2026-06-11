import { httpClient } from "@/services/httpClient";

export type SystemAlertLevel = "info" | "warning" | "critical" | string;

export type SystemAlertDTO = {
  id: string;
  title: string;
  description: string;
  owner: string;
  timestamp: string;
  level: SystemAlertLevel;
};

export type OfficerSummaryDTO = {
  id: string;
  name: string;
  rank?: string;
};

export type VehicleSummaryDTO = {
  id: string;
  licensePlate: string;
};

export type MasterPostDTO = {
  id: string;
  name: string;
  coverage?: string;
};

export type AssignmentStatus = "READY" | "CAUTION" | "FALLBACK" | string;

export type AssignmentSummaryDTO = {
  id: string;
  shift: string;
  status?: AssignmentStatus;
  note?: string;
  masterPost: MasterPostDTO;
  officers: OfficerSummaryDTO[];
  vehicle?: VehicleSummaryDTO | null;
};

export type DashboardSummaryDTO = {
  readyOfficers: number;
  totalOfficers: number;
  activeVehicles: number;
  todayAssignments: AssignmentSummaryDTO[];
  systemAlerts: SystemAlertDTO[];
  lastSyncTime?: string;
};

async function getDashboardSummary() {
  const { data } = await httpClient.get<DashboardSummaryDTO>(
    "/api/dashboard/summary",
  );
  return data;
}

export const dashboardService = {
  getDashboardSummary,
};


