import type { ReactNode } from "react";
import { SidebarContent } from "./sidebar-content";
import { SidebarHeader } from "./sidebar-header";

/**
 * Optimized Sidebar Component
 * 
 * Architecture:
 * - Server Component (default) - no client logic here
 * - Layout persistence: Lives in layout.tsx, never remounts
 * - Client logic isolated to SidebarContent (leaf pattern)
 * 
 * Usage in layout.tsx:
 * ```tsx
 * <Sidebar />
 * ```
 */
type SidebarProps = {
  className?: string;
};

export function Sidebar({ className }: SidebarProps) {
  return (
    <aside
      className={`hidden w-64 shrink-0 border-r border-slate-200 bg-white md:block ${className || ""}`}
      aria-label="Main navigation"
    >
      <div className="flex h-full flex-col">
        {/* Header - Server Component, no re-renders */}
        <SidebarHeader />

        {/* Content - Client Component (leaf), memoized */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <SidebarContent />
        </div>
      </div>
    </aside>
  );
}

