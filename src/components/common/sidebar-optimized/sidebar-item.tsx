"use client";

import { memo } from "react";
import Link from "next/link";
import { cn } from "@/utils/cn";

/**
 * Sidebar Item Component (Client Component - Leaf Pattern)
 * 
 * Optimization Strategy:
 * 1. Memoized with React.memo - only re-renders when props change
 * 2. Uses Next.js Link with prefetch for instant navigation
 * 3. Simple className calculation - no heavy logic
 * 4. Prevents layout shift with fixed height
 */
type SidebarItemProps = {
  href: string;
  label: string;
  isActive: boolean;
};

function SidebarItemInner({ href, label, isActive }: SidebarItemProps) {
  return (
    <Link
      href={href}
      prefetch={true} // Enable prefetching for instant navigation
      className={cn(
        // Base styles - fixed height prevents layout shift
        "block rounded-md px-2 py-1.5 text-sm font-normal transition-colors",
        "h-8 flex items-center", // Fixed height for zero layout shift
        // Active state
        isActive
          ? "bg-slate-900 text-white font-medium"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        // Prevent text selection during navigation (UX improvement)
        "select-none"
      )}
      aria-current={isActive ? "page" : undefined}
    >
      {label}
    </Link>
  );
}

// Memoize to prevent re-renders when parent re-renders
// Only re-renders when href, label, or isActive changes
export const SidebarItem = memo(SidebarItemInner, (prevProps, nextProps) => {
  // Custom comparison: only re-render if active state or label changes
  return (
    prevProps.href === nextProps.href &&
    prevProps.label === nextProps.label &&
    prevProps.isActive === nextProps.isActive
  );
});

SidebarItem.displayName = "SidebarItem";

