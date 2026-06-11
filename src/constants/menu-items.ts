import type { MenuProps } from "antd";

type MenuItem = Required<MenuProps>["items"][number];

/**
 * Menu configuration for the Sidebar using Ant Design Menu items structure
 * Minimalist, text-only design with typographic hierarchy
 * Organized into logical groups/categories
 */
export const menuItems: MenuItem[] = [
  // Group 1: TỔNG QUAN (Dashboard)
  {
    type: "group",
    label: "TỔNG QUAN",
    children: [
      {
        key: "/dashboard",
        label: "Tổng quan tác chiến",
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
      },
      {
        key: "/dashboard/personnel",
        label: "Quản lý CBCS",
      },
      {
        key: "/dashboard/checkpoint-ward",
        label: "Mạng lưới Chốt/Phường",
      },
      {
        key: "/dashboard/plate-recognition",
        label: "Nhận diện biển số",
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
      },
      {
        key: "/dashboard/vehicles",
        label: "Phương tiện tuần tra",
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
      },
      {
        key: "/dashboard/settings/checkpoints",
        label: "Cấu hình Chốt & Trang bị",
      },
      {
        key: "/dashboard/settings/users",
        label: "Quản lý Tài khoản",
      },
    ],
  },
];

