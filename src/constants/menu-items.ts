import type { ReactNode } from "react";
import type { AccountRole } from "@/types";
import {
  ADMIN_ONLY,
  OPERATION_ROLES,
  VIEW_RESOURCE_ROLES,
} from "@/lib/permissions";

export type AppMenuItem = {
  key?: string;
  label?: ReactNode;
  type?: "group";
  allowedRoles?: AccountRole[];
  children?: AppMenuItem[];
};

/**
 * Menu configuration for the Sidebar using Ant Design Menu items structure
 * Minimalist, text-only design with typographic hierarchy
 * Organized into logical groups/categories
 */
export const menuItems: AppMenuItem[] = [
  // Group 1: TỔNG QUAN (Dashboard)
  {
    type: "group",
    label: "TỔNG QUAN",
    children: [
      {
        key: "/dashboard",
        label: "Tổng quan tác chiến",
        allowedRoles: OPERATION_ROLES,
      },
    ],
  },

  // Group 2: ĐIỀU HÀNH (Operations)
  {
    type: "group",
    label: "ĐIỀU HÀNH",
    children: [
      {
        key: "/dashboard/roster",
        label: "Phân công lực lượng",
        allowedRoles: OPERATION_ROLES,
      },
      {
        key: "/dashboard/personnel",
        label: "Quản lý CBCS",
        allowedRoles: VIEW_RESOURCE_ROLES,
      },
      {
        key: "/dashboard/checkpoint-ward",
        label: "Mạng lưới Chốt/Phường",
        allowedRoles: VIEW_RESOURCE_ROLES,
      },
    ],
  },

  // Group 3: HẬU CẦN (Logistics)
  {
    type: "group",
    label: "HẬU CẦN",
    children: [
      {
        key: "/dashboard/tools",
        label: "Kho Công cụ hỗ trợ",
        allowedRoles: VIEW_RESOURCE_ROLES,
      },
      {
        key: "/dashboard/vehicles",
        label: "Phương tiện tuần tra",
        allowedRoles: VIEW_RESOURCE_ROLES,
      },
    ],
  },

  // Group 4: CẤU HÌNH (System)
  {
    type: "group",
    label: "CẤU HÌNH",
    children: [
      {
        key: "/dashboard/settings/shifts",
        label: "Thư viện Ca mẫu",
        allowedRoles: ADMIN_ONLY,
      },
      {
        key: "/dashboard/settings/checkpoints",
        label: "Cấu hình Chốt & Trang bị",
        allowedRoles: ADMIN_ONLY,
      },
      {
        key: "/dashboard/settings/users",
        label: "Quản lý Tài khoản",
        allowedRoles: ADMIN_ONLY,
      },
    ],
  },
];

export const filterMenuItemsByRole = (
  items: AppMenuItem[],
  role: AccountRole | null | undefined,
): AppMenuItem[] => {
  if (!role) {
    return [];
  }

  return items
    .map((item) => {
      const children = item.children
        ? filterMenuItemsByRole(item.children, role)
        : undefined;
      const { allowedRoles, ...menuItem } = item;

      if (item.type === "group") {
        return children?.length ? { ...menuItem, children } : null;
      }

      const itemAllowedRoles = allowedRoles ?? OPERATION_ROLES;
      if (!itemAllowedRoles.includes(role)) {
        return null;
      }

      return children ? { ...menuItem, children } : menuItem;
    })
    .filter((item): item is AppMenuItem => Boolean(item));
};
