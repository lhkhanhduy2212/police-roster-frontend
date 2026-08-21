import {
  authControllerGetCurrentUser,
  authControllerLogin,
  authControllerLogout,
} from "@/lib/api-gen/sdk.gen";
import { unwrapApiData } from "@/lib/api-gen/helpers";
import type { Account } from "@/types";
import { logger } from "@/utils/logger";

type LoginPayload = {
  username: string;
  password: string;
};

type LoginResponse = {
  id?: string;
  accessToken: string;
  userId: string;
  username: string;
  role: string;
  fullName?: string;
  officerId?: string;
};

const ACCESS_TOKEN_KEY = "accessToken";

const toAccount = (data: LoginResponse): Account => ({
  id: data.id ?? data.userId,
  username: data.username,
  fullName: data.fullName || data.username,
  role: data.role as Account["role"],
  officerId: data.officerId,
});

const login = async (payload: LoginPayload) => {
  const { data } = await authControllerLogin({
    body: payload,
    throwOnError: true,
  });

  const loginData = unwrapApiData(data) as LoginResponse;

  if (typeof window !== "undefined" && loginData.accessToken) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, loginData.accessToken);
    logger.info("authService", "TOKEN_STORED", { hasToken: !!loginData.accessToken });
  }

  return toAccount(loginData);
};

const logout = async () => {
  try {
    await authControllerLogout({ throwOnError: true });
  } catch {
    // ignore network errors during logout
  } finally {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  }
};

export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
};

export const clearAccessToken = (): void => {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
};

const getCurrentUser = async () => {
  try {
    const { data } = await authControllerGetCurrentUser({ throwOnError: true });
    return toAccount(unwrapApiData(data) as LoginResponse);
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
      logger.warn("authService", "GET_CURRENT_USER_ENDPOINT_NOT_FOUND", {
        message: "/api/auth/me endpoint not available in backend",
      });
      return null as unknown as Account;
    }
    if (status === 401) {
      const token =
        typeof window !== "undefined"
          ? window.localStorage.getItem(ACCESS_TOKEN_KEY)
          : null;
      if (token) {
        logger.warn("authService", "TOKEN_INVALID_OR_EXPIRED", {
          message: "Token exists but authentication failed - token may be expired",
        });
      }
      return null as unknown as Account;
    }
    throw error;
  }
};

export const authService = {
  login,
  logout,
  getCurrentUser,
};
