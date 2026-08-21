"use client";

import { useState, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Menu, ConfigProvider, type MenuProps } from "antd";
import {
  filterMenuItemsByRole,
  menuItems,
  type AppMenuItem,
} from "@/constants/menu-items";
import { useAuthStore } from "@/store/authStore";

type MinimalistSidebarProps = {
  className?: string;
};

export function MinimalistSidebar({ className }: MinimalistSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const role = useAuthStore((state) => state.user?.role);
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const visibleMenuItems = useMemo(
    () => filterMenuItemsByRole(menuItems, role),
    [role],
  );

  // Get selected keys based on current path
  const selectedKeys = useMemo(() => {
    const keys: string[] = [];

    const findActiveKey = (items: AppMenuItem[]): void => {
      items.forEach((item) => {
        if (!item) return;

        const menuItem = item;
        // Skip group items
        if (menuItem.type === "group" && menuItem.children) {
          findActiveKey(menuItem.children);
          return;
        }

        if (item.key) {
          const keyString = String(item.key);
          
          // Skip non-route keys
          if (!keyString.startsWith("/")) {
            if (menuItem.children) {
              findActiveKey(menuItem.children);
            }
            return;
          }

          // Exact match (highest priority)
          if (pathname === keyString) {
            keys.push(keyString);
            return;
          }

          // For dashboard route, only match exactly
          if (keyString === "/dashboard") {
            if (pathname === "/dashboard") {
              keys.push(keyString);
            }
            return;
          }

          // For nested routes, check if pathname starts with the key
          if (pathname.startsWith(keyString)) {
            // Make sure we don't match partial paths
            const nextChar = pathname[keyString.length];
            if (!nextChar || nextChar === "/" || nextChar === "?") {
              keys.push(keyString);
            }
          }
        }

        if (menuItem.children) {
          findActiveKey(menuItem.children);
        }
      });
    };

    findActiveKey(visibleMenuItems);
    return keys;
  }, [pathname, visibleMenuItems]);

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    // Only navigate if the key is a valid route (starts with /)
    if (String(key).startsWith("/")) {
      router.push(String(key));
    }
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#0f172a", // slate-900
          borderRadius: 4,
          fontFamily: '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        },
        components: {
          Menu: {
            // Remove all icon-related styles - no icons in minimalist design
            iconSize: 0,
            iconMarginInlineEnd: 0,
            
            // Group styling - uppercase, small, subtle gray
            groupTitleColor: "#64748b", // slate-500
            groupTitleFontSize: 10,
            groupTitleLineHeight: "28px",
            
            // Menu item styling - clean, high contrast when active
            itemHeight: 32,
            itemPaddingInline: 8,
            itemMarginInline: 0,
            itemMarginBlock: 1,
            itemColor: "#475569", // slate-600
            itemHoverBg: "#f1f5f9", // slate-100
            itemSelectedBg: "#0f172a", // slate-900
            itemSelectedColor: "#ffffff", // white
            itemActiveBg: "#0f172a",
            
            // Remove borders and default backgrounds
            itemBg: "transparent",
            subMenuItemBg: "transparent",
            
            // Typography - clean and readable
            fontSize: 13,
            
            // Minimal borders
            itemBorderRadius: 4,
          },
        },
      }}
    >
      <Menu
        mode="inline"
        selectedKeys={selectedKeys}
        openKeys={openKeys}
        onClick={handleMenuClick}
        onOpenChange={setOpenKeys}
        items={visibleMenuItems as MenuProps["items"]}
        className={`minimalist-menu ${className || ""}`}
        style={{
          borderRight: 0,
          background: "transparent",
          fontSize: "14px",
        }}
      />
    </ConfigProvider>
  );
}

