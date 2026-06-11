"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/utils/cn";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  badge?: string;
};

type SidebarNavProps = {
  items: NavItem[];
};

export function SidebarNav({ items }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const isActive = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-2xl border px-3 py-2 text-sm transition",
              isActive
                ? "border-slate-900 bg-slate-900/5 text-slate-900"
                : "border-transparent text-slate-500 hover:border-slate-200 hover:text-slate-900",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{item.label}</span>
              {item.badge && (
                <span className="rounded-full bg-slate-100 px-2 text-xs font-semibold text-slate-700">
                  {item.badge}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">{item.description}</p>
          </Link>
        );
      })}
    </nav>
  );
}


