"use client";

import { memo, useMemo } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SidebarItem } from "./sidebar-item";
import {
  filterMenuItemsByRole,
  menuItems,
  type AppMenuItem,
} from "@/constants/menu-items";
import { useAuthStore } from "@/store/authStore";

/**
 * Sidebar Content Component (Client Component - Leaf Pattern)
 * 
 * Optimization Strategy:
 * 1. Memoized with React.memo to prevent re-renders when props don't change
 * 2. Only re-renders when pathname changes (which is necessary for active state)
 * 3. Active state calculation is memoized
 * 4. Menu items are static (from constants), no re-computation
 */
function SidebarContentInner() {
  const pathname = usePathname();
  const role = useAuthStore((state) => state.user?.role);
  const visibleMenuItems = useMemo(
    () => filterMenuItemsByRole(menuItems, role),
    [role],
  );

  // Memoized active key calculation - only runs when pathname changes
  const activeKey = useMemo(() => {
    // Fast path: exact match first
    for (const group of visibleMenuItems) {
      if (group.type === "group" && group.children) {
        for (const item of group.children) {
          if (item?.key && String(item.key) === pathname) {
            return String(item.key);
          }
        }
      }
    }

    // Fallback: prefix match (for nested routes)
    for (const group of visibleMenuItems) {
      if (group.type === "group" && group.children) {
        for (const item of group.children) {
          if (item?.key) {
            const keyString = String(item.key);
            // Special case: exact match for /dashboard
            if (keyString === "/dashboard") {
              if (pathname === "/dashboard") {
                return keyString;
              }
              continue;
            }
            // Prefix match for nested routes
            if (pathname.startsWith(keyString)) {
              const nextChar = pathname[keyString.length];
              if (!nextChar || nextChar === "/" || nextChar === "?") {
                return keyString;
              }
            }
          }
        }
      }
    }

    return null;
  }, [pathname, visibleMenuItems]);

  // Memoized menu items - only recalculates if menuItems constant changes
  const renderedItems = useMemo(() => {
    const renderMenuItems = (items: AppMenuItem[]): ReactNode[] => {
      return items.map((item) => {
        // Handle group items
        if (item.type === "group" && item.children) {
          return (
            <div key={String(item.label)} className="mb-6">
              <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-500">
                {item.label}
              </div>
              <div className="space-y-1">
                {renderMenuItems(item.children)}
              </div>
            </div>
          );
        }

        // Handle regular menu items
        if (item.key && String(item.key).startsWith("/")) {
          const href = String(item.key);
          const isActive = activeKey === href;

          return (
            <SidebarItem
              key={href}
              href={href}
              label={String(item.label)}
              isActive={isActive}
            />
          );
        }

        return null;
      }).filter(Boolean) as ReactNode[];
    };

    return renderMenuItems(visibleMenuItems);
  }, [activeKey, visibleMenuItems]);

  return (
    <nav className="flex flex-col" aria-label="Main navigation">
      {renderedItems}
    </nav>
  );
}

// Memoize the entire component to prevent re-renders when parent re-renders
// Only re-renders when pathname changes (via usePathname hook)
export const SidebarContent = memo(SidebarContentInner);

SidebarContent.displayName = "SidebarContent";

