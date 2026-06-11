import type { NavItem } from "@/components/common/sidebar-nav";

export const DASHBOARD_NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "TỔNG QUAN TÁC CHIẾN",
    description: "Tình hình lực lượng và cảnh báo ưu tiên",
  },
  {
    href: "/dashboard/roster",
    label: "PHÂN CÔNG LỰC LƯỢNG",
    description: "Lập phương án ca trực cho từng mục tiêu",
  },
  {
    href: "/dashboard/personnel",
    label: "CBCS",
    description: "Quản lý tổ công tác và hồ sơ cán bộ chiến sĩ",
  },
  {
    href: "/dashboard/vehicles",
    label: "PHƯƠNG TIỆN TUẦN TRA",
    description: "Tình trạng sẵn sàng của xe chuyên dụng",
  },
  {
    href: "/dashboard/tools",
    label: "CÔNG CỤ HỖ TRỢ",
    description: "Kho CCHT, thiết bị ghi hình và vật tư",
  },
  {
    href: "/dashboard/checkpoint-ward",
    label: "QUẢN LÝ CHỐT & PHƯỜNG",
    description: "Quản lý chốt kiểm soát và phân công phường",
  },
  {
    href: "/dashboard/settings/shifts",
    label: "CẤU HÌNH CA TRỰC",
    description: "Quản lý thư viện khung giờ mẫu cho ca trực",
  },
];


