import type { AccountRole } from "@/types";

export const ROLE_LABELS: Record<AccountRole, string> = {
  ADMIN: "Quản trị",
  COMMANDER: "Chỉ huy",
  USER: "Cán bộ",
};

export const ROLE_BADGE_VARIANTS: Record<
  AccountRole,
  "neutral" | "success" | "warning" | "danger"
> = {
  ADMIN: "danger",
  COMMANDER: "warning",
  USER: "success",
};

export const ALL_ROLES: AccountRole[] = ["ADMIN", "COMMANDER", "USER"];

export const ADMIN_ONLY: AccountRole[] = ["ADMIN"];
export const COMMAND_ROLES: AccountRole[] = ["ADMIN", "COMMANDER"];
export const OPERATION_ROLES: AccountRole[] = ["ADMIN", "COMMANDER", "USER"];
export const VIEW_RESOURCE_ROLES: AccountRole[] = ["ADMIN", "COMMANDER"];

type RouteAccessRule = {
  path: string;
  roles: AccountRole[];
};

const ROUTE_ACCESS_RULES: RouteAccessRule[] = [
  { path: "/dashboard/settings/users", roles: ADMIN_ONLY },
  { path: "/dashboard/settings/shifts", roles: ADMIN_ONLY },
  { path: "/dashboard/settings/checkpoints", roles: ADMIN_ONLY },
  { path: "/dashboard/teams", roles: ADMIN_ONLY },
  { path: "/dashboard/posts", roles: ADMIN_ONLY },
  { path: "/dashboard/personnel", roles: VIEW_RESOURCE_ROLES },
  { path: "/dashboard/vehicles", roles: VIEW_RESOURCE_ROLES },
  { path: "/dashboard/tools", roles: VIEW_RESOURCE_ROLES },
  { path: "/dashboard/checkpoint-ward", roles: VIEW_RESOURCE_ROLES },
  { path: "/dashboard/roster", roles: OPERATION_ROLES },
  { path: "/dashboard", roles: OPERATION_ROLES },
];

const normalizePath = (pathname: string) => pathname.split("?")[0] || pathname;

export const getAllowedRolesForPath = (pathname: string): AccountRole[] => {
  const path = normalizePath(pathname);
  const rule = ROUTE_ACCESS_RULES.find((item) => {
    if (item.path === "/dashboard") {
      return path === "/dashboard";
    }
    return path === item.path || path.startsWith(`${item.path}/`);
  });

  return rule?.roles ?? ADMIN_ONLY;
};

export const canAccessPath = (
  role: AccountRole | null | undefined,
  pathname: string,
) => {
  if (!role) {
    return false;
  }
  return getAllowedRolesForPath(pathname).includes(role);
};

export const canManageUsers = (role: AccountRole | null | undefined) =>
  role === "ADMIN";

export const canManageMasterData = (role: AccountRole | null | undefined) =>
  role === "ADMIN";

export const canManageOperationalData = (
  role: AccountRole | null | undefined,
) => role === "ADMIN";
