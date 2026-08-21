"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { LoadingScreen } from "./loading-screen";
import { Button } from "@/components/ui/button";
import { MESSAGES } from "@/constants/messages";
import { canAccessPath } from "@/lib/permissions";
import { showToast } from "@/utils/toast";

type ProtectedRouteProps = {
  children: ReactNode;
};

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const hasAccess = canAccessPath(user?.role, pathname);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user && !hasAccess) {
      showToast.error(MESSAGES.ERROR.FORBIDDEN);
    }
  }, [hasAccess, isAuthenticated, isLoading, user]);

  if (isLoading) {
    return <LoadingScreen label="Đang xác thực phiên..." />;
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!user) {
    return <LoadingScreen label="Đang tải thông tin phân quyền..." />;
  }

  if (!hasAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
            Phân quyền
          </p>
          <h1 className="mt-2 text-xl font-semibold text-slate-900">
            Không có quyền truy cập
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Tài khoản hiện tại không được cấp quyền truy cập chức năng này.
          </p>
          <Button
            type="button"
            className="mt-5"
            onClick={() => router.replace("/dashboard")}
          >
            Về tổng quan
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}


