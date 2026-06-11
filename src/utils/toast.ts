/**
 * Toast Notification Utility
 * 
 * Centralized helper for displaying toast notifications using MESSAGES constants.
 * This ensures consistent "Government Standard" Vietnamese language across the app.
 * 
 * Usage:
 *   import { showToast } from '@/utils/toast';
 *   import { MESSAGES } from '@/constants/messages';
 * 
 *   showToast.success(MESSAGES.SUCCESS.CREATE);
 *   showToast.error(MESSAGES.ERROR.VALIDATION);
 *   showToast.warning(MESSAGES.WARNING.UNSAVED_CHANGES);
 * 
 * Note: This utility is designed to work with any toast library.
 * When a toast library is installed (e.g., sonner, react-hot-toast),
 * update the implementation below to use that library.
 */

import { MESSAGES } from "@/constants/messages";

// Toast library interface (to be implemented when library is installed)
type ToastFunction = (message: string, options?: ToastOptions) => void;

interface ToastOptions {
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

// Placeholder implementation - will be replaced when toast library is installed
let toastSuccess: ToastFunction | null = null;
let toastError: ToastFunction | null = null;
let toastWarning: ToastFunction | null = null;
let toastInfo: ToastFunction | null = null;

/**
 * Initialize toast functions (call this when toast library is available)
 * 
 * @example
 *   // When using sonner:
 *   import { toast } from 'sonner';
 *   initToast({
 *     success: toast.success,
 *     error: toast.error,
 *     warning: toast.warning,
 *     info: toast.info,
 *   });
 */
export function initToast(functions: {
  success: ToastFunction;
  error: ToastFunction;
  warning: ToastFunction;
  info: ToastFunction;
}) {
  toastSuccess = functions.success;
  toastError = functions.error;
  toastWarning = functions.warning;
  toastInfo = functions.info;
}

/**
 * Fallback: Log to console if toast library is not initialized
 */
const fallbackToast = (type: string, message: string) => {
  if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
    console.log(`[Toast ${type.toUpperCase()}]`, message);
  }
};

/**
 * Toast notification helper with MESSAGES integration
 */
export const showToast = {
  /**
   * Show success toast
   * 
   * @example
   *   showToast.success(MESSAGES.SUCCESS.CREATE);
   */
  success: (message: string, options?: ToastOptions) => {
    if (toastSuccess) {
      toastSuccess(message, options);
    } else {
      fallbackToast("success", message);
    }
  },

  /**
   * Show error toast
   * 
   * @example
   *   showToast.error(MESSAGES.ERROR.VALIDATION);
   */
  error: (message: string, options?: ToastOptions) => {
    if (toastError) {
      toastError(message, options);
    } else {
      fallbackToast("error", message);
    }
  },

  /**
   * Show warning toast
   * 
   * @example
   *   showToast.warning(MESSAGES.WARNING.UNSAVED_CHANGES);
   */
  warning: (message: string, options?: ToastOptions) => {
    if (toastWarning) {
      toastWarning(message, options);
    } else {
      fallbackToast("warning", message);
    }
  },

  /**
   * Show info toast
   * 
   * @example
   *   showToast.info("Đang xử lý...");
   */
  info: (message: string, options?: ToastOptions) => {
    if (toastInfo) {
      toastInfo(message, options);
    } else {
      fallbackToast("info", message);
    }
  },
};

/**
 * Helper to show error toast from API error
 * Automatically maps HTTP status codes to appropriate error messages
 * 
 * @example
 *   try {
 *     await apiCall();
 *   } catch (error) {
 *     showApiError(error);
 *   }
 */
export function showApiError(error: unknown) {
  if (!error || typeof error !== "object") {
    showToast.error(MESSAGES.ERROR.GENERIC);
    return;
  }

  const axiosError = error as {
    response?: {
      status?: number;
      data?: {
        message?: string;
      };
    };
    message?: string;
  };

  const status = axiosError.response?.status;
  const backendMessage = axiosError.response?.data?.message;

  // Use backend message if available and valid
  if (backendMessage && typeof backendMessage === "string" && backendMessage.trim()) {
    showToast.error(backendMessage);
    return;
  }

  // Map HTTP status codes to error messages
  switch (status) {
    case 401:
      showToast.error(MESSAGES.ERROR.UNAUTHORIZED);
      break;
    case 403:
      showToast.error(MESSAGES.ERROR.FORBIDDEN);
      break;
    case 404:
      showToast.error(MESSAGES.ERROR.NOT_FOUND);
      break;
    case 422:
    case 400:
      showToast.error(MESSAGES.ERROR.VALIDATION);
      break;
    case 409:
      // Conflict error - could be duplicate serialNumber+md or other conflicts
      // Backend message should already be shown above, but fallback to generic conflict message
      showToast.error(backendMessage || MESSAGES.ERROR.DELETE_RESTRICTED || "Dữ liệu đã tồn tại hoặc bị trùng lặp");
      break;
    case 500:
    case 502:
    case 503:
      showToast.error(MESSAGES.ERROR.GENERIC);
      break;
    default:
      // Network errors or unknown errors
      if (axiosError.message?.includes("Network") || axiosError.message?.includes("timeout")) {
        showToast.error(MESSAGES.ERROR.NETWORK);
      } else {
        showToast.error(MESSAGES.ERROR.GENERIC);
      }
  }
}


