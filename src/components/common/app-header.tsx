"use client";

import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/utils/cn";
import { Badge } from "@/components/ui/badge";
import { ROLE_BADGE_VARIANTS, ROLE_LABELS } from "@/lib/permissions";

// Memoized AppHeader to prevent unnecessary re-renders when parent re-renders
// Only re-renders when user state from authStore changes
export const AppHeader = memo(function AppHeader() {
  const user = useAuthStore((state) => state.user);

  return (
    <header className="flex flex-col gap-4 bg-blue-950 px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4">
        <div className="relative h-12 w-12 overflow-visible">
          <Image
            src="/logo.png"
            alt="ĐỘI CSGT Rạch Chiếc"
            fill
            className="object-contain"
            sizes="48px"
            priority
          />
        </div>
        <div className="flex flex-col">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-white/80">
            Phòng Cảnh Sát Giao Thông
          </p>
          <h1 className="text-lg font-bold uppercase tracking-wide text-white sm:text-xl">
            Đội CSGT Rạch Chiếc
          </h1>
        </div>
      </div>
      <div className="flex items-center gap-4 text-sm">
        {user ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-white/90">
              <span>
                Xin chào,{" "}
                <span className="font-semibold text-white">{user.fullName}</span>
              </span>
              <Badge
                variant={ROLE_BADGE_VARIANTS[user.role]}
                className="bg-white/15 text-white ring-1 ring-white/25"
              >
                {ROLE_LABELS[user.role]}
              </Badge>
            </div>
            <Link
              href="/logout"
              className={cn(
                "rounded-xl border border-white/30 px-4 py-2 text-sm font-semibold text-white transition",
                "hover:bg-white/10",
              )}
            >
              Đăng xuất
            </Link>
          </>
        ) : (
          <Link
            href="/login"
            className="rounded-xl border border-white/30 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Đăng nhập
          </Link>
        )}
      </div>
    </header>
  );
});

AppHeader.displayName = "AppHeader";


