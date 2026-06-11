import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { logger } from "@/utils/logger";

export const useAuth = () => {
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loginAction = useAuthStore((state) => state.login);
  const logoutAction = useAuthStore((state) => state.logout);

  const login = async (username: string, password: string) => {
    setSubmitting(true);
    setError(null);
    try {
      await loginAction(username, password);
      return true;
    } catch (err) {
      logger.error("useAuth", "LOGIN_FAILED", err);
      setError("Không thể đăng nhập. Vui lòng kiểm tra thông tin.");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const logout = async () => {
    await logoutAction();
  };

  return {
    login,
    logout,
    isSubmitting,
    error,
  };
};

