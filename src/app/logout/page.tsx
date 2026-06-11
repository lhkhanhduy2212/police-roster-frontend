"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoadingScreen } from "@/components/common/loading-screen";
import { useAuthStore } from "@/store/authStore";

export default function LogoutPage() {
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    let mounted = true;

    const performLogout = async () => {
      try {
        await logout();
      } finally {
        if (mounted) {
          router.replace("/login");
        }
      }
    };

    performLogout();

    return () => {
      mounted = false;
    };
  }, [logout, router]);

  return <LoadingScreen label="Đang đăng xuất..." />;
}


