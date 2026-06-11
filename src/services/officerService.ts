import {
  officersControllerCreate,
  officersControllerFindAll,
  officersControllerReactivate,
  officersControllerRemove,
  officersControllerRemovePermanent,
  officersControllerUpdate,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import { logger } from "@/utils/logger";
import type { Officer, OfficerPosition } from "@/types";

type OfficerResponse = {
  id: string | number;
  fullName: string;
  teamId?: string | number | null;
  teamName?: string | null;
  unitName?: string | null;
  position?: string;
  positionName?: string;
  status?: "ACTIVE" | "INACTIVE";
  team?: {
    id: string | number;
    name: string;
    teamId?: string | number;
    teamName?: string;
  } | null;
  unit?: {
    id: string | number;
    name: string;
    teamId?: string | number;
    teamName?: string;
  } | null;
};

const normalizePosition = (position?: string): OfficerPosition => {
  if (!position) return "MEMBER";
  const normalized = position.toUpperCase().trim();
  if (normalized === "CAPTAIN" || normalized.includes("ĐỘI TRƯỞNG")) {
    return "CAPTAIN";
  }
  if (normalized === "VICE_CAPTAIN" || normalized.includes("PHÓ ĐỘI")) {
    return "VICE_CAPTAIN";
  }
  if (normalized === "TEAM_LEADER" || normalized.includes("TỔ TRƯỞNG")) {
    return "TEAM_LEADER";
  }
  return "MEMBER";
};

const normalizeOfficer = (officer: OfficerResponse): Officer => {
  const rawTeamId =
    officer.teamId ??
    officer.team?.id ??
    officer.team?.teamId ??
    officer.unit?.id ??
    officer.unit?.teamId ??
    null;

  const rawTeamName =
    officer.teamName?.trim() ||
    officer.unitName?.trim() ||
    officer.team?.name?.trim() ||
    officer.team?.teamName?.trim() ||
    officer.unit?.name?.trim() ||
    officer.unit?.teamName?.trim() ||
    "";

  return {
    id: String(officer.id),
    fullName: officer.fullName ?? "Chưa có tên",
    teamId: rawTeamId ? String(rawTeamId).trim() : "",
    teamName: rawTeamName || "",
    position: normalizePosition(officer.position || officer.positionName),
    status: officer.status ?? "ACTIVE",
  };
};

type OfficerPayload = {
  fullName: string;
  teamId: string;
  position: OfficerPosition;
};

const getOfficers = async (options?: {
  status?: "ACTIVE" | "INACTIVE";
}): Promise<Officer[]> => {
  const { data } = await officersControllerFindAll({
    query: options?.status ? { status: options.status } : undefined,
    throwOnError: true,
  });
  const unwrapped = unwrapApiData(data);
  const officersData: OfficerResponse[] = Array.isArray(unwrapped) ? unwrapped : [];
  return officersData.map(normalizeOfficer);
};

const createOfficer = async (payload: OfficerPayload): Promise<Officer> => {
  const { data } = await officersControllerCreate({
    body: {
      fullName: payload.fullName,
      teamId: payload.teamId,
      position: payload.position,
    },
    throwOnError: true,
  });
  return normalizeOfficer(unwrapApiData(data) as OfficerResponse);
};

const updateOfficer = async (
  id: string,
  payload: OfficerPayload,
): Promise<Officer> => {
  const { data } = await officersControllerUpdate({
    path: { id },
    body: {
      fullName: payload.fullName,
      teamId: payload.teamId,
      position: payload.position,
    },
    throwOnError: true,
  });
  return normalizeOfficer(unwrapApiData(data) as OfficerResponse);
};

const deleteOfficer = async (id: string): Promise<void> => {
  logger.debug("officerService", "Soft deleting officer", { id });
  await officersControllerRemove({
    path: { id },
    throwOnError: true,
  });
};

const reactivateOfficer = async (id: string): Promise<Officer> => {
  const { data } = await officersControllerReactivate({
    path: { id },
    throwOnError: true,
  });
  return normalizeOfficer(unwrapApiData(data) as OfficerResponse);
};

const hardDeleteOfficer = async (id: string): Promise<void> => {
  await officersControllerRemovePermanent({
    path: { id },
    throwOnError: true,
  });
};

export const officerService = {
  getOfficers,
  createOfficer,
  updateOfficer,
  deleteOfficer,
  reactivateOfficer,
  hardDeleteOfficer,
};
