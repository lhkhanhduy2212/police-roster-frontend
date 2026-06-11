export const VI_POLICE_TEXT = {
  common: {
    actions: {
      add: "THÊM MỚI",
      create: "THÊM MỚI",
      update: "CẬP NHẬT",
      edit: "ĐIỀU CHỈNH",
      delete: "XÓA BỎ",
      save: "LƯU DỮ LIỆU",
      cancel: "HỦY BỎ",
      close: "ĐÓNG LẠI",
      assign: "PHÂN CÔNG",
      moveUp: "LÊN",
      moveDown: "XUỐNG",
      processing: "ĐANG LƯU DỮ LIỆU...",
    },
    statuses: {
      ready: "SẴN SÀNG",
      maintenance: "BẢO DƯỠNG / SỬA CHỮA",
      inUse: "ĐANG SỬ DỤNG",
    },
    placeholders: {
      toolSearch: "Tra cứu số hiệu hoặc mô tả CCHT...",
      vehicleSelect: "Lựa chọn phương tiện tuần tra",
    },
    empty: {
      description: "Chưa có ghi chú",
      noTools: "Chưa trang bị CCHT",
      noVehicle: "Chưa cấp phương tiện",
      noTeam: "Chưa phân công tổ công tác",
    },
  },
  roster: {
    hero: {
      eyebrow: "CA TRỰC TOÀN LỰC",
      title: "ĐIỀU HÀNH PHÂN CÔNG LỰC LƯỢNG",
      description:
        "Đồng bộ dữ liệu nghiệp vụ để kiểm soát CBCS, phương tiện tuần tra và công cụ hỗ trợ theo từng ca trực.",
    },
    postTable: {
      title: "Quản lý danh sách chốt kiểm soát",
      subtitle:
        "Các chốt ưu tiên được sắp xếp bằng nút điều chỉnh. Thứ tự này sẽ được áp dụng trên toàn hệ thống.",
      columns: {
        order: "THỨ TỰ",
        name: "TÊN MỤC TIÊU",
        type: "PHÂN LOẠI",
        description: "GHI CHÚ",
        managingTeam: "TỔ CÔNG TÁC PHỤ TRÁCH",
        actions: "THAO TÁC",
      },
    },
    grid: {
      sections: {
        bPlus: "MỤC TIÊU LOẠI B+",
        bRegular: "MỤC TIÊU LOẠI B",
      },
      legend: "Sắp xếp ca trực: Sáng · Trưa · Chiều",
      noAssignments: "Không thể tải dữ liệu phân công lực lượng.",
      noPosts: (date: string) =>
        `Không có mục tiêu nào được giao trong ngày ${date}.`,
      addButton: "PHÂN CÔNG",
      noTools: "Chưa trang bị CCHT",
      noVehicle: "Chưa cấp phương tiện",
    },
    assignment: {
      titleCreate: "THÊM MỚI PHÂN CÔNG",
      titleUpdate: "ĐIỀU CHỈNH PHÂN CÔNG",
      sections: {
        officers: "CBCS THỰC HIỆN NHIỆM VỤ",
        vehicle: "PHƯƠNG TIỆN TUẦN TRA",
        tools: "CÔNG CỤ HỖ TRỢ",
      },
      filters: {
        allTeams: "TẤT CẢ TỔ CÔNG TÁC",
        empty: "Không có CBCS phù hợp bộ lọc.",
      },
      submitError: "Không thể lưu dữ liệu phân công. Vui lòng thử lại.",
      shiftLabel: (name: string, window: string) =>
        `${name} (${window})`,
      shiftFallback: (id: number) => `CA TRỰC ${id}`,
    },
    selectors: {
      tools: {
        empty: "Chưa lựa chọn CCHT.",
        noResult: "Không có CCHT phù hợp.",
        recommended: "Khuyến nghị",
      },
      vehicle: {
        placeholder: "Lựa chọn phương tiện tuần tra",
      },
      teamBadgePrefix: "Tổ",
    },
  },
};


