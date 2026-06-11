import {
  masterDataControllerCreateTeam,
  masterDataControllerDeleteTeam,
  masterDataControllerFindAllTeams,
  masterDataControllerUpdateTeam,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { Team } from "@/types";

type TeamResponse = {
  id?: string | number | null;
  code?: string | null;
  name?: string | null;
  description?: string | null;
  teamId?: string | null;
  fieldId?: string | null;
  teamName?: string | null;
  title?: string | null;
  managedPostNames?: string[];
  managedWardNames?: string[];
};

const normalizeTeam = (team: TeamResponse): Team => {
  const rawId = team.id ?? team.teamId ?? team.fieldId ?? "";
  const resolvedId =
    typeof rawId === "number"
      ? String(rawId)
      : typeof rawId === "string"
        ? rawId.trim()
        : "";

  const sanitizeLabels = (labels?: string[]) =>
    Array.isArray(labels)
      ? labels.filter(
          (label): label is string => typeof label === "string" && label.length > 0,
        )
      : [];

  return {
    id: resolvedId,
    name:
      team.name ??
      team.teamName ??
      team.title ??
      `Tổ ${resolvedId || "Chưa xác định"}`,
    code: team.code ?? undefined,
    description: team.description ?? undefined,
    managedPostNames: sanitizeLabels(team.managedPostNames),
    managedWardNames: sanitizeLabels(team.managedWardNames),
  };
};

type CreateTeamPayload = {
  name: string;
  description?: string;
  code?: string;
};

type UpdateTeamPayload = {
  code?: string;
  name?: string;
  description?: string;
};

const getTeams = async (): Promise<Team[]> => {
  const { data } = await masterDataControllerFindAllTeams({ throwOnError: true });
  const unwrapped = unwrapApiData(data);
  const teamsData: TeamResponse[] = Array.isArray(unwrapped) ? unwrapped : [];
  return teamsData.map(normalizeTeam);
};

const createTeam = async (payload: CreateTeamPayload): Promise<Team> => {
  const { data } = await masterDataControllerCreateTeam({
    body: payload,
    throwOnError: true,
  });
  return normalizeTeam(unwrapApiData(data) as TeamResponse);
};

const updateTeam = async (id: string, payload: UpdateTeamPayload): Promise<Team> => {
  const { data } = await masterDataControllerUpdateTeam({
    path: { id },
    body: payload,
    throwOnError: true,
  });
  return normalizeTeam(unwrapApiData(data) as TeamResponse);
};

const deleteTeam = async (id: string): Promise<void> => {
  await masterDataControllerDeleteTeam({
    path: { id },
    throwOnError: true,
  });
};

export const teamService = {
  getTeams,
  createTeam,
  updateTeam,
  deleteTeam,
};
