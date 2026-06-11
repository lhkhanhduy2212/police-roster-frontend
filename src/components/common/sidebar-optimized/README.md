# Optimized Sidebar Architecture

## Overview

This sidebar implementation follows Next.js 15 best practices to achieve **Zero Layout Shift** and **Instant Feedback** during navigation.

## Architecture Principles

### 1. Layout Persistence
- Sidebar lives in `layout.tsx` (not in page components)
- Never remounts when navigating between routes
- Server Component wrapper ensures stability

### 2. Leaf Pattern (Client Logic Isolation)
- Only the necessary parts are Client Components
- `Sidebar` (root) = Server Component
- `SidebarHeader` = Server Component (static)
- `SidebarContent` = Client Component (needs `usePathname`)
- `SidebarItem` = Client Component (needs Link)

### 3. Memoization Strategy
- `SidebarContent` wrapped with `React.memo`
- `SidebarItem` wrapped with `React.memo` + custom comparison
- Active state calculation uses `useMemo`
- Menu items are static (from constants)

### 4. Performance Optimizations
- Fast active state check: exact match first, then prefix match
- Fixed height items prevent layout shift
- Next.js Link with `prefetch={true}` for instant navigation
- No unnecessary re-renders

## File Structure

```
src/components/common/sidebar-optimized/
├── sidebar.tsx           # Server Component (root)
├── sidebar-header.tsx    # Server Component (static header)
├── sidebar-content.tsx   # Client Component (navigation logic)
├── sidebar-item.tsx      # Client Component (individual link)
└── README.md            # This file
```

## Usage

### 1. In Layout File

```tsx
// src/app/(dashboard)/layout.tsx
import { Sidebar } from "@/components/common/sidebar-optimized/sidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1">{children}</main>
    </div>
  );
}
```

### 2. Customization

To customize menu items, edit `src/constants/menu-items.ts`:

```tsx
export const menuItems: MenuItem[] = [
  {
    type: "group",
    label: "TỔNG QUAN",
    children: [
      {
        key: "/dashboard",
        label: "Tổng quan tác chiến",
      },
    ],
  },
  // ... more items
];
```

## Performance Characteristics

- **Zero Layout Shift**: Fixed heights, no dynamic content loading
- **Instant Feedback**: Active state updates immediately on route change
- **Minimal Re-renders**: Only `SidebarContent` re-renders when pathname changes
- **Fast Navigation**: Prefetch enabled for all links

## Migration from Old Sidebar

1. Replace `MinimalistSidebar` with `Sidebar` in `PageShell`
2. Remove Ant Design Menu dependency (if not used elsewhere)
3. Update menu items structure if needed
4. Test navigation performance

## Troubleshooting

### Sidebar still flickers?
- Check if `layout.tsx` is properly structured
- Ensure sidebar is not in page components
- Verify memoization is working (check React DevTools)

### Active state not updating?
- Verify `usePathname` is working
- Check if menu items have correct `key` values
- Ensure keys match route paths exactly

### Performance issues?
- Use React DevTools Profiler to identify bottlenecks
- Check if any parent components are re-rendering unnecessarily
- Verify menu items constant is not being recreated

