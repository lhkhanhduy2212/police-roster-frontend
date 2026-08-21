import {
  usersControllerCreate,
  usersControllerFindAll,
  usersControllerFindAvailableOfficers,
  usersControllerRemove,
  usersControllerUpdate,
} from "@/lib/api-gen/sdk.gen";
import type { CreateUserDto, UpdateUserDto } from "@/lib/api-gen/types.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { Account, AccountRole, Officer, OfficerPosition } from "@/types";

type UserResponse = {
  id?: string | number;
  userId?: string | number;
  accountId?: string | number;
  username?: string;
  fullName?: string | null;
  name?: string | null;
  role?: string;
  officerId?: string | number | null;
  officer?: {
    id?: string | number;
    fullName?: string | null;
    name?: string | null;
    teamId?: string | number | null;
    teamName?: string | null;
    position?: string | null;
    status?: "ACTIVE" | "INACTIVE";
    team?: {
      id?: string | number;
      name?: string | null;
    } | null;
  } | null;
};

type AvailableOfficerResponse = NonNullable<UserResponse["officer"]> & {
  accountLinked?: boolean;
  accountUsername?: string | null;
};

export type UserPayload = {
  username: string;
  password?: string;
  role: AccountRole;
  officerId: string;
};

const extractArray = <T>(data: unknown): T[] => {
  const unwrapped = unwrapApiData(data as T[] | { items?: T[] });
  if (Array.isArray(unwrapped)) {
    return unwrapped;
  }
  if (
    unwrapped &&
    typeof unwrapped === "object" &&
    "items" in unwrapped &&
    Array.isArray((unwrapped as { items?: T[] }).items)
  ) {
    return (unwrapped as { items: T[] }).items;
  }
  return [];
};

const normalizeRole = (role?: string): AccountRole => {
  const value = role?.toUpperCase();
  if (value === "ADMIN" || value === "COMMANDER" || value === "USER") {
    return value;
  }
  return "USER";
};

const normalizePosition = (position?: string | null): OfficerPosition => {
  const value = position?.toUpperCase();
  if (value === "CAPTAIN" || value === "VICE_CAPTAIN" || value === "TEAM_LEADER") {
    return value;
  }
  return "MEMBER";
};

const normalizeOfficer = (officer: AvailableOfficerResponse): Officer => ({
  id: String(officer.id ?? ""),
  fullName: officer.fullName || officer.name || "Chưa có tên",
  teamId: officer.teamId ? String(officer.teamId) : officer.team?.id ? String(officer.team.id) : "",
  teamName: officer.teamName || officer.team?.name || "",
  position: normalizePosition(officer.position),
  status: officer.status ?? "ACTIVE",
  accountLinked: officer.accountLinked,
  accountUsername: officer.accountUsername,
});

const normalizeUser = (user: UserResponse): Account => {
  const officer = user.officer ? normalizeOfficer(user.officer) : null;
  const username = user.username || "unknown";
  const officerId = user.officerId ?? user.officer?.id;

  return {
    id: String(user.id ?? user.userId ?? user.accountId ?? username),
    username,
    fullName: user.fullName || user.name || officer?.fullName || username,
    role: normalizeRole(user.role),
    officer,
    officerId: officerId ? String(officerId) : undefined,
  };
};

const getUsers = async (): Promise<Account[]> => {
  const { data } = await usersControllerFindAll({ throwOnError: true });
  return extractArray<UserResponse>(data).map(normalizeUser);
};

const getAvailableOfficers = async (): Promise<Officer[]> => {
  const { data } = await usersControllerFindAvailableOfficers({
    throwOnError: true,
  });
  return extractArray<AvailableOfficerResponse>(data).map(normalizeOfficer);
};

const createUser = async (payload: UserPayload): Promise<Account> => {
  const body: CreateUserDto = {
    username: payload.username,
    password: payload.password ?? "",
    role: payload.role,
    officerId: payload.officerId,
  };
  const { data } = await usersControllerCreate({
    body,
    throwOnError: true,
  });
  return normalizeUser(unwrapApiData(data) as UserResponse);
};

const updateUser = async (
  id: string,
  payload: UserPayload,
): Promise<Account> => {
  const body: UpdateUserDto = {
    username: payload.username,
    role: payload.role,
    officerId: payload.officerId,
    ...(payload.password ? { password: payload.password } : {}),
  };

  const { data } = await usersControllerUpdate({
    path: { id },
    body,
    throwOnError: true,
  });
  return normalizeUser(unwrapApiData(data) as UserResponse);
};

const deleteUser = async (id: string): Promise<void> => {
  await usersControllerRemove({
    path: { id },
    throwOnError: true,
  });
};

export const userService = {
  getUsers,
  getAvailableOfficers,
  createUser,
  updateUser,
  deleteUser,
};
