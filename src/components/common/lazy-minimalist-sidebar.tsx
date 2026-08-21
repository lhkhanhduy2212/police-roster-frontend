"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

const MinimalistSidebar = dynamic(
  () =>
    import("./minimalist-sidebar").then((module) => module.MinimalistSidebar),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-3">
        <Skeleton className="h-5 w-24" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-11/12" />
          <Skeleton className="h-8 w-10/12" />
        </div>
        <Skeleton className="h-5 w-20" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-11/12" />
          <Skeleton className="h-8 w-10/12" />
        </div>
      </div>
    ),
  },
);

export function LazyMinimalistSidebar() {
  return <MinimalistSidebar />;
}
