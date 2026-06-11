"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAuthStore } from "@/store/authStore";
import { LoadingScreen } from "@/components/common/loading-screen";
type AuthInitProviderProps = {
  children: ReactNode;
};

export function AuthInitProvider({ children }: AuthInitProviderProps) {
  const checkSession = useAuthStore((state) => state.checkSession);
  const isLoading = useAuthStore((state) => state.isLoading);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  if (isLoading) {
    return <LoadingScreen label="Đang xác thực phiên..." />;
  }

  return <>{children}</>;
}


