/**
 * Centralized message constants for Toast Notifications
 * 
 * All messages follow "Vietnamese Police/Government Standards" (Chuẩn nghiệp vụ CSGT):
 * - Tone: Formal, Serious, Concise
 * - Format: [Hành động] thành công / Không thể [Hành động]. [Lý do].
 * - No casual language: Avoid "Thành công!", "Lỗi rồi", "Oops", "Done"
 * 
 * Usage:
 *   import { MESSAGES } from '@/constants/messages';
 *   showToast.success(MESSAGES.SUCCESS.CREATE_OFFICER);
 */

export const MESSAGES = {
  SUCCESS: {
    // Generic operations
    CREATE: "Thêm mới dữ liệu thành công.",
    UPDATE: "Cập nhật thông tin thành công.",
    DELETE: "Xóa dữ liệu thành công.",
    IMPORT: "Nhập dữ liệu từ Excel thành công.",
    EXPORT: "Xuất dữ liệu thành công.",
    SAVE: "Lưu dữ liệu thành công.",
    
    // Entity-specific (following formal Vietnamese police terminology)
    CREATE_OFFICER: "Lập hồ sơ cán bộ chiến sĩ thành công.",
    UPDATE_OFFICER: "Cập nhật hồ sơ cán bộ chiến sĩ thành công.",
    DELETE_OFFICER: "Xóa hồ sơ cán bộ chiến sĩ thành công.",
    
    CREATE_TEAM: "Thêm mới tổ công tác thành công.",
    UPDATE_TEAM: "Cập nhật thông tin tổ công tác thành công.",
    DELETE_TEAM: "Xóa bỏ tổ công tác thành công.",
    
    CREATE_POST: "Thêm mới chốt kiểm soát thành công.",
    UPDATE_POST: "Cập nhật thông tin chốt kiểm soát thành công.",
    DELETE_POST: "Xóa bỏ chốt kiểm soát thành công.",
    
    CREATE_VEHICLE: "Thêm mới phương tiện nghiệp vụ thành công.",
    UPDATE_VEHICLE: "Cập nhật thông tin phương tiện nghiệp vụ thành công.",
    DELETE_VEHICLE: "Xóa bỏ phương tiện nghiệp vụ thành công.",
    
    CREATE_TOOL: "Thêm mới công cụ hỗ trợ thành công.",
    UPDATE_TOOL: "Cập nhật thông tin công cụ hỗ trợ thành công.",
    DELETE_TOOL: "Xóa bỏ công cụ hỗ trợ thành công.",
    
    // Roster/Schedule operations
    SAVE_ROSTER: "Lưu lịch phân công thành công.",
    ASSIGN_OFFICER: "Phân công cán bộ thành công.",
    UPDATE_ASSIGNMENT: "Cập nhật phân công thành công.",
    ADD_SHIFT: "Đã thêm ca trực.",
    APPLY_TEMPLATE: "Đã áp dụng mẫu ca trực.",
    
    // File operations
    DOWNLOAD_TEMPLATE: "Đã tải file mẫu thành công.",
    
    // Authentication
    LOGIN: "Đăng nhập hệ thống thành công.",
    LOGOUT: "Đăng xuất thành công.",
  },

  ERROR: {
    // Generic errors
    GENERIC: "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
    NETWORK: "Lỗi kết nối máy chủ. Vui lòng kiểm tra đường truyền.",
    UNAUTHORIZED: "Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.",
    FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
    NOT_FOUND: "Không tìm thấy dữ liệu yêu cầu.",
    VALIDATION: "Dữ liệu nhập không hợp lệ. Vui lòng kiểm tra lại.",
    
    // Entity-specific errors (following format: "Không thể [Hành động]. [Lý do].")
    DELETE_RESTRICTED: "Không thể xóa dữ liệu đang được sử dụng.",
    DELETE_OFFICER_RESTRICTED: "Không thể xóa cán bộ do đang có phân công.",
    DELETE_TEAM_RESTRICTED: "Không thể xóa tổ công tác do còn cán bộ.",
    DELETE_POST_RESTRICTED: "Không thể xóa chốt kiểm soát do đang có phân công.",
    DELETE_VEHICLE_RESTRICTED: "Không thể xóa phương tiện do đang được sử dụng.",
    DELETE_TOOL_RESTRICTED: "Không thể xóa công cụ hỗ trợ do đang được cấp phát.",
    
    IMPORT_FAILED: "Không thể nhập dữ liệu. Kiểm tra định dạng file.",
    EXPORT_FAILED: "Không thể xuất dữ liệu. Vui lòng thử lại sau.",
    
    // Roster errors
    SAVE_ROSTER_FAILED: "Không thể lưu lịch phân công. Vui lòng kiểm tra dữ liệu.",
    ASSIGNMENT_CONFLICT: "Phát hiện trùng lặp phân công cán bộ.",
    MIN_SHIFTS_REQUIRED: "Vui lòng thêm ít nhất một ca trực.",
    INVALID_TEMPLATE: "Mẫu không hợp lệ hoặc không có khung giờ.",
    
    // File errors
    DOWNLOAD_TEMPLATE_FAILED: "Không thể tải file mẫu. Vui lòng thử lại.",
  },

  WARNING: {
    UNSAVED_CHANGES: "Bạn có thay đổi chưa lưu.",
    CONFLICT: "Phát hiện trùng lặp trong lịch trực.",
    DELETE_CONFIRM: "Bạn có chắc chắn muốn xóa? Hành động này không thể hoàn tác.",
    IMPORT_PARTIAL: "Nhập dữ liệu hoàn tất với một số lỗi.",
  },

  INFO: {
    LOADING: "Đang tải dữ liệu...",
    PROCESSING: "Đang xử lý...",
    SAVING: "Đang lưu dữ liệu...",
  },
} as const;

/**
 * Type-safe message keys for TypeScript autocomplete
 */
export type SuccessMessageKey = keyof typeof MESSAGES.SUCCESS;
export type ErrorMessageKey = keyof typeof MESSAGES.ERROR;
export type WarningMessageKey = keyof typeof MESSAGES.WARNING;
export type InfoMessageKey = keyof typeof MESSAGES.INFO;

/**
 * Helper function to get message by category and key
 * 
 * @example
 *   getMessage('SUCCESS', 'CREATE') // Returns: "Thêm mới dữ liệu thành công."
 */
export function getMessage(
  category: 'SUCCESS',
  key: SuccessMessageKey
): string;
export function getMessage(
  category: 'ERROR',
  key: ErrorMessageKey
): string;
export function getMessage(
  category: 'WARNING',
  key: WarningMessageKey
): string;
export function getMessage(
  category: 'INFO',
  key: InfoMessageKey
): string;
export function getMessage(
  category: 'SUCCESS' | 'ERROR' | 'WARNING' | 'INFO',
  key: string
): string {
  return (MESSAGES[category] as Record<string, string>)[key] || '';
}

