import { create } from "zustand";
import type { AxiosError } from "axios";
import type { Account } from "@/types";
import { authService } from "@/services/authService";
import { logger } from "@/utils/logger";

type AuthState = {
  user: Account | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<Account>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: async (username, password) => {
    const account = await authService.login({ username, password });
    set({ user: account, isAuthenticated: true });
    return account;
  },
  logout: async () => {
    await authService.logout();
    // Token is already cleared in authService.logout()
    set({ user: null, isAuthenticated: false });
  },
  checkSession: async () => {
    set({ isLoading: true });
    try {
      const account = await authService.getCurrentUser();
      // getCurrentUser returns null if:
      // - Endpoint doesn't exist (404)
      // - User is not authenticated (401)
      // In both cases, check if we have a token to determine auth state
      if (account) {
        set({ user: account, isAuthenticated: true, isLoading: false });
      } else {
        // No account from API - check if token exists to determine auth state
        const token = typeof window !== "undefined" 
          ? window.localStorage.getItem("accessToken") 
          : null;
        if (token) {
          // Token exists but can't verify - set as authenticated (will be validated on next API call)
          set({ user: null, isAuthenticated: true, isLoading: false });
        } else {
          set({ user: null, isAuthenticated: false, isLoading: false });
        }
      }
    } catch (error) {
      // Only log unexpected errors (network errors, 500, etc.)
      // 401 and 404 are handled gracefully by getCurrentUser
      const status = (error as AxiosError)?.response?.status;
      if (status !== 401 && status !== 404) {
        logger.error("AuthStore", "SESSION_VERIFY_FAILED", error);
      }
      // For any error, check token to determine auth state
      const token = typeof window !== "undefined" 
        ? window.localStorage.getItem("accessToken") 
        : null;
      set({ 
        user: null, 
        isAuthenticated: !!token, // If token exists, assume authenticated (will be validated on next API call)
        isLoading: false 
      });
    }
  },
}));

